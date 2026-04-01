const express = require('express');
const router = express.Router();
const creditController = require('../controllers/creditController');

// Customer credit routes
router.get('/customer/:customerId', creditController.getCustomerCreditHistory);
router.get('/dashboard', creditController.getCreditDashboard);
router.post('/customer/:customerId/payment', creditController.recordPayment);
router.put('/customer/:customerId/limit', creditController.updateCreditLimit);
router.patch('/customer/:customerId/hold', creditController.toggleCreditHold);

module.exports = router;