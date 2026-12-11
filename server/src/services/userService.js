const User = require('../models/user');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const sockets = require('../sockets');
const presence = require('../presence');
const bcrypt = require('bcrypt');

// Ne jamais renvoyer le hash du mot de passe au client.
const toSafeUser = (user) => ({
  id: user.id,
  nom: user.nom,
  login: user.login,
  email: user.email || null,
  role: user.role,
  role_demande: user.role_demande,
  statut_compte: user.statut_compte,
  cree_le: user.cree_le,
  en_ligne: presence.isOnline(user.id),
});

const userService = {
  list: async () => {
    const users = await User.findAll();
    return users.map(toSafeUser);
  },

  update: async (id, payload, actorId) => {
    const user = await User.findById(id);
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    // On mappe les noms de champs utilisés par le client vers les colonnes réelles.
    const data = {};
    if (payload.nom !== undefined) data.nom = payload.nom;
    if (payload.name !== undefined) data.nom = payload.name;
    if (payload.login !== undefined) data.login = payload.login;
    if (payload.role !== undefined) data.role = payload.role;
    if (payload.statut_compte !== undefined) data.statut_compte = payload.statut_compte;
    if (payload.status !== undefined) data.statut_compte = payload.status;
    if (payload.role_demande !== undefined) data.role_demande = payload.role_demande;

    if (!Object.keys(data).length) {
      throw new AppError('Aucune donnée à mettre à jour', 400);
    }

    const updated = await User.update(id, data);

    await auditService.log(actorId, 'user_update', 'users', {
      targetUserId: id,
      changes: data,
    });

    return toSafeUser(updated);
  },

  validate: async (id, role, actorId) => {
    const allowedRoles = ['admin', 'serveur', 'cuisinier', 'caissier'];
    if (!allowedRoles.includes(role)) {
      throw new AppError('Rôle invalide', 400);
    }

    const user = await User.findById(id);
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    if (user.email && Number(user.email_verifie) === 0) {
      throw new AppError(
        "Ce membre doit d'abord vérifier son adresse e-mail avant la validation de son compte",
        409
      );
    }

    // Plusieurs caissiers actifs sont autorisés (pas de limite).

    const updated = await User.update(id, {
      role,
      role_demande: null,
      statut_compte: 'actif',
      tentatives_echec: 0,
      bloque_jusqua: null,
    });

    await auditService.log(actorId, 'user_validate', 'users', {
      targetUserId: id,
      role,
      statut_compte: 'actif',
    });

    sockets.emitUserValidated({
      userId: id,
      role,
      login: user.login,
      nom: user.nom,
    });

    return toSafeUser(updated);
  },

  deactivate: async (id, actorId) => {
    const user = await User.findById(id);
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    const updated = await User.update(id, { statut_compte: 'inactif' });

    await auditService.log(actorId, 'user_deactivate', 'users', {
      targetUserId: id,
      statut_compte: 'inactif',
    });

    return toSafeUser(updated);
  },

  resetPassword: async (id, newPassword, actorId) => {
    if (!newPassword || String(newPassword).length < 8) {
      throw new AppError('Le nouveau mot de passe doit contenir au moins 8 caractères', 400);
    }

    const user = await User.findById(id);
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await User.update(id, {
      mot_de_passe_hash: passwordHash,
      tentatives_echec: 0,
      bloque_jusqua: null,
    });

    await auditService.log(actorId, 'user_password_reset', 'users', {
      targetUserId: Number(id),
      login: user.login,
    });

    return { message: 'Mot de passe réinitialisé' };
  },

  remove: async (id, actorId) => {
    const user = await User.findById(id);
    if (!user) throw new AppError('Utilisateur introuvable', 404);

    await User.remove(id);

    await auditService.log(actorId, 'user_delete', 'users', {
      targetUserId: id,
      login: user.login,
    });

    return { message: 'Utilisateur supprimé' };
  },
};

module.exports = userService;
