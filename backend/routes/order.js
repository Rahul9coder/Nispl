const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');
const { Order, OrderItem, Product, User } = require('../models');
const sequelize = require('../config/database');

// Create order
router.post('/', auth, async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { items, total, shipping_address } = req.body;
    const userId = req.user.id;

    // Create order
    const order = await Order.create({
      user_id: userId,
      total,
      shipping_address,
      status: 'pending'
    }, { transaction });

    // Create order items and update stock
    for (const item of items) {
      await OrderItem.create({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price
      }, { transaction });

      // Update product stock
      const product = await Product.findByPk(item.product_id);
      await product.update({
        stock: product.stock - item.quantity
      }, { transaction });
    }

    await transaction.commit();
    res.json({ msg: 'Order created successfully', orderId: order.id });
  } catch (err) {
    await transaction.rollback();
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get user orders
router.get('/my-orders', auth, async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { user_id: req.user.id },
      include: [{
        model: OrderItem,
        as: 'items',
        include: [{
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'image_url']
        }]
      }],
      order: [['created_at', 'DESC']]
    });

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;