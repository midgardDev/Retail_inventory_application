const pool = require('../config/database');

const Category = {
  // Create a new category
  async create(categoryName) {
    const result = await pool.query(
      'INSERT INTO categories (category_name) VALUES ($1) RETURNING *',
      [categoryName]
    );
    return result.rows[0];
  },

  // Get all categories
  async findAll() {
    const result = await pool.query(
      'SELECT * FROM categories ORDER BY category_name'
    );
    return result.rows;
  },

  // Update category
  async update(categoryId, newName) {
    await pool.query(
      'UPDATE categories SET category_name = $1 WHERE id = $2',
      [newName, categoryId]
    );
    return true;
  },

  // Delete category
  async delete(categoryId) {
    await pool.query('DELETE FROM categories WHERE id = $1', [categoryId]);
    return true;
  },

  // Find category by ID
  async findById(categoryId) {
    const result = await pool.query(
      'SELECT * FROM categories WHERE id = $1',
      [categoryId]
    );
    return result.rows[0];
  }
};

module.exports = Category;