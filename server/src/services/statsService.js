const db = require('../config/db');

const statsService = {
  getStats: async () => {
    const [countRows] = await db.execute('SELECT COUNT(*) AS total FROM orders');
    const [avgRows] = await db.execute(`
      SELECT
        AVG(TIMESTAMPDIFF(MINUTE, cree_le, recu_le)) AS transmission_minutes,
        AVG(TIMESTAMPDIFF(MINUTE, recu_le, pret_le)) AS preparation_minutes
      FROM orders
      WHERE recu_le IS NOT NULL
      AND pret_le IS NOT NULL
    `);

    return {
      total_orders: Number(countRows[0].total || 0),
      avg_transmission_minutes: Number(avgRows[0].transmission_minutes || 0),
      avg_preparation_minutes: Number(avgRows[0].preparation_minutes || 0),
    };
  },
};

module.exports = statsService;
