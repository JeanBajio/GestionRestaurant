const express = require('express');
const specialController = require('../controllers/specialController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', specialController.list);
router.put('/', auth, roles('admin'), specialController.replace);
router.delete('/:id', auth, roles('admin'), specialController.remove);

module.exports = router;
