const Restock = require("../models/Restock");
const Product = require("../models/Product");

const restockController = {
  // Record a new restock
  async recordRestock(req, res) {
    try {
      const { product_id, quantity_added, cost_price } = req.body;

      // Validate required fields
      if (!product_id || !quantity_added || !cost_price) {
        return res.status(400).json({
          success: false,
          error: "Product ID, quantity added, and cost price are required",
        });
      }

      if (quantity_added <= 0) {
        return res.status(400).json({
          success: false,
          error: "Quantity must be greater than 0",
        });
      }

      if (cost_price <= 0) {
        return res.status(400).json({
          success: false,
          error: "Cost price must be greater than 0",
        });
      }

      // Check if product exists
      const product = await Product.findById(product_id);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: "Product not found",
        });
      }

      // Record restock
      const restock = await Restock.create({
        product_id,
        quantity_added,
        cost_price,
      });

      // Get updated product stock
      const updatedProduct = await Product.findById(product_id);

      res.status(201).json({
        success: true,
        restockId: restock.id,
        message: `Restock recorded successfully. New stock: ${updatedProduct.quantity_in_stock}`,
        newStock: updatedProduct.quantity_in_stock,
      });
    } catch (error) {
      console.error("Error recording restock:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },

  // Get all restocks
  async getAllRestocks(req, res) {
    try {
      const restocks = await Restock.findAll();

      res.json({
        success: true,
        restocks,
      });
    } catch (error) {
      console.error("Error getting restocks:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },

  // Get low stock products
  async getLowStockProducts(req, res) {
    try {
      const { threshold = 10 } = req.query;
      const lowStockProducts = await Restock.getLowStockProducts(
        parseInt(threshold),
      );

      res.json({
        success: true,
        lowStockProducts,
        threshold: parseInt(threshold),
      });
    } catch (error) {
      console.error("Error getting low stock products:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },

  // Get restock history for a specific product
  async getProductRestockHistory(req, res) {
    try {
      const { productId } = req.params;

      // Check if product exists
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: "Product not found",
        });
      }

      const restockHistory = await Restock.findByProductId(productId);

      res.json({
        success: true,
        product: {
          id: product.id,
          name: product.name,
          current_stock: product.quantity_in_stock,
        },
        restockHistory,
      });
    } catch (error) {
      console.error("Error getting product restock history:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },

  // Get single restock by ID
  async getRestockById(req, res) {
    try {
      const { id } = req.params;
      const restock = await Restock.findById(id);

      if (!restock) {
        return res.status(404).json({
          success: false,
          error: "Restock record not found",
        });
      }

      res.json({
        success: true,
        restock,
      });
    } catch (error) {
      console.error("Error getting restock:", error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  },
};

module.exports = restockController;
