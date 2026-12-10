const express = require('express');
const cors = require('cors');
const path = require('path');
const env = require('./src/config/env');
const routes = require('./src/routes');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', env.clientUrl);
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
