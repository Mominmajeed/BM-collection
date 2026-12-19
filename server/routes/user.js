// ==========================================================================
// BM COLLECTION — Authenticated Customer Routes
// ==========================================================================

const express = require("express");
const { COLLECTIONS, getDb, requireAuth } = require("../firebaseAdmin");
const { normalizePhone, normalizePhone11, getPhoneVariants, sanitizeOrderForClient } = require("../config");

const router = express.Router();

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

    const userDoc = await db.collection(COLLECTIONS.USERS).doc(req.user.uid).get();
    const profilePhone = userDoc.exists ? userDoc.data()?.phone || "" : "";
    const phoneVariants = getPhoneVariants(profilePhone);

    const queries = [ordersCol.where("userId", "==", req.user.uid).get()];
    if (emailLower) {
      queries.push(ordersCol.where("userEmail", "==", emailLower).get());
    }
    if (phoneVariants.length) {
      queries.push(ordersCol.where("phoneDigits", "in", phoneVariants).get());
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

        if (isGuestOrder) {
          linkUpdates.push(
            doc.ref.update({
              userId: req.user.uid,
              ...(emailLower && !data.userEmail ? { userEmail: emailLower } : {})
            })
          );
          data.userId = req.user.uid;
          if (emailLower && !data.userEmail) data.userEmail = emailLower;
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

    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get("/profile", async (req, res, next) => {
  try {
    const doc = await getDb().collection(COLLECTIONS.USERS).doc(req.user.uid).get();
    if (!doc.exists) {
      return res.json({
        profile: {
          id: req.user.uid,
          name: req.user.name || (req.user.email || "").split("@")[0],
          email: req.user.email || "",
          phone: "",
          city: "",
          address: ""
        }
      });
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
