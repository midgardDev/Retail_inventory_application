const Expense = require('../models/Expense');

const expenseController = {
  // Add a new expense
  async addExpense(req, res) {
    try {
      const { reason, amount } = req.body;
      
      if (!reason || !amount) {
        return res.status(400).json({
          success: false,
          error: 'Reason and amount are required'
        });
      }

      if (amount <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Amount must be greater than 0'
        });
      }

      const expense = await Expense.create({ reason, amount });
      
      res.status(201).json({
        success: true,
        expenseId: expense.id,
        message: 'Expense added successfully'
      });
    } catch (error) {
      console.error('Error adding expense:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get all expenses
  async getAllExpenses(req, res) {
    try {
      const expenses = await Expense.findAll();
      
      res.json({
        success: true,
        expenses
      });
    } catch (error) {
      console.error('Error getting expenses:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get expenses by date range
  async getExpensesByDateRange(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Start date and end date are required'
        });
      }

      const result = await Expense.findByDateRangeWithTotal(startDate, endDate);
      
      res.json({
        success: true,
        expenses: result.expenses,
        totalExpenses: result.totalExpenses
      });
    } catch (error) {
      console.error('Error getting expenses by date range:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update expense
  async updateExpense(req, res) {
    try {
      const { id } = req.params;
      const { reason, amount } = req.body;

      // Check if expense exists
      const existingExpense = await Expense.findById(id);
      if (!existingExpense) {
        return res.status(404).json({
          success: false,
          error: 'Expense not found'
        });
      }

      // Validate input
      if (!reason || !amount) {
        return res.status(400).json({
          success: false,
          error: 'Reason and amount are required'
        });
      }

      if (amount <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Amount must be greater than 0'
        });
      }

      const updatedExpense = await Expense.update(id, { reason, amount });
      
      res.json({
        success: true,
        expense: updatedExpense,
        message: 'Expense updated successfully'
      });
    } catch (error) {
      console.error('Error updating expense:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Delete expense
  async deleteExpense(req, res) {
    try {
      const { id } = req.params;
      
      // Check if expense exists
      const expense = await Expense.findById(id);
      if (!expense) {
        return res.status(404).json({
          success: false,
          error: 'Expense not found'
        });
      }

      await Expense.delete(id);
      
      res.json({
        success: true,
        message: 'Expense deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting expense:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get single expense
  async getExpenseById(req, res) {
    try {
      const { id } = req.params;
      const expense = await Expense.findById(id);
      
      if (!expense) {
        return res.status(404).json({
          success: false,
          error: 'Expense not found'
        });
      }
      
      res.json({
        success: true,
        expense
      });
    } catch (error) {
      console.error('Error getting expense:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = expenseController;