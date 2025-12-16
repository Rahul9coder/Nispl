const sequelize = require('../config/db');
const User = require('./User');
const Product = require('./Product');
const Category = require('./Category');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const ContactMessage = require('./ContactMessage');
const Enquiry = require('./Enquiry');
const Testimonial = require('./Testimonial');

// Import JobApplication model
const JobApplication = require('./JobApplication')(sequelize, sequelize.Sequelize.DataTypes);

// Define associations
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });

Order.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(Order, { foreignKey: 'user_id', as: 'orders' });

Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

OrderItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Product.hasMany(OrderItem, { foreignKey: 'product_id', as: 'orderItems' });

// Sync database tables
if (process.env.NODE_ENV !== 'production') {
  sequelize.sync({ alter: true })
    .then(() => console.log('✅ Database models synchronized'))
    .catch(err => console.error('❌ Sync error:', err));
}

module.exports = {
  sequelize,
  User,
  Product,
  Category,
  Order,
  OrderItem,
  ContactMessage,
  Testimonial,
  Enquiry,
  JobApplication
};