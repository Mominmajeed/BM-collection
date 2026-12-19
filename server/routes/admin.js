// ==========================================================================
// BM COLLECTION — Protected Store Admin Routes (Firebase Admin Token Required)
// ==========================================================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const {
  ALLOWED_ORDER_STATUSES,
  sanitizeImageUrl,
  sanitizeOrderForClient,
  slugId
} = require("../config");
const { COLLECTIONS, getDb, requireAdmin } = require("../firebaseAdmin");
const {
  getStorePricingSettings,
  normalizePromoList,
  normalizeShippingSettings
} = require("../pricing");

const router = express.Router();

router.use(requireAdmin);

function loadDefaultsFromDataJs() {
  const candidates = [
    path.join(__dirname, "..", "public", "data.js"),
    path.join(__dirname, "..", "..", "data.js")
  ];
  const dataPath = candidates.find((p) => fs.existsSync(p));
  const code = fs.readFileSync(dataPath, "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.BM_DEFAULTS;
}

// Fetch all orders, customers, and pricing settings (Admin only)
router.get("/overview", async (req, res, next) => {
  try {
    const db = getDb();
    const [ordersSnap, usersSnap, pricing] = await Promise.all([
      db.collection(COLLECTIONS.ORDERS).orderBy("createdAt", "desc").get(),
      db.collection(COLLECTIONS.USERS).get(),
      getStorePricingSettings(db)
    ]);

    res.json({
      orders: ordersSnap.docs.map((d) => sanitizeOrderForClient(d.data())),
      users: usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      promoCodes: pricing.promoCodes,
      shipping: pricing.shipping
    });
  } catch (err) {
    next(err);
  }
});

function parseProductPayload(body, existingId) {
  const title = String(body.title || "").trim().slice(0, 120);
  const brand = String(body.brand || "").trim().slice(0, 60);
  const category = String(body.category || "").trim().slice(0, 60);
  const subtitle = String(body.subtitle || "").trim().slice(0, 140);
  const description = String(body.description || "").trim().slice(0, 1000);
  const badge = String(body.badge || "").trim().slice(0, 40);
  const price = Math.round(Number(body.price));
  const oldPriceRaw = body.oldPrice ? Math.round(Number(body.oldPrice)) : null;

  if (!title || !brand || !category || !subtitle) {
    const err = new Error("Brand, category, title, and fabric/material subtitle are required.");
    err.status = 400;
    throw err;
  }
  if (!Number.isFinite(price) || price < 100 || price > 1000000) {
    const err = new Error("Price must be between PKR 100 and PKR 1,000,000.");
    err.status = 400;
    throw err;
  }

  const sizes = Array.isArray(body.sizes)
    ? body.sizes.map((s) => String(s).trim()).filter(Boolean)
    : String(body.sizes || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  return {
    id: existingId || "bm-" + Date.now(),
    brand,
    category,
    title,
    subtitle,
    price,
    oldPrice: oldPriceRaw && oldPriceRaw > price ? oldPriceRaw : null,
    badge,
    sizes: sizes.length ? sizes : ["Free Size"],
    image: sanitizeImageUrl(body.image),
    description
  };
}

router.post("/products", async (req, res, next) => {
  try {
    const product = parseProductPayload(req.body || {});
    product.createdAt = Date.now();
    await getDb().collection(COLLECTIONS.PRODUCTS).doc(product.id).set(product);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.put("/products/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id || "").trim();
    const docRef = getDb().collection(COLLECTIONS.PRODUCTS).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: "Product not found." });
    }
    const product = parseProductPayload(req.body || {}, id);
    product.createdAt = existing.data().createdAt || Date.now();
    product.updatedAt = Date.now();
    await docRef.set(product, { merge: true });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.delete("/products/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id || "").trim();
    await getDb().collection(COLLECTIONS.PRODUCTS).doc(id).delete();
    res.json({ deleted: id });
  } catch (err) {
    next(err);
  }
});

router.post("/brands", async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim().slice(0, 60);
    const tagline = String(req.body?.tagline || "Partner Brand").trim().slice(0, 80);
    if (!name) return res.status(400).json({ error: "Brand name is required." });

    const brand = { name, tagline, order: Number(req.body?.order) || 99 };
    await getDb().collection(COLLECTIONS.BRANDS).doc(slugId(name)).set(brand);
    res.status(201).json({ brand });
  } catch (err) {
    next(err);
  }
});

router.delete("/brands/:name", async (req, res, next) => {
  try {
    await getDb().collection(COLLECTIONS.BRANDS).doc(slugId(req.params.name)).delete();
    res.json({ deleted: req.params.name });
  } catch (err) {
    next(err);
  }
});

