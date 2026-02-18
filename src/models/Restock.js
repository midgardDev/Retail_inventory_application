const pool = require('../config/database');

const Restock = {
  // Create a new restock 
  async create(restockData) {
    const { product_id, quantity_added, cost_price } = restockData;
    
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Record the restock
      const restockResult = await client.query(
        `INSERT INTO restocks (product_id, quantity_added, cost_price, date_added) 
         VALUES ($1, $2, $3, NOW()) RETURNING *`,
        [product_id, quantity_added, cost_price]
      );
      
      // Update product stock 
      await client.query(
        'UPDATE products SET quantity_in_stock = quantity_in_stock + $1 WHERE id = $2',
        [quantity_added, product_id]
      );
      
      await client.query('COMMIT');
      
      return restockResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get all restocks with product details
  async findAll() {
    const result = await pool.query(
      `SELECT r.*, p.name as product_name, cat.category_name, b.brand_name 
       FROM restocks r 
       JOIN products p ON r.product_id = p.id 
       LEFT JOIN categories cat ON p.category_id = cat.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       ORDER BY r.date_added DESC`
    );
    return result.rows;
  },

  // Get low stock products (below threshold)
  async getLowStockProducts(threshold = 10) {
    const result = await pool.query(
      `SELECT p.*, cat.category_name, b.brand_name 
       FROM products p 
       LEFT JOIN categories cat ON p.category_id = cat.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       WHERE p.quantity_in_stock <= $1 
       ORDER BY p.quantity_in_stock ASC`,
      [threshold]
    );
    return result.rows;
  },

  // Get restock history for a specific product
  async findByProductId(productId) {
    const result = await pool.query(
      `SELECT r.*, p.name as product_name 
       FROM restocks r 
       JOIN products p ON r.product_id = p.id 
       WHERE r.product_id = $1 
       ORDER BY r.date_added DESC`,
      [productId]
    );
    return result.rows;
  },

  // Get restock by ID
  async findById(restockId) {
    const result = await pool.query(
      `SELECT r.*, p.name as product_name 
       FROM restocks r 
       JOIN products p ON r.product_id = p.id 
       WHERE r.id = $1`,
      [restockId]
    );
    return result.rows[0];
  },

  // Get total restock cost for date range
  async getTotalRestockCost(startDate, endDate) {
    const result = await pool.query(
      `SELECT SUM(quantity_added * cost_price) as total_restock_cost
       FROM restocks 
       WHERE DATE(date_added) BETWEEN $1 AND $2`,
      [startDate, endDate]
    );
    return parseFloat(result.rows[0].total_restock_cost || 0);
  }
};

module.exports = Restock;