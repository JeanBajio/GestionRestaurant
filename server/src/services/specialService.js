const db = require('../config/db');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const { emitMenuUpdated } = require('../sockets');

const specialService = {
  listByDate: async (date) => {
    const target = date || new Date().toISOString().slice(0, 10);
    const [rows] = await db.execute('SELECT * FROM plats_du_jour WHERE date_jour = ? ORDER BY ordre ASC, id ASC', [target]);
    return rows;
  },

  replaceForDate: async (date, list, actorId) => {
    const target = date || new Date().toISOString().slice(0, 10);

    await db.execute('DELETE FROM plats_du_jour WHERE date_jour = ?', [target]);

    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      await db.execute('INSERT INTO plats_du_jour (article_id, date_jour, ordre) VALUES (?, ?, ?)', [Number(item.article_id), target, Number(i + 1)]);
    }

    await auditService.log(actorId, 'specials_replace', 'plats_du_jour', { date: target, count: list.length });
    emitMenuUpdated();

    return this.listByDate(target);
  },

  remove: async (id, actorId) => {
    const [rows] = await db.execute('SELECT * FROM plats_du_jour WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Plat du jour introuvable', 404);

    await db.execute('DELETE FROM plats_du_jour WHERE id = ?', [id]);
    await auditService.log(actorId, 'special_delete', 'plats_du_jour', { id, date_jour: rows[0].date_jour });
    emitMenuUpdated();
  },
};

module.exports = specialService;
