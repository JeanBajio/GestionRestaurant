const express = require('express');
const auditController = require('../controllers/auditController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', auth, roles('admin'), auditController.list);

module.exports = router;
