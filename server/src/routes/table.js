const express = require('express');
const tableController = require('../controllers/tableController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/', tableController.list);
router.post('/', auth, roles('admin'), tableController.create);
router.patch('/:id', auth, roles('admin'), tableController.update);
router.delete('/:id', auth, roles('admin'), tableController.remove);

module.exports = router;
