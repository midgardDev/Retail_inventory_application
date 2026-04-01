const express = require('express');
const cors = require('cors');
const pool = require('./config/database');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const authMiddleware = require('./middleware/auth');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const brandRoutes = require('./routes/brandRoutes');
const customerRoutes = require('./routes/customerRoutes');
const saleRoutes = require('./routes/saleRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const restockRoutes = require('./routes/restockRoutes');
const settingRoutes = require('./routes/settingRoutes');
const reportRoutes = require('./routes/reportRoutes');
const creditRoutes = require('./routes/creditRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/auth/profile', authMiddleware);
app.use('/api/auth/change-password', authMiddleware);
app.use('/api/products', productRoutes); 
app.use('/api/categories', categoryRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/restocks', restockRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/credit', creditRoutes);


app.get('/', (req, res) => {
  res.json({ message: 'PALTECH API is running' });
});

// Database test route
app.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() as current_time');
    res.json({ 
      success: true, 
      message: 'Database connection successful',
      time: result.rows[0].current_time 
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      message: 'Database connection failed',
      error: err.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Available APIs:`);
  console.log(`- Auth: http://localhost:${PORT}/api/auth`);
  console.log(`- Products: http://localhost:${PORT}/api/products`);
  console.log(`- Categories: http://localhost:${PORT}/api/categories`);
  console.log(`- Brands: http://localhost:${PORT}/api/brands`);
  console.log(`- Customers: http://localhost:${PORT}/api/customers`);
  console.log(`- Sales: http://localhost:${PORT}/api/sales`);
  console.log(`- Expenses: http://localhost:${PORT}/api/expenses`);
  console.log(`- Restocks: http://localhost:${PORT}/api/restocks`);
  console.log(`- Settings: http://localhost:${PORT}/api/settings`);
  console.log(`- Reports: http://localhost:${PORT}/api/reports`);
  console.log(`- Credits: http://localhost:${PORT}/api/credit`);
});