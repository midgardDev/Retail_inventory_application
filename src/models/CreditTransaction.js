const pool = require('../config/database');

const CreditTransaction = {
  // Create a new credit transaction
  async create(transactionData) {
    const {
      customer_id,
      sale_id,
      transaction_type,
      amount,
      previous_balance,
      new_balance,
      notes,
      reference,
      created_by
    } = transactionData;

    const result = await pool.query(
      `INSERT INTO credit_transactions 
       (customer_id, sale_id, transaction_type, amount, previous_balance, new_balance, notes, reference, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       RETURNING *`,
      [customer_id, sale_id, transaction_type, amount, previous_balance, new_balance, notes, reference, created_by]
    );

    return result.rows[0];
  },

  // Get transactions for a customer
  async findByCustomerId(customerId, limit = 50) {
    const result = await pool.query(
      `SELECT ct.*, s.id as sale_reference, s.total_amount as sale_amount, s.date_sold as sale_date
       FROM credit_transactions ct
       LEFT JOIN sales s ON ct.sale_id = s.id
       WHERE ct.customer_id = $1
       ORDER BY ct.created_at DESC
       LIMIT $2`,
      [customerId, limit]
    );
    return result.rows;
  },

  // Get customer credit summary
  async getCustomerSummary(customerId) {
    const result = await pool.query(
      `SELECT 
         COALESCE(SUM(CASE WHEN transaction_type = 'debit' THEN amount ELSE 0 END), 0) as total_debits,
         COALESCE(SUM(CASE WHEN transaction_type IN ('credit', 'payment') THEN amount ELSE 0 END), 0) as total_payments,
         COALESCE(SUM(CASE WHEN transaction_type = 'debit' THEN amount ELSE -amount END), 0) as current_balance
       FROM credit_transactions
       WHERE customer_id = $1`,
      [customerId]
    );
    return result.rows[0];
  },

  // Get all customers with credit balances
  async getCreditCustomers() {
    const result = await pool.query(
      `SELECT 
         c.id,
         c.name,
         c.phone,
         c.credit_limit,
         c.current_balance,
         c.credit_hold,
         MAX(ct.created_at) as last_transaction,
         COUNT(CASE WHEN ct.transaction_type = 'debit' THEN 1 END) as outstanding_sales_count
       FROM customers c
       JOIN credit_transactions ct ON c.id = ct.customer_id
       WHERE c.current_balance > 0
       GROUP BY c.id, c.name, c.phone, c.credit_limit, c.current_balance, c.credit_hold
       ORDER BY c.current_balance DESC`
    );
    return result.rows;
  },

  // Get aging report
  async getAgingReport() {
    const result = await pool.query(
      `WITH aging AS (
         SELECT 
           c.id as customer_id,
           c.name,
           c.phone,
           c.current_balance,
           c.credit_limit,
           s.id as sale_id,
           s.total_amount,
           s.date_sold,
           EXTRACT(DAY FROM NOW() - s.date_sold) as days_outstanding
         FROM customers c
         JOIN sales s ON c.id = s.customer_id
         WHERE s.payment_status = 'credit' AND s.balance_due > 0
       )
       SELECT 
         customer_id,
         name,
         phone,
         current_balance,
         credit_limit,
         SUM(CASE WHEN days_outstanding <= 30 THEN balance_due ELSE 0 END) as current,
         SUM(CASE WHEN days_outstanding BETWEEN 31 AND 60 THEN balance_due ELSE 0 END) as days_30_60,
         SUM(CASE WHEN days_outstanding BETWEEN 61 AND 90 THEN balance_due ELSE 0 END) as days_60_90,
         SUM(CASE WHEN days_outstanding > 90 THEN balance_due ELSE 0 END) as days_90_plus
       FROM aging
       GROUP BY customer_id, name, phone, current_balance, credit_limit`
    );
    return result.rows;
  }
};

module.exports = CreditTransaction;