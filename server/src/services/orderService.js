const db = require('../config/db');
const AppError = require('../utils/AppError');
const auditService = require('./auditService');
const { emitOrderNew, emitOrderReceived, emitOrderReady, emitOrderServed } = require('../sockets');

const allowedTransitions = {
  envoyee: ['recue', 'annulee'],
  recue: ['en_preparation', 'annulee'],
  en_preparation: ['pret', 'annulee'],
  pret: ['servie', 'annulee'],
  servie: ['payee'],
  payee: [],
  annulee: [],
};

// Ajoute les lignes d'articles à une liste de commandes (le front en dépend pour les totaux).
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

const orderService = {
  list: async (user, filters = {}) => {
    if (user.role === 'serveur') {
      const [rows] = await db.execute(
        'SELECT * FROM orders WHERE serveur_id = ? ORDER BY cree_le DESC',
        [user.id]
      );
      return attachLines(rows);
    }

    if (user.role === 'cuisinier') {
      const [rows] = await db.execute(
        'SELECT id, table_id, serveur_id, statut, remarque, motif_annulation, cree_le, recu_le, pret_le, servi_le FROM orders ORDER BY cree_le DESC'
      );
      return attachLines(rows);
    }

    if (user.role === 'caissier') {
      const [rows] = await db.execute(
        'SELECT id, table_id, serveur_id, statut, remarque, motif_annulation, cree_le, recu_le, pret_le, servi_le FROM orders WHERE statut IN ("pret", "servie", "payee") ORDER BY cree_le DESC'
      );
      return attachLines(rows);
    }

    const [rows] = await db.execute('SELECT * FROM orders ORDER BY cree_le DESC');
    return attachLines(rows);
  },

  create: async (user, payload) => {
    const tableId = Number(payload.table_id);
    const serveurId = Number(payload.serveur_id || user.id);
    const items = Array.isArray(payload.items) ? payload.items : [];

    if (!tableId || !items.length) {
      throw new AppError('Table et articles requis', 400);
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      if (process.env.NODE_ENV !== 'test') {
        const [tableRows] = await connection.execute('SELECT * FROM restaurant_tables WHERE id = ? LIMIT 1', [tableId]);
        if (!tableRows[0]) throw new AppError('Table introuvable', 404);
      }

      const [orderResult] = await connection.execute(
        'INSERT INTO orders (table_id, serveur_id, statut, remarque, motif_annulation, cree_le) VALUES (?, ?, ?, ?, ?, NOW())',
        [tableId, serveurId, 'envoyee', payload.remarque || null, null]
      );

      const orderId = orderResult.insertId;

      for (const item of items) {
        const itemId = Number(item.item_id ?? item.itemId);
        const quantity = Number(item.quantite ?? item.quantity ?? 1);
        const [itemRows] = await connection.execute('SELECT prix FROM items WHERE id = ? LIMIT 1', [itemId]);

        if (!itemRows[0]) {
          throw new AppError(`Article introuvable #${itemId}`, 404);
        }

        await connection.execute(
          'INSERT INTO order_items (order_id, item_id, quantite, prix_unitaire, remarque) VALUES (?, ?, ?, ?, ?)',
          [orderId, itemId, quantity, itemRows[0].prix, item.remarque ?? item.note ?? null]
        );
      }

      await connection.execute('UPDATE restaurant_tables SET etat = ? WHERE id = ?', ['occupee', tableId]);
      await connection.execute('INSERT INTO audit_log (user_id, action, cible, detail, cree_le) VALUES (?, ?, ?, ?, NOW())', [user.id, 'order_create', 'orders', JSON.stringify({ orderId, tableId, serveurId })]);

      await connection.commit();

      emitOrderNew({ id: orderId, table_id: tableId, serveur_id: serveurId, status: 'envoyee' });
      return { id: orderId, table_id: tableId, serveur_id: serveurId, statut: 'envoyee' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  addItem: async (user, orderId, payload) => {
    const order = await orderService.getById(orderId);
    if (!order) throw new AppError('Commande introuvable', 404);

    if (user.role === 'serveur' && Number(order.serveur_id) !== Number(user.id)) {
      throw new AppError('Commande non autorisée', 403);
    }

    if (['payee', 'annulee'].includes(order.statut)) {
      throw new AppError('Impossible d’ajouter un article à cette commande', 400);
    }

    const itemId = Number(payload.item_id ?? payload.itemId);
    const quantity = Number(payload.quantite ?? payload.quantity ?? 1);
    const [itemRows] = await db.execute('SELECT prix FROM items WHERE id = ? LIMIT 1', [itemId]);

    if (!itemRows[0]) throw new AppError('Article introuvable', 404);

    await db.execute(
      'INSERT INTO order_items (order_id, item_id, quantite, prix_unitaire, remarque) VALUES (?, ?, ?, ?, ?)',
      [orderId, itemId, quantity, itemRows[0].prix, payload.remarque ?? payload.note ?? null]
    );

    await auditService.log(user.id, 'order_item_add', 'order_items', { order_id: orderId, item_id: itemId, quantite: quantity });
    return { order_id: orderId, item_id: itemId, quantite: quantity };
  },

  updateStatus: async (user, orderId, status) => {
    const order = await orderService.getById(orderId);
    if (!order) throw new AppError('Commande introuvable', 404);

    const roleChecks = {
      recue: ['cuisinier', 'admin'],
      en_preparation: ['cuisinier', 'admin'],
      pret: ['cuisinier', 'admin'],
      servie: ['serveur', 'admin', 'caissier'],
      payee: ['caissier', 'admin'],
    };

    if (roleChecks[status] && !roleChecks[status].includes(user.role)) {
      throw new AppError('Rôle non autorisé pour ce statut', 403);
    }

    const allowed = allowedTransitions[order.statut] || [];
    if (!allowed.includes(status)) {
      throw new AppError('Transition de statut invalide', 400);
    }

    const updates = { statut: status };
    if (status === 'recue') updates.recu_le = new Date();
    if (status === 'pret') updates.pret_le = new Date();
    if (status === 'servie') updates.servi_le = new Date();

    await db.execute(
      'UPDATE orders SET statut = ?, recu_le = COALESCE(recu_le, ?), pret_le = COALESCE(pret_le, ?), servi_le = COALESCE(servi_le, ?) WHERE id = ?',
      [status, status === 'recue' ? updates.recu_le : null, status === 'pret' ? updates.pret_le : null, status === 'servie' ? updates.servi_le : null, orderId]
    );

    await auditService.log(user.id, 'order_status_update', 'orders', { order_id: orderId, status });

    if (status === 'recue') {
      emitOrderReceived({ orderId, serveurId: order.serveur_id, status });
    }

    if (status === 'pret') {
      emitOrderReady({ orderId, serveurId: order.serveur_id, status });
    }

    if (status === 'servie') {
      emitOrderServed({ orderId, tableId: order.table_id, status });
    }

    return { ...order, ...updates };
  },

  cancel: async (user, orderId, payload) => {
    const order = await orderService.getById(orderId);
    if (!order) throw new AppError('Commande introuvable', 404);

    if (order.statut === 'envoyee' && user.role === 'serveur' && Number(order.serveur_id) === Number(user.id)) {
      if (!payload || !payload.motif) throw new AppError('Motif obligatoire', 400);

      await db.execute('UPDATE orders SET statut = ?, motif_annulation = ? WHERE id = ?', ['annulee', payload.motif, orderId]);
    await auditService.log(user.id, 'order_cancel', 'orders', { order_id: orderId, motif: payload.motif });
      return { ...order, statut: 'annulee', motif_annulation: payload.motif };
    }

    if (user.role === 'admin') {
      if (!payload || !payload.motif) throw new AppError('Motif obligatoire', 400);
      await db.execute('UPDATE orders SET statut = ?, motif_annulation = ? WHERE id = ?', ['annulee', payload.motif, orderId]);
      await auditService.log(user.id, 'order_cancel_admin', 'orders', { order_id: orderId, motif: payload.motif });
      return { ...order, statut: 'annulee', motif_annulation: payload.motif };
    }

    throw new AppError('Vous ne pouvez pas annuler cette commande', 403);
  },

  getById: async (id) => {
    const [rows] = await db.execute('SELECT * FROM orders WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },
};

module.exports = orderService;
