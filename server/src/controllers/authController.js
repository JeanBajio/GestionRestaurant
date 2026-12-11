const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

const authController = {
  register: asyncHandler(async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json({
      message: user.email_verification_sent
        ? 'Compte créé. Saisissez le code envoyé par e-mail pour vérifier votre adresse.'
        : "Compte créé, mais l'envoi du code a échoué. Demandez un nouveau code depuis l'écran de vérification.",
      email_verification_sent: Boolean(user.email_verification_sent),
      user: {
        id: user.id,
        nom: user.nom,
        login: user.login,
        email: user.email,
        statut_compte: user.statut_compte,
        role: user.role,
      },
    });
  }),

  verifyEmail: asyncHandler(async (req, res) => {
    const result = await authService.verifyEmail(req.body);
    res.status(200).json(result);
  }),

  resendEmailCode: asyncHandler(async (req, res) => {
    const result = await authService.resendEmailCode(req.body);
    res.status(200).json(result);
  }),

  login: asyncHandler(async (req, res) => {
    const data = await authService.login(req.body);
    res.status(200).json(data);
  }),

  googleRegister: asyncHandler(async (req, res) => {
    const user = await authService.googleRegister(req.body);
    res.status(201).json({
      message: 'Compte créé avec Google. En attente de validation.',
      user: {
        id: user.id,
        nom: user.nom,
        login: user.login,
        email: user.email,
        statut_compte: user.statut_compte,
        role: user.role,
      },
    });
  }),

  googleLogin: asyncHandler(async (req, res) => {
    const data = await authService.googleLogin(req.body);
    res.status(200).json(data);
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({ user });
  }),

  deleteAccount: asyncHandler(async (req, res) => {
    const result = await authService.deleteAccount(req.user.id);
    res.status(200).json(result);
  }),

  changePassword: asyncHandler(async (req, res) => {
    const result = await authService.changePassword({
      userId: req.user.id,
      ancien_mot_de_passe: req.body.ancien_mot_de_passe,
      nouveau_mot_de_passe: req.body.nouveau_mot_de_passe,
      oldPassword: req.body.oldPassword,
      newPassword: req.body.newPassword,
    });
    res.status(200).json(result);
  }),
};

module.exports = authController;
