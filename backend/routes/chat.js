const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini API with your key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/* ----------------------------------
   FETCH KNOWLEDGE FROM DATABASE
----------------------------------- */

// PRODUCTS
async function getProducts() {
  const [rows] = await db.query(
    "SELECT name, description, price FROM products ORDER BY id DESC"
  );

  let text = "=== PRODUCTS ===\n\n";
  rows.forEach((p) => {
    text += `Product: ${p.name}
Description: ${p.description}
Price: ₹${p.price}

`;
  });

  return text;
}

// CATEGORIES
async function getCategories() {
  const [rows] = await db.query("SELECT name FROM categories");

  let text = "=== CATEGORIES ===\n\n";
  rows.forEach((c) => (text += `Category: ${c.name}\n`));

  return text + "\n";
}

// TESTIMONIALS
async function getTestimonials() {
  try {
    const [rows] = await db.query(
      "SELECT name, company, comment, rating FROM testimonials WHERE status = 'active' ORDER BY id DESC"
    );

    if (rows.length === 0) return "=== TESTIMONIALS ===\nNo testimonials found.\n";

    let text = "=== TESTIMONIALS ===\n\n";

    rows.forEach(t => {
      text += `Client: ${t.name}
Company: ${t.company || "N/A"}
Rating: ${t.rating || "No rating"}
Feedback: "${t.comment}"

`;
    });

    return text;

  } catch (err) {
    console.error("Testimonials fetch error:", err);
    return "=== TESTIMONIALS ===\nUnable to load testimonials.\n";
  }
}

// PAGES (ABOUT, HISTORY, PRESENCE, INDUSTRIES, OVERVIEW)
async function getPages() {
  const [rows] = await db.query("SELECT title, slug, content FROM pages");

  let text = "=== WEBSITE PAGES ===\n\n";

  rows.forEach((p) => {
    text += `Page: ${p.title}
Slug: ${p.slug}

${p.content}

-------------------------------------

`;
  });

  return text;
}

// COMPANY OVERVIEW (static fallback)
async function getCompanyInfo() {
  return `
=== COMPANY OVERVIEW ===
NISPL is a leading industrial automation & engineering solutions provider
offering PLC panels, SCADA systems, Drives, Robotics, IoT, and Control Desk Solutions.
Industries served include Steel, Cement, Power, Automotive, Pharma, and Food Processing.
`;
}

/* ----------------------------------
   BUILD FINAL KNOWLEDGE BASE
----------------------------------- */

async function buildKnowledgeBase() {
  // Run all DB queries in parallel for better performance
  const [company, products, categories, testimonials, pages] = await Promise.all([
    getCompanyInfo(),
    getProducts(),
    getCategories(),
    getTestimonials(),
    getPages()
  ]);

  return `
${company}

${pages}

${products}

${categories}

${testimonials}
`;
}

/* ----------------------------------
   AI CHAT ROUTE
----------------------------------- */

router.post("/ask", async (req, res) => {
  try {
    const { message } = req.body;

    // 1. Build the context from your database
    const knowledge = await buildKnowledgeBase();

    // 2. Select the correct model
    // ERROR FIX: Switched from 'gemini-1.5-flash' to the supported 'gemini-2.5-flash-preview-09-2025'
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-preview-09-2025" 
    });

    // 3. Construct the prompt
    const prompt = `
You are the AI Assistant for NISPL Industrial Automation.

Provide accurate answers based ONLY on this verified knowledge base:

==========================
${knowledge}
==========================

If information is missing, reply:
"I'm not sure, please contact NISPL support."

User: ${message}
Assistant:
`;

    // 4. Generate content
    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    res.json({ reply });
  } catch (error) {
    console.error("AI Chat Error:", error);
    // Provide a more specific error if it's related to the API key or model
    if (error.message && error.message.includes('API key')) {
        return res.status(500).json({ reply: "Configuration Error: Invalid API Key." });
    }
    res.status(500).json({ reply: "AI temporarily unavailable." });
  }
});

module.exports = router;