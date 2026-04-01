const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const User = {
  // Create a new user
  async create(userData) {
    try {
      const { username, password, full_name, email, role = 'employee' } = userData;
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const result = await pool.query(
        `INSERT INTO users (username, password_hash, full_name, email, role, is_active) 
         VALUES ($1, $2, $3, $4, $5, true) 
         RETURNING id, username, full_name, email, role`,
        [username, hashedPassword, full_name, email, role]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  // Find user by username
  async findByUsername(username) {
    try {
      const result = await pool.query(
        'SELECT * FROM users WHERE username = $1',
        [username]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error finding user:', error);
      throw error;
    }
  },

  // Find user by ID
  async findById(userId) {
    try {
      const result = await pool.query(
        'SELECT id, username, full_name, email, role, is_active, password_hash, created_at FROM users WHERE id = $1',
        [userId]
      );
      return result.rows[0];
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  },

  // Verify password
  async verifyPassword(user, password) {
    try {
      if (!user || !user.password_hash) {
        console.error('Invalid user or missing password hash');
        return false;
      }
      return await bcrypt.compare(password, user.password_hash);
    } catch (error) {
      console.error('Error verifying password:', error);
      return false;
    }
  },

  // Update password
  async updatePassword(userId, newPassword) {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [hashedPassword, userId]
      );
      return true;
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  },

  // Get all users
  async findAll() {
    try {
      const result = await pool.query(
        'SELECT id, username, full_name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
      );
      return result.rows;
    } catch (error) {
      console.error('Error finding all users:', error);
      throw error;
    }
  },

  // Update user status
  async updateStatus(userId, isActive) {
    try {
      await pool.query(
        'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2',
        [isActive, userId]
      );
      return true;
    } catch (error) {
      console.error('Error updating status:', error);
      throw error;
    }
  },

  // Update user role
  async updateRole(userId, role) {
    try {
      await pool.query(
        'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2',
        [role, userId]
      );
      return true;
    } catch (error) {
      console.error('Error updating role:', error);
      throw error;
    }
  }
};

module.exports = User;