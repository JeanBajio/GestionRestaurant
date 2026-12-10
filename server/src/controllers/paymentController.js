const paymentService = require('../services/paymentService');
const asyncHandler = require('../utils/asyncHandler');

const paymentController = {
  getBill: asyncHandler(async (req, res) => {
    const bill = await paymentService.getBill(req.params.id);
    res.json(bill);
  }),

  createPayment: asyncHandler(async (req, res) => {
    const payment = await paymentService.create(req.user, req.body);
    res.status(201).json(payment);
  }),

  getReceipt: asyncHandler(async (req, res) => {
    const receipt = await paymentService.getReceipt(req.params.id, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="recu-${req.params.id}.pdf"`);
    receipt.pipe(res);
  }),

  cancelPayment: asyncHandler(async (req, res) => {
    const payment = await paymentService.cancel(req.user, req.params.id, req.body);
    res.json(payment);
  }),
};

module.exports = paymentController;
