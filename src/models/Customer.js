const pool = require('../config/database');

const Customer = {
  // Create a new customer
  async create(customerData) {
    const { name, phone } = customerData;
    const result = await pool.query(
      'INSERT INTO customers (name, phone) VALUES ($1, $2) RETURNING *',
      [name, phone]
    );
    return result.rows[0];
  },

  // Get all customers
  async findAll() {
    const result = await pool.query(
      'SELECT * FROM customers ORDER BY name'
    );
    return result.rows;
  },

  // Get customer by ID
  async findById(customerId) {
    const result = await pool.query(
      'SELECT * FROM customers WHERE id = $1',
      [customerId]
    );
    return result.rows[0];
  },

  // Get customer by name
  async findByName(name) {
    const result = await pool.query(
      'SELECT * FROM customers WHERE name = $1',
      [name]
    );
    return result.rows[0];
  },

  // Update customer
  async update(customerId, customerData) {
    const { name, phone } = customerData;
    await pool.query(
      'UPDATE customers SET name = $1, phone = $2 WHERE id = $3',
      [name, phone, customerId]
    );
    return true;
  },

  // Delete customer
  async delete(customerId) {
    // First, set customer_id to NULL in sales
    await pool.query(
      'UPDATE sales SET customer_id = NULL WHERE customer_id = $1',
      [customerId]
    );
    
    // Delete the customer
    await pool.query('DELETE FROM customers WHERE id = $1', [customerId]);
    return true;
  },

  // Get customer's purchase history
async getSalesHistory(customerId) {
  const result = await pool.query(
    `SELECT 
       s.id,
       s.quantity_sold,
       s.selling_price_at_time,
       s.total_amount,
       s.date_sold,
       p.name AS product_name,
       cat.category_name,
       b.brand_name
     FROM sales s
     JOIN products p ON s.product_id = p.id
     LEFT JOIN categories cat ON p.category_id = cat.id
     LEFT JOIN brands b ON p.brand_id = b.id
     WHERE s.customer_id = $1
     ORDER BY s.date_sold DESC`,
    [customerId]
  );
  return result.rows;
},


  // Search customers by name or phone
  async search(searchTerm) {
    const result = await pool.query(
      `SELECT * FROM customers
       WHERE name ILIKE $1 OR phone ILIKE $2
       ORDER BY name`,
      [`%${searchTerm}%`, `%${searchTerm}%`]
    );
    return result.rows;
  },

  // Get top customers
  async getTopCustomers(limit = 5) {
    const result = await pool.query(
      `SELECT 
         c.id,
         c.name,
         c.phone,
         COUNT(s.id) as total_purchases,
         SUM(s.total_amount) as total_spent,
         MAX(s.date_sold) as last_purchase_date
       FROM customers c
       JOIN sales s ON c.id = s.customer_id
       WHERE s.customer_id IS NOT NULL
       GROUP BY c.id, c.name, c.phone
       ORDER BY total_spent DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }
};

module.exports = Customer;