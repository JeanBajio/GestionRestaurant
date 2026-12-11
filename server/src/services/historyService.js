const db = require('../config/db');

// Ajoute les lignes d'articles à une liste de commandes (utilisées par l'historique et les totaux).
const attachLines = async (orders) => {
  if (!orders.length) return orders;

  const ids = orders.map((order) => order.id);
  // NOTE: db.query (et non db.execute) pour que mysql2 étende le tableau du IN (?).
  const [rows] = await db.query(
    `SELECT oi.order_id, oi.item_id, oi.quantite, oi.prix_unitaire, oi.remarque, i.nom
     FROM order_items oi
     JOIN items i ON i.id = oi.item_id
     WHERE oi.order_id IN (?)`,
    [ids]
  );

  const grouped = new Map();
  rows.forEach((row) => {
    const list = grouped.get(row.order_id) || [];
    list.push({
      item_id: row.item_id,
      nom: row.nom,
      quantite: Number(row.quantite),
      prix_unitaire: Number(row.prix_unitaire),
      remarque: row.remarque,
    });
    grouped.set(row.order_id, list);
  });

  return orders.map((order) => ({ ...order, lines: grouped.get(order.id) || [] }));
};

/**
 * Les paiements sont liés aux commandes via `payment_orders`. On expose le
 * premier numéro de commande et le détail des articles pour que le reçu puisse
 * être reconstruit même si les commandes ne sont pas déjà chargées côté client.
 */
const attachPaymentOrders = async (payments) => {
  if (!payments.length) return payments;

  const paymentIds = payments.map((payment) => payment.id);
  const [links] = await db.query(
    'SELECT po.payment_id, po.order_id, o.table_id FROM payment_orders po JOIN orders o ON o.id = po.order_id WHERE po.payment_id IN (?) ORDER BY po.order_id',
    [paymentIds]
  );
  if (!links.length) return payments.map((payment) => ({ ...payment, order_id: null, items: [] }));

  const orderIds = [...new Set(links.map((link) => link.order_id))];
  const [items] = await db.query(
    `SELECT oi.order_id, oi.item_id, oi.quantite, oi.prix_unitaire, oi.remarque, i.nom
     FROM order_items oi
     JOIN items i ON i.id = oi.item_id
     WHERE oi.order_id IN (?)
     ORDER BY oi.order_id, oi.id`,
    [orderIds]
  );

  const linesByOrder = new Map();
  items.forEach((row) => {
    const list = linesByOrder.get(row.order_id) || [];
    list.push({
      item_id: row.item_id,
      nom: row.nom,
      quantite: Number(row.quantite),
      prix_unitaire: Number(row.prix_unitaire),
      remarque: row.remarque,
    });
    linesByOrder.set(row.order_id, list);
  });

  const firstOrderByPayment = new Map();
  const firstTableByPayment = new Map();
  const linesByPayment = new Map();
  links.forEach((link) => {
    if (!firstOrderByPayment.has(link.payment_id)) {
      firstOrderByPayment.set(link.payment_id, link.order_id);
      firstTableByPayment.set(link.payment_id, link.table_id);
    }
    const list = linesByPayment.get(link.payment_id) || [];
    list.push(...(linesByOrder.get(link.order_id) || []));
    linesByPayment.set(link.payment_id, list);
  });

  return payments.map((payment) => ({
    ...payment,
    order_id: firstOrderByPayment.get(payment.id) ?? null,
    // Certains paiements n'ont pas de table_id en base : on le récupère via la
    // commande liée pour que le reçu affiche la bonne table.
    table_id: payment.table_id ?? firstTableByPayment.get(payment.id) ?? null,
    items: linesByPayment.get(payment.id) || [],
  }));
};

const historyService = {
  getOrders: async (query = {}) => {
    const { date, from, to, table, statut } = query;
    let sql = 'SELECT * FROM orders WHERE 1 = 1';
    const params = [];

    if (date) {
      sql += ' AND DATE(cree_le) = ?';
      params.push(date);
    } else {
      if (from) {
        sql += ' AND DATE(cree_le) >= ?';
        params.push(from);
      }
      if (to) {
        sql += ' AND DATE(cree_le) <= ?';
        params.push(to);
      }
    }

    if (table) {
      sql += ' AND table_id = ?';
      params.push(Number(table));
    }

    if (statut) {
      sql += ' AND statut = ?';
      params.push(statut);
    }

    sql += ' ORDER BY cree_le DESC';
    const [rows] = await db.execute(sql, params);
    return attachLines(rows);
  },

  getPayments: async (query = {}) => {
    const { date, from, to, table, statut } = query;
    let sql = 'SELECT * FROM payments WHERE 1 = 1';
    const params = [];

    if (date) {
      sql += ' AND DATE(paye_le) = ?';
      params.push(date);
    } else {
      if (from) {
        sql += ' AND DATE(paye_le) >= ?';
        params.push(from);
      }
      if (to) {
        sql += ' AND DATE(paye_le) <= ?';
        params.push(to);
      }
    }

    if (table) {
      sql += ' AND table_id = ?';
      params.push(Number(table));
    }

    if (statut) {
      sql += ' AND statut = ?';
      params.push(statut);
    }

    sql += ' ORDER BY paye_le DESC';
    const [rows] = await db.execute(sql, params);
    return attachPaymentOrders(rows);
  },
};

module.exports = historyService;
