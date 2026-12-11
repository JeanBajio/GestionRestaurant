const bcrypt = require('bcrypt');
const authService = require('../src/services/authService');
const userService = require('../src/services/userService');
const User = require('../src/models/user');
const auditService = require('../src/services/auditService');
const sockets = require('../src/sockets');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const db = require('../src/config/db');
const paymentService = require('../src/services/paymentService');
const orderService = require('../src/services/orderService');
const revenueService = require('../src/services/revenueService');
const env = require('../src/config/env');

jest.mock('../src/config/db', () => ({
  execute: jest.fn(),
  getConnection: jest.fn(),
}));

jest.mock('../src/models/user', () => ({
  findByLogin: jest.fn(),
  findByEmail: jest.fn(),
  findById: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

jest.mock('../src/services/auditService', () => ({
  log: jest.fn(),
}));

jest.mock('../src/sockets', () => ({
  init: jest.fn(),
  emitMenuUpdated: jest.fn(),
  emitItemSoldOut: jest.fn(),
  emitOrderNew: jest.fn(),
  emitOrderReceived: jest.fn(),
  emitOrderReady: jest.fn(),
  emitOrderServed: jest.fn(),
  emitUserRegistered: jest.fn(),
  emitUserValidated: jest.fn(),
}));

describe('Restaurant API business logic', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('inscription valide avec poste demandé', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.findByLogin.mockResolvedValue(null);
    User.create.mockResolvedValue({ id: 42, nom: 'Alice', login: 'alice', email: 'alice@example.com', role: null, role_demande: 'serveur', statut_compte: 'en_attente' });

    const result = await authService.register({ nom: 'Alice', email: 'alice@example.com', login: 'alice', mot_de_passe: 'motdepasse', role_demande: 'serveur' });

    expect(result.role_demande).toBe('serveur');
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ role_demande: 'serveur', email: 'alice@example.com' }));
    expect(auditService.log).toHaveBeenCalled();
    expect(sockets.emitUserRegistered).toHaveBeenCalledWith(expect.objectContaining({ userId: 42 }));
  });

  it('refuse un rôle admin demandé à l\'inscription', async () => {
    await expect(authService.register({ nom: 'Alice', email: 'alice@example.com', login: 'alice', mot_de_passe: 'motdepasse', role_demande: 'admin' })).rejects.toMatchObject({ statusCode: 400 });
  });

  it('refuse une adresse e-mail déjà utilisée', async () => {
    User.findByEmail.mockResolvedValue({ id: 2, email: 'alice@example.com' });

    await expect(authService.register({ nom: 'Alice', email: 'alice@example.com', mot_de_passe: 'motdepasse', role_demande: 'serveur' })).rejects.toMatchObject({ statusCode: 409, message: 'Cette adresse e-mail est déjà utilisée' });
  });

  it('refuse un login déjà utilisé', async () => {
    User.findByEmail.mockResolvedValue(null);
    User.findByLogin.mockResolvedValue({ id: 2, login: 'alice' });

    await expect(authService.register({ nom: 'Alice', email: 'alice@example.com', login: 'alice', mot_de_passe: 'motdepasse', role_demande: 'serveur' })).rejects.toMatchObject({ statusCode: 409, message: 'Ce login est déjà utilisé' });
  });

  it('connecte un compte avec son adresse e-mail', async () => {
    User.findByEmail.mockResolvedValue({ id: 3, nom: 'Alice', login: 'alice', email: 'alice@example.com', role: 'serveur', statut_compte: 'actif', mot_de_passe_hash: 'hash', bloque_jusqua: null, tentatives_echec: 0 });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

    const session = await authService.login({ email: 'alice@example.com', mot_de_passe: 'motdepasse' });

    expect(User.findByEmail).toHaveBeenCalledWith('alice@example.com');
    expect(session.user).toMatchObject({ id: 3, email: 'alice@example.com', role: 'serveur' });
  });

  it('refuse login d\'un compte en attente', async () => {
    User.findByLogin.mockResolvedValue({ id: 3, login: 'alice', statut_compte: 'en_attente', role: null, mot_de_passe_hash: 'hash', bloque_jusqua: null, tentatives_echec: 0 });

    await expect(authService.login({ login: 'alice', mot_de_passe: 'motdepasse' })).rejects.toMatchObject({ statusCode: 403, message: "Votre compte est en attente de validation par l'administrateur" });
  });

  it('valide un compte admin en mettant le rôle de l\'utilisateur actif', async () => {
    User.findById.mockResolvedValue({ id: 10, nom: 'Bob', login: 'bob', role: null, statut_compte: 'en_attente', role_demande: 'serveur' });
    User.findAll.mockResolvedValue([]);
    User.update.mockResolvedValue({ id: 10, nom: 'Bob', login: 'bob', role: 'serveur', role_demande: null, statut_compte: 'actif' });

    const result = await userService.validate(10, 'serveur', 99);

    expect(result.statut_compte).toBe('actif');
    expect(User.update).toHaveBeenCalledWith(10, expect.objectContaining({ role: 'serveur', statut_compte: 'actif' }));
    expect(sockets.emitUserValidated).toHaveBeenCalledWith(expect.objectContaining({ userId: 10, role: 'serveur' }));
  });

  it('refuse la validation pour un non-admin', async () => {
    const res = await request(app)
      .patch('/api/users/12/validate')
      .set('Authorization', `Bearer ${jwt.sign({ id: 1, role: 'serveur' }, env.jwtSecret)}`)
      .send({ role: 'serveur' });

    expect(res.status).toBe(403);
  });

  it('autorise plusieurs caissiers actifs', async () => {
    User.findById.mockResolvedValue({ id: 9, nom: 'Eve', login: 'eve', role: null, statut_compte: 'en_attente', role_demande: 'caissier' });
    User.findAll.mockResolvedValue([
      { id: 1, role: 'caissier', statut_compte: 'actif' },
      { id: 9, role: null, statut_compte: 'en_attente' },
    ]);
    User.update.mockResolvedValue({ id: 9, nom: 'Eve', login: 'eve', role: 'caissier', role_demande: null, statut_compte: 'actif' });

    const result = await userService.validate(9, 'caissier', 99);

    expect(result.role).toBe('caissier');
    expect(result.statut_compte).toBe('actif');
    expect(User.update).toHaveBeenCalledWith(9, expect.objectContaining({ role: 'caissier', statut_compte: 'actif' }));
  });

  it('calcule l’addition avec remise et plafond appliqué', async () => {
    jest.spyOn(paymentService, 'getBill').mockResolvedValue({
      table_id: 2,
      numero_table: 3,
      items: [
        { order_id: 10, item_id: 5, nom: 'Burger', quantite: 2, prix_unitaire: 3000, total: 6000 },
        { order_id: 11, item_id: 6, nom: 'Boisson', quantite: 1, prix_unitaire: 2000, total: 2000 },
      ],
      total: 10000,
    });

    db.execute.mockResolvedValueOnce([[{ max_num: 12 }]]);

    const connection = {
      beginTransaction: jest.fn(),
      execute: jest.fn().mockResolvedValue([{ insertId: 99 }]),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
    };

    db.getConnection.mockResolvedValue(connection);

    const result = await paymentService.create({ id: 7, role: 'caissier' }, {
      table_id: 2,
      mode: 'especes',
      remise: 15000,
    });

    expect(result.remise).toBe(10000);
    expect(result.montant_total).toBe(1800);
    expect(result.numero_recu).toBe('RC000013');
  });

  it('autorise et refuse les transitions de statut selon le rôle', async () => {
    jest.spyOn(orderService, 'getById').mockResolvedValue({
      id: 1,
      table_id: 2,
      serveur_id: 4,
      statut: 'envoyee',
    });

    db.execute.mockResolvedValue([[]]);

    await expect(orderService.updateStatus({ id: 8, role: 'cuisinier' }, 1, 'recue')).resolves.toMatchObject({
      statut: 'recue',
    });

    await expect(orderService.updateStatus({ id: 8, role: 'serveur' }, 1, 'pret')).rejects.toThrow('Rôle non autorisé pour ce statut');
  });

  it('refuse l’accès aux revenus pour un serveur', async () => {
    const token = jwt.sign({ id: 12, role: 'serveur' }, env.jwtSecret, { expiresIn: '30m' });

    const res = await request(app)
      .get('/api/revenue/daily?from=2026-11-01&to=2026-11-30')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('crée une commande avec le prix copié depuis l’article', async () => {
    const connection = {
      beginTransaction: jest.fn(),
      execute: jest.fn()
        .mockResolvedValueOnce([{ insertId: 30 }])
        .mockResolvedValueOnce([[{ prix: 2500 }]])
        .mockResolvedValueOnce([{ insertId: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }])
        .mockResolvedValueOnce([{ affectedRows: 1 }]),
      commit: jest.fn(),
      rollback: jest.fn(),
      release: jest.fn(),
    };

    db.getConnection.mockResolvedValue(connection);

    const result = await orderService.create({ id: 4, role: 'serveur' }, {
      table_id: 2,
      items: [{ item_id: 11, quantite: 2, remarque: 'sans oignon' }],
    });

    expect(result.id).toBe(30);

    const insertOrderItemCall = connection.execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO order_items'));
    expect(insertOrderItemCall[1]).toEqual([30, 11, 2, 2500, 'sans oignon']);
  });

  it('calcule correctement les revenus journaliers valides', async () => {
    const rows = [
      { day: '2026-11-10', total: 12500 },
      { day: '2026-11-11', total: 9800 },
    ];

    db.execute.mockResolvedValue([rows]);

    const result = await revenueService.daily('2026-11-10', '2026-11-11');

    expect(result).toEqual(rows);
    expect(db.execute.mock.calls[0][0]).toContain('GROUP BY DATE(paye_le)');
    expect(db.execute.mock.calls[0][0]).toContain("statut = 'valide'");
  });
});
