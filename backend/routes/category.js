const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');

// Get all categories
router.get('/', async (req, res) => {
  try {
    const [categories] = await db.query(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const [categories] = await db.query(
      'SELECT * FROM categories WHERE id = ?',
      [req.params.id]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ msg: 'Category not found' });
    }
    
    res.json(categories[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Create category (admin only - add admin middleware if needed)
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, parent_id } = req.body;
    
    const [result] = await db.query(
      'INSERT INTO categories (name, description, parent_id) VALUES (?, ?, ?)',
      [name, description, parent_id || null]
    );
    
    const [category] = await db.query(
      'SELECT * FROM categories WHERE id = ?',
      [result.insertId]
    );
    
    res.json(category[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Update category (admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, description, parent_id } = req.body;
    
    await db.query(
      'UPDATE categories SET name = ?, description = ?, parent_id = ? WHERE id = ?',
      [name, description, parent_id || null, req.params.id]
    );
    
    const [category] = await db.query(
      'SELECT * FROM categories WHERE id = ?',
      [req.params.id]
    );
    
    res.json(category[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// Delete category (admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check if category has products
    const [products] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
      [req.params.id]
    );
    
    if (products[0].count > 0) {
      return res.status(400).json({ 
        msg: 'Cannot delete category with existing products' 
      });
    }
    
    await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Category deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

module.exports = router;