const pool = require('../config/database');  
const CreditTransaction = require('../models/CreditTransaction');
const Customer = require('../models/Customer');
const Sale = require('../models/Sale');

// Format currency
const formatCurrency = (value) => {
  if (value === undefined || value === null || isNaN(value)) return 'KSH 0';
  return `KSH ${Number(value).toLocaleString()}`;
};

const creditController = {
  // Get credit dashboard summary
  async getCreditDashboard(req, res) {
    try {
      const allCustomers = await Customer.findAllWithCredit();
      const customersWithBalance = allCustomers.filter(c => parseFloat(c.current_balance) > 0);
      
      // Calculate totals
      const totalOutstanding = customersWithBalance.reduce((sum, c) => sum + parseFloat(c.current_balance), 0);
      const totalCreditLimit = customersWithBalance.reduce((sum, c) => sum + parseFloat(c.credit_limit), 0);
      
      res.json({
        success: true,
        summary: {
          totalOutstanding,
          totalCreditLimit,
          customersWithCredit: customersWithBalance.length,
          utilizationRate: totalCreditLimit > 0 ? (totalOutstanding / totalCreditLimit) * 100 : 0
        },
        creditCustomers: customersWithBalance,
        agingReport: [] 
      });
    } catch (error) {
      console.error('Error getting credit dashboard:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Get customer credit history
  async getCustomerCreditHistory(req, res) {
    try {
      const { customerId } = req.params;
      const { limit = 50 } = req.query;
      const transactions = await CreditTransaction.findByCustomerId(customerId, limit);
      const customer = await Customer.findById(customerId);
      const currentBalance = customer ? parseFloat(customer.current_balance) || 0 : 0;
      
      // Calculate total debits and payment
      let totalDebits = 0;
      let totalPayments = 0;
      
      transactions.forEach(t => {
        if (t.transaction_type === 'debit') {
          totalDebits += parseFloat(t.amount);
        } else if (t.transaction_type === 'payment') {
          totalPayments += parseFloat(t.amount);
        }
      });
      
      res.json({
        success: true,
        transactions,
        summary: {
          total_debits: totalDebits,
          total_payments: totalPayments,
          current_balance: currentBalance
        }
      });
    } catch (error) {
      console.error('Error getting credit history:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },
  
  // Record payment against credit
  async recordPayment(req, res) {
    try {
      const { customerId } = req.params;
      const { amount, saleId, notes } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ success: false, error: 'Valid amount required' });
      }
      
      const paymentAmount = parseFloat(amount);
      
      if (saleId) {
        const result = await Sale.recordPayment(saleId, paymentAmount);
        res.json({ success: true, ...result });
      } else {
        const client = await pool.connect();
        
        try {
          await client.query('BEGIN');
          
          // Get all unpaid sales for a customer
          const unpaidSales = await client.query(
            `SELECT id, balance_due, payment_status 
             FROM sales 
             WHERE customer_id = $1 AND payment_status IN ('credit', 'partial') AND balance_due > 0
             ORDER BY date_sold ASC`,
            [customerId]
          );
          
          if (unpaidSales.rows.length === 0) {
            return res.status(400).json({ 
              success: false, 
              error: 'No outstanding sales to apply payment to' 
            });
          }
          
          let remainingPayment = paymentAmount;
          const updatedSales = [];
          
          for (const sale of unpaidSales.rows) {
            if (remainingPayment <= 0) break;
            
            const saleBalance = parseFloat(sale.balance_due);
            const paymentForThisSale = Math.min(remainingPayment, saleBalance);
            const newBalanceDue = saleBalance - paymentForThisSale;
            const newPaymentStatus = newBalanceDue <= 0 ? 'paid' : 'partial';
            
            // Update  sale
            await client.query(
              `UPDATE sales 
               SET amount_paid = amount_paid + $1, 
                   balance_due = $2,
                   payment_status = $3
               WHERE id = $4`,
              [paymentForThisSale, newBalanceDue, newPaymentStatus, sale.id]
            );
            
            updatedSales.push({
              saleId: sale.id,
              amountPaid: paymentForThisSale,
              newBalance: newBalanceDue,
              status: newPaymentStatus
            });
            
            remainingPayment -= paymentForThisSale;
          }
          
          // Update customer's overall balance
          const customer = await client.query(
            'SELECT current_balance FROM customers WHERE id = $1',
            [customerId]
          );
          
          const previous_balance = parseFloat(customer.rows[0].current_balance);
          const new_balance = Math.max(0, previous_balance - paymentAmount);
          
          await client.query(
            'UPDATE customers SET current_balance = $1 WHERE id = $2',
            [new_balance, customerId]
          );
          
          // Record payment transaction
          await client.query(
            `INSERT INTO credit_transactions 
             (customer_id, sale_id, transaction_type, amount, previous_balance, new_balance, notes, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
            [
              customerId, 
              null, 
              'payment', 
              paymentAmount, 
              previous_balance, 
              new_balance, 
              notes || `Payment received (applied to ${updatedSales.length} sale(s))`
            ]
          );
          
          await client.query('COMMIT');
          
          res.json({ 
            success: true, 
            message: `Payment of ${formatCurrency(paymentAmount)} recorded successfully`,
            paymentAppliedTo: updatedSales,
            remainingBalance: new_balance
          });
          
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }
      }
    } catch (error) {
      console.error('Error recording payment:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Update credit limit
  async updateCreditLimit(req, res) {
    try {
      const { customerId } = req.params;
      const { creditLimit } = req.body;
      
      if (creditLimit === undefined || creditLimit < 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Valid credit limit is required' 
        });
      }
      
      const customer = await Customer.setCreditLimit(customerId, parseFloat(creditLimit));
      
      res.json({
        success: true,
        customer,
        message: `Credit limit updated to KSH ${creditLimit.toLocaleString()}`
      });
    } catch (error) {
      console.error('Error updating credit limit:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Toggle credit hold
  async toggleCreditHold(req, res) {
    try {
      const { customerId } = req.params;
      const { hold } = req.body;
      
      const customer = await Customer.toggleCreditHold(customerId, hold === true);
      
      res.json({
        success: true,
        customer,
        message: hold ? 'Customer placed on credit hold' : 'Credit hold removed'
      });
    } catch (error) {
      console.error('Error toggling credit hold:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Get customer balance summary
  async getCustomerBalance(req, res) {
    try {
      const { customerId } = req.params;
      
      const customer = await Customer.findById(customerId);
      if (!customer) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }
      
      const currentBalance = parseFloat(customer.current_balance) || 0;
      const creditLimit = parseFloat(customer.credit_limit) || 0;
      
      // Get unpaid sales for this customer
      const unpaidSales = await pool.query(
        `SELECT id, total_amount, balance_due, date_sold
         FROM sales
         WHERE customer_id = $1 AND payment_status IN ('credit', 'partial') AND balance_due > 0
         ORDER BY date_sold ASC`,
        [customerId]
      );
      
      res.json({
        success: true,
        customer: {
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          current_balance: currentBalance,
          credit_limit: creditLimit,
          credit_hold: customer.credit_hold,
          credit_available: Math.max(0, creditLimit - currentBalance),
          unpaid_sales: unpaidSales.rows
        }
      });
    } catch (error) {
      console.error('Error getting customer balance:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }
};

module.exports = creditController;