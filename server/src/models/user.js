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

  static async findByEmail(email) {
    if (!email) return null;
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [String(email).toLowerCase()]);
    return rows[0] || null;
  }

  static async findByGoogleId(googleId) {
    if (!googleId) return null;
    const [rows] = await db.execute('SELECT * FROM users WHERE google_id = ? LIMIT 1', [googleId]);
    return rows[0] || null;
  }

  static async findAll() {
    const [rows] = await db.execute('SELECT * FROM users ORDER BY cree_le DESC');
    return rows;
  }

  static async create(data) {
    const { nom, login, email, mot_de_passe_hash, role_demande } = data;
    const [result] = await db.execute(
      'INSERT INTO users (nom, login, email, mot_de_passe_hash, role, role_demande, statut_compte, tentatives_echec, bloque_jusqua) VALUES (?, ?, ?, ?, NULL, ?, "en_attente", 0, NULL)',
      [nom, login, email || null, mot_de_passe_hash, role_demande || null]
    );

    return {
      id: result.insertId,
      nom,
      login,
      email: email || null,
      mot_de_passe_hash,
      role: null,
      role_demande: role_demande || null,
      statut_compte: 'en_attente',
    };
  }

  // Compte créé via Google : aucun mot de passe local, il reste en attente
  // de validation par un administrateur comme une inscription classique.
  static async createGoogle({ nom, login, email, googleId, avatarUrl, roleDemande }) {
    const [result] = await db.execute(
      `INSERT INTO users
        (nom, login, email, google_id, avatar_url, mot_de_passe_hash, role, role_demande, statut_compte, email_verifie, tentatives_echec, bloque_jusqua)
       VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, 'en_attente', 1, 0, NULL)`,
      [nom, login, email, googleId, avatarUrl || null, roleDemande || null]
    );

    return this.findById(result.insertId);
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

  /** Nombre d'administrateurs actifs restants si ce compte est supprimé. */
  static async countOtherActiveAdmins(excludeId) {
    const [rows] = await db.execute(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND statut_compte = 'actif' AND id <> ?",
      [excludeId]
    );
    return Number(rows[0]?.total || 0);
  }
}

module.exports = User;
