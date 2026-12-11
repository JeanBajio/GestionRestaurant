const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const AppError = require('../utils/AppError');

// Le jeton d'identité (ID token) est vérifié côté serveur : sa signature,
// son émetteur et son audience sont contrôlés par Google avant d'accorder un accès.
const googleClient = new OAuth2Client();

const googleAuthService = {
  verifyCredential: async (credential) => {
    if (!env.googleClientId) {
      throw new AppError("La connexion Google n'est pas configurée sur le serveur (GOOGLE_CLIENT_ID manquant)", 503);
    }

    if (!credential || typeof credential !== 'string') {
      throw new AppError('Jeton Google manquant', 400);
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: env.googleClientId,
      });
      payload = ticket.getPayload();
    } catch (error) {
      throw new AppError('Connexion Google invalide ou expirée. Réessayez.', 401);
    }

    if (!payload || !payload.sub || !payload.email) {
      throw new AppError('Le profil Google ne contient pas d’adresse e-mail', 401);
    }

    if (payload.email_verified === false) {
      throw new AppError("L'adresse e-mail Google n'est pas vérifiée", 401);
    }

    return {
      googleId: payload.sub,
      email: String(payload.email).toLowerCase(),
      nom: String(payload.name || payload.email.split('@')[0]).trim(),
      avatarUrl: payload.picture || null,
    };
  },
};

module.exports = googleAuthService;
