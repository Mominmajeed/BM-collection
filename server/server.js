// ==========================================================================
// BM COLLECTION — Production Express Backend & Static Storefront Server
// ==========================================================================

const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const publicRoutes = require("./routes/public");
const userRoutes = require("./routes/user");
const adminRoutes = require("./routes/admin");
const { isReady, getInitError } = require("./firebaseAdmin");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_ROOT = path.resolve(__dirname, "..");
const SERVER_PUBLIC_DIR = path.join(__dirname, "public");
const ROOT_PUBLIC_DIR = path.join(FRONTEND_ROOT, "public");
const STATIC_ROOT = fs.existsSync(path.join(SERVER_PUBLIC_DIR, "index.html"))
  ? SERVER_PUBLIC_DIR
  : fs.existsSync(path.join(ROOT_PUBLIC_DIR, "index.html"))
    ? ROOT_PUBLIC_DIR
    : FRONTEND_ROOT;

// Trust reverse proxy headers (Render / Railway / Nginx) for accurate rate-limiting
app.set("trust proxy", 1);

// Security Headers & Content Security Policy
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://www.gstatic.com", "https://apis.google.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https:"],
        mediaSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: [
          "'self'",
          "https://api.cloudinary.com",
          "https://*.googleapis.com",
          "https://*.firebaseio.com",
          "https://*.cloudfunctions.net",
          "wss://*.firebaseio.com"
        ],
        frameSrc: [
          "'self'",
          "https://*.firebaseapp.com",
          "https://www.youtube.com",
          "https://www.youtube-nocookie.com",
          "https://player.vimeo.com"
        ],
        objectSrc: ["'none'"]
      }
    }
  })
);

// Strict CORS allowlist (never allow arbitrary third-party origins in production)
const envOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const isProductionEnv = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
const allowedOrigins = new Set([
  "https://bm-collection-two.vercel.app",
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(!isProductionEnv ? ["http://localhost:3000", "http://127.0.0.1:3000"] : []),
  ...envOrigins
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      const err = new Error("Origin not allowed by CORS");
      err.status = 403;
      return callback(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

app.use(express.json({ limit: "2mb" }));

// API Routes (all business logic lives here)
app.use("/api", publicRoutes);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);

// Never expose server/ or hidden dotfiles via static file serving
app.use((req, res, next) => {
  if (req.path.startsWith("/server") || req.path.includes("/.")) {
    return res.status(404).send("Not found");
  }
  next();
});

app.use(express.static(STATIC_ROOT, { extensions: ["html"] }));

app.get("*", (req, res) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/assets/") || path.extname(req.path)) {
    return res.status(404).send("Not found");
  }
  res.sendFile(path.join(STATIC_ROOT, "index.html"));
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) {
    console.error("[BM Backend Error]", err);
  }
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : (err.message || "Request failed")
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[BM Collection] Server running at http://localhost:${PORT}`);
    if (!isReady()) {
      console.warn(`[BM Collection] WARNING: ${getInitError()}`);
    } else {
      console.log("[BM Collection] Firebase Admin SDK connected.");
    }
  });
}

module.exports = app;
