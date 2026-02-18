const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Test database connection
const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('Connected to PostgreSQL database successfully');
    client.release();
  } catch (err) {
    console.error('Error connecting to PostgreSQL:', err.message);
    console.log('Check your:');
    console.log('PostgreSQL service is running');
    console.log('Database name is correct');
    console.log('Username/password in .env file');
  }
};

testConnection();

module.exports = pool;