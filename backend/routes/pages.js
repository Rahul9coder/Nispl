const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Get all pages
router.get("/", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM pages");
  res.json(rows);
});

// Get one page
router.get("/:slug", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM pages WHERE slug = ?", [
    req.params.slug,
  ]);
  res.json(rows[0] || null);
});

// Create / Update page
router.post("/", async (req, res) => {
  const { slug, title, content } = req.body;

  await db.query(
    `INSERT INTO pages (slug, title, content)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE title = VALUES(title), content = VALUES(content)`,
    [slug, title, content]
  );

  res.json({ msg: "Page saved" });
});

module.exports = router;
