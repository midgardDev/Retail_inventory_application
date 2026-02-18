const pool = require('../config/database');

const Sale = {
  // Create a new sale 
  async create(saleData) {
    const { product_id, quantity_sold, selling_price_at_time, customer_id = null } = saleData;
    const total_amount = quantity_sold * selling_price_at_time;
    
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Record the sale
      const saleResult = await client.query(
        `INSERT INTO sales (product_id, quantity_sold, selling_price_at_time, total_amount, date_sold, customer_id) 
         VALUES ($1, $2, $3, $4, NOW(), $5) RETURNING *`,
        [product_id, quantity_sold, selling_price_at_time, total_amount, customer_id]
      );
      
      // Reduce product stock 
      await client.query(
        'UPDATE products SET quantity_in_stock = quantity_in_stock - $1 WHERE id = $2',
        [quantity_sold, product_id]
      );
      
      await client.query('COMMIT');
      
      return saleResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get all sales with details
  async findAll() {
    const result = await pool.query(
      `SELECT s.*, p.name as product_name, cat.category_name, b.brand_name, 
              cust.name as customer_name, cust.phone as customer_phone 
       FROM sales s 
       JOIN products p ON s.product_id = p.id 
       LEFT JOIN categories cat ON p.category_id = cat.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       LEFT JOIN customers cust ON s.customer_id = cust.id 
       ORDER BY s.date_sold DESC`
    );
    return result.rows;
  },

  // Get filtered sales by customer type
  async findByCustomerType(filterType = 'all') {
    let whereClause = '';
    
    if (filterType === 'known') {
      whereClause = 'WHERE s.customer_id IS NOT NULL';
    } else if (filterType === 'general') {
      whereClause = 'WHERE s.customer_id IS NULL';
    }
    
    const result = await pool.query(
      `SELECT s.*, p.name as product_name, b.brand_name,
              cust.name as customer_name, cust.phone as customer_phone
       FROM sales s
       JOIN products p ON s.product_id = p.id
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN customers cust ON s.customer_id = cust.id
       ${whereClause}
       ORDER BY s.date_sold DESC`
    );
    return result.rows;
  },

  // Get recent sales
  async findRecent(limit = 5) {
    const result = await pool.query(
      `SELECT s.*, p.name as product_name, cat.category_name, b.brand_name,
              cust.name as customer_name, cust.phone as customer_phone
       FROM sales s 
       JOIN products p ON s.product_id = p.id 
       LEFT JOIN categories cat ON p.category_id = cat.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       LEFT JOIN customers cust ON s.customer_id = cust.id 
       ORDER BY s.date_sold DESC 
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  },

  // Get sales by date range
  async findByDateRange(startDate, endDate) {
    const result = await pool.query(
      `SELECT s.*, p.name as product_name, cat.category_name, b.brand_name
       FROM sales s 
       JOIN products p ON s.product_id = p.id 
       LEFT JOIN categories cat ON p.category_id = cat.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       WHERE s.date_sold BETWEEN $1 AND $2
       ORDER BY s.date_sold DESC`,
      [startDate, endDate]
    );
    return result.rows;
  },

  // Get daily sales
  async getDailySales(date = null) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    const result = await pool.query(
      `SELECT 
         SUM(total_amount) as daily_total,
         COUNT(*) as transaction_count,
         SUM(quantity_sold) as items_sold
       FROM sales 
       WHERE DATE(date_sold) = $1`,
      [targetDate]
    );
    return result.rows[0];
  },

  // Get sales by customer
  async findByCustomerId(customerId) {
    const result = await pool.query(
      `SELECT s.*, p.name as product_name, b.brand_name,
              cust.name as customer_name, cust.phone as customer_phone
       FROM sales s
       JOIN products p ON s.product_id = p.id
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN customers cust ON s.customer_id = cust.id
       WHERE s.customer_id = $1
       ORDER BY s.date_sold DESC`,
      [customerId]
    );
    return result.rows;
  }
};

module.exports = Sale;