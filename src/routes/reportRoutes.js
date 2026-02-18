const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Report routes
router.get('/profit', reportController.calculateProfit);
router.get('/sales', reportController.getSalesReport);
router.get('/inventory', reportController.getInventoryReport);
router.get('/customers/top', reportController.getTopCustomers);
router.get('/financial', reportController.getFinancialReport);
router.get('/low-stock', reportController.getLowStockReport);
router.get('/products/top', reportController.getTopSellingProducts);
router.get('/dashboard', reportController.getDashboardSummary);

module.exports = router;