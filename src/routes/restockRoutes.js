const express = require('express');
const router = express.Router();
const restockController = require('../controllers/restockController');

// Restock routes
router.post('/', restockController.recordRestock);
router.get('/', restockController.getAllRestocks);
router.get('/low-stock', restockController.getLowStockProducts);
router.get('/product/:productId', restockController.getProductRestockHistory);
router.get('/:id', restockController.getRestockById);

module.exports = router;