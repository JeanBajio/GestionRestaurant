const express = require('express');
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/google/register', authController.googleRegister);
router.post('/google/login', authController.googleLogin);
router.get('/me', auth, authController.me);
router.patch('/password', auth, authController.changePassword);

module.exports = router;
