const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const auditService = require('./auditService');
const sockets = require('../sockets');

const getNextReceiptNumber = async () => {
  const [rows] = await db.execute('SELECT MAX(CAST(SUBSTRING(numero_recu, 3) AS UNSIGNED)) AS max_num FROM payments WHERE numero_recu LIKE "RC%"');
  const max = Number(rows[0]?.max_num || 0);
  return `RC${String(max + 1).padStart(6, '0')}`;
};

const paymentService = {
  getBill: async (tableId) => {
    const [tableRows] = await db.execute('SELECT * FROM restaurant_tables WHERE id = ? LIMIT 1', [tableId]);
    if (!tableRows[0]) throw new AppError('Table introuvable', 404);

    const [rows] = await db.execute(
      `SELECT oi.id, oi.order_id, oi.item_id, oi.quantite, oi.prix_unitaire, oi.remarque, i.nom
       FROM order_items oi
       JOIN items i ON i.id = oi.item_id
       JOIN orders o ON o.id = oi.order_id
       WHERE o.table_id = ? AND o.statut = 'servie' AND o.id NOT IN (
         SELECT order_id FROM payment_orders
       )
       ORDER BY oi.order_id, oi.id`,
      [tableId]
    );

    const items = rows.map((row) => ({
      id: row.id,
      order_id: row.order_id,
      item_id: row.item_id,
      nom: row.nom,
      quantite: Number(row.quantite),
      prix_unitaire: Number(row.prix_unitaire),
      remarque: row.remarque,
      total: Number(row.quantite) * Number(row.prix_unitaire),
    }));

    const total = items.reduce((sum, item) => sum + item.total, 0);

    return {
      table_id: Number(tableId),
      numero_table: tableRows[0].numero,
      items,
      total,
    };
  },

  create: async (user, payload) => {
    const tableId = Number(payload.table_id);
    const mode = payload.mode;
    const remise = Number(payload.remise || 0);

    if (!tableId || !mode) {
      throw new AppError('Table et mode requis', 400);
    }

    const bill = await paymentService.getBill(tableId);
    if (!bill.items.length) {
      throw new AppError('Aucune commande servie à payer', 400);
    }

    const montantSousTotal = Number(bill.total.toFixed(2));
    const remiseMax = Math.min(remise, montantSousTotal);
    const taxes = Number((montantSousTotal * 0.18).toFixed(2));
    const montantTotal = Number((montantSousTotal - remiseMax + taxes).toFixed(2));

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const numeroRecu = await getNextReceiptNumber();
      const [paymentResult] = await connection.execute(
        'INSERT INTO payments (table_id, caissier_id, montant_sous_total, remise, taxe, montant_total, mode, statut, numero_recu, paye_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [tableId, user.id, montantSousTotal, remiseMax, taxes, montantTotal, mode, 'valide', numeroRecu]
      );

      const paymentId = paymentResult.insertId;
      const orderIds = [...new Set(bill.items.map((item) => item.order_id))];

      for (const orderId of orderIds) {
        await connection.execute('INSERT INTO payment_orders (payment_id, order_id) VALUES (?, ?)', [paymentId, orderId]);
        await connection.execute('UPDATE orders SET statut = ? WHERE id = ?', ['payee', orderId]);
      }

      await connection.execute('UPDATE restaurant_tables SET etat = ? WHERE id = ?', ['libre', tableId]);
      await auditService.log(user.id, 'payment_create', 'payments', { payment_id: paymentId, table_id: tableId, total: montantTotal, mode });

      await connection.commit();
      // La table est libérée : notifier les écrans (salle/caisse) via l'événement existant.
      sockets.emitMenuUpdated();

      return {
        id: paymentId,
        table_id: tableId,
        caissier_id: user.id,
        montant_sous_total: montantSousTotal,
        remise: remiseMax,
        taxe: taxes,
        montant_total: montantTotal,
        mode,
        statut: 'valide',
        numero_recu: numeroRecu,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  getReceipt: async (paymentId, user) => {
    const [rows] = await db.execute('SELECT * FROM payments WHERE id = ? LIMIT 1', [paymentId]);
    const payment = rows[0];

    if (!payment) throw new AppError('Paiement introuvable', 404);

    const [links] = await db.execute(
      'SELECT po.order_id, o.table_id FROM payment_orders po JOIN orders o ON o.id = po.order_id WHERE po.payment_id = ?',
      [paymentId]
    );

    const orderIds = links.map((row) => row.order_id);
    const [items] = await db.execute(
      `SELECT oi.order_id, oi.item_id, i.nom, oi.quantite, oi.prix_unitaire
       FROM order_items oi
       JOIN items i ON i.id = oi.item_id
       WHERE oi.order_id IN (?)
       ORDER BY oi.order_id, oi.id`,
      [orderIds.length ? orderIds : [0]]
    );

    const doc = new PDFDocument({ margin: 40 });
    const fileName = `receipt-${paymentId}.pdf`;
    const filePath = path.join(__dirname, '../../uploads', fileName);
    doc.pipe(fs.createWriteStream(filePath));

    doc.fontSize(22).text('Restaurant App', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Reçu N°: ${payment.numero_recu}`);
    doc.text(`Date: ${new Date(payment.paye_le || Date.now()).toLocaleString('fr-FR')}`);
    doc.text(`Table: ${payment.table_id}`);
    doc.text(`Mode: ${payment.mode}`);
    doc.moveDown();

    let total = 0;
    items.forEach((item) => {
      const lineTotal = Number(item.quantite) * Number(item.prix_unitaire);
      total += lineTotal;
      doc.text(`${item.nom} x${item.quantite} - ${Number(item.prix_unitaire).toFixed(2)} FCFA = ${lineTotal.toFixed(2)} FCFA`);
    });

    doc.moveDown();
    doc.text(`Sous-total: ${Number(payment.montant_sous_total).toFixed(2)} FCFA`);
    doc.text(`Remise: ${Number(payment.remise).toFixed(2)} FCFA`);
    doc.text(`Taxe: ${Number(payment.taxe).toFixed(2)} FCFA`);
    doc.fontSize(16).text(`Total: ${Number(payment.montant_total).toFixed(2)} FCFA`);
    doc.end();

    return fs.createReadStream(filePath);
  },

  cancel: async (user, paymentId, payload) => {
    if (user.role !== 'admin') {
      throw new AppError('Seul l’admin peut annuler un paiement', 403);
    }

    const [rows] = await db.execute('SELECT * FROM payments WHERE id = ? LIMIT 1', [paymentId]);
    if (!rows[0]) throw new AppError('Paiement introuvable', 404);

    const payment = rows[0];
    const motif = payload?.motif || 'Aucun motif';

    await db.execute('UPDATE payments SET statut = ? WHERE id = ?', ['annule', paymentId]);
    await auditService.log(user.id, 'payment_cancel', 'payments', { payment_id: paymentId, motif, amount: payment.montant_total });

    return { ...payment, statut: 'annule', motif };
  },
};

module.exports = paymentService;
