const pool = require('../config/database');

const Setting = {
  // Initialize default settings
  async initialize() {
    try {
      // Check if settings already exist
      const existing = await pool.query('SELECT * FROM settings LIMIT 1');
      
      if (existing.rows.length === 0) {
        // Insert default settings
        const result = await pool.query(
          `INSERT INTO settings (
            shop_name, currency, default_low_stock_threshold, theme, owner_name, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) RETURNING *`,
          ['Paul Accessories', 'KSh', 5, 'light', 'Paul Muiruri']
        );
        return result.rows[0];
      }
      
      return existing.rows[0];
    } catch (error) {
      console.error('Error initializing settings:', error);
      throw error;
    }
  },

  // Get current settings
  async get() {
    try {
      let result = await pool.query('SELECT * FROM settings LIMIT 1');
      
      // If no settings exist, initialize them
      if (result.rows.length === 0) {
        const newSettings = await this.initialize();
        return newSettings;
      }
      
      return result.rows[0];
    } catch (error) {
      console.error('Error getting settings:', error);
      throw error;
    }
  },

  // Update settings
  async update(settingsData) {
    const {
      shop_name,
      currency,
      default_low_stock_threshold,
      theme,
      owner_name
    } = settingsData;

    // First ensure settings exist
    await this.get();

    const result = await pool.query(
      `UPDATE settings SET 
        shop_name = COALESCE($1, shop_name),
        currency = COALESCE($2, currency),
        default_low_stock_threshold = COALESCE($3, default_low_stock_threshold),
        theme = COALESCE($4, theme),
        owner_name = COALESCE($5, owner_name),
        updated_at = NOW()
      WHERE id = 1
      RETURNING *`,
      [shop_name, currency, default_low_stock_threshold, theme, owner_name]
    );

    return result.rows[0];
  },

  // Get specific setting
  async getLowStockThreshold() {
    const settings = await this.get();
    return settings.default_low_stock_threshold || 5;
  },

  // Get shop name
  async getShopName() {
    const settings = await this.get();
    return settings.shop_name || 'My Shop';
  },

  // Get currency
  async getCurrency() {
    const settings = await this.get();
    return settings.currency || 'KSh';
  }
};

module.exports = Setting;