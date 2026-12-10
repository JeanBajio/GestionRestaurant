const db = require('../config/db');

class User {
  static async findByLogin(login) {
    const [rows] = await db.execute('SELECT * FROM users WHERE login = ? LIMIT 1', [login]);
    return rows[0] || null;
  }

  static async findById(id) {
    const [rows] = await db.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  }

  static async findAll() {
    const [rows] = await db.execute('SELECT * FROM users ORDER BY cree_le DESC');
    return rows;
  }

  static async create(data) {
    const { nom, login, mot_de_passe_hash, role_demande } = data;
    const [result] = await db.execute(
      'INSERT INTO users (nom, login, mot_de_passe_hash, role, role_demande, statut_compte, tentatives_echec, bloque_jusqua) VALUES (?, ?, ?, NULL, ?, "en_attente", 0, NULL)',
      [nom, login, mot_de_passe_hash, role_demande || null]
    );

    return {
      id: result.insertId,
      nom,
      login,
      mot_de_passe_hash,
      role: null,
      role_demande: role_demande || null,
      statut_compte: 'en_attente',
    };
  }

  static async update(id, data) {
    const fields = [];
    const values = [];

    Object.entries(data).forEach(([key, value]) => {
      fields.push(`${key} = ?`);
      values.push(value);
    });

    if (!fields.length) return null;

    values.push(id);
    await db.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  static async remove(id) {
    await db.execute('DELETE FROM users WHERE id = ?', [id]);
  }
}

module.exports = User;
