const express = require('express');
const categoryController = require('../controllers/categoryController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', categoryController.list);
router.post('/', auth, roles('admin'), categoryController.create);
router.patch('/:id', auth, roles('admin'), categoryController.update);
router.delete('/:id', auth, roles('admin'), categoryController.remove);

module.exports = router;
