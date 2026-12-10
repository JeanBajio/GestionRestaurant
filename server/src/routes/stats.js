const express = require('express');
const statsController = require('../controllers/statsController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', auth, roles('admin'), statsController.index);

module.exports = router;
