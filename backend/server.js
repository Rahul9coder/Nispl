const express = require('express');
const cors = require('cors');
const path = require('path');

// ⭐ CRITICAL: Load dotenv BEFORE anything else
require('dotenv').config();

console.log('🔧 Server starting...');
console.log('📁 Current directory:', __dirname);
console.log('🔐 Environment loaded:', process.env.DB_NAME ? 'YES' : 'NO');

const { sequelize } = require('./models');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/Product'));
app.use('/api/orders', require('./routes/order'));
app.use('/api/users', require('./routes/user'));
app.use('/api/categories', require('./routes/category'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/enquiry', require('./routes/enquiry'));
app.use('/api/contact-messages', require('./routes/contactMessage'));
app.use("/api/chat", require("./routes/chat"));
app.use("/api/testimonials", require("./routes/testimonials"));
app.use("/api/jobs", require("./routes/jobs"));
app.use("/api/pages", require("./routes/pages"));
app.use("/api/job-openings", require("./routes/jobOpenings"));






// Test DB connection
sequelize.authenticate()
  .then(() => {
    console.log('✅ Database connected successfully');
    console.log(`📦 Database: ${process.env.DB_NAME}`);
  })
  .catch(err => {
    console.error('❌ Database connection error:', err.message);
  });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
