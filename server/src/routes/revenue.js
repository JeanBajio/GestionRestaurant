const express = require('express');
const revenueController = require('../controllers/revenueController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/daily', auth, roles('admin', 'caissier'), revenueController.daily);
router.get('/monthly', auth, roles('admin', 'caissier'), revenueController.monthly);
router.get('/today', auth, roles('admin', 'caissier'), revenueController.today);
router.get('/export', auth, roles('admin', 'caissier'), revenueController.export);

module.exports = router;
