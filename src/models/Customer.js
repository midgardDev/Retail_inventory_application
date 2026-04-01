const pool = require('../config/database');

const Customer = {
  // Create a new customer
  async create(customerData) {
    const { name, phone } = customerData;
    const result = await pool.query(
      'INSERT INTO customers (name, phone, credit_limit, current_balance, credit_hold) VALUES ($1, $2, 0, 0, false) RETURNING *',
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

  // Update  balance
  async updateBalance(customerId, amount, operation = 'add') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Get current balance
      const current = await client.query(
        'SELECT current_balance, credit_limit FROM customers WHERE id = $1',
        [customerId]
      );
      
      let currentBalance = parseFloat(current.rows[0].current_balance) || 0;
      let newBalance;
      
      if (operation === 'add') {
        newBalance = currentBalance + parseFloat(amount);
        
        // Check credit limit
        const creditLimit = parseFloat(current.rows[0].credit_limit) || 0;
        if (creditLimit > 0 && newBalance > creditLimit) {
          throw new Error(`Credit limit exceeded. Limit: ${creditLimit}, Current balance would be: ${newBalance}`);
        }
      } else {
        newBalance = currentBalance - parseFloat(amount);
        newBalance = Math.max(0, newBalance);
      }
      
      // Update balance
      await client.query(
        'UPDATE customers SET current_balance = $1, last_credit_used = NOW() WHERE id = $2',
        [newBalance, customerId]
      );
      
      await client.query('COMMIT');
      return newBalance;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Set credit limit
  async setCreditLimit(customerId, limit) {
    const result = await pool.query(
      'UPDATE customers SET credit_limit = $1 WHERE id = $2 RETURNING *',
      [limit, customerId]
    );
    return result.rows[0];
  },

  // Toggle credit hold
  async toggleCreditHold(customerId, hold) {
    const result = await pool.query(
      'UPDATE customers SET credit_hold = $1 WHERE id = $2 RETURNING *',
      [hold, customerId]
    );
    return result.rows[0];
  },

  // Get customers with credit info
  async findAllWithCredit() {
    const result = await pool.query(
      `SELECT 
         c.*,
         CASE 
           WHEN c.current_balance > c.credit_limit AND c.credit_limit > 0 THEN 'over_limit'
           WHEN c.credit_hold THEN 'on_hold'
           WHEN c.current_balance > 0 THEN 'has_balance'
           ELSE 'active'
         END as credit_status
       FROM customers c
       ORDER BY c.current_balance DESC`
    );
    return result.rows;
  },

  // Delete customer
  async delete(customerId) {
    await pool.query(
      'UPDATE sales SET customer_id = NULL WHERE customer_id = $1',
      [customerId]
    );
    
    // Delete customer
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
         s.payment_status,
         s.balance_due,
         s.amount_paid,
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
         MAX(s.date_sold) as last_purchase_date,
         c.current_balance
       FROM customers c
       JOIN sales s ON c.id = s.customer_id
       WHERE s.customer_id IS NOT NULL
       GROUP BY c.id, c.name, c.phone, c.current_balance
       ORDER BY total_spent DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }
};

module.exports = Customer;