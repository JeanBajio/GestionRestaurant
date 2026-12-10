const revenueService = require('../services/revenueService');
const asyncHandler = require('../utils/asyncHandler');

const revenueController = {
  daily: asyncHandler(async (req, res) => {
    const data = await revenueService.daily(req.query.from, req.query.to);
    res.json(data);
  }),

  monthly: asyncHandler(async (req, res) => {
    const data = await revenueService.monthly(req.query.year);
    res.json(data);
  }),

  today: asyncHandler(async (req, res) => {
    const data = await revenueService.today();
    res.json(data);
  }),

  export: asyncHandler(async (req, res) => {
    const result = await revenueService.export(req.query);
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', result.disposition);
    res.send(result.data);
  }),
};

module.exports = revenueController;
