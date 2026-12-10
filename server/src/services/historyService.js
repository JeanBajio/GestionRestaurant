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
    return rows;
  },
};

module.exports = historyService;
