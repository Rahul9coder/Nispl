const express = require("express");
const router = express.Router();
const Testimonial = require("../models/Testimonial");
const auth = require("../middleware/authMiddleware");

// PUBLIC – Get visible testimonials
router.get("/", async (req, res) => {
  try {
    const data = await Testimonial.findAll({
      where: { status: "active" },
      order: [["created_at", "DESC"]],
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// ADMIN – Create
router.post("/", auth, async (req, res) => {
  try {
    const t = await Testimonial.create(req.body);
    res.json(t);
  } catch (error) {
    res.status(500).json({ message: "Cannot create testimonial" });
  }
});

// ADMIN – Update
router.put("/:id", auth, async (req, res) => {
  try {
    await Testimonial.update(req.body, { where: { id: req.params.id }});
    res.json({ message: "Updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Cannot update testimonial" });
  }
});

// ADMIN – Delete
router.delete("/:id", auth, async (req, res) => {
  try {
    await Testimonial.destroy({ where: { id: req.params.id }});
    res.json({ message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Cannot delete testimonial" });
  }
});

module.exports = router;
