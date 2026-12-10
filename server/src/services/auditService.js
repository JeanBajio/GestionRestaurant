const db = require('../config/db');

const auditService = {
  log: async (userId, action, target, detail = {}) => {
    await db.execute(
      'INSERT INTO audit_log (user_id, action, cible, detail, cree_le) VALUES (?, ?, ?, ?, NOW())',
      [userId, action, target, JSON.stringify(detail)]
    );
  },
};

module.exports = auditService;
