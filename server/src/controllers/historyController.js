const historyService = require('../services/historyService');
const asyncHandler = require('../utils/asyncHandler');

const historyController = {
  orders: asyncHandler(async (req, res) => {
    const data = await historyService.getOrders(req.query);
    res.json(data);
  }),

  payments: asyncHandler(async (req, res) => {
    const data = await historyService.getPayments(req.query);
    res.json(data);
  }),
};

module.exports = historyController;
