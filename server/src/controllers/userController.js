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

  remove: asyncHandler(async (req, res) => {
    const result = await userService.remove(req.params.id, req.user.id);
    res.json(result);
  }),
};

module.exports = userController;
