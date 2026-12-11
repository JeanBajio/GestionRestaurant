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
};

module.exports = env;
