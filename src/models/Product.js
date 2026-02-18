const pool = require('../config/database');

const Product = {
  // Add a new product
  async create(productData) {
    const {
      name, category_id, brand_id, buying_price,
      selling_price, quantity_in_stock, image_uri
    } = productData;

    const result = await pool.query(
      `INSERT INTO products (name, category_id, brand_id, buying_price, 
       selling_price, quantity_in_stock, image_uri, date_added)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [name, category_id, brand_id, buying_price, 
       selling_price, quantity_in_stock, image_uri || null]
    );

    return result.rows[0];
  },

  // Get all products with category and brand names
  async findAll() {
    const result = await pool.query(
      `SELECT p.*, c.category_name, b.brand_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN brands b ON p.brand_id = b.id
       ORDER BY p.date_added DESC`
    );
    return result.rows;
  },

  // Get product by ID
  async findById(productId) {
    const result = await pool.query(
      `SELECT p.*, c.category_name, b.brand_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       LEFT JOIN brands b ON p.brand_id = b.id 
       WHERE p.id = $1`,
      [productId]
    );
    return result.rows[0];
  },

  // Reduce product stock (for sales)
  async reduceStock(productId, quantitySold) {
    await pool.query(
      'UPDATE products SET quantity_in_stock = quantity_in_stock - $1 WHERE id = $2',
      [quantitySold, productId]
    );
    return true;
  },

  // Update product
  async update(productId, productData) {
    const {
      name, category_id, brand_id, buying_price,
      selling_price, quantity_in_stock
    } = productData;

    await pool.query(
      `UPDATE products
       SET name = $1, category_id = $2, brand_id = $3, buying_price = $4,
           selling_price = $5, quantity_in_stock = $6
       WHERE id = $7`,
      [name, category_id, brand_id, buying_price, 
       selling_price, quantity_in_stock, productId]
    );
    return true;
  },

  // Restock product
  async restock(productId, quantityToAdd) {
    await pool.query(
      `UPDATE products SET quantity_in_stock = quantity_in_stock + $1 WHERE id = $2`,
      [quantityToAdd, productId]
    );
    return true;
  },

  // Delete product
  async delete(productId) {
    await pool.query('DELETE FROM products WHERE id = $1', [productId]);
    return true;
  }
};

module.exports = Product;