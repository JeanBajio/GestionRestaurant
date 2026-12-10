let ioInstance = null;

const sockets = {
  init: (io) => {
    ioInstance = io;
    io.on('connection', (socket) => {
      socket.on('ping', () => {
        socket.emit('pong');
      });
    });
  },

  emitMenuUpdated: () => {
    if (ioInstance) {
      ioInstance.emit('menu:updated');
    }
  },

  emitItemSoldOut: (payload) => {
    if (ioInstance) {
      ioInstance.to('admin').emit('item:soldout', payload);
    }
  },

  emitOrderNew: (payload) => {
    if (ioInstance) {
      ioInstance.to('cuisine').emit('order:new', payload);
    }
  },

  emitOrderReceived: (payload) => {
    if (ioInstance) {
      ioInstance.to(`serveur:${payload.serveurId}`).emit('order:received', payload);
    }
  },

  emitOrderReady: (payload) => {
    if (ioInstance) {
      ioInstance.to(`serveur:${payload.serveurId}`).emit('order:ready', payload);
    }
  },

  emitOrderServed: (payload) => {
    if (ioInstance) {
      ioInstance.to('caisse').emit('order:served', payload);
    }
  },

  emitUserRegistered: (payload) => {
    if (ioInstance) {
      ioInstance.to('admin').emit('user:registered', payload);
    }
  },

  emitUserValidated: (payload) => {
    if (ioInstance) {
      ioInstance.to('admin').emit('user:validated', payload);
    }
  },
};

module.exports = sockets;
