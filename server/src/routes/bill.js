const express = require('express');
const paymentController = require('../controllers/paymentController');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

const router = express.Router();

router.get('/table/:id', auth, roles('caissier', 'admin', 'serveur'), paymentController.getBill);
router.get('/tables/:id/bill', auth, roles('caissier', 'admin', 'serveur'), paymentController.getBill);
router.post('/payments', auth, roles('caissier', 'admin'), paymentController.createPayment);
router.get('/payments/:id/receipt', auth, roles('caissier', 'admin'), paymentController.getReceipt);
router.patch('/payments/:id/cancel', auth, roles('admin'), paymentController.cancelPayment);

module.exports = router;
