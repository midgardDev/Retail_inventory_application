const pool = require('../config/database');
const Setting = require('./Setting');

const Report = {
  // Calculate profit for a date range
  async calculateProfit(startDate, endDate) {
    try {
      // Get total revenue from sales
      const salesResult = await pool.query(
        `SELECT 
           COALESCE(SUM(total_amount), 0) as total_revenue,
           COALESCE(SUM(quantity_sold), 0) as total_items_sold
         FROM sales
         WHERE DATE(date_sold) BETWEEN $1 AND $2`,
        [startDate, endDate]
      );

      // Get cost of goods sold (COGS)
      const cogsResult = await pool.query(
        `SELECT COALESCE(SUM(p.buying_price * s.quantity_sold), 0) as total_cogs
         FROM sales s
         JOIN products p ON s.product_id = p.id
         WHERE DATE(s.date_sold) BETWEEN $1 AND $2`,
        [startDate, endDate]
      );

      // Get total expenses
      const expensesResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total_expenses
         FROM expenses
         WHERE DATE(date) BETWEEN $1 AND $2`,
        [startDate, endDate]
      );

      const totalRevenue = parseFloat(salesResult.rows[0].total_revenue);
      const totalCogs = parseFloat(cogsResult.rows[0].total_cogs);
      const totalExpenses = parseFloat(expensesResult.rows[0].total_expenses);
      const grossProfit = totalRevenue - totalCogs;
      const netProfit = grossProfit - totalExpenses;

      return {
        totalRevenue,
        totalCogs,
        grossProfit,
        totalExpenses,
        netProfit,
        totalItemsSold: parseInt(salesResult.rows[0].total_items_sold)
      };
    } catch (error) {
      console.error('Error calculating profit:', error);
      throw error;
    }
  },

  // Get sales report by period
async getSalesReport(period = 'daily') {
  try {
    let selectPeriod = '';
    let groupBy = '';
    let orderBy = '';
    let dateFilter = '';

    switch (period) {

      
      case 'daily':
        selectPeriod = "TO_CHAR(date_sold, 'HH24:00') as period";
        groupBy = "GROUP BY TO_CHAR(date_sold, 'HH24:00')";
        orderBy = "ORDER BY period";
        dateFilter = "WHERE DATE(date_sold) = CURRENT_DATE";
        break;

      
      case 'weekly':
        selectPeriod = "TO_CHAR(date_sold, 'YYYY-MM-DD') as period";
        groupBy = "GROUP BY TO_CHAR(date_sold, 'YYYY-MM-DD')";
        orderBy = "ORDER BY period";
        dateFilter = "WHERE date_sold >= CURRENT_DATE - INTERVAL '7 days'";
        break;

      
      case 'monthly':
        selectPeriod = "TO_CHAR(date_sold, 'YYYY-MM-DD') as period";
        groupBy = "GROUP BY TO_CHAR(date_sold, 'YYYY-MM-DD')";
        orderBy = "ORDER BY period";
        dateFilter = `
          WHERE EXTRACT(YEAR FROM date_sold) = EXTRACT(YEAR FROM CURRENT_DATE)
          AND EXTRACT(MONTH FROM date_sold) = EXTRACT(MONTH FROM CURRENT_DATE)
        `;
        break;

      
      case 'yearly':
        selectPeriod = "TO_CHAR(date_sold, 'Month') as period";
        groupBy = "GROUP BY TO_CHAR(date_sold, 'Month')";
        orderBy = "ORDER BY MIN(date_sold)";
        dateFilter = `
          WHERE EXTRACT(YEAR FROM date_sold) = EXTRACT(YEAR FROM CURRENT_DATE)
        `;
        break;

      default:
        selectPeriod = "TO_CHAR(date_sold, 'HH24:00') as period";
        groupBy = "GROUP BY TO_CHAR(date_sold, 'HH24:00')";
        orderBy = "ORDER BY period";
        dateFilter = "WHERE DATE(date_sold) = CURRENT_DATE";
    }

    const result = await pool.query(`
      SELECT
        ${selectPeriod},
        COUNT(*) as transaction_count,
        COALESCE(SUM(quantity_sold), 0) as total_items_sold,
        COALESCE(SUM(total_amount), 0) as total_revenue,
        COALESCE(AVG(total_amount), 0) as average_sale
      FROM sales
      ${dateFilter}
      ${groupBy}
      ${orderBy}
    `);

    return {
      period,
      salesData: result.rows
    };

  } catch (error) {
    console.error('Error getting sales report:', error);
    throw error;
  }
},

  // Get inventory report
  async getInventoryReport() {
    try {
      const inventory = await pool.query(
        `SELECT 
           p.id,
           p.name,
           c.category_name,
           b.brand_name,
           p.quantity_in_stock,
           p.buying_price,
           p.selling_price,
           (p.quantity_in_stock * p.buying_price) as total_investment,
           (p.selling_price - p.buying_price) as profit_margin
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         ORDER BY p.quantity_in_stock ASC`
      );

      const summary = await pool.query(
        `SELECT 
           COUNT(*) as total_products,
           COALESCE(SUM(quantity_in_stock), 0) as total_items,
           COALESCE(SUM(quantity_in_stock * buying_price), 0) as total_investment
         FROM products`
      );

      return {
        inventory: inventory.rows,
        summary: {
          totalProducts: parseInt(summary.rows[0].total_products),
          totalItems: parseInt(summary.rows[0].total_items),
          totalInvestment: parseFloat(summary.rows[0].total_investment)
        }
      };
    } catch (error) {
      console.error('Error getting inventory report:', error);
      throw error;
    }
  },

  // Get top customers
  async getTopCustomers(limit = 5, period = 'all') {
    try {
      let dateCondition = '';
      
      if (period !== 'all') {
        if (period === 'daily') {
          dateCondition = "AND DATE(s.date_sold) = CURRENT_DATE";
        } else if (period === 'weekly') {
          dateCondition = "AND s.date_sold >= CURRENT_DATE - INTERVAL '7 days'";
        } else if (period === 'monthly') {
          dateCondition = "AND s.date_sold >= CURRENT_DATE - INTERVAL '30 days'";
        } else if (period === 'yearly') {
          dateCondition = "AND s.date_sold >= CURRENT_DATE - INTERVAL '365 days'";
        }
      }
      
      const result = await pool.query(
        `SELECT 
           c.id,
           c.name,
           c.phone,
           COUNT(s.id) as total_purchases,
           COALESCE(SUM(s.total_amount), 0) as total_spent,
           MAX(s.date_sold) as last_purchase_date,
           COALESCE(AVG(s.total_amount), 0) as avg_purchase_value
         FROM customers c
         JOIN sales s ON c.id = s.customer_id
         WHERE s.customer_id IS NOT NULL
         ${dateCondition}
         GROUP BY c.id, c.name, c.phone
         ORDER BY total_spent DESC
         LIMIT $1`,
        [limit]
      );
      
      return result.rows;
    } catch (error) {
      console.error('Error getting top customers:', error);
      throw error;
    }
  },

  // Get financial report (Profit & Loss)
  async getFinancialReport(startDate, endDate) {
    try {
      // Get profit data
      const profitData = await this.calculateProfit(startDate, endDate);
      
      // Get restock costs
      const restocksResult = await pool.query(
        `SELECT COALESCE(SUM(quantity_added * cost_price), 0) as total_restock_cost
         FROM restocks 
         WHERE DATE(date_added) BETWEEN $1 AND $2`,
        [startDate, endDate]
      );

      return {
        ...profitData,
        totalRestockCost: parseFloat(restocksResult.rows[0].total_restock_cost)
      };
    } catch (error) {
      console.error('Error getting financial report:', error);
      throw error;
    }
  },

  // Get low stock report
  async getLowStockReport() {
    try {
      // Get threshold from settings
      const threshold = await Setting.getLowStockThreshold();
      
      const lowStockProducts = await pool.query(
        `SELECT
           p.id,
           p.name,
           c.category_name,
           b.brand_name,
           p.quantity_in_stock,
           p.selling_price,
           p.buying_price,
           (p.selling_price - p.buying_price) as profit_margin
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         WHERE p.quantity_in_stock <= $1 
         ORDER BY p.quantity_in_stock ASC`,
        [threshold]
      );

      return {
        lowStockProducts: lowStockProducts.rows,
        threshold
      };
    } catch (error) {
      console.error('Error getting low stock report:', error);
      throw error;
    }
  },

  // Get top selling products
  async getTopSellingProducts(limit = 5) {
    try {
      const topProducts = await pool.query(
        `SELECT 
           p.id,
           p.name,
           c.category_name,
           b.brand_name,
           COALESCE(SUM(s.quantity_sold), 0) as total_sold,
           COALESCE(SUM(s.total_amount), 0) as total_revenue,
           p.selling_price,
           p.buying_price,
           (p.selling_price - p.buying_price) * COALESCE(SUM(s.quantity_sold), 0) as total_profit
         FROM sales s
         JOIN products p ON s.product_id = p.id
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         GROUP BY p.id, p.name, c.category_name, b.brand_name, p.selling_price, p.buying_price
         ORDER BY total_sold DESC
         LIMIT $1`,
        [limit]
      );

      return topProducts.rows;
    } catch (error) {
      console.error('Error getting top selling products:', error);
      throw error;
    }
  },

  // Get dashboard summary
  async getDashboardSummary() {
    try {
      // Today's sales
      const today = new Date().toISOString().split('T')[0];
      const todaySales = await pool.query(
        `SELECT 
           COALESCE(SUM(total_amount), 0) as total_sales,
           COUNT(*) as transaction_count
         FROM sales 
         WHERE DATE(date_sold) = $1`,
        [today]
      );

      // Total products
      const totalProducts = await pool.query(
        'SELECT COUNT(*) as count FROM products'
      );

      // Low stock count
      const threshold = await Setting.getLowStockThreshold();
      const lowStock = await pool.query(
        'SELECT COUNT(*) as count FROM products WHERE quantity_in_stock <= $1',
        [threshold]
      );

      // Total customers
      const totalCustomers = await pool.query(
        'SELECT COUNT(*) as count FROM customers'
      );

      // Recent sales
      const recentSales = await pool.query(
        `SELECT s.*, p.name as product_name, cust.name as customer_name
         FROM sales s
         JOIN products p ON s.product_id = p.id
         LEFT JOIN customers cust ON s.customer_id = cust.id
         ORDER BY s.date_sold DESC
         LIMIT 5`
      );

      return {
        todaySales: {
          total: parseFloat(todaySales.rows[0].total_sales),
          transactions: parseInt(todaySales.rows[0].transaction_count)
        },
        totalProducts: parseInt(totalProducts.rows[0].count),
        lowStockCount: parseInt(lowStock.rows[0].count),
        totalCustomers: parseInt(totalCustomers.rows[0].count),
        recentSales: recentSales.rows
      };
    } catch (error) {
      console.error('Error getting dashboard summary:', error);
      throw error;
    }
  }
};

module.exports = Report;