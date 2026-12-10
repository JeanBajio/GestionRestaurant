const db = require('../config/db');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const { emitMenuUpdated } = require('../sockets');

const categoryService = {
  list: async () => {
    const [rows] = await db.execute('SELECT * FROM categories ORDER BY ordre ASC, id ASC');
    return rows;
  },

  create: async (payload, actorId) => {
    const nom = String(payload.nom || '').trim();
    if (!nom) throw new AppError('Nom requis', 400);

    const [result] = await db.execute('INSERT INTO categories (nom, ordre) VALUES (?, ?)', [nom, Number(payload.ordre || 0)]);
    await auditService.log(actorId, 'category_create', 'categories', { id: result.insertId, nom });
    emitMenuUpdated();

    return { id: result.insertId, nom, ordre: Number(payload.ordre || 0) };
  },

  update: async (id, payload, actorId) => {
    const [rows] = await db.execute('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Catégorie introuvable', 404);

    const nom = payload.nom !== undefined ? String(payload.nom).trim() : rows[0].nom;
    const ordre = payload.ordre !== undefined ? Number(payload.ordre) : rows[0].ordre;

    await db.execute('UPDATE categories SET nom = ?, ordre = ? WHERE id = ?', [nom, ordre, id]);
    await auditService.log(actorId, 'category_update', 'categories', { id, nom, ordre });
    emitMenuUpdated();

    return { id: Number(id), nom, ordre };
  },

  remove: async (id, actorId) => {
    const [rows] = await db.execute('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Catégorie introuvable', 404);

    await db.execute('DELETE FROM categories WHERE id = ?', [id]);
    await auditService.log(actorId, 'category_delete', 'categories', { id, nom: rows[0].nom });
    emitMenuUpdated();
  },
};

module.exports = categoryService;
