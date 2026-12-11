const express = require('express');
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', auth, roles('admin'), userController.list);
router.patch('/:id', auth, roles('admin'), userController.update);
router.patch('/:id/validate', auth, roles('admin'), userController.validate);
router.patch('/:id/password', auth, roles('admin'), userController.resetPassword);
router.patch('/:id/deactivate', auth, roles('admin'), userController.deactivate);
router.delete('/:id', auth, roles('admin'), userController.remove);

module.exports = router;
