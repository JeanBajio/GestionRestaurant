const statsService = require('../services/statsService');
const asyncHandler = require('../utils/asyncHandler');

const statsController = {
  index: asyncHandler(async (req, res) => {
    const data = await statsService.getStats();
    res.json(data);
  }),
};

module.exports = statsController;
