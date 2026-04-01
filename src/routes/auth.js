const { sendPasswordResetEmail, sendWelcomeEmail } = require('../services/emailService');
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    const user = await User.findByUsername(username);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password'
      });
    }

    const isValid = await User.verifyPassword(user, password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid username or password'
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        error: 'Account is disabled. Please contact administrator.'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({
      success: false,
      error: 'Server error: ' + err.message
    });
  }
});

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { username, password, full_name, email, role = 'employee' } = req.body;
    
    if (!username || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: 'Username, password, and full name are required'
      });
    }
    
    const existingUser = await User.findByUsername(username);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Username already exists'
      });
    }

    const user = await User.create({ username, password, full_name, email, role });

    // Welcome email
    if (email) {
      try {
        await sendWelcomeEmail(email, username);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
      }
    }
    
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      success: true,
      token,
      user,
      message: 'User created successfully'
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Server error'
    });
  }
});

// Update profile 
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    // Get user ID from token 
    const userId = req.user?.id;
    const { full_name, username, currentPassword, newPassword } = req.body;

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check if username is taken
    if (username && username !== user.username) {
      const existingUser = await User.findByUsername(username);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: 'Username already taken'
        });
      }
    }

    // Update user info
    if (full_name || username) {
      await pool.query(
        'UPDATE users SET full_name = COALESCE($1, full_name), username = COALESCE($2, username), updated_at = NOW() WHERE id = $3',
        [full_name || user.full_name, username || user.username, userId]
      );
    }

    // Update password
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          error: 'Current password is required to change password'
        });
      }
      
      const isValid = await User.verifyPassword(user, currentPassword);
      if (!isValid) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect'
        });
      }
      
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [hashedPassword, userId]
      );
    }

    // Get updated user
    const updatedUser = await User.findById(userId);
    
    // Generate new token with updated info
    const token = jwt.sign(
      { id: updatedUser.id, username: updatedUser.username, role: updatedUser.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        full_name: updatedUser.full_name,
        role: updatedUser.role
      },
      message: 'Profile updated successfully'
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Server error'
    });
  }
});

// Change password
router.post('/change-password', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    console.log('Change password request for user ID:', userId);
    console.log('Current password provided:', currentPassword);
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const isValid = await User.verifyPassword(user, currentPassword);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    await User.updatePassword(user.id, newPassword);
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// Forgot password
router.post('/forgot-password', async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({
        success: false,
        error: 'Username is required'
      });
    }
    
    const user = await User.findByUsername(username);
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with that username, a password reset link will be sent to the registered email.'
      });
    }
    
    // Check if user has an email
    if (!user.email) {
      return res.json({
        success: true,
        message: 'If an account exists with that username, a password reset link will be sent to the registered email.'
      });
    }
    
    // Generate reset token
    const resetToken = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1h' }
    );
    
    // Store reset token in database
    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = NOW() + INTERVAL \'1 hour\' WHERE id = $2',
      [resetToken, user.id]
    );
    
    // Send email with reset link
    try {
      const emailSent = await sendPasswordResetEmail(user.email, user.username, resetToken);
      
      if (emailSent) {
        res.json({
          success: true,
          message: 'Password reset link has been sent to your registered email address.'
        });
      } else {
        console.error('Email failed to send for user:', username);
        res.status(500).json({
          success: false,
          error: 'Failed to send email. Please try again later or contact administrator.'
        });
      }
    } catch (emailError) {
      console.error('Email error:', emailError);
      res.status(500).json({
        success: false,
        error: 'Failed to send email. Please try again later.'
      });
    }
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// Reset password with token
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch (err) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired reset token'
      });
    }
    
    // Find user with valid reset token
    const result = await pool.query(
      'SELECT * FROM users WHERE id = $1 AND reset_token = $2 AND reset_token_expires > NOW()',
      [decoded.id, token]
    );
    
    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired reset token'
      });
    }
    
    // Update password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = NOW() WHERE id = $2',
      [hashedPassword, decoded.id]
    );
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
});

// Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.findAll();
    res.json({ success: true, users });
  } catch (err) {
    console.error('Error getting users:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

module.exports = router;