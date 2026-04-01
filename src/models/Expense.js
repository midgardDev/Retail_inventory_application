const pool = require('../config/database');

const Expense = {
  // Create a new expense
  async create(expenseData) {
    const { reason, amount } = expenseData;
    const result = await pool.query(
      `INSERT INTO expenses (reason, amount, date) 
       VALUES ($1, $2, NOW()) RETURNING *`,
      [reason, amount]
    );
    return result.rows[0];
  },

  // Get all expenses
  async findAll() {
    const result = await pool.query(
      'SELECT * FROM expenses ORDER BY date DESC'
    );
    return result.rows;
  },

  // Get expenses by date range
  async findByDateRange(startDate, endDate) {
    const result = await pool.query(
      `SELECT * FROM expenses 
       WHERE DATE(date) BETWEEN $1 AND $2 
       ORDER BY date DESC`,
      [startDate, endDate]
    );
    return result.rows;
  },

  // Get expenses with total
  async findByDateRangeWithTotal(startDate, endDate) {
    const result = await pool.query(
      `SELECT *, 
        SUM(amount) OVER() as total_expenses
       FROM expenses 
       WHERE DATE(date) BETWEEN $1 AND $2 
       ORDER BY date DESC`,
      [startDate, endDate]
    );
    
    const rows = result.rows;
    const totalExpenses = rows.length > 0 ? parseFloat(rows[0].total_expenses) : 0;
    
    return {
      expenses: rows,
      totalExpenses
    };
  },

  async update(expenseId, expenseData) {
      const { reason, amount } = expenseData;
      const result = await pool.query(
        `UPDATE expenses 
        SET reason = $1, amount = $2
        WHERE id = $3 
        RETURNING *`,
        [reason, amount, expenseId]
      );
      return result.rows[0];
    },

  // Delete expense
  async delete(expenseId) {
    await pool.query('DELETE FROM expenses WHERE id = $1', [expenseId]);
    return true;
  },

  // Get expense by ID
  async findById(expenseId) {
    const result = await pool.query(
      'SELECT * FROM expenses WHERE id = $1',
      [expenseId]
    );
    return result.rows[0];
  }
};

module.exports = Expense;