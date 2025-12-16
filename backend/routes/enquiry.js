const express = require('express');
const router = express.Router();
const Enquiry = require('../models/Enquiry');

// Create enquiry
router.post('/', async (req, res) => {
  try {
    const { industry, enquiry_for, name, contact, email, message } = req.body;
    
    const enquiry = await Enquiry.create({
      industry,
      enquiry_for,
      name,
      contact,
      email,
      message
    });
    
    res.json({ 
      success: true, 
      message: 'Enquiry submitted successfully',
      enquiry 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
});

// Get all enquiries (admin only)
router.get('/', async (req, res) => {
  try {
    const enquiries = await Enquiry.findAll({
      order: [['created_at', 'DESC']]
    });
    res.json(enquiries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});
router.delete('/:id', async (req, res) => {
  try {
    await Enquiry.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Enquiry deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;