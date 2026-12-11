const authService = require('../src/services/authService');
const User = require('../src/models/user');
const auditService = require('../src/services/auditService');
const sockets = require('../src/sockets');
const googleAuthService = require('../src/services/googleAuthService');

jest.mock('../src/models/user', () => ({
  findByLogin: jest.fn(),
  findById: jest.fn(),
  findByEmail: jest.fn(),
  findByGoogleId: jest.fn(),
  createGoogle: jest.fn(),
  update: jest.fn(),
}));

jest.mock('../src/services/auditService', () => ({
  log: jest.fn(),
}));

jest.mock('../src/sockets', () => ({
  emitUserRegistered: jest.fn(),
  emitUserValidated: jest.fn(),
}));

jest.mock('../src/services/googleAuthService', () => ({
  verifyCredential: jest.fn(),
}));

const profile = {
  googleId: 'google-sub-123',
  email: 'jean.dupont@gmail.com',
  nom: 'Jean Dupont',
  avatarUrl: 'https://lh3.googleusercontent.com/photo.jpg',
};

describe('Connexion Google', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('crée un compte en attente avec un identifiant dérivé de l’e-mail', async () => {
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue(null);
    User.findByEmail.mockResolvedValue(null);
    User.findByLogin.mockResolvedValue(null);
    User.createGoogle.mockResolvedValue({
      id: 50,
      nom: 'Jean Dupont',
      login: 'jean.dupont',
      email: profile.email,
      role: null,
      role_demande: 'caissier',
      statut_compte: 'en_attente',
    });

    const result = await authService.googleRegister({
      credential: 'jeton-valide',
      role_demande: 'caissier',
    });

    expect(result.statut_compte).toBe('en_attente');
    expect(User.createGoogle).toHaveBeenCalledWith(
      expect.objectContaining({
        login: 'jean.dupont',
        email: profile.email,
        googleId: profile.googleId,
        roleDemande: 'caissier',
      })
    );
    expect(auditService.log).toHaveBeenCalledWith(
      null,
      'register_google',
      'users',
      expect.objectContaining({ role_demande: 'caissier' })
    );
    expect(sockets.emitUserRegistered).toHaveBeenCalled();
  });

  it('ajoute un suffixe si l’identifiant est déjà pris', async () => {
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue(null);
    User.findByEmail.mockResolvedValue(null);
    User.findByLogin
      .mockResolvedValueOnce({ id: 1, login: 'jean.dupont' })
      .mockResolvedValueOnce({ id: 2, login: 'jean.dupont2' })
      .mockResolvedValue(null);
    User.createGoogle.mockResolvedValue({
      id: 51,
      nom: 'Jean Dupont',
      login: 'jean.dupont3',
      email: profile.email,
      role_demande: 'serveur',
      statut_compte: 'en_attente',
    });

    await authService.googleRegister({ credential: 'jeton-valide', role_demande: 'serveur' });

    expect(User.createGoogle).toHaveBeenCalledWith(
      expect.objectContaining({ login: 'jean.dupont3' })
    );
  });

  it('refuse une inscription si l’adresse Google possède déjà un compte', async () => {
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue(null);
    User.findByEmail.mockResolvedValue({ id: 7, statut_compte: 'actif' });

    await expect(
      authService.googleRegister({ credential: 'jeton-valide', role_demande: 'serveur' })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('ouvre une session pour un compte actif', async () => {
    const user = {
      id: 10,
      nom: 'Jean Dupont',
      login: 'jean.dupont',
      email: profile.email,
      role: 'caissier',
      statut_compte: 'actif',
    };
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue(user);
    User.update.mockResolvedValue(user);

    const session = await authService.googleLogin({ credential: 'jeton-valide' });

    expect(session.token).toBeTruthy();
    expect(session.user).toMatchObject({ id: 10, role: 'caissier', email: profile.email });
    expect(User.update).toHaveBeenCalledWith(10, { tentatives_echec: 0, bloque_jusqua: null });
  });

  it('refuse un compte encore en attente de validation', async () => {
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue({
      id: 10,
      login: 'jean.dupont',
      statut_compte: 'en_attente',
    });

    await expect(authService.googleLogin({ credential: 'jeton-valide' }))
      .rejects.toMatchObject({ statusCode: 403 });
  });

  it('invite à créer un compte si aucun compte Google n’est connu', async () => {
    googleAuthService.verifyCredential.mockResolvedValue(profile);
    User.findByGoogleId.mockResolvedValue(null);
    User.findByEmail.mockResolvedValue(null);

    await expect(authService.googleLogin({ credential: 'jeton-valide' }))
      .rejects.toMatchObject({ statusCode: 404 });
  });
});
