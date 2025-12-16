const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import Sequelize Models - ADD JobApplication here
const { User, Product, Category, Order, ContactMessage, Enquiry, JobApplication } = require('../models');

// Configure multer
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
  limits: { fileSize: 5 * 1024 * 1024 },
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

// Middleware check admin
const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ msg: 'Access denied. Admin only.' });
    }
    next();
  } catch (err) {
    console.error('isAdmin error:', err);
    res.status(500).json({ msg: err.message });
  }
};

// ============================================
// DASHBOARD STATS
// ============================================
router.get('/dashboard/stats', auth, isAdmin, async (req, res) => {
  try {
    console.log('📊 Fetching dashboard stats...');
    
    const productCount = await Product.count();
    console.log('Products:', productCount);
    
    const categoryCount = await Category.count();
    console.log('Categories:', categoryCount);
    
    const userCount = await User.count();
    console.log('Users:', userCount);
    
    const orderCount = await Order.count();
    console.log('Orders:', orderCount);

    // Job Applications count
    let jobApplicationsCount = 0;
    try {
      jobApplicationsCount = await JobApplication.count();
      console.log('Job Applications:', jobApplicationsCount);
    } catch (err) {
      console.log('JobApplication model not available:', err.message);
    }

    let revenue = 0;
    const orders = await Order.findAll({
      where: { status: 'delivered' },
      attributes: ['total']
    });

    if (orders && orders.length > 0) {
      revenue = orders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
    }
    
    console.log('Revenue:', revenue);

    const statsData = {
      products: productCount,
      categories: categoryCount,
      users: userCount,
      orders: orderCount,
      revenue: revenue,
      jobApplications: jobApplicationsCount
    };

    console.log('✅ Returning stats:', statsData);

    return res.json(statsData);
  } catch (err) {
    console.error('❌ Stats error:', err.message);
    console.error('Full error:', err);
    return res.status(500).json({ 
      msg: err.message,
      error: 'Failed to fetch dashboard stats'
    });
  }
});

// ============================================
// PRODUCTS CRUD
// ============================================

// Get all products (admin view)
router.get('/products', auth, isAdmin, async (req, res) => {
  try {
    console.log('📦 Fetching products for admin...');

    const products = await Product.findAll({
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }],
      order: [['created_at', 'DESC']]
    });

    console.log(`✅ Found ${products.length} products`);

    // Format response to match frontend expectations
    const formatted = products.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price: parseFloat(p.price),
      category_id: p.category_id,
      category_name: p.category?.name || 'Uncategorized',
      image_url: p.image_url,
      stock: p.stock,
      status: p.status,
      created_at: p.created_at
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Get single product
router.get('/products/:id', auth, isAdmin, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }]
    });

    if (!product) {
      return res.status(404).json({ msg: 'Product not found' });
    }

    const formatted = {
      id: product.id,
      name: product.name,
      description: product.description,
      price: parseFloat(product.price),
      category_id: product.category_id,
      category_name: product.category?.name,
      image_url: product.image_url,
      stock: product.stock,
      status: product.status
    };

    res.json(formatted);
  } catch (err) {
    console.error('Get product error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Create product
router.post('/products', auth, isAdmin, upload.single('image'), async (req, res) => {
  try {
    console.log('Creating product:', req.body);
    
    const { name, description, price, category_id, stock } = req.body;
    const image_url = req.file ? `/uploads/products/${req.file.filename}` : null;

    const product = await Product.create({
      name,
      description,
      price,
      category_id,
      image_url,
      stock: stock || 0,
      status: 'active'
    });

    console.log('✅ Product created:', product.id);

    // Fetch with category
    const created = await Product.findByPk(product.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }]
    });

    res.json({
      id: created.id,
      name: created.name,
      description: created.description,
      price: parseFloat(created.price),
      category_id: created.category_id,
      category_name: created.category?.name,
      image_url: created.image_url,
      stock: created.stock,
      status: created.status
    });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Update product
router.put('/products/:id', auth, isAdmin, upload.single('image'), async (req, res) => {
  try {
    console.log('Updating product:', req.params.id);
    
    const { name, description, price, category_id, stock, status } = req.body;
    
    // Get existing product
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ msg: 'Product not found' });
    }

    let image_url = product.image_url;

    // Handle new image
    if (req.file) {
      // Delete old image
      if (product.image_url) {
        const oldImagePath = path.join(__dirname, '..', product.image_url);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      image_url = `/uploads/products/${req.file.filename}`;
    }

    // Update product
    await product.update({
      name,
      description,
      price,
      category_id,
      image_url,
      stock,
      status: status || 'active'
    });

    console.log('✅ Product updated:', product.id);

    // Fetch with category
    const updated = await Product.findByPk(product.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }]
    });

    res.json({
      id: updated.id,
      name: updated.name,
      description: updated.description,
      price: parseFloat(updated.price),
      category_id: updated.category_id,
      category_name: updated.category?.name,
      image_url: updated.image_url,
      stock: updated.stock,
      status: updated.status
    });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Delete product
router.delete('/products/:id', auth, isAdmin, async (req, res) => {
  try {
    console.log('Deleting product:', req.params.id);
    
    const product = await Product.findByPk(req.params.id);
    
    if (!product) {
      return res.status(404).json({ msg: 'Product not found' });
    }

    // Delete image file
    if (product.image_url) {
      const imagePath = path.join(__dirname, '..', product.image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await product.destroy();

    console.log('✅ Product deleted:', req.params.id);
    res.json({ msg: 'Product deleted successfully' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// ============================================
// CATEGORIES CRUD
// ============================================

// Get all categories
router.get('/categories', auth, isAdmin, async (req, res) => {
  try {
    const categories = await Category.findAll({
      order: [['name', 'ASC']]
    });
    res.json(categories);
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Create category
router.post('/categories', auth, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const category = await Category.create({
      name,
      description
    });

    res.json(category);
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Update category
router.put('/categories/:id', auth, isAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ msg: 'Category not found' });
    }

    await category.update({ name, description });
    res.json(category);
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Delete category
router.delete('/categories/:id', auth, isAdmin, async (req, res) => {
  try {
    const productCount = await Product.count({
      where: { category_id: req.params.id }
    });

    if (productCount > 0) {
      return res.status(400).json({ 
        msg: 'Cannot delete category with existing products' 
      });
    }

    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ msg: 'Category not found' });
    }

    await category.destroy();
    res.json({ msg: 'Category deleted successfully' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// ============================================
// ORDERS MANAGEMENT
// ============================================

// Get all orders (admin)
router.get('/orders', auth, isAdmin, async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email']
      }],
      order: [['created_at', 'DESC']]
    });

    // Format response
    const formatted = orders.map(o => ({
      id: o.id,
      user_id: o.user_id,
      user_name: o.user?.name,
      user_email: o.user?.email,
      total: parseFloat(o.total),
      status: o.status,
      created_at: o.created_at,
      item_count: 0 // You can add this by querying OrderItems if needed
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ msg: err.message });
  }
});

// Update order status
router.put('/orders/:id/status', auth, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    
    const order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ msg: 'Order not found' });
    }

    await order.update({ status });
    res.json(order);
  } catch (err) {
    console.error('Update order status error:', err);
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;