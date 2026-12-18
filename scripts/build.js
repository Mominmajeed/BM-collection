// Copies public storefront assets into ./public (Vercel CDN) and ./server/public (Express bundle).
// Never copies server/, api/, .env, or serviceAccountKey.json.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const targets = [
  path.join(root, "public"),
  path.join(root, "server", "public")
];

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

for (const outDir of targets) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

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
}

console.log("[BM Build] Prepared ./public and ./server/public static outputs.");
