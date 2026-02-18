const express = require('express');
const router = express.Router();
const pool = require('../config/database');

//login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const result = await pool.query(
            'SELECT id, username, full_name FROM users WHERE username = $1 AND password_hash = $2',
            [username, password]
        );

        if (result.rows.length > 0) {
            res.json({
                success: true,
                user: result.rows[0],
                message: 'Login successfull'
            });
        } else {
            res.status(401).json({
                success: false,
                message: false,
                message: 'Invalid username or password'
            });
        }
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: err.message
        });
    }
});

//Get all users
router.get('/users', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, full_name FORM users WHERE is_active = true'
        );
        res.json({
            success: true,
            users: result.rows
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: err.message
        });
    }
});

module.exports = router;