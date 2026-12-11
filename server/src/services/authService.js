const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const sockets = require('../sockets');
const googleAuthService = require('./googleAuthService');
const otpService = require('./otpService');

const allowedRequestedRoles = ['serveur', 'cuisinier', 'caissier'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Construit un identifiant lisible et unique à partir de l'adresse e-mail Google.
const buildLoginFromEmail = async (email) => {
  const base = String(email.split('@')[0] || 'utilisateur')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '') || 'utilisateur';

  let candidate = base;
  let suffix = 1;
  while (await User.findByLogin(candidate)) {
    suffix += 1;
    candidate = `${base}${suffix}`;
  }
  return candidate;
};

// Ouvre une session identique quel que soit le mode de connexion (mot de passe ou Google).
const createSession = async (user, provider = 'password') => {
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
    provider,
  });

  return {
    token,
    user: {
      id: user.id,
      nom: user.nom,
      login: user.login,
      role: user.role,
      statut_compte: user.statut_compte,
      email: user.email || null,
      cree_le: user.cree_le || null,
    },
  };
};

const authService = {
  register: async ({ nom, email, login, mot_de_passe, role_demande }) => {
    if (!nom || !email || !mot_de_passe || !role_demande) {
      throw new AppError('Nom, adresse e-mail, mot de passe et poste sont requis', 400);
    }

    if (!allowedRequestedRoles.includes(role_demande)) {
      throw new AppError('Le poste demandé est invalide', 400);
    }

    const cleanNom = String(nom).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanNom) {
      throw new AppError('Le nom est requis', 400);
    }

    if (!emailPattern.test(cleanEmail)) {
      throw new AppError('Adresse e-mail invalide', 400);
    }

    if (String(mot_de_passe).length < 8) {
      throw new AppError('Le mot de passe doit contenir au moins 8 caractères', 400);
    }

    const existingEmail = await User.findByEmail(cleanEmail);
    if (existingEmail) {
      throw new AppError('Cette adresse e-mail est déjà utilisée', 409);
    }

    // L'identifiant interne est généré depuis l'e-mail (comme pour Google)
    // sauf si un login explicite est encore fourni par un ancien client.
    let cleanLogin;
    if (login && String(login).trim()) {
      cleanLogin = String(login).trim();
      const existingLogin = await User.findByLogin(cleanLogin);
      if (existingLogin) {
        throw new AppError('Ce login est déjà utilisé', 409);
      }
    } else {
      cleanLogin = await buildLoginFromEmail(cleanEmail);
    }

    const passwordHash = await bcrypt.hash(mot_de_passe, 10);
    const user = await User.create({
      nom: cleanNom,
      login: cleanLogin,
      email: cleanEmail,
      mot_de_passe_hash: passwordHash,
      role_demande: role_demande,
    });

    await auditService.log(null, 'register', 'users', {
      userId: user.id,
      login: user.login,
      email: user.email,
      role_demande: user.role_demande,
      statut_compte: user.statut_compte,
    });

    sockets.emitUserRegistered({
      userId: user.id,
      login: user.login,
      email: user.email,
      nom: user.nom,
      role_demande: user.role_demande,
    });

    // Le compte reste inutilisable tant que le code reçu par e-mail n'a pas
    // été saisi. Si l'envoi échoue (SMTP arrêté), le compte existe toutefois et
    // le client peut proposer un renvoi depuis l'écran de vérification.
    let emailVerificationSent = true;
    try {
      await otpService.issue(user, { reason: 'register' });
    } catch (error) {
      emailVerificationSent = false;
    }

    return { ...user, email_verification_sent: emailVerificationSent };
  },

  verifyEmail: async ({ email, code }) => {
    const cleanEmail = otpService.normalizeEmail(email);
    if (!cleanEmail) {
      throw new AppError('Adresse e-mail requise', 400);
    }

    const user = await User.findByEmail(cleanEmail);
    if (!user) {
      // Message volontairement générique : on ne confirme pas l'existence d'un
      // compte à partir d'un code saisi au hasard.
      throw new AppError('Code invalide ou expiré', 400);
    }

    const result = await otpService.verify(user, code);

    return {
      message: result.alreadyVerified
        ? 'Cette adresse e-mail est déjà vérifiée'
        : 'Adresse e-mail vérifiée',
      verified: true,
      statut_compte: user.statut_compte,
    };
  },

  resendEmailCode: async ({ email }) => {
    const cleanEmail = otpService.normalizeEmail(email);
    if (!cleanEmail) {
      throw new AppError('Adresse e-mail requise', 400);
    }

    const user = await User.findByEmail(cleanEmail);
    if (!user) {
      throw new AppError("Aucun compte n'est associé à cette adresse e-mail", 404);
    }

    if (Number(user.email_verifie) === 1) {
      throw new AppError('Cette adresse e-mail est déjà vérifiée', 409);
    }

    const info = await otpService.issue(user, { reason: 'resend' });

    return {
      message: 'Un nouveau code vous a été envoyé',
      ...info,
    };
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
      email: user.email || null,
      cree_le: user.cree_le || null,
    };
  },

  /** Suppression du compte par son propriétaire, depuis son profil. */
  deleteAccount: async (userId) => {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('Utilisateur introuvable', 404);
    }

    // Ne jamais laisser l'établissement sans administrateur actif.
    if (user.role === 'admin') {
      const remainingAdmins = await User.countOtherActiveAdmins(userId);
      if (remainingAdmins === 0) {
        throw new AppError('Impossible de supprimer le dernier compte administrateur actif', 409);
      }
    }

    // Journalisé avant la suppression : la clé étrangère passe ensuite à NULL,
    // mais l'entrée d'audit conserve le détail de l'opération.
    await auditService.log(user.id, 'user_delete_self', 'users', {
      login: user.login,
      email: user.email || null,
    });

    await User.remove(userId);

    return { message: 'Compte supprimé' };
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

    if (!user.mot_de_passe_hash) {
      throw new AppError('Ce compte utilise la connexion Google et ne possède pas encore de mot de passe', 400);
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

  login: async ({ email, login, mot_de_passe }) => {
    const identifier = String(email ?? login ?? '').trim();

    if (!identifier || !mot_de_passe) {
      throw new AppError('Adresse e-mail et mot de passe requis', 400);
    }

    // La connexion se fait par e-mail. L'identifiant reste accepté pour
    // les anciens comptes qui n'auraient pas encore d'adresse e-mail.
    const user = identifier.includes('@')
      ? await User.findByEmail(identifier.toLowerCase())
      : await User.findByLogin(identifier);
    if (!user) {
      throw new AppError('Identifiants invalides', 401);
    }

    const now = new Date();
    const blockedUntil = user.bloque_jusqua ? new Date(user.bloque_jusqua) : null;
    if (blockedUntil && blockedUntil > now) {
      throw new AppError('Compte temporairement bloqué pendant 15 minutes', 423);
    }

    // L'adresse doit avoir été confirmée par le code OTP avant toute connexion.
    if (user.email && Number(user.email_verifie) !== 1) {
      throw new AppError(
        "Votre adresse e-mail n'est pas encore vérifiée. Saisissez le code reçu par e-mail.",
        403
      );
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

    // Le blocage est terminé : on repart de zéro. Sans cette remise à zéro,
    // un seul nouvel échec rebloquerait immédiatement le compte pour 15 minutes.
    let failedAttemptsBase = Number(user.tentatives_echec || 0);
    if (blockedUntil && blockedUntil <= now) {
      failedAttemptsBase = 0;
      await User.update(user.id, { tentatives_echec: 0, bloque_jusqua: null });
    }

    if (!user.mot_de_passe_hash) {
      throw new AppError('Ce compte a été créé avec Google. Utilisez « Continuer avec Google ».', 401);
    }

    const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe_hash);
    if (!valid) {
      const failedAttempts = failedAttemptsBase + 1;
      const nextBlockUntil = failedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await User.update(user.id, {
        tentatives_echec: failedAttempts,
        bloque_jusqua: nextBlockUntil,
      });

      if (failedAttempts >= 5) {
        await auditService.log(user.id, 'login_failed_block', 'users', {
          login: user.login,
          tentatives_echec: failedAttempts,
          bloque_jusqua: nextBlockUntil,
        });
        throw new AppError('Compte bloqué pendant 15 minutes après 5 échecs', 423);
      }

      await auditService.log(user.id, 'login_failed', 'users', {
        login: user.login,
        tentatives_echec: failedAttempts,
      });
      throw new AppError('Identifiants invalides', 401);
    }

    return createSession(user, 'password');
  },

  googleLogin: async ({ credential }) => {
    const profile = await googleAuthService.verifyCredential(credential);

    let user = await User.findByGoogleId(profile.googleId);

    // Compte existant avec la même adresse e-mail : on associe Google une seule fois.
    if (!user) {
      const byEmail = await User.findByEmail(profile.email);
      if (byEmail) {
        if (byEmail.google_id && byEmail.google_id !== profile.googleId) {
          throw new AppError('Cette adresse e-mail est déjà associée à un autre compte Google', 409);
        }
        user = await User.update(byEmail.id, {
          google_id: profile.googleId,
          email: profile.email,
          avatar_url: profile.avatarUrl || byEmail.avatar_url || null,
        });
      }
    }

    if (!user) {
      throw new AppError("Aucun compte n'est associé à cette adresse Google. Créez d'abord un compte.", 404);
    }

    if (user.statut_compte === 'en_attente') {
      throw new AppError("Votre compte est en attente de validation par l'administrateur", 403);
    }

    if (user.statut_compte === 'inactif') {
      throw new AppError('Compte désactivé', 403);
    }

    if (user.statut_compte !== 'actif') {
      throw new AppError('Compte non actif', 403);
    }

    await auditService.log(user.id, 'login_google', 'users', {
      login: user.login,
      success: true,
    });

    return createSession(user, 'google');
  },

  googleRegister: async ({ credential, role_demande }) => {
    if (!allowedRequestedRoles.includes(role_demande)) {
      throw new AppError('Le poste demandé est invalide', 400);
    }

    const profile = await googleAuthService.verifyCredential(credential);

    const existingGoogle = await User.findByGoogleId(profile.googleId);
    const existingEmail = await User.findByEmail(profile.email);
    if (existingGoogle || existingEmail) {
      const pending = (existingGoogle || existingEmail).statut_compte === 'en_attente';
      throw new AppError(
        pending
          ? 'Un compte existe déjà avec cette adresse Google et attend la validation de l’administrateur'
          : 'Un compte existe déjà avec cette adresse Google. Connectez-vous.',
        409
      );
    }

    const login = await buildLoginFromEmail(profile.email);
    const user = await User.createGoogle({
      nom: profile.nom,
      login,
      email: profile.email,
      googleId: profile.googleId,
      avatarUrl: profile.avatarUrl,
      roleDemande: role_demande,
    });

    await auditService.log(null, 'register_google', 'users', {
      userId: user.id,
      login: user.login,
      email: user.email,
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
};

module.exports = authService;
