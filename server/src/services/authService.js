const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const sockets = require('../sockets');

const allowedRequestedRoles = ['serveur', 'cuisinier', 'caissier'];

const authService = {
  register: async ({ nom, login, mot_de_passe, role_demande }) => {
    if (!nom || !login || !mot_de_passe || !role_demande) {
      throw new AppError('Nom, login, mot de passe et poste sont requis', 400);
    }

    if (String(login).trim().length < 1) {
      throw new AppError('Le login est requis', 400);
    }

    if (!allowedRequestedRoles.includes(role_demande)) {
      throw new AppError('Le poste demandé est invalide', 400);
    }

    const cleanNom = nom.trim();
    const cleanLogin = login.trim();
    if (!cleanNom || !cleanLogin) {
      throw new AppError('Nom et login sont requis', 400);
    }

    if (mot_de_passe.length < 8) {
      throw new AppError('Le mot de passe doit contenir au moins 8 caractères', 400);
    }

    const existingUser = await User.findByLogin(cleanLogin);
    if (existingUser) {
      throw new AppError('Ce login est déjà utilisé', 409);
    }

    const passwordHash = await bcrypt.hash(mot_de_passe, 10);
    const user = await User.create({
      nom: cleanNom,
      login: cleanLogin,
      mot_de_passe_hash: passwordHash,
      role_demande: role_demande,
    });

    await auditService.log(null, 'register', 'users', {
      userId: user.id,
      login: user.login,
      role_demande: user.role_demande,
      statut_compte: user.statut_compte,
    });

    sockets.emitUserRegistered({
      userId: user.id,
      login: user.login,
      nom: user.nom,
      role_demande: user.role_demande,
    });

    return user;
  },

  getCurrentUser: async (userId) => {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('Utilisateur introuvable', 401);
    }

    if (user.statut_compte === 'en_attente') {
      throw new AppError('Votre compte est en attente de validation par l\'administrateur', 401);
    }

    if (user.statut_compte === 'inactif') {
      throw new AppError('Compte désactivé', 401);
    }

    return {
      id: user.id,
      nom: user.nom,
      login: user.login,
      role: user.role,
      statut_compte: user.statut_compte,
    };
  },

  changePassword: async ({ userId, ancien_mot_de_passe, nouveau_mot_de_passe, oldPassword, newPassword }) => {
    const previousPassword = ancien_mot_de_passe ?? oldPassword;
    const nextPassword = nouveau_mot_de_passe ?? newPassword;

    if (!previousPassword || !nextPassword) {
      throw new AppError('L’ancien et le nouveau mot de passe sont requis', 400);
    }

    if (String(nextPassword).length < 8) {
      throw new AppError('Le nouveau mot de passe doit contenir au moins 8 caractères', 400);
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('Utilisateur introuvable', 404);
    }

    const valid = await bcrypt.compare(previousPassword, user.mot_de_passe_hash);
    if (!valid) {
      throw new AppError('L’ancien mot de passe est incorrect', 401);
    }

    const passwordHash = await bcrypt.hash(nextPassword, 10);
    await User.update(userId, {
      mot_de_passe_hash: passwordHash,
      tentatives_echec: 0,
      bloque_jusqua: null,
    });

    await auditService.log(userId, 'password_change', 'users', {
      login: user.login,
      changed: true,
    });

    return { message: 'Mot de passe mis à jour avec succès' };
  },

  login: async ({ login, mot_de_passe }) => {
    if (!login || !mot_de_passe) {
      throw new AppError('Login et mot de passe requis', 400);
    }

    const user = await User.findByLogin(login.trim());
    if (!user) {
      throw new AppError('Identifiants invalides', 401);
    }

    const now = new Date();
    if (user.bloque_jusqua && new Date(user.bloque_jusqua) > now) {
      throw new AppError('Compte temporairement bloqué pendant 15 minutes', 423);
    }

    if (user.statut_compte === 'en_attente') {
      throw new AppError('Votre compte est en attente de validation par l\'administrateur', 403);
    }

    if (user.statut_compte === 'inactif') {
      throw new AppError('Compte désactivé', 403);
    }

    if (user.statut_compte !== 'actif') {
      throw new AppError('Compte non actif', 403);
    }

    const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe_hash);
    if (!valid) {
      const failedAttempts = Number(user.tentatives_echec || 0) + 1;
      const blockedUntil = failedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await User.update(user.id, {
        tentatives_echec: failedAttempts,
        bloque_jusqua: blockedUntil,
      });

      if (failedAttempts >= 5) {
        await auditService.log(user.id, 'login_failed_block', 'users', {
          login: user.login,
          tentatives_echec: failedAttempts,
          bloque_jusqua: blockedUntil,
        });
        throw new AppError('Compte bloqué pendant 15 minutes après 5 échecs', 423);
      }

      await auditService.log(user.id, 'login_failed', 'users', {
        login: user.login,
        tentatives_echec: failedAttempts,
      });
      throw new AppError('Identifiants invalides', 401);
    }

    await User.update(user.id, {
      tentatives_echec: 0,
      bloque_jusqua: null,
    });

    const token = jwt.sign(
      {
        id: user.id,
        login: user.login,
        role: user.role,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    await auditService.log(user.id, 'login', 'users', {
      login: user.login,
      success: true,
    });

    const safeUser = {
      id: user.id,
      nom: user.nom,
      login: user.login,
      role: user.role,
      statut_compte: user.statut_compte,
    };

    return { token, user: safeUser };
  },
};

module.exports = authService;
