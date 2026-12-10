const orderService = require('../services/orderService');
const asyncHandler = require('../utils/asyncHandler');

const orderController = {
  list: asyncHandler(async (req, res) => {
    const orders = await orderService.list(req.user, req.query);
    res.json(orders);
  }),

  create: asyncHandler(async (req, res) => {
    const order = await orderService.create(req.user, req.body);
    res.status(201).json(order);
  }),

  addItem: asyncHandler(async (req, res) => {
    const order = await orderService.addItem(req.user, req.params.id, req.body);
    res.status(201).json(order);
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const status = req.body.status ?? req.body.statut;
    const order = await orderService.updateStatus(req.user, req.params.id, status);
    res.json(order);
  }),

  cancel: asyncHandler(async (req, res) => {
    const order = await orderService.cancel(req.user, req.params.id, req.body);
    res.json(order);
  }),
};

module.exports = orderController;
