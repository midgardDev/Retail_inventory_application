const Customer = require('../models/Customer');

const customerController = {
  // Add a new customer
  async addCustomer(req, res) {
    try {
      const { name, phone } = req.body;
      
      if (!name || !phone) {
        return res.status(400).json({
          success: false,
          error: 'Name and phone are required'
        });
      }

      const customer = await Customer.create({ name, phone });
      
      res.status(201).json({
        success: true,
        customerId: customer.id,
        message: 'Customer added successfully'
      });
    } catch (error) {
      console.error('Error adding customer:', error);
      
      // Handle unique constraint error 
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          error: 'Phone number already exists. Customer might be already registered.'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get all customers
  async getAllCustomers(req, res) {
    try {
      const customers = await Customer.findAll();
      
      res.json({
        success: true,
        customers
      });
    } catch (error) {
      console.error('Error getting customers:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get customer by ID
  async getCustomerById(req, res) {
    try {
      const { id } = req.params;
      const customer = await Customer.findById(id);
      
      if (!customer) {
        return res.status(404).json({
          success: false,
          error: 'Customer not found'
        });
      }
      
      res.json({
        success: true,
        customer
      });
    } catch (error) {
      console.error('Error getting customer:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update customer
  async updateCustomer(req, res) {
    try {
      const { id } = req.params;
      const { name, phone } = req.body;
      
      if (!name || !phone) {
        return res.status(400).json({
          success: false,
          error: 'Name and phone are required'
        });
      }

      await Customer.update(id, { name, phone });
      
      res.json({
        success: true,
        message: 'Customer updated successfully'
      });
    } catch (error) {
      console.error('Error updating customer:', error);
      
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          error: 'Phone number already belongs to another customer.'
        });
      }
      
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Delete customer
  async deleteCustomer(req, res) {
    try {
      const { id } = req.params;
      await Customer.delete(id);
      
      res.json({
        success: true,
        message: 'Customer deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting customer:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get customer's purchase history
  async getCustomerSalesHistory(req, res) {
    try {
      const { id } = req.params;
      const sales = await Customer.getSalesHistory(id);
      
      // Calculate customer stats 
      const totalSpent = sales.reduce((sum, sale) => sum + (sale.total_amount || 0), 0);
      const totalItems = sales.reduce((sum, sale) => sum + (sale.quantity_sold || 0), 0);
      
      res.json({
        success: true,
        sales,
        stats: {
          totalSpent,
          totalItems,
          transactionCount: sales.length
        }
      });
    } catch (error) {
      console.error('Error getting customer sales history:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Search customers
  async searchCustomers(req, res) {
    try {
      const { query } = req.query;
      
      if (!query) {
        return res.status(400).json({
          success: false,
          error: 'Search query is required'
        });
      }
      
      const customers = await Customer.search(query);
      
      res.json({
        success: true,
        customers
      });
    } catch (error) {
      console.error('Error searching customers:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get top customers
  async getTopCustomers(req, res) {
    try {
      const { limit = 5 } = req.query;
      const customers = await Customer.getTopCustomers(parseInt(limit));
      
      res.json({
        success: true,
        customers
      });
    } catch (error) {
      console.error('Error getting top customers:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = customerController;