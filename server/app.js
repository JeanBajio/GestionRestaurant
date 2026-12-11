const express = require('express');
const cors = require('cors');
const path = require('path');
const env = require('./src/config/env');
const routes = require('./src/routes');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

// En développement, Vite peut être ouvert via localhost ou 127.0.0.1.
const allowedDevOrigins = new Set([
  env.clientUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);
const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (origin === env.clientUrl) return true;
  return env.nodeEnv === 'development' && allowedDevOrigins.has(origin);
};

app.use(cors({
  origin(origin, callback) {
    return callback(null, isAllowedOrigin(origin));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (req.headers.origin && isAllowedOrigin(req.headers.origin)) {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  next();
}, (req, res, next) => {
  const filePath = path.join(__dirname, 'uploads', req.path);
  const normalizedPath = path.normalize(filePath);
  const uploadRoot = path.normalize(path.join(__dirname, 'uploads'));

  if (!normalizedPath.startsWith(uploadRoot)) {
    return res.status(403).sendFile(path.join(__dirname, 'uploads', '404.txt'));
  }

  next();
}, express.static(path.join(__dirname, 'uploads'), {
  fallthrough: true,
  index: false,
  maxAge: '1d',
  extensions: ['jpg', 'jpeg', 'png', 'webp', 'svg', 'gif'],
}));

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(errorHandler);

module.exports = app;
