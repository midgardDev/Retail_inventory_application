const Report = require('../models/Report');

const reportController = {
  // Calculate profit for date range
  async calculateProfit(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Start date and end date are required'
        });
      }

      const profitData = await Report.calculateProfit(startDate, endDate);
      
      res.json({
        success: true,
        profitData
      });
    } catch (error) {
      console.error('Error calculating profit:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get sales report by period
  async getSalesReport(req, res) {
    try {
      const { period = 'daily' } = req.query;
      
      const report = await Report.getSalesReport(period);
      
      res.json({
        success: true,
        ...report
      });
    } catch (error) {
      console.error('Error getting sales report:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get inventory report
  async getInventoryReport(req, res) {
    try {
      const report = await Report.getInventoryReport();
      
      res.json({
        success: true,
        ...report
      });
    } catch (error) {
      console.error('Error getting inventory report:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get top customers
  async getTopCustomers(req, res) {
    try {
      const { limit = 5, period = 'all' } = req.query;
      
      const customers = await Report.getTopCustomers(parseInt(limit), period);
      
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
  },

  // Get financial report
  async getFinancialReport(req, res) {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          error: 'Start date and end date are required'
        });
      }

      const financialData = await Report.getFinancialReport(startDate, endDate);
      
      res.json({
        success: true,
        financialData
      });
    } catch (error) {
      console.error('Error getting financial report:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get low stock report
  async getLowStockReport(req, res) {
    try {
      const report = await Report.getLowStockReport();
      
      res.json({
        success: true,
        ...report
      });
    } catch (error) {
      console.error('Error getting low stock report:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get top selling products
  async getTopSellingProducts(req, res) {
    try {
      const { limit = 5 } = req.query;
      
      const topProducts = await Report.getTopSellingProducts(parseInt(limit));
      
      res.json({
        success: true,
        topProducts
      });
    } catch (error) {
      console.error('Error getting top selling products:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get dashboard summary
  async getDashboardSummary(req, res) {
    try {
      const summary = await Report.getDashboardSummary();
      
      res.json({
        success: true,
        ...summary
      });
    } catch (error) {
      console.error('Error getting dashboard summary:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = reportController;