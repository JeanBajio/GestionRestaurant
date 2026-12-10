const express = require('express');
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', auth, roles('admin', 'serveur', 'cuisinier', 'caissier'), orderController.list);
router.post('/', auth, roles('serveur', 'admin'), orderController.create);
router.post('/:id/items', auth, roles('serveur', 'admin'), orderController.addItem);
router.patch('/:id/status', auth, roles('serveur', 'cuisinier', 'caissier', 'admin'), orderController.updateStatus);
router.patch('/:id/cancel', auth, roles('serveur', 'admin'), orderController.cancel);

module.exports = router;
