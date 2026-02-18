const pool = require('../config/database');

const Brand = {
  // Create a new brand
  async create(brandName) {
    const result = await pool.query(
      'INSERT INTO brands (brand_name) VALUES ($1) RETURNING *',
      [brandName]
    );
    return result.rows[0];
  },

  // Get all brands
  async findAll() {
    const result = await pool.query(
      'SELECT * FROM brands ORDER BY brand_name'
    );
    return result.rows;
  },

  // Update brand
  async update(brandId, newName) {
    await pool.query(
      'UPDATE brands SET brand_name = $1 WHERE id = $2',
      [newName, brandId]
    );
    return true;
  },

  // Delete brand
  async delete(brandId) {
    await pool.query('DELETE FROM brands WHERE id = $1', [brandId]);
    return true;
  },

  // Find brand by ID
  async findById(brandId) {
    const result = await pool.query(
      'SELECT * FROM brands WHERE id = $1',
      [brandId]
    );
    return result.rows[0];
  }
};

module.exports = Brand;