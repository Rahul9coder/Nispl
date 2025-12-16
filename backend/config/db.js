require('dotenv').config();
const { Sequelize } = require("sequelize");

// Debug: Print environment variables
console.log('🔍 Environment Check:');
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PASS:', process.env.DB_PASS ? '***SET***' : '❌ NOT SET');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'nispl',
  process.env.DB_USER || 'root',
  process.env.DB_PASS || 'Rahul@123',  // ⭐ Fallback to your password
  {
    host: process.env.DB_HOST || 'localhost',
    dialect: "mysql",
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Test connection
sequelize.authenticate()
  .then(() => {
    console.log('✅ Sequelize: Database connected successfully');
  })
  .catch(err => {
    console.error('❌ Sequelize: Connection failed:', err.message);
    console.error('💡 Check your .env file and MySQL credentials');
  });

module.exports = sequelize;