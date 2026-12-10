const categoryService = require('../services/categoryService');
const asyncHandler = require('../utils/asyncHandler');

const categoryController = {
  list: asyncHandler(async (req, res) => {
    const categories = await categoryService.list();
    res.json(categories);
  }),

  create: asyncHandler(async (req, res) => {
    const category = await categoryService.create(req.body, req.user.id);
    res.status(201).json(category);
  }),

  update: asyncHandler(async (req, res) => {
    const category = await categoryService.update(req.params.id, req.body, req.user.id);
    res.json(category);
  }),

  remove: asyncHandler(async (req, res) => {
    await categoryService.remove(req.params.id, req.user.id);
    res.json({ message: 'Catégorie supprimée' });
  }),
};

module.exports = categoryController;
