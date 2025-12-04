const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
//const db = require('./config/db');
const { sequelize } = require('./models');

dotenv.config();

const app = express();

//const sequelize = require("./config/db");
//sequelize.sync();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/Product'));
app.use('/api/orders', require('./routes/order'));
app.use('/api/users', require('./routes/user'));
app.use('/api/categories', require('./routes/category'));
app.use('/api/admin', require('./routes/admin'));
app.use("/api/enquiry", require("./routes/enquiry"));


// Test DB connection
sequelize.authenticate()
  .then(() => console.log('✅ Database connected successfully'))
  .catch(err => console.error('❌ Database connection error:', err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📦 Database: ${process.env.DB_NAME}`);
});
