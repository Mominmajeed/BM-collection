// Copies public storefront assets into ./public for Vercel static CDN output.
// Never copies server/, api/, .env, or serviceAccountKey.json.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const filesToCopy = [
  "index.html",
  "styles.css",
  "app.js",
  "dashboards.js",
  "data.js",
  "api-client.js",
  "firebase-config.js",
  "firebase-service.js"
];

for (const file of filesToCopy) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outDir, file));
  }
}

const assetsSrc = path.join(root, "assets");
const assetsDest = path.join(outDir, "assets");
if (fs.existsSync(assetsSrc)) {
  fs.cpSync(assetsSrc, assetsDest, { recursive: true });
}

console.log("[BM Build] Prepared ./public static output for Vercel.");
