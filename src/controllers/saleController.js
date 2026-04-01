const Sale = require('../models/Sale');
const Product = require('../models/Product');

const saleController = {
  // Record a new sale 
async recordSale(req, res) {
  try {
    const { 
      product_id, 
      quantity_sold, 
      selling_price_at_time, 
      customer_id = null,
      payment_status = 'cash',
      amount_paid = 0
    } = req.body;
    
    // Validate required fields
    if (!product_id || !quantity_sold || !selling_price_at_time) {
      return res.status(400).json({
        success: false,
        error: 'Product ID, quantity sold, and selling price are required'
      });
    }
    
    // Check if product exists and has enough stock
    const product = await Product.findById(product_id);
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }
    
    if (product.quantity_in_stock < quantity_sold) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient stock available'
      });
    }
    
    // Record a sale 
    const sale = await Sale.create({
      product_id,
      quantity_sold,
      selling_price_at_time,
      customer_id,
      payment_status,  
      amount_paid      
    });
    
    res.status(201).json({
      success: true,
      saleId: sale.id,
      message: 'Sale recorded successfully'
    });
  } catch (error) {
    console.error('Error recording sale:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
},

  // Get all sales
  async getAllSales(req, res) {
    try {
      const sales = await Sale.findAll();
      
      res.json({
        success: true,
        sales
      });
    } catch (error) {
      console.error('Error getting sales:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get filtered sales by customer type
  async getFilteredSales(req, res) {
    try {
      const { filterType = 'all' } = req.query;
      const sales = await Sale.findByCustomerType(filterType);
      
      res.json({
        success: true,
        sales
      });
    } catch (error) {
      console.error('Error getting filtered sales:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get recent sales
  async getRecentSales(req, res) {
    try {
      const { limit = 5 } = req.query;
      const sales = await Sale.findRecent(parseInt(limit));
      
      res.json({
        success: true,
        sales
      });
    } catch (error) {
      console.error('Error getting recent sales:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get sales by date range
  async getSalesReport(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Start date and end date are required'
        });
      }
      
      const sales = await Sale.findByDateRange(startDate, endDate);
      
      // Calculate totals 
      const totalRevenue = sales.reduce((sum, sale) => sum + (sale.total_amount || 0), 0);
      const totalItemsSold = sales.reduce((sum, sale) => sum + (sale.quantity_sold || 0), 0);
      
      res.json({
        success: true,
        sales,
        summary: {
          totalRevenue,
          totalItemsSold,
          totalTransactions: sales.length
        }
      });
    } catch (error) {
      console.error('Error getting sales report:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get daily sales
  async getDailySales(req, res) {
    try {
      const { date } = req.query;
      const dailySales = await Sale.getDailySales(date);
      
      res.json({
        success: true,
        dailySales: dailySales || {
          daily_total: 0,
          transaction_count: 0,
          items_sold: 0
        }
      });
    } catch (error) {
      console.error('Error getting daily sales:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get sales by customer
  async getSalesByCustomer(req, res) {
    try {
      const { customerId } = req.params;
      const sales = await Sale.findByCustomerId(customerId);
      
      res.json({
        success: true,
        sales
      });
    } catch (error) {
      console.error('Error getting sales by customer:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Check products
  async debugCheckProducts(req, res) {
    try {
      const products = await Product.findAll();
      
      res.json({
        success: true,
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          quantity_in_stock: p.quantity_in_stock
        }))
      });
    } catch (error) {
      console.error('Error checking products:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = saleController;