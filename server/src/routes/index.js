const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./user');
const categoryRoutes = require('./category');
const menuRoutes = require('./menu');
const tableRoutes = require('./table');
const specialRoutes = require('./special');
const orderRoutes = require('./order');
const billRoutes = require('./bill');
const historyRoutes = require('./history');
const revenueRoutes = require('./revenue');
const statsRoutes = require('./stats');
const auditRoutes = require('./audit');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/menu', menuRoutes);
router.use('/tables', tableRoutes);
router.use('/specials', specialRoutes);
router.use('/orders', orderRoutes);
router.use('/bills', billRoutes);
router.use('/history', historyRoutes);
router.use('/revenue', revenueRoutes);
router.use('/stats', statsRoutes);
router.use('/audit', auditRoutes);

module.exports = router;
