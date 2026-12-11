const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');

const userController = {
  list: asyncHandler(async (req, res) => {
    const users = await userService.list();
    res.json(users);
  }),

  update: asyncHandler(async (req, res) => {
    const updated = await userService.update(req.params.id, req.body, req.user.id);
    res.json(updated);
  }),

  validate: asyncHandler(async (req, res) => {
    const updated = await userService.validate(req.params.id, req.body.role, req.user.id);
    res.json(updated);
  }),

  deactivate: asyncHandler(async (req, res) => {
    const updated = await userService.deactivate(req.params.id, req.user.id);
    res.json(updated);
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const result = await userService.resetPassword(
      req.params.id,
      req.body.nouveau_mot_de_passe ?? req.body.password,
      req.user.id
    );
    res.json(result);
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await userService.remove(req.params.id, req.user.id);
    res.json(result);
  }),
};

module.exports = userController;
