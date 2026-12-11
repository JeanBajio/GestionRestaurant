const bcrypt = require('bcrypt');
const crypto = require('crypto');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const User = require('../models/user');
const auditService = require('./auditService');
const mailService = require('./mailService');

const CODE_PATTERN = /^\d{6}$/;
const ONE_HOUR_MS = 60 * 60 * 1000;

const generateCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

const normalizeEmail = (email) => String(email ?? '').trim().toLowerCase();

/**
 * Gestion des codes OTP envoyés par e-mail lors de l'inscription.
 *
 * Le code brut n'est jamais stocké : seule son empreinte bcrypt est conservée,
 * avec une expiration, un compteur de tentatives et un anti-spam (délai entre
 * deux envois + plafond horaire).
 */
const otpService = {
  normalizeEmail,

  issue: async (user, { reason = 'register' } = {}) => {
    if (!user?.email) {
      throw new AppError("Ce compte n'a pas d'adresse e-mail à vérifier", 400);
    }

    const now = new Date();
    const lastSent = user.otp_envoye_le ? new Date(user.otp_envoye_le) : null;
    const cooldownMs = env.otpResendSeconds * 1000;

    if (lastSent && now.getTime() - lastSent.getTime() < cooldownMs) {
      const remaining = Math.ceil((cooldownMs - (now.getTime() - lastSent.getTime())) / 1000);
      throw new AppError(`Patientez ${remaining} seconde${remaining > 1 ? 's' : ''} avant de demander un nouveau code`, 429);
    }

    // Le plafond horaire repart à zéro une heure après le dernier envoi.
    const sendsInWindow = lastSent && now.getTime() - lastSent.getTime() < ONE_HOUR_MS
      ? Number(user.otp_envois || 0)
      : 0;

    if (sendsInWindow >= env.otpMaxSendsPerHour) {
      throw new AppError('Trop de codes demandés. Réessayez dans une heure.', 429);
    }

    const code = generateCode();
    const otpHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(now.getTime() + env.otpTtlMinutes * 60 * 1000);

    await User.update(user.id, {
      otp_hash: otpHash,
      otp_expire_le: expiresAt,
      otp_envoye_le: now,
      otp_tentatives: 0,
      otp_envois: sendsInWindow + 1,
    });

    try {
      await mailService.sendVerificationCode({
        to: user.email,
        nom: user.nom,
        code,
        expiresMinutes: env.otpTtlMinutes,
      });
    } catch (error) {
      // L'e-mail n'est pas parti : on annule le code pour permettre un renvoi
      // immédiat, et on remonte une erreur explicite.
      await User.update(user.id, {
        otp_hash: null,
        otp_expire_le: null,
        otp_envoye_le: null,
      });
      await auditService.log(user.id, 'email_otp_send_failed', 'users', {
        login: user.login,
        email: user.email,
        reason,
      });
      throw new AppError(
        "L'envoi de l'e-mail a échoué. Vérifiez que Mailpit est démarré puis demandez un nouveau code.",
        502
      );
    }

    await auditService.log(user.id, 'email_otp_send', 'users', {
      login: user.login,
      email: user.email,
      reason,
    });

    return {
      expiresAt,
      expiresMinutes: env.otpTtlMinutes,
      resendAfterSeconds: env.otpResendSeconds,
    };
  },

  verify: async (user, code) => {
    const cleanCode = String(code ?? '').trim();

    if (!CODE_PATTERN.test(cleanCode)) {
      throw new AppError('Saisissez le code à 6 chiffres reçu par e-mail', 400);
    }

    if (Number(user.email_verifie) === 1) {
      return { verified: true, alreadyVerified: true };
    }

    if (!user.otp_hash || !user.otp_expire_le) {
      throw new AppError('Aucun code en cours. Demandez un nouveau code.', 400);
    }

    if (new Date(user.otp_expire_le).getTime() <= Date.now()) {
      await User.update(user.id, { otp_hash: null, otp_expire_le: null });
      throw new AppError('Ce code a expiré. Demandez un nouveau code.', 410);
    }

    const attempts = Number(user.otp_tentatives || 0);
    if (attempts >= env.otpMaxAttempts) {
      await User.update(user.id, { otp_hash: null, otp_expire_le: null });
      throw new AppError('Trop de tentatives. Demandez un nouveau code.', 429);
    }

    const valid = await bcrypt.compare(cleanCode, user.otp_hash);
    if (!valid) {
      const nextAttempts = attempts + 1;
      const exhausted = nextAttempts >= env.otpMaxAttempts;

      await User.update(user.id, {
        otp_tentatives: nextAttempts,
        ...(exhausted ? { otp_hash: null, otp_expire_le: null } : {}),
      });

      await auditService.log(user.id, 'email_otp_failed', 'users', {
        login: user.login,
        email: user.email,
        tentatives: nextAttempts,
      });

      if (exhausted) {
        throw new AppError('Trop de tentatives. Demandez un nouveau code.', 429);
      }
      throw new AppError('Code incorrect. Vérifiez le code reçu par e-mail.', 400);
    }

    await User.update(user.id, {
      email_verifie: 1,
      otp_hash: null,
      otp_expire_le: null,
      otp_envoye_le: null,
      otp_tentatives: 0,
      otp_envois: 0,
    });

    await auditService.log(user.id, 'email_verify', 'users', {
      login: user.login,
      email: user.email,
    });

    return { verified: true, alreadyVerified: false };
  },
};

module.exports = otpService;
