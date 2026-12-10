const express = require('express');
const historyController = require('../controllers/historyController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/orders', auth, roles('admin', 'caissier'), historyController.orders);
router.get('/payments', auth, roles('admin', 'caissier'), historyController.payments);

module.exports = router;
