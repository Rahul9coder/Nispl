const fs = require("fs");
const path = require("path");
const db = require("../config/db");

const PAGES_TO_IMPORT = [
  { slug: "/about", file: "About.js", title: "About Us" },
  { slug: "/company-overview", file: "CompanyOverview.js", title: "Company Overview" },
  { slug: "/history", file: "History.js", title: "Our History" },
  { slug: "/presence", file: "Presence.js", title: "Our Presence" },
  { slug: "/industries", file: "Industries.js", title: "Industries We Serve" },
  { slug: "/awards", file: "Awards.js", title: "Certificates & Awards" },
  { slug: "/careers", file: "Careers.js", title: "Careers at NISPL" }
];

async function importPages() {
  try {
    console.log("⏳ Importing pages...");

    for (const page of PAGES_TO_IMPORT) {
      const filePath = path.join(__dirname, "../../frontend/src/pages", page.file);

      if (!fs.existsSync(filePath)) {
        console.log(`⚠️ Skipping: ${page.file} not found`);
        continue;
      }

      // Read file content
      let content = fs.readFileSync(filePath, "utf8");

      // Remove JSX, imports, exports (simple cleanup)
      content = content
        .replace(/import[^;]*;/g, "")
        .replace(/export default[^;]*/g, "")
        .replace(/<\/?[^>]+(>|$)/g, "") // Remove JSX tags
        .replace(/\s+/g, " ")
        .trim();

      // Insert or update DB entry
      await db.query(
        `
        INSERT INTO pages (slug, title, content)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE content = VALUES(content)
        `,
        [page.slug, page.title, content]
      );

      console.log(`✅ Imported: ${page.slug}`);
    }

    console.log("🎉 All pages imported successfully!");
    process.exit(0);

  } catch (err) {
    console.error("❌ Error importing pages:", err);
    process.exit(1);
  }
}

importPages();
