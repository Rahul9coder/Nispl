const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for image upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/products';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed!'));
  }
});

// Middleware to check if user is admin
const isAdmin = async (req, res, next) => {
  try {
    const [users] = await db.query('SELECT role FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0 || users[0].role !== 'admin') {
      return res.status(403).json({ msg: 'Access denied. Admin only.' });
    }
    next();
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
};

// Get all products (admin view)
router.get('/products', auth, isAdmin, async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.created_at DESC
    `);
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Get single product
router.get('/products/:id', auth, isAdmin, async (req, res) => {
  try {
    const [products] = await db.query(
      'SELECT * FROM products WHERE id = ?',
      [req.params.id]
    );
    
    if (products.length === 0) {
      return res.status(404).json({ msg: 'Product not found' });
    }
    
    res.json(products[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Create product
router.post('/products', auth, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category_id, stock } = req.body;
    const image_url = req.file ? `/uploads/products/${req.file.filename}` : null;
    
    const [result] = await db.query(
      `INSERT INTO products (name, description, price, category_id, image_url, stock, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'active')`,
      [name, description, price, category_id, image_url, stock || 0]
    );
    
    const [product] = await db.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.json(product[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Update product
router.put('/products/:id', auth, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, category_id, stock, status } = req.body;
    
    // Get existing product
    const [existing] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ msg: 'Product not found' });
    }
    
    let image_url = existing[0].image_url;
    
    // If new image uploaded
    if (req.file) {
      // Delete old image
      if (existing[0].image_url) {
        const oldImagePath = path.join(__dirname, '..', existing[0].image_url);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      image_url = `/uploads/products/${req.file.filename}`;
    }
    
    await db.query(
      `UPDATE products 
       SET name = ?, description = ?, price = ?, category_id = ?, 
           image_url = ?, stock = ?, status = ?
       WHERE id = ?`,
      [name, description, price, category_id, image_url, stock, status || 'active', req.params.id]
    );
    
    const [product] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    res.json(product[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Delete product
router.delete('/products/:id', auth, isAdmin, async (req, res) => {
  try {
    // Get product to delete image
    const [product] = await db.query('SELECT image_url FROM products WHERE id = ?', [req.params.id]);
    
    if (product.length > 0 && product[0].image_url) {
      const imagePath = path.join(__dirname, '..', product[0].image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Product deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Get all categories
router.get('/categories', auth, isAdmin, async (req, res) => {
  try {
    const [categories] = await db.query('SELECT * FROM categories ORDER BY name ASC');
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Create category
router.post('/categories', auth, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    const [result] = await db.query(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description]
    );
    
    const [category] = await db.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.json(category[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Update category
router.put('/categories/:id', auth, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    await db.query(
      'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      [name, description, req.params.id]
    );
    
    const [category] = await db.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    res.json(category[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Delete category
router.delete('/categories/:id', auth, isAdmin, async (req, res) => {
  try {
    // Check if category has products
    const [products] = await db.query('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [req.params.id]);
    
    if (products[0].count > 0) {
      return res.status(400).json({ msg: 'Cannot delete category with existing products' });
    }
    
    await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Category deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Get dashboard stats
router.get('/dashboard/stats', auth, isAdmin, async (req, res) => {
  try {
    const [productCount] = await db.query('SELECT COUNT(*) as count FROM products');
    const [categoryCount] = await db.query('SELECT COUNT(*) as count FROM categories');
    const [userCount] = await db.query('SELECT COUNT(*) as count FROM users');
    const [orderCount] = await db.query('SELECT COUNT(*) as count FROM orders');
    const [revenue] = await db.query('SELECT SUM(total) as total FROM orders WHERE status = "delivered"');
    
    res.json({
      products: productCount[0].count,
      categories: categoryCount[0].count,
      users: userCount[0].count,
      orders: orderCount[0].count,
      revenue: revenue[0].total || 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Get all orders (admin)
router.get('/orders', auth, isAdmin, async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.*, u.name as user_name, u.email as user_email,
             COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Update order status
router.put('/orders/:id/status', auth, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    
    const [order] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    res.json(order[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;