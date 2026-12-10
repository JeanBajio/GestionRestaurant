const itemService = require('../services/itemService');
const asyncHandler = require('../utils/asyncHandler');
const db = require('../config/db');

const itemController = {
  list: asyncHandler(async (req, res) => {
    const items = await itemService.list();
    res.json(items);
  }),

  create: asyncHandler(async (req, res) => {
    const item = await itemService.create(req.body, req.user.id);
    res.status(201).json(item);
  }),

  update: asyncHandler(async (req, res) => {
    const item = await itemService.update(req.params.id, req.body, req.user.id);
    res.json(item);
  }),

  updateAvailability: asyncHandler(async (req, res) => {
    const item = await itemService.updateAvailability(req.params.id, req.body.disponible, req.user.id);
    res.json(item);
  }),

  uploadImage: asyncHandler(async (req, res) => {
    const item = await itemService.uploadImage(req.params.id, req.file, req.user.id);
    res.json({ image: item });
  }),

  deleteImage: asyncHandler(async (req, res) => {
    await itemService.deleteImage(req.params.id, req.user.id);
    res.json({ message: 'Image supprimée' });
  }),

  menu: asyncHandler(async (req, res) => {
    const [categories] = await db.execute('SELECT * FROM categories ORDER BY ordre ASC, id ASC');
    const [items] = await db.execute('SELECT * FROM items ORDER BY id ASC');
    const today = new Date().toISOString().slice(0, 10);
    const [specials] = await db.execute('SELECT article_id FROM plats_du_jour WHERE date_jour = ? ORDER BY ordre ASC', [today]);
    const specialSet = new Set(specials.map((entry) => entry.article_id));

    const payload = categories.map((category) => ({
      ...category,
      items: items
        .filter((item) => Number(item.categorie_id) === Number(category.id))
        .map((item) => ({
          ...item,
          plat_du_jour: specialSet.has(Number(item.id)),
        })),
    }));

    res.json(payload);
  }),
};

module.exports = itemController;
