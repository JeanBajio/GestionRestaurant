const specialService = require('../services/specialService');
const asyncHandler = require('../utils/asyncHandler');

const specialController = {
  list: asyncHandler(async (req, res) => {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const items = await specialService.listByDate(date);
    res.json(items);
  }),

  replace: asyncHandler(async (req, res) => {
    const date = req.body.date || new Date().toISOString().slice(0, 10);
    const items = await specialService.replaceForDate(date, req.body.items || [], req.user.id);
    res.json(items);
  }),

  remove: asyncHandler(async (req, res) => {
    await specialService.remove(req.params.id, req.user.id);
    res.json({ message: 'Plat du jour supprimé' });
  }),
};

module.exports = specialController;
