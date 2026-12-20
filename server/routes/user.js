// ==========================================================================
// BM COLLECTION — Authenticated Customer Routes
// ==========================================================================

const express = require("express");
const { COLLECTIONS, getDb, requireAuth } = require("../firebaseAdmin");
const { createPersistentLimiter } = require("../rateLimit");
const { normalizePhone11, sanitizeOrderForClient } = require("../config");

const router = express.Router();

const userLimiter = createPersistentLimiter({
  namespace: "user",
  windowMs: 10 * 60 * 1000,
  max: 60,
  message: { error: "Too many account requests. Please try again shortly." }
});

router.use(userLimiter);
router.use(requireAuth);

router.post("/claim-orders", async (req, res, next) => {
  try {
    const rawClaims = Array.isArray(req.body?.claims) ? req.body.claims.slice(0, 20) : [];
    if (!rawClaims.length) {
      return res.json({ claimed: [] });
    }

    const db = getDb();
    const emailLower = req.user.email ? String(req.user.email).toLowerCase() : null;
    const claimed = [];

    for (const item of rawClaims) {
      const orderId = String(item?.orderId || "").trim().toUpperCase();
      const token = String(item?.claimToken || "").trim();
      if (!orderId || !token) continue;

      const ref = db.collection(COLLECTIONS.ORDERS).doc(orderId);
      const doc = await ref.get();
      if (!doc.exists) continue;
      const data = doc.data();
      if (!data.userId && data.claimToken && data.claimToken === token) {
        await ref.update({
          userId: req.user.uid,
          ...(emailLower ? { userEmail: emailLower } : {}),
          updatedAt: Date.now()
        });
        claimed.push(orderId);
      }
    }

    res.json({ claimed });
  } catch (err) {
    next(err);
  }
});

router.get("/orders", async (req, res, next) => {
  try {
    const db = getDb();
    const ordersCol = db.collection(COLLECTIONS.ORDERS);
    const emailLower = req.user.email ? String(req.user.email).toLowerCase() : "";
    const emailVerified = Boolean(req.user.email_verified);

    // Security: never link/return guest orders by unverified profile phone number.
    // Guest orders are claimed cryptographically via /api/user/claim-orders (claimToken),
    // or matched against a Firebase-verified email address.
    const queries = [ordersCol.where("userId", "==", req.user.uid).get()];
    if (emailVerified && emailLower) {
      queries.push(ordersCol.where("userEmail", "==", emailLower).get());
    }

    const snaps = await Promise.all(queries);
    const mergedMap = new Map();
    const linkUpdates = [];

    for (const snap of snaps) {
      for (const doc of snap.docs) {
        const data = doc.data();
        const isGuestOrder = !data.userId;
        const ownedByUser = data.userId === req.user.uid;
        if (!ownedByUser && !isGuestOrder) continue;

        if (isGuestOrder && emailVerified && emailLower && data.userEmail === emailLower) {
          linkUpdates.push(
            doc.ref.update({
              userId: req.user.uid
            })
          );
          data.userId = req.user.uid;
        }
        mergedMap.set(doc.id, sanitizeOrderForClient(data));
      }
    }

    if (linkUpdates.length) {
      await Promise.allSettled(linkUpdates);
    }

    const orders = [...mergedMap.values()].sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );

    const deliveredIds = orders
      .filter((o) => o.status === "Delivered" && o.orderId)
      .map((o) => o.orderId)
      .slice(0, 30);

    if (deliveredIds.length) {
      const revSnap = await db
        .collection(COLLECTIONS.REVIEWS)
        .where("orderId", "in", deliveredIds)
        .get()
        .catch(() => ({ docs: [] }));
      const byOrder = new Map();
      revSnap.docs.forEach((d) => {
        const r = d.data() || {};
        if (!r.orderId || !r.productId) return;
        if (!byOrder.has(r.orderId)) byOrder.set(r.orderId, []);
        byOrder.get(r.orderId).push(r.productId);
      });
      orders.forEach((o) => {
        if (byOrder.has(o.orderId)) {
          o.reviewedProductIds = byOrder.get(o.orderId);
        }
      });
    }

    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get("/profile", async (req, res, next) => {
  try {
    const db = getDb();
    const ref = db.collection(COLLECTIONS.USERS).doc(req.user.uid);
    const doc = await ref.get();
    if (!doc.exists) {
      const starter = {
        id: req.user.uid,
        name: req.user.name || (req.user.email || "").split("@")[0],
        email: (req.user.email || "").toLowerCase(),
        phone: "",
        city: "",
        address: "",
        createdAt: Date.now()
      };
      await ref.set(starter, { merge: true }).catch(() => {});
      return res.json({ profile: starter });
    }
    res.json({ profile: { id: req.user.uid, ...doc.data() } });
  } catch (err) {
    next(err);
  }
});

router.put("/profile", async (req, res, next) => {
  try {
    const { name, phone, city, address } = req.body || {};
    const cleanName = String(name || "").trim().slice(0, 80);
    const rawPhoneInput = String(phone || "").trim();
    const cleanPhone = rawPhoneInput ? normalizePhone11(rawPhoneInput) : "";
    const cleanCity = String(city || "").trim().slice(0, 60);
    const cleanAddress = String(address || "").trim().slice(0, 300);

    if (cleanName.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters." });
    }
    if (rawPhoneInput && cleanPhone.length !== 11) {
      return res.status(400).json({ error: "Mobile number must be exactly 11 digits (e.g. 03001234567)." });
    }

    const updates = {
      id: req.user.uid,
      name: cleanName,
      phone: cleanPhone,
      phoneDigits: normalizePhone(cleanPhone),
      email: (req.user.email || "").toLowerCase(),
      city: cleanCity,
      address: cleanAddress,
      updatedAt: Date.now()
    };

    await getDb().collection(COLLECTIONS.USERS).doc(req.user.uid).set(updates, { merge: true });
    res.json({ profile: updates });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
