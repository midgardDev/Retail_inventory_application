const express = require('express');
const router = express.Router();
const settingController = require('../controllers/settingController');

// Settings routes
router.get('/', settingController.getSettings);
router.put('/', settingController.updateSettings);
router.post('/initialize', settingController.initializeSettings);
router.get('/threshold', settingController.getLowStockThreshold);
router.get('/shop-name', settingController.getShopName);

module.exports = router;