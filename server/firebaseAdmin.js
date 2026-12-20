// ==========================================================================
// BM COLLECTION — Firebase Admin SDK Initialization & Auth Middleware
// ==========================================================================

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const admin = require("firebase-admin");
const { ADMIN_EMAIL } = require("./config");

const COLLECTIONS = {
  PRODUCTS: "products",
  BRANDS: "brands",
  CATEGORIES: "categories",
  ORDERS: "orders",
  USERS: "users",
  SETTINGS: "settings",
  HERO_SLIDES: "hero_slides",
  REVIEWS: "reviews"
};

let initialized = false;
let initError = null;
let db = null;
let auth = null;
let signingSecret = null;

function initFirebaseAdmin() {
  if (initialized) return true;

  try {
    let credential = null;
    let parsedCred = null;

    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      parsedCred = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim());
      if (parsedCred.private_key && parsedCred.private_key.includes("\\n")) {
        parsedCred.private_key = parsedCred.private_key.replace(/\\n/g, "\n");
      }
      credential = admin.credential.cert(parsedCred);
    } else {
      const localKeyPath = path.join(__dirname, "serviceAccountKey.json");
      if (fs.existsSync(localKeyPath)) {
        parsedCred = JSON.parse(fs.readFileSync(localKeyPath, "utf8"));
        credential = admin.credential.cert(parsedCred);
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

    const secretSeed =
      process.env.CHECKOUT_SIGNING_SECRET ||
      `${parsedCred?.project_id || ""}:${parsedCred?.private_key_id || ""}:${parsedCred?.client_email || ""}`;
    signingSecret = crypto.createHash("sha256").update(secretSeed).digest();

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
  await requireAuth(req, res, async () => {
    const email = (req.user?.email || "").toLowerCase();
    const hasClaim = req.user?.admin === true;
    const isVerifiedEmailMatch = email === ADMIN_EMAIL && req.user?.email_verified === true;

    if (hasClaim || isVerifiedEmailMatch) {
      return next();
    }

    // Fallback check for cached ID tokens shortly after verification/claim assignment
    if (email === ADMIN_EMAIL && req.user?.uid) {
      try {
        const record = await auth.getUser(req.user.uid);
        if (!record.disabled && (record.customClaims?.admin === true || record.emailVerified === true)) {
          return next();
        }
      } catch {}
    }

    return res.status(403).json({ error: "Forbidden: Store Admin access only." });
  });
}

function getTimestamp(ms) {
  return admin.firestore.Timestamp.fromMillis(ms);
}

function getSigningSecret() {
  return signingSecret || crypto.randomBytes(32);
}

module.exports = {
  COLLECTIONS,
  getDb: () => db,
  getAuth: () => auth,
  getTimestamp,
  getSigningSecret,
  isReady: () => initialized,
  getInitError: () => initError,
  requireBackendReady,
  optionalAuth,
  requireAuth,
  requireAdmin
};
