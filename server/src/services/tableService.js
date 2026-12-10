const db = require('../config/db');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const { emitMenuUpdated } = require('../sockets');

const tableService = {
  list: async () => {
    const [rows] = await db.execute('SELECT * FROM restaurant_tables ORDER BY numero ASC');
    return rows;
  },

  create: async (payload, actorId) => {
    const numero = Number(payload.numero);
    const capacite = Number(payload.capacite);

    if (!numero || !capacite) throw new AppError('Numéro et capacité requis', 400);

    const [result] = await db.execute('INSERT INTO restaurant_tables (numero, capacite, etat) VALUES (?, ?, ?)', [numero, capacite, payload.etat || 'libre']);

    await auditService.log(actorId, 'table_create', 'restaurant_tables', { id: result.insertId, numero, capacite });
    emitMenuUpdated();

    return { id: result.insertId, numero, capacite, etat: payload.etat || 'libre' };
  },

  update: async (id, payload, actorId) => {
    const [rows] = await db.execute('SELECT * FROM restaurant_tables WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Table introuvable', 404);

    const data = {};
    if (payload.numero !== undefined) data.numero = Number(payload.numero);
    if (payload.capacite !== undefined) data.capacite = Number(payload.capacite);
    if (payload.etat !== undefined) data.etat = payload.etat;

    if (!Object.keys(data).length) return rows[0];

    const keys = Object.keys(data);
    const values = keys.map((key) => data[key]);
    values.push(id);

    await db.execute(`UPDATE restaurant_tables SET ${keys.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`, values);
    await auditService.log(actorId, 'table_update', 'restaurant_tables', { id, changes: data });
    emitMenuUpdated();

    return { ...rows[0], ...data };
  },

  remove: async (id, actorId) => {
    const [rows] = await db.execute('SELECT * FROM restaurant_tables WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Table introuvable', 404);

    await db.execute('DELETE FROM restaurant_tables WHERE id = ?', [id]);
    await auditService.log(actorId, 'table_delete', 'restaurant_tables', { id, numero: rows[0].numero });
    emitMenuUpdated();
  },
};

module.exports = tableService;
