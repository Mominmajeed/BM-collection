// ==========================================================================
// BM COLLECTION — Authenticated Customer Routes
// ==========================================================================

const express = require("express");
const { COLLECTIONS, getDb, requireAuth } = require("../firebaseAdmin");
const { normalizePhone } = require("../config");

const router = express.Router();

router.use(requireAuth);

router.get("/orders", async (req, res, next) => {
  try {
    const snap = await getDb()
      .collection(COLLECTIONS.ORDERS)
      .where("userId", "==", req.user.uid)
      .get();

    const orders = snap.docs
      .map((d) => d.data())
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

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
    const cleanPhone = String(phone || "").trim().slice(0, 25);
    const cleanCity = String(city || "").trim().slice(0, 60);
    const cleanAddress = String(address || "").trim().slice(0, 300);

    if (cleanName.length < 2) {
      return res.status(400).json({ error: "Name must be at least 2 characters." });
    }
    if (cleanPhone && normalizePhone(cleanPhone).length < 10) {
      return res.status(400).json({ error: "Please enter a valid mobile number." });
    }

    const updates = {
      id: req.user.uid,
      name: cleanName,
      phone: cleanPhone,
      email: req.user.email || "",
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
