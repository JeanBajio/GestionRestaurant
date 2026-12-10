const tableService = require('../services/tableService');
const asyncHandler = require('../utils/asyncHandler');

const tableController = {
  list: asyncHandler(async (req, res) => {
    const tables = await tableService.list();
    res.json(tables);
  }),

  create: asyncHandler(async (req, res) => {
    const table = await tableService.create(req.body, req.user.id);
    res.status(201).json(table);
  }),

  update: asyncHandler(async (req, res) => {
    const table = await tableService.update(req.params.id, req.body, req.user.id);
    res.json(table);
  }),

  remove: asyncHandler(async (req, res) => {
    await tableService.remove(req.params.id, req.user.id);
    res.json({ message: 'Table supprimée' });
  }),
};

module.exports = tableController;
