// ==========================================================================
// BM COLLECTION — Firebase Admin SDK Initialization & Auth Middleware
// ==========================================================================

const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");
const { ADMIN_EMAIL } = require("./config");

const COLLECTIONS = {
  PRODUCTS: "products",
  BRANDS: "brands",
  CATEGORIES: "categories",
  ORDERS: "orders",
  USERS: "users",
  SETTINGS: "settings",
  HERO_SLIDES: "hero_slides"
};

let initialized = false;
let initError = null;
let db = null;
let auth = null;

function initFirebaseAdmin() {
  if (initialized) return true;

  try {
    let credential = null;

    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim());
      if (parsed.private_key && parsed.private_key.includes("\\n")) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
      }
      credential = admin.credential.cert(parsed);
    } else {
      const localKeyPath = path.join(__dirname, "serviceAccountKey.json");
      if (fs.existsSync(localKeyPath)) {
        const parsed = JSON.parse(fs.readFileSync(localKeyPath, "utf8"));
        credential = admin.credential.cert(parsed);
      }
    }

    if (!credential) {
      initError =
        "Missing Firebase Admin credentials. Add server/serviceAccountKey.json or set FIREBASE_SERVICE_ACCOUNT_JSON.";
      return false;
    }

    if (!admin.apps.length) {
      admin.initializeApp({ credential });
    }

    db = admin.firestore();
    auth = admin.auth();
    initialized = true;
    initError = null;
    return true;
  } catch (err) {
    initError = err.message || "Failed to initialize Firebase Admin SDK";
    return false;
  }
}

initFirebaseAdmin();

function requireBackendReady(req, res, next) {
  if (!initialized) {
    return res.status(503).json({
      error: "Backend Firebase Admin SDK is not configured yet.",
      details: initError
    });
  }
  next();
}

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

async function optionalAuth(req, res, next) {
  req.user = null;
  const token = extractBearerToken(req);
  if (!token || !initialized) return next();

  try {
    req.user = await auth.verifyIdToken(token);
  } catch {
    req.user = null;
  }
  next();
}

async function requireAuth(req, res, next) {
  if (!initialized) {
    return res.status(503).json({ error: "Backend Firebase Admin SDK not configured." });
  }
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }
  try {
    req.user = await auth.verifyIdToken(token);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired login session." });
  }
}

async function requireAdmin(req, res, next) {
  await requireAuth(req, res, () => {
    const email = (req.user?.email || "").toLowerCase();
    if (email !== ADMIN_EMAIL) {
      return res.status(403).json({ error: "Forbidden: Store Admin access only." });
    }
    next();
  });
}

module.exports = {
  COLLECTIONS,
  getDb: () => db,
  getAuth: () => auth,
  isReady: () => initialized,
  getInitError: () => initError,
  requireBackendReady,
  optionalAuth,
  requireAuth,
  requireAdmin
};
