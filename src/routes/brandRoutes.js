const express = require('express');
const router = express.Router();
const brandController = require('../controllers/brandController');

// Brand routes
router.post('/', brandController.addBrand);
router.get('/', brandController.getAllBrands);
router.put('/:id', brandController.updateBrand);
router.delete('/:id', brandController.deleteBrand);

module.exports = router;