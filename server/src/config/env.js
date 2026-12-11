require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  dbHost: process.env.DB_HOST || '127.0.0.1',
  dbPort: Number(process.env.DB_PORT) || 3306,
  dbName: process.env.DB_NAME || 'restaurant_db',
  dbUser: process.env.DB_USER || 'root',
  dbPassword: process.env.DB_PASSWORD || '',
  jwtSecret: process.env.JWT_SECRET || 'restaurant-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadPath: process.env.UPLOAD_PATH || 'uploads',
  // Identifiant OAuth 2.0 (type « application Web ») créé dans Google Cloud Console.
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  // SMTP local (Mailpit en développement) pour les codes de vérification.
  smtpHost: process.env.SMTP_HOST || '127.0.0.1',
  smtpPort: Number(process.env.SMTP_PORT) || 1025,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'Vary&Co <no-reply@varyco.mg>',
  otpTtlMinutes: Number(process.env.OTP_TTL_MINUTES) || 10,
  otpResendSeconds: Number(process.env.OTP_RESEND_SECONDS) || 60,
  otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS) || 5,
  otpMaxSendsPerHour: Number(process.env.OTP_MAX_SENDS_PER_HOUR) || 5,
};

module.exports = env;
