const jwt = require('jsonwebtoken');
const env = require('../config/env');
const sockets = require('../sockets');
const presence = require('../presence');

const registerSockets = (io) => {
  sockets.init(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization;

    if (!token) {
      return next(new Error('Token manquant'));
    }

    const cleanToken = String(token).startsWith('Bearer ') ? String(token).split(' ')[1] : token;

    try {
      const decoded = jwt.verify(cleanToken, env.jwtSecret);
      socket.user = decoded;
      return next();
    } catch (error) {
      return next(new Error('Token invalide'));
    }
  });

  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    if (socket.user?.id) {
      presence.add(socket.user.id);
    }

    if (socket.user?.role === 'admin') {
      socket.join('admin');
    }

    if (socket.user?.role === 'cuisinier') {
      socket.join('cuisine');
    }

    if (socket.user?.role === 'caissier') {
      socket.join('caisse');
    }

    if (socket.user?.role === 'serveur') {
      socket.join(`serveur:${socket.user.id}`);
    }

    // Prévenir les admins après que le socket a rejoint ses salons
    // (pour que l'admin reçoive aussi son propre changement de présence).
    if (socket.user?.id) {
      io.to('admin').emit('presence:changed');
    }

    socket.on('disconnect', () => {
      console.log('Socket disconnected:', socket.id);
      if (socket.user?.id) {
        presence.remove(socket.user.id);
        io.to('admin').emit('presence:changed');
      }
    });
  });

  return io;
};

module.exports = registerSockets;
