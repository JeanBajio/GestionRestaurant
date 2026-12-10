const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const db = require('../config/db');
const auditService = require('./auditService');
const AppError = require('../utils/AppError');
const { emitMenuUpdated, emitItemSoldOut } = require('../sockets');

const itemService = {
  list: async () => {
    const [rows] = await db.execute('SELECT * FROM items ORDER BY id ASC');
    return rows;
  },

  create: async (payload, actorId) => {
    const nom = String(payload.nom || '').trim();
    const categorieId = Number(payload.categorie_id);
    const prix = Number(payload.prix);

    if (!nom || !categorieId || !Number.isFinite(prix)) {
      throw new AppError('Données invalides', 400);
    }

    const [cat] = await db.execute('SELECT id FROM categories WHERE id = ? LIMIT 1', [categorieId]);
    if (!cat[0]) {
      throw new AppError('Catégorie introuvable', 404);
    }

    const [result] = await db.execute(
      'INSERT INTO items (categorie_id, nom, prix, disponible, image, description) VALUES (?, ?, ?, ?, ?, ?)',
      [categorieId, nom, prix, payload.disponible !== undefined ? Number(payload.disponible) : 1, payload.image || null, payload.description || null]
    );

    await auditService.log(actorId, 'item_create', 'items', { id: result.insertId, nom, categorie_id: categorieId });
    emitMenuUpdated();

    return {
      id: result.insertId,
      categorie_id: categorieId,
      nom,
      prix,
      disponible: payload.disponible !== undefined ? Number(payload.disponible) : 1,
      image: payload.image || null,
      description: payload.description || null,
    };
  },

  update: async (id, payload, actorId) => {
    const [rows] = await db.execute('SELECT * FROM items WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Article introuvable', 404);

    const item = rows[0];
    const update = {};

    if (payload.nom !== undefined) update.nom = String(payload.nom).trim();
    if (payload.categorie_id !== undefined) update.categorie_id = Number(payload.categorie_id);
    if (payload.prix !== undefined) update.prix = Number(payload.prix);
    if (payload.description !== undefined) update.description = payload.description;
    if (payload.disponible !== undefined) update.disponible = Number(payload.disponible);

    const keys = Object.keys(update);
    if (!keys.length) return item;

    const sql = `UPDATE items SET ${keys.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`;
    const values = keys.map((key) => update[key]);
    values.push(id);
    await db.execute(sql, values);

    await auditService.log(actorId, 'item_update', 'items', { id, changes: update });
    emitMenuUpdated();

    return { ...item, ...update };
  },

  updateAvailability: async (id, available, actorId) => {
    const [rows] = await db.execute('SELECT * FROM items WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Article introuvable', 404);

    const value = Number(available);
    await db.execute('UPDATE items SET disponible = ? WHERE id = ?', [value, id]);
    await auditService.log(actorId, 'item_availability_update', 'items', { id, disponible: value });
    emitMenuUpdated();

    if (value === 0) {
      emitItemSoldOut({ id, nom: rows[0].nom });
    }

    return { ...rows[0], disponible: value };
  },

  uploadImage: async (id, file, actorId) => {
    const [rows] = await db.execute('SELECT * FROM items WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Article introuvable', 404);

    if (!file) {
      throw new AppError('Aucune image reçue', 400);
    }

    const currentImage = rows[0].image;
    const uploadDir = path.join(__dirname, '../../uploads/items');
    const safeName = `item-${id}-${Date.now()}.webp`;
    const target = path.join(uploadDir, safeName);

    await sharp(file.path)
      .resize(600, 600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(target);

    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    if (currentImage && currentImage !== 'item-placeholder.svg' && currentImage !== safeName) {
      const previousFile = path.join(uploadDir, currentImage);
      if (fs.existsSync(previousFile)) {
        fs.unlinkSync(previousFile);
      }
    }

    await db.execute('UPDATE items SET image = ? WHERE id = ?', [safeName, id]);
    await auditService.log(actorId, 'item_image_upload', 'items', { id, image: safeName });
    emitMenuUpdated();

    return safeName;
  },

  deleteImage: async (id, actorId) => {
    const [rows] = await db.execute('SELECT * FROM items WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new AppError('Article introuvable', 404);

    const currentImage = rows[0].image;
    if (currentImage && currentImage !== 'item-placeholder.svg') {
      const filePath = path.join(__dirname, '../../uploads/items', currentImage);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await db.execute('UPDATE items SET image = ? WHERE id = ?', [null, id]);
    await auditService.log(actorId, 'item_image_delete', 'items', { id, image: null });
    emitMenuUpdated();
  },
};

module.exports = itemService;
