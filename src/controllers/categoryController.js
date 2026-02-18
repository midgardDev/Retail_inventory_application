const Category = require('../models/Category');

const categoryController = {
  // Add a new category
  async addCategory(req, res) {
    try {
      const { categoryName } = req.body;
      
      if (!categoryName) {
        return res.status(400).json({
          success: false,
          error: 'Category name is required'
        });
      }

      const category = await Category.create(categoryName);
      
      res.status(201).json({
        success: true,
        categoryId: category.id,
        message: 'Category added successfully'
      });
    } catch (error) {
      console.error('Error adding category:', error);
      
      // Handle unique constraint error (same as your mobile app)
      if (error.code === '23505') { // PostgreSQL unique violation
        return res.status(400).json({
          success: false,
          error: 'Category already exists'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get all categories
  async getAllCategories(req, res) {
    try {
      const categories = await Category.findAll();
      
      res.json({
        success: true,
        categories
      });
    } catch (error) {
      console.error('Error getting categories:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update category
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { newName } = req.body;
      
      if (!newName) {
        return res.status(400).json({
          success: false,
          error: 'New category name is required'
        });
      }

      await Category.update(id, newName);
      
      res.json({
        success: true,
        message: 'Category updated successfully'
      });
    } catch (error) {
      console.error('Error updating category:', error);
      
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          error: 'Category name already exists'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Delete category
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      await Category.delete(id);
      
      res.json({
        success: true,
        message: 'Category deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting category:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = categoryController;