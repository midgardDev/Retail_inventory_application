const Brand = require('../models/Brand');

const brandController = {
  // Add a new brand
  async addBrand(req, res) {
    try {
      const { brandName } = req.body;
      
      if (!brandName) {
        return res.status(400).json({
          success: false,
          error: 'Brand name is required'
        });
      }

      const brand = await Brand.create(brandName);
      
      res.status(201).json({
        success: true,
        brandId: brand.id,
        message: 'Brand added successfully'
      });
    } catch (error) {
      console.error('Error adding brand:', error);
      
      // Handle unique constraint error
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          error: 'Brand already exists'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get all brands
  async getAllBrands(req, res) {
    try {
      const brands = await Brand.findAll();
      
      res.json({
        success: true,
        brands
      });
    } catch (error) {
      console.error('Error getting brands:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update brand
  async updateBrand(req, res) {
    try {
      const { id } = req.params;
      const { newName } = req.body;
      
      if (!newName) {
        return res.status(400).json({
          success: false,
          error: 'New brand name is required'
        });
      }

      await Brand.update(id, newName);
      
      res.json({
        success: true,
        message: 'Brand updated successfully'
      });
    } catch (error) {
      console.error('Error updating brand:', error);
      
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          error: 'Brand name already exists'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Delete brand
  async deleteBrand(req, res) {
    try {
      const { id } = req.params;
      await Brand.delete(id);
      
      res.json({
        success: true,
        message: 'Brand deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting brand:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = brandController;