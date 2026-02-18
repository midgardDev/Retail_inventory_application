const Setting = require('../models/Setting');

const settingController = {
  // Initialize settings 
  async initializeSettings(req, res) {
    try {
      const settings = await Setting.initialize();
      
      res.status(201).json({
        success: true,
        message: 'Default settings initialized successfully',
        settings
      });
    } catch (error) {
      console.error('Error initializing settings:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get current settings
  async getSettings(req, res) {
    try {
      const settings = await Setting.get();
      
      res.json({
        success: true,
        settings
      });
    } catch (error) {
      console.error('Error getting settings:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Update settings
  async updateSettings(req, res) {
    try {
      const settingsData = req.body;
      
      const updatedSettings = await Setting.update(settingsData);
      
      res.json({
        success: true,
        message: 'Settings updated successfully',
        settings: updatedSettings
      });
    } catch (error) {
      console.error('Error updating settings:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get low stock threshold
  async getLowStockThreshold(req, res) {
    try {
      const threshold = await Setting.getLowStockThreshold();
      
      res.json({
        success: true,
        threshold
      });
    } catch (error) {
      console.error('Error getting low stock threshold:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Get shop name
  async getShopName(req, res) {
    try {
      const shopName = await Setting.getShopName();
      
      res.json({
        success: true,
        shopName
      });
    } catch (error) {
      console.error('Error getting shop name:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = settingController;