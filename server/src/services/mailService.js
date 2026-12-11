const nodemailer = require('nodemailer');
const env = require('../config/env');

/**
 * Envoi d'e-mails transactionnels.
 *
 * En développement, l'application utilise Mailpit (SMTP localhost:1025,
 * interface web sur http://localhost:8025). Aucun e-mail ne sort réellement :
 * tous les messages sont consultables dans la boîte Mailpit.
 */
let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: env.smtpUser
        ? { user: env.smtpUser, pass: env.smtpPass }
        : undefined,
      // Mailpit n'utilise pas TLS : on évite une négociation inutile.
      ignoreTLS: env.nodeEnv === 'development',
    });
  }
  return transporter;
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));

const buildVerificationEmail = ({ nom, code, expiresMinutes }) => {
  const safeName = escapeHtml(nom || 'membre de l’équipe');
  const safeCode = escapeHtml(code);

  const text = [
    `Bonjour ${nom || 'membre de l’équipe'},`,
    '',
    `Votre code de vérification Vary&Co est : ${code}`,
    '',
    `Ce code est valable ${expiresMinutes} minutes. Ne le partagez avec personne.`,
    '',
    'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.',
    '',
    'L’équipe Vary&Co',
  ].join('\n');

  const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Code de vérification Vary&amp;Co</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f3ef;font-family:Arial,Helvetica,sans-serif;color:#3f3b35;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f3ef;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #ece7e1;">
            <tr>
              <td style="background:#9c5038;padding:22px 28px;">
                <span style="font-family:Georgia,serif;font-size:22px;font-weight:bold;color:#ffffff;">Vary&amp;Co</span>
                <span style="float:right;font-size:11px;letter-spacing:1.5px;color:#f2d9cf;padding-top:8px;">GESTION RESTAURANT</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 28px 8px;">
                <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;color:#b08b77;font-weight:bold;">VÉRIFICATION DE L’ADRESSE E-MAIL</p>
                <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px;color:#3f3b35;">Bonjour ${safeName},</h1>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#6f6a63;">
                  Pour confirmer que cette adresse e-mail vous appartient, saisissez le code suivant dans l’application :
                </p>
                <div style="margin:0 0 20px;padding:18px;border-radius:12px;background:#fcf7f4;border:1px dashed #e6cdc1;text-align:center;">
                  <span style="display:inline-block;font-family:'Courier New',monospace;font-size:34px;letter-spacing:10px;font-weight:bold;color:#9c5038;padding-left:10px;">${safeCode}</span>
                </div>
                <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#6f6a63;">
                  Ce code est valable <strong>${expiresMinutes} minutes</strong>. Ne le partagez avec personne.
                </p>
                <p style="margin:0 0 24px;font-size:12px;line-height:1.6;color:#948f88;">
                  Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px 26px;border-top:1px solid #f0ece7;">
                <p style="margin:0;font-size:11px;color:#a29d95;">L’équipe Vary&amp;Co · Mahaleo, miaraka.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { text, html };
};

const mailService = {
  sendVerificationCode: async ({ to, nom, code, expiresMinutes }) => {
    if (!to) {
      throw new Error('Adresse e-mail destinataire manquante');
    }

    const { text, html } = buildVerificationEmail({ nom, code, expiresMinutes });

    return getTransporter().sendMail({
      from: env.smtpFrom,
      to,
      subject: `Votre code de vérification Vary&Co : ${code}`,
      text,
      html,
    });
  },

  /** Utilisé au démarrage pour signaler un SMTP injoignable sans bloquer l'API. */
  isReachable: async () => {
    try {
      await getTransporter().verify();
      return true;
    } catch (error) {
      return false;
    }
  },
};

module.exports = mailService;
