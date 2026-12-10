// Suivi des utilisateurs réellement connectés (sockets actifs).
// Un même utilisateur peut avoir plusieurs onglets : on compte les connexions.
const connections = new Map();

const presence = {
  add(userId) {
    const id = Number(userId);
    if (!id) return;
    connections.set(id, (connections.get(id) || 0) + 1);
  },

  remove(userId) {
    const id = Number(userId);
    if (!id) return;
    const count = (connections.get(id) || 0) - 1;
    if (count <= 0) connections.delete(id);
    else connections.set(id, count);
  },

  isOnline(userId) {
    return connections.has(Number(userId));
  },

  ids() {
    return [...connections.keys()];
  },
};

module.exports = presence;
