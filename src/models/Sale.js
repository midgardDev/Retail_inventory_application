const pool = require('../config/database');

const Sale = {
  // Create a new sale 
  async create(saleData) {
    const {
      product_id,
      quantity_sold,
      selling_price_at_time,
      customer_id = null,
      payment_status = 'cash',
      amount_paid = 0
    } = saleData;

    const total_amount = quantity_sold * selling_price_at_time;
    const amountPaidNum = parseFloat(amount_paid) || 0;
    
    // Calculate balance due based on payment status
    let balance_due = 0;
    let finalPaymentStatus = payment_status;
    
    if (payment_status === 'credit') {
      balance_due = total_amount;
      finalPaymentStatus = 'credit';
    } else if (payment_status === 'partial') {
      balance_due = total_amount - amountPaidNum;
      finalPaymentStatus = 'partial';
    } else {
      balance_due = 0;
      finalPaymentStatus = 'paid';
    }
    
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Record a sale 
      const saleResult = await client.query(
        `INSERT INTO sales 
         (product_id, quantity_sold, selling_price_at_time, total_amount, date_sold, 
          customer_id, payment_status, amount_paid, balance_due) 
         VALUES ($1, $2, $3, $4, NOW(), $5, $6, $7, $8) 
         RETURNING *`,
        [product_id, quantity_sold, selling_price_at_time, total_amount, 
         customer_id, finalPaymentStatus, amountPaidNum, balance_due]
      );
      
      const sale = saleResult.rows[0];
      
      // Reduce product stock
      await client.query(
        'UPDATE products SET quantity_in_stock = quantity_in_stock - $1 WHERE id = $2',
        [quantity_sold, product_id]
      );
      
      // Update customer balance
      if (balance_due > 0 && customer_id) {
        const customer = await client.query(
          'SELECT current_balance FROM customers WHERE id = $1',
          [customer_id]
        );
        
        const previous_balance = parseFloat(customer.rows[0].current_balance) || 0;
        const new_balance = previous_balance + balance_due;
        
        await client.query(
          'UPDATE customers SET current_balance = $1, last_credit_used = NOW() WHERE id = $2',
          [new_balance, customer_id]
        );
        
        // Record credit transaction
        await client.query(
          `INSERT INTO credit_transactions 
           (customer_id, sale_id, transaction_type, amount, previous_balance, new_balance, notes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            customer_id, 
            sale.id, 
            'debit', 
            balance_due, 
            previous_balance, 
            new_balance, 
            payment_status === 'credit' ? 'Sale on credit' : 'Partial payment sale'
          ]
        );
      }
      
      await client.query('COMMIT');
      
      return sale;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Record payment against a sale
  async recordPayment(saleId, paymentAmount) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get sale details
      const sale = await client.query(
        'SELECT * FROM sales WHERE id = $1',
        [saleId]
      );
      
      if (sale.rows.length === 0) {
        throw new Error('Sale not found');
      }
      
      const currentSale = sale.rows[0];
      
      // Check if sale has balance due
      if (parseFloat(currentSale.balance_due) <= 0) {
        throw new Error('This sale has no outstanding balance');
      }
      
      const newBalanceDue = parseFloat(currentSale.balance_due) - paymentAmount;
      const newPaymentStatus = newBalanceDue <= 0 ? 'paid' : 'partial';
      
      // Update sale
      await client.query(
        `UPDATE sales 
         SET amount_paid = amount_paid + $1, 
             balance_due = $2,
             payment_status = $3
         WHERE id = $4`,
        [paymentAmount, newBalanceDue, newPaymentStatus, saleId]
      );
      
      // If customer exists, update their balance
      if (currentSale.customer_id) {
        const customer = await client.query(
          'SELECT current_balance FROM customers WHERE id = $1',
          [currentSale.customer_id]
        );
        
        const previous_balance = parseFloat(customer.rows[0].current_balance);
        const new_balance = Math.max(0, previous_balance - paymentAmount);
        
        await client.query(
          'UPDATE customers SET current_balance = $1 WHERE id = $2',
          [new_balance, currentSale.customer_id]
        );
        
        // Record payment transaction
        await client.query(
          `INSERT INTO credit_transactions 
           (customer_id, sale_id, transaction_type, amount, previous_balance, new_balance, notes, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [
            currentSale.customer_id, 
            saleId, 
            'payment', 
            paymentAmount, 
            previous_balance, 
            new_balance, 
            'Payment received'
          ]
        );
      }
      
      await client.query('COMMIT');
      
      return {
        success: true,
        newBalanceDue,
        paymentStatus: newPaymentStatus
      };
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
         COALESCE(SUM(amount_paid), 0) as daily_total,
         COUNT(*) as transaction_count,
         COALESCE(SUM(quantity_sold), 0) as items_sold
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