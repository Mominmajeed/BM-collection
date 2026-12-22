// ==========================================================================
// BM COLLECTION — Protected Store Admin Routes (Firebase Admin Token Required)
// ==========================================================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const {
  ADMIN_EMAIL,
  ALLOWED_ORDER_STATUSES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_PRODUCT_INFO_SECTIONS,
  DEFAULT_PAYMENT_ACCOUNTS,
  normalizePhone11,
  sanitizeImageUrl,
  sanitizeMediaUrl,
  sanitizeOrderForClient,
  slugId
} = require("../config");
const { COLLECTIONS, getDb, getAuth, requireAdmin } = require("../firebaseAdmin");
const { createPersistentLimiter } = require("../rateLimit");
const {
  getStorePricingSettings,
  normalizePromoList,
  normalizeShippingSettings
} = require("../pricing");
const { isCloudinaryConfigured, signCloudinaryUpload } = require("../cloudinary");

const router = express.Router();

const adminLimiter = createPersistentLimiter({
  namespace: "admin",
  windowMs: 10 * 60 * 1000,
  max: 120,
  message: { error: "Too many admin requests. Please wait a moment." }
});

router.use(adminLimiter);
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

// Fetch all orders, customers (Firestore + Firebase Auth merged), and pricing settings (Admin only)
router.get("/overview", async (req, res, next) => {
  try {
    const db = getDb();
    const auth = getAuth();
    const [ordersSnap, usersSnap, pricing, authList, revSnap] = await Promise.all([
      db.collection(COLLECTIONS.ORDERS).orderBy("createdAt", "desc").limit(250).get(),
      db.collection(COLLECTIONS.USERS).limit(250).get(),
      getStorePricingSettings(db),
      auth.listUsers(250).catch(() => ({ users: [] })),
      db.collection(COLLECTIONS.REVIEWS).orderBy("createdAt", "desc").limit(200).get()
    ]);

    const orders = ordersSnap.docs.map((d) => sanitizeOrderForClient(d.data()));
    const userMap = new Map();

    usersSnap.docs.forEach((d) => {
      const data = d.data() || {};
      const emailLower = String(data.email || "").toLowerCase();
      if (emailLower === ADMIN_EMAIL) return;
      userMap.set(d.id, { id: d.id, ...data });
    });

    (authList.users || []).forEach((u) => {
      const emailLower = String(u.email || "").toLowerCase();
      if (!u.uid || emailLower === ADMIN_EMAIL) return;
      const existing = userMap.get(u.uid) || {};
      const createdMs = u.metadata?.creationTime ? Date.parse(u.metadata.creationTime) : Date.now();
      userMap.set(u.uid, {
        id: u.uid,
        email: existing.email || u.email || "",
        name: existing.name || u.displayName || (u.email ? u.email.split("@")[0] : "Customer"),
        phone: existing.phone || u.phoneNumber || "",
        city: existing.city || "",
        address: existing.address || "",
        createdAt: existing.createdAt || (Number.isFinite(createdMs) ? createdMs : Date.now())
      });
    });

    // Enrich missing phone/city/name from customer's own placed orders
    orders.forEach((o) => {
      if (!o.userId || !userMap.has(o.userId)) return;
      const u = userMap.get(o.userId);
      if (!u.phone && o.phone) u.phone = o.phone;
      if (!u.city && o.city) u.city = o.city;
      if ((!u.name || u.name === (u.email || "").split("@")[0]) && o.customer) u.name = o.customer;
    });

    const users = [...userMap.values()].sort(
      (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );

    const reviews = revSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    res.json({
      orders,
      users,
      reviews,
      promoCodes: pricing.promoCodes,
      shipping: pricing.shipping,
      cloudinaryConfigured: isCloudinaryConfigured()
    });
  } catch (err) {
    next(err);
  }
});

// Signed Cloudinary upload credentials (Admin only — API secret never leaves backend)
router.post("/media-signature", (req, res) => {
  const resourceType = req.body?.resourceType === "video" ? "video" : "image";
  res.json(signCloudinaryUpload({ folder: "bm-collection/catalog", resourceType }));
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

  const primaryImage = sanitizeImageUrl(body.image);
  const rawGallery = Array.isArray(body.gallery) ? body.gallery : [];
  const gallerySet = new Set([primaryImage]);
  rawGallery.forEach((item) => {
    const clean = sanitizeMediaUrl(item, "image");
    if (clean) gallerySet.add(clean);
  });
  const gallery = [...gallerySet].slice(0, 6);
  const videoUrl = body.videoUrl ? sanitizeMediaUrl(body.videoUrl, "video") : null;
  const infoSections = Array.isArray(body.infoSections)
    ? body.infoSections
        .slice(0, 8)
        .map((sec, idx) => ({
          id: String(sec?.id || `sec-${idx + 1}`).trim().slice(0, 40) || `sec-${idx + 1}`,
          title: String(sec?.title || "").trim().slice(0, 80),
          body: String(sec?.body || "").trim().slice(0, 1200)
        }))
        .filter((sec) => sec.title && sec.body)
    : null;

  const product = {
    id: existingId || "bm-" + Date.now(),
    brand,
    category,
    title,
    subtitle,
    price,
    oldPrice: oldPriceRaw && oldPriceRaw > price ? oldPriceRaw : null,
    badge,
    sizes: sizes.length ? sizes : ["Free Size"],
    image: primaryImage,
    gallery,
    videoUrl: videoUrl || null,
    infoSections,
    description
  };

  if (Buffer.byteLength(JSON.stringify(product), "utf8") > 900000) {
    const err = new Error("Product media is too large for database storage. Use fewer or smaller images / external video URL.");
    err.status = 400;
    throw err;
  }

  return product;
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
    const cancelReason =
      status === "Cancelled"
        ? String(req.body?.cancelReason || "").trim().slice(0, 300)
        : "";
    await getDb().collection(COLLECTIONS.ORDERS).doc(orderId).update({
      status,
      cancelReason,
      updatedAt: Date.now()
    });
    res.json({ orderId, status, cancelReason });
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

router.put("/product-sections", async (req, res, next) => {
  try {
    const resetToDefault = Boolean(req.body?.reset);
    const rawList = Array.isArray(req.body?.sections) ? req.body.sections : [];
    const sections = resetToDefault
      ? DEFAULT_PRODUCT_INFO_SECTIONS
      : rawList
          .slice(0, 8)
          .map((sec, idx) => ({
            id: String(sec?.id || `sec-${Date.now()}-${idx}`).trim().slice(0, 40) || `sec-${idx + 1}`,
            title: String(sec?.title || "").trim().slice(0, 80),
            body: String(sec?.body || "").trim().slice(0, 1200)
          }))
          .filter((sec) => sec.title && sec.body);

    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ productInfoSections: sections, updatedAt: Date.now() }, { merge: true });

    res.json({ productInfoSections: sections });
  } catch (err) {
    next(err);
  }
});

router.put("/payment-accounts", async (req, res, next) => {
  try {
    const b = req.body || {};
    const jazzRaw = String(b.jazzcashNumber || "").trim();
    const easyRaw = String(b.easypaisaNumber || "").trim();
    const jazzDigits = jazzRaw ? normalizePhone11(jazzRaw) : "";
    const easyDigits = easyRaw ? normalizePhone11(easyRaw) : "";

    if (jazzRaw && jazzDigits.length !== 11) {
      return res.status(400).json({ error: "JazzCash mobile number must be exactly 11 digits (e.g. 03001234567)." });
    }
    if (easyRaw && easyDigits.length !== 11) {
      return res.status(400).json({ error: "Easypaisa mobile number must be exactly 11 digits (e.g. 03451234567)." });
    }

    const paymentAccounts = {
      jazzcashTitle: String(b.jazzcashTitle || "").trim().slice(0, 80),
      jazzcashNumber: jazzDigits,
      easypaisaTitle: String(b.easypaisaTitle || "").trim().slice(0, 80),
      easypaisaNumber: easyDigits,
      bankName: String(b.bankName || "").trim().slice(0, 80),
      bankAccountTitle: String(b.bankAccountTitle || "").trim().slice(0, 80),
      bankIban: String(b.bankIban || "").trim().slice(0, 60),
      instructions: String(b.instructions || DEFAULT_PAYMENT_ACCOUNTS.instructions).trim().slice(0, 400)
    };

    await getDb()
      .collection(COLLECTIONS.SETTINGS)
      .doc("storefront")
      .set({ paymentAccounts, updatedAt: Date.now() }, { merge: true });

    res.json({ paymentAccounts });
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

function parseHeroSlidePayload(body, existingId, defaultOrder = 0) {
  const mediaType = body.mediaType === "video" ? "video" : "image";
  const mediaUrl = sanitizeMediaUrl(body.mediaUrl, mediaType);
  if (!mediaUrl) {
    const err = new Error("Please enter a valid picture or video URL (or upload a file).");
    err.status = 400;
    throw err;
  }
  if (mediaUrl.length > 900000) {
    const err = new Error("Uploaded file is too large for database. Please paste a direct image/video URL.");
    err.status = 400;
    throw err;
  }
  const orderNum = Number(body.order);
  return {
    id: existingId || "hero-" + Date.now(),
    mediaType,
    mediaUrl,
    title: String(body.title || "").trim().slice(0, 60),
    subtitle: String(body.subtitle || "").trim().slice(0, 100),
    linkCategory: String(body.linkCategory || "All").trim().slice(0, 60) || "All",
    order: Number.isFinite(orderNum) ? Math.max(0, Math.round(orderNum)) : defaultOrder
  };
}

async function ensureHeroSlidesSeeded(db) {
  const settingsRef = db.collection(COLLECTIONS.SETTINGS).doc("storefront");
  const settingsDoc = await settingsRef.get();
  const customized = settingsDoc.exists && Boolean(settingsDoc.data()?.heroSlidesCustomized);
  if (customized) return;

  const snap = await db.collection(COLLECTIONS.HERO_SLIDES).limit(1).get();
  if (snap.empty) {
    const batch = db.batch();
    DEFAULT_HERO_SLIDES.forEach((slide) => {
      batch.set(db.collection(COLLECTIONS.HERO_SLIDES).doc(slide.id), { ...slide, createdAt: Date.now() });
    });
    batch.set(settingsRef, { heroSlidesCustomized: true }, { merge: true });
    await batch.commit();
  }
}

router.post("/hero-slides", async (req, res, next) => {
  try {
    const db = getDb();
    await ensureHeroSlidesSeeded(db);
    const existingSnap = await db.collection(COLLECTIONS.HERO_SLIDES).get();
    if (existingSnap.size >= 15) {
      return res.status(400).json({ error: "Maximum 15 hero banner slides are allowed." });
    }
    const slide = parseHeroSlidePayload(req.body || {}, null, existingSnap.size);
    const record = { ...slide, createdAt: Date.now() };
    await Promise.all([
      db.collection(COLLECTIONS.HERO_SLIDES).doc(record.id).set(record),
      db.collection(COLLECTIONS.SETTINGS).doc("storefront").set({ heroSlidesCustomized: true }, { merge: true })
    ]);
    res.status(201).json({ slide: record });
  } catch (err) {
    next(err);
  }
});

router.put("/hero-slides/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id || "").trim();
    const db = getDb();
    await ensureHeroSlidesSeeded(db);
    const existingDoc = await db.collection(COLLECTIONS.HERO_SLIDES).doc(id).get();
    const existingOrder = existingDoc.exists ? existingDoc.data()?.order : 0;
    const slide = parseHeroSlidePayload(req.body || {}, id, existingOrder || 0);
    const record = { ...slide, updatedAt: Date.now() };
    await Promise.all([
      db.collection(COLLECTIONS.HERO_SLIDES).doc(id).set(record, { merge: true }),
      db.collection(COLLECTIONS.SETTINGS).doc("storefront").set({ heroSlidesCustomized: true }, { merge: true })
    ]);
    res.json({ slide: record });
  } catch (err) {
    next(err);
  }
});

router.delete("/hero-slides/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id || "").trim();
    const db = getDb();
    await ensureHeroSlidesSeeded(db);
    await Promise.all([
      db.collection(COLLECTIONS.HERO_SLIDES).doc(id).delete(),
      db.collection(COLLECTIONS.SETTINGS).doc("storefront").set({ heroSlidesCustomized: true }, { merge: true })
    ]);
    res.json({ deleted: id });
  } catch (err) {
    next(err);
  }
});

router.post("/hero-slides/reset", async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db.collection(COLLECTIONS.HERO_SLIDES).get();
    const batch = db.batch();
    existing.docs.forEach((d) => batch.delete(d.ref));
    batch.set(
      db.collection(COLLECTIONS.SETTINGS).doc("storefront"),
      { heroSlidesCustomized: false, updatedAt: Date.now() },
      { merge: true }
    );
    await batch.commit();
    res.json({ reset: true });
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

router.delete("/reviews/:reviewId", async (req, res, next) => {
  try {
    const reviewId = String(req.params.reviewId || "").trim();
    await getDb().collection(COLLECTIONS.REVIEWS).doc(reviewId).delete();
    res.json({ deleted: reviewId });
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