router.post("/categories", async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: "Category name is required." });

    const category = {
      name,
      subtitle: String(req.body?.subtitle || "Curated Collection").trim().slice(0, 80),
      image: sanitizeImageUrl(req.body?.image),
      order: Number(req.body?.order) || 99
    };
    await getDb().collection(COLLECTIONS.CATEGORIES).doc(slugId(name)).set(category);
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.delete("/categories/:name", async (req, res, next) => {
  try {
    await getDb().collection(COLLECTIONS.CATEGORIES).doc(slugId(req.params.name)).delete();
    res.json({ deleted: req.params.name });
  } catch (err) {
    next(err);
  }
});

router.patch("/orders/:orderId/status", async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || "").trim();
    const status = String(req.body?.status || "").trim();
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid order status." });
    }
    await getDb().collection(COLLECTIONS.ORDERS).doc(orderId).update({
      status,
      updatedAt: Date.now()
    });
    res.json({ orderId, status });
  } catch (err) {
    next(err);
  }
});

router.put("/announcement", async (req, res, next) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = rawItems
      .map((item) => String(item || "").trim().slice(0, 140))
      .filter(Boolean)
      .slice(0, 6);
    const enabled = req.body?.enabled !== false && items.length > 0;
    const announcement = { enabled, items };

    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ announcement, updatedAt: Date.now() }, { merge: true });

    res.json({ announcement });
  } catch (err) {
    next(err);
  }
});

router.delete("/announcement", async (req, res, next) => {
  try {
    const announcement = { enabled: false, items: [] };
    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ announcement, updatedAt: Date.now() }, { merge: true });

    res.json({ announcement });
  } catch (err) {
    next(err);
  }
});

router.put("/promos", async (req, res, next) => {
  try {
    const rawList = Array.isArray(req.body?.promoCodes) ? req.body.promoCodes : [];
    if (rawList.length > 20) {
      return res.status(400).json({ error: "Maximum 20 promo codes are allowed." });
    }
    const promoCodes = normalizePromoList(rawList);
    const seen = new Set();
    for (const p of promoCodes) {
      if (seen.has(p.code)) {
        return res.status(400).json({ error: `Duplicate promo code "${p.code}".` });
      }
      seen.add(p.code);
    }

    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ promoCodes, updatedAt: Date.now() }, { merge: true });

    res.json({ promoCodes });
  } catch (err) {
    next(err);
  }
});

router.put("/shipping", async (req, res, next) => {
  try {
    const freeRaw = Number(req.body?.freeThreshold);
    const feeRaw = Number(req.body?.standardFee);
    if (!Number.isFinite(freeRaw) || freeRaw < 0 || freeRaw > 500000) {
      return res.status(400).json({ error: "Free delivery threshold must be between PKR 0 and PKR 500,000." });
    }
    if (!Number.isFinite(feeRaw) || feeRaw < 0 || feeRaw > 10000) {
      return res.status(400).json({ error: "Delivery fee must be between PKR 0 and PKR 10,000." });
    }
    const shipping = normalizeShippingSettings({ freeThreshold: freeRaw, standardFee: feeRaw });

    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ shipping, updatedAt: Date.now() }, { merge: true });

    res.json({ shipping });
  } catch (err) {
    next(err);
  }
});

router.delete("/orders/:orderId", async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || "").trim();
    await getDb().collection(COLLECTIONS.ORDERS).doc(orderId).delete();
    res.json({ deleted: orderId });
  } catch (err) {
    next(err);
  }
});

router.post("/seed", async (req, res, next) => {
  try {
    const force = Boolean(req.body?.force);
    const defaults = loadDefaultsFromDataJs();
    const db = getDb();
    const batch = db.batch();
    let count = 0;

    const prodSnap = await db.collection(COLLECTIONS.PRODUCTS).limit(1).get();
    if (force || prodSnap.empty) {
      defaults.products.forEach((p) => {
        batch.set(db.collection(COLLECTIONS.PRODUCTS).doc(p.id), { ...p, createdAt: Date.now() });
        count++;
      });
    }

    const brandSnap = await db.collection(COLLECTIONS.BRANDS).limit(1).get();
    if (force || brandSnap.empty) {
      defaults.brands.forEach((b, idx) => {
        batch.set(db.collection(COLLECTIONS.BRANDS).doc(slugId(b.name)), { ...b, order: idx });
        count++;
      });
    }

    const catSnap = await db.collection(COLLECTIONS.CATEGORIES).limit(1).get();
    if (force || catSnap.empty) {
      defaults.categories.forEach((c, idx) => {
        batch.set(db.collection(COLLECTIONS.CATEGORIES).doc(slugId(c.name)), { ...c, order: idx });
        count++;
      });
    }

    if (count > 0) await batch.commit();
    res.json({ seeded: count });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
