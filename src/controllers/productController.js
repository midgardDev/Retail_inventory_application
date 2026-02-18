const Product = require('../models/Product');

const productController = {
  // Add a new product
  async addProduct(req, res) {
    try {
      const product = await Product.create(req.body);
      
      res.status(201).json({
        success: true,
        product_id: product.id,
        message: 'Product added successfully'
      });
    } catch (error) {
      console.error('Error adding product:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get all products
  async getAllProducts(req, res) {
    try {
      const products = await Product.findAll();
      
      res.json({
        success: true,
        products
      });
    } catch (error) {
      console.error('Error getting products:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get product by ID
  async getProductById(req, res) {
    try {
      const { id } = req.params;
      const product = await Product.findById(id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }
      
      res.json({
        success: true,
        product
      });
    } catch (error) {
      console.error('Error getting product:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update product
  async updateProduct(req, res) {
    try {
      const { id } = req.params;
      await Product.update(id, req.body);
      
      res.json({
        success: true,
        message: 'Product updated successfully'
      });
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Restock product
  async restockProduct(req, res) {
    try {
      const { id } = req.params;
      const { quantityToAdd } = req.body;
      
      await Product.restock(id, quantityToAdd);
      
      res.json({
        success: true,
        message: `Restocked product ${id} by ${quantityToAdd} units`
      });
    } catch (error) {
      console.error('Error restocking product:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Delete product
  async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      await Product.delete(id);
      
      res.json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Reduce product stock (for sales - internal use)
  async reduceStock(req, res) {
    try {
      const { id } = req.params;
      const { quantitySold } = req.body;
      
      await Product.reduceStock(id, quantitySold);
      
      res.json({
        success: true,
        message: `Product stock reduced by ${quantitySold}`
      });
    } catch (error) {
      console.error('Error reducing product stock:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = productController;