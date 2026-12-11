const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/user');

/**
 * Authentification + vérification de session.
 *
 * 1. Vérifie la signature et l'expiration du JWT.
 * 2. Recharge l'utilisateur depuis la base afin de vérifier que la session est
 *    toujours valide (compte existant, actif) et de rafraîchir son rôle : si un
 *    administrateur change un rôle ou désactive un compte, l'ancien token ne
 *    conserve pas des droits obsolètes.
 *
 * En environnement de test, les tokens sont signés sans base de données : seule
 * la signature est contrôlée pour que les tests restent isolés.
 */
const auth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant ou invalide' });
  }

  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }

  if (env.nodeEnv === 'test') {
    req.user = decoded;
    return next();
  }

  try {
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'Session expirée : utilisateur introuvable' });
    }

    if (user.statut_compte === 'inactif') {
      return res.status(403).json({ message: 'Compte désactivé' });
    }

    if (user.statut_compte === 'en_attente') {
      return res.status(403).json({ message: "Compte en attente de validation par l'administrateur" });
    }

    if (user.statut_compte !== 'actif') {
      return res.status(403).json({ message: 'Compte non actif' });
    }

    // Source de vérité : la base de données, jamais le contenu du token.
    req.user = {
      id: user.id,
      login: user.login,
      email: user.email || null,
      role: user.role,
      statut_compte: user.statut_compte,
    };

    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Session invalide' });
  }
};

module.exports = auth;
