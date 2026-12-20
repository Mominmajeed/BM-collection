// ==========================================================================
// BM COLLECTION — Persistent Firestore-Backed Rate Limiter (Serverless-Safe)
// ==========================================================================

const crypto = require("crypto");
const { getDb, getTimestamp, isReady } = require("./firebaseAdmin");

const RATE_LIMIT_COLLECTION = "_rate_limits";

function getClientIp(req) {
  // Never trust client-supplied first entry of x-forwarded-for (easily spoofed).
  // On Vercel, x-vercel-forwarded-for and x-real-ip are set/overwritten by the edge proxy.
  if (process.env.VERCEL) {
    const vercelIp = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-real-ip"] || "")
      .split(",")[0]
      .trim();
    if (vercelIp) return vercelIp;
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function createPersistentLimiter({ namespace, windowMs, max, message }) {
  return async (req, res, next) => {
    if (!isReady()) return next();

    try {
      const db = getDb();
      const ip = getClientIp(req);
      const ipHash = crypto
        .createHash("sha256")
        .update(`${namespace}:${ip}`)
        .digest("hex")
        .slice(0, 28);

      const ref = db.collection(RATE_LIMIT_COLLECTION).doc(ipHash);
      const now = Date.now();
      let blocked = false;
      let retryAfterSec = Math.ceil(windowMs / 1000);

      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists ? snap.data() : null;

        if (!data || !data.resetAt || now >= data.resetAt) {
          tx.set(ref, {
            count: 1,
            resetAt: now + windowMs,
            expiresAt: getTimestamp(now + windowMs + 3600000),
            updatedAt: now
          });
          return;
        }

        if (data.count >= max) {
          blocked = true;
          retryAfterSec = Math.max(1, Math.ceil((data.resetAt - now) / 1000));
          return;
        }

        tx.update(ref, {
          count: data.count + 1,
          expiresAt: getTimestamp(Math.max(data.resetAt, now + windowMs) + 3600000),
          updatedAt: now
        });
      });

      if (blocked) {
        res.set("Retry-After", String(retryAfterSec));
        return res.status(429).json(message || { error: "Too many requests. Please try again later." });
      }
      next();
    } catch (err) {
      // Never crash storefront checkout/tracking if rate-limit store has transient contention
      console.warn("[BM RateLimit Warning]", err.message);
      next();
    }
  };
}

module.exports = { createPersistentLimiter };
