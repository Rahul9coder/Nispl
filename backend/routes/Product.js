const express = require('express');
const router = express.Router();
const { Product, Category } = require('../models');
const db = require('../config/db');

// Get ALL products (customer homepage)
router.get('/', async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { status: 'active' },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }],
      order: [['created_at', 'DESC']]
    });

    // Convert DB format → frontend format
    const formatted = products.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price: parseFloat(p.price),

      // ⭐ IMPORTANT FIX
      mainImageUrl: p.image_url ? p.image_url : null,

      // For compatibility with your React code
      images: p.image_url ? [{ url: p.image_url }] : [], 

      category_id: p.category_id,
      category_name: p.category?.name,
      stock: p.stock,
      status: p.status,
      created_at: p.created_at
    }));

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get product by ID
router.get('/:id', async (req, res) => {
  try {
    const p = await Product.findByPk(req.params.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name']
      }]
    });

    if (!p) return res.status(404).json({ msg: "Product not found" });

    const formatted = {
      id: p.id,
      name: p.name,
      description: p.description,
      price: parseFloat(p.price),

      mainImageUrl: p.image_url ? p.image_url : null,
      images: p.image_url ? [{ url: p.image_url }] : [],

      category_id: p.category_id,
      category_name: p.category?.name,
      stock: p.stock,
      status: p.status,
      created_at: p.created_at
    };

    res.json(formatted);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
