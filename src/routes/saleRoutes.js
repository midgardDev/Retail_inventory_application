const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');

// Sale routes
router.post('/', saleController.recordSale);
router.get('/', saleController.getAllSales);
router.get('/filtered', saleController.getFilteredSales);
router.get('/recent', saleController.getRecentSales);
router.get('/report', saleController.getSalesReport);
router.get('/daily', saleController.getDailySales);
router.get('/customer/:customerId', saleController.getSalesByCustomer);
router.get('/debug/products', saleController.debugCheckProducts); 

module.exports = router;