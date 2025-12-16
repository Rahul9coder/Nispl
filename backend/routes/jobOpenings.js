const express = require("express");
const router = express.Router();
const { JobOpening } = require("../models");
const auth = require("../middleware/authMiddleware");

// Admin check
const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ msg: "Admin only" });
  }
  next();
};

// GET all openings
router.get("/", async (req, res) => {
  const jobs = await JobOpening.findAll({ order: [["id", "DESC"]] });
  res.json(jobs);
});

// CREATE new job opening
router.post("/", auth, isAdmin, async (req, res) => {
  const { title, location, type, description } = req.body;

  const job = await JobOpening.create({
    title,
    location,
    type,
    description
  });

  res.json(job);
});

// UPDATE job opening
router.put("/:id", auth, isAdmin, async (req, res) => {
  const { title, location, type, description } = req.body;

  const job = await JobOpening.findByPk(req.params.id);
  if (!job) return res.status(404).json({ msg: "Job not found" });

  job.title = title;
  job.location = location;
  job.type = type;
  job.description = description;

  await job.save();

  res.json({ msg: "Job updated", job });
});

// DELETE job opening
router.delete("/:id", auth, isAdmin, async (req, res) => {
  const job = await JobOpening.findByPk(req.params.id);
  if (!job) return res.status(404).json({ msg: "Job not found" });

  await job.destroy();
  res.json({ msg: "Job deleted" });
});

module.exports = router;
