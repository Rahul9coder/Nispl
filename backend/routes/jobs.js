const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { JobApplication } = require("../models");

// Create uploads/resumes directory if it doesn't exist
const uploadsDir = path.join(__dirname, "../uploads/resumes");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// RESUME UPLOAD Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = "resume_" + Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, and DOCX files are allowed"));
    }
  }
});

// GET all job applications (Admin)
router.get("/job-applications", async (req, res) => {
  try {
    const applications = await JobApplication.findAll({
      order: [["created_at", "DESC"]]
    });
    
    res.json(applications);
  } catch (error) {
    console.error("Error fetching applications:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error",
      error: error.message 
    });
  }
});

// POST - User submits job application
router.post("/apply", upload.single("resume"), async (req, res) => {
  try {
    const { name, email, phone, position, message } = req.body;
    
    // Validation
    if (!name || !email || !phone) {
      return res.status(400).json({ 
        success: false, 
        message: "Name, email, and phone are required" 
      });
    }

    const resume = req.file ? req.file.filename : null;

    const application = await JobApplication.create({
      name,
      email,
      phone,
      position,
      message,
      resume
    });

    res.json({ 
      success: true, 
      message: "Application submitted successfully!", 
      application 
    });
  } catch (error) {
    console.error("Error submitting application:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error",
      error: error.message 
    });
  }
});

// DELETE - Delete job application (Admin)
router.delete("/job-applications/:id", async (req, res) => {
  try {
    const application = await JobApplication.findByPk(req.params.id);
    
    if (!application) {
      return res.status(404).json({ 
        success: false, 
        message: "Application not found" 
      });
    }

    // Delete resume file if exists
    if (application.resume) {
      const resumePath = path.join(uploadsDir, application.resume);
      if (fs.existsSync(resumePath)) {
        fs.unlinkSync(resumePath);
      }
    }

    await application.destroy();
    
    res.json({ 
      success: true, 
      message: "Application deleted successfully" 
    });
  } catch (error) {
    console.error("Error deleting application:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error",
      error: error.message 
    });
  }
});

module.exports = router;