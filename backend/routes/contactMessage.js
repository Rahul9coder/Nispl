const express = require("express");
const router = express.Router();
const ContactMessage = require("../models/ContactMessage");

// Create contact message
router.post("/", async (req, res) => {
  try {
    console.log('Received contact message:', req.body);

    const { name, phone, email, message } = req.body;

    // Validate required fields
    if (!name || !phone || !email || !message) {
      return res.status(400).json({ 
        success: false, 
        message: "All fields are required" 
      });
    }

    // Create message in database
    const contactMessage = await ContactMessage.create({
      name,
      phone,
      email,
      message
    });

    console.log('Contact message saved:', contactMessage.id);

    res.json({ 
      success: true, 
      message: "Message saved successfully",
      id: contactMessage.id
    });

  } catch (err) {
    console.error('Contact message error:', err);
    res.status(500).json({ 
      success: false, 
      message: "Server error: " + err.message 
    });
  }
});

// Get all contact messages (admin)
router.get("/", async (req, res) => {
  try {
    const messages = await ContactMessage.findAll({ 
      order: [["createdAt", "DESC"]] 
    });
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ 
      success: false, 
      message: "Server error" 
    });
  }
});

// Delete contact message
router.delete("/:id", async (req, res) => {
  try {
    await ContactMessage.destroy({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Message deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
