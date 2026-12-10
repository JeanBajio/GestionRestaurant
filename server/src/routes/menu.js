const express = require('express');
const itemController = require('../controllers/itemController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/', itemController.menu);
router.get('/items', itemController.list);
router.post('/items', auth, roles('admin'), itemController.create);
router.patch('/items/:id', auth, roles('admin'), itemController.update);
router.patch('/items/:id/availability', auth, roles('admin', 'cuisinier'), itemController.updateAvailability);
router.post('/items/:id/image', auth, roles('admin'), upload.single('image'), itemController.uploadImage);
router.delete('/items/:id/image', auth, roles('admin'), itemController.deleteImage);

module.exports = router;
