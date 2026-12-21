// ==========================================================================
// BM COLLECTION — Public Storefront & Order Placement API Routes
// ==========================================================================

const express = require("express");
const crypto = require("crypto");
const { createPersistentLimiter } = require("../rateLimit");
const {
  ALLOWED_PAYMENT_METHODS,
  ADMIN_EMAIL,
  DEFAULT_HERO_SLIDES,
  DEFAULT_PRODUCT_INFO_SECTIONS,
  DEFAULT_PAYMENT_ACCOUNTS,
  isSafeRasterDataUrl,
  isSafeCloudinaryImageUrl,
  normalizePhone,
  normalizePhone11,
  getPhoneVariants,
  sanitizeOrderForClient
} = require("../config");
const {
  COLLECTIONS,
  getDb,
  getTimestamp,
  getSigningSecret,
  isReady,
  getInitError,
  requireBackendReady,
  optionalAuth
} = require("../firebaseAdmin");
const { calculateOrderQuote, getStorePricingSettings } = require("../pricing");
const { isEmailAlertConfigured, sendOrderAlertEmail } = require("../notifications");
const { isCloudinaryConfigured, signCloudinaryUpload } = require("../cloudinary");

const router = express.Router();

const orderLimiter = createPersistentLimiter({
  namespace: "order",
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "Too many orders from this IP. Please wait a few minutes or order via WhatsApp." }
});

const trackLimiter = createPersistentLimiter({
  namespace: "track",
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: { error: "Too many tracking attempts. Please try again shortly." }
});

const quoteLimiter = createPersistentLimiter({
  namespace: "quote",
  windowMs: 10 * 60 * 1000,
  max: 45,
  message: { error: "Too many cart requests. Please wait a moment and try again." }
});

function issueCheckoutToken() {
  const now = Date.now();
  const payload = {
    jti: crypto.randomBytes(12).toString("hex"),
    iat: now,
    exp: now + 30 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

async function verifyAndConsumeCheckoutToken(token, db) {
  const clean = String(token || "").trim();
  const parts = clean.split(".");
  if (parts.length !== 2) return { ok: false, reason: "Session verification failed. Please reopen checkout and try again." };

  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, reason: "Invalid checkout session. Please refresh and try again." };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "Corrupted checkout session. Please reopen checkout." };
  }

  const now = Date.now();
  if (!payload || !payload.jti || !payload.iat || !payload.exp) {
    return { ok: false, reason: "Invalid checkout token." };
  }
  if (now > payload.exp) {
    return { ok: false, reason: "Checkout session expired. Please reopen checkout and confirm again." };
  }
  if (now - payload.iat < 1200) {
    return { ok: false, reason: "Submitted too quickly. Please wait a second and try again." };
  }

  const nonceRef = db.collection("_rate_limits").doc(`nonce_${String(payload.jti).replace(/[^a-f0-9]/g, "")}`);
  let alreadyUsed = false;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(nonceRef);
    if (snap.exists) {
      alreadyUsed = true;
      return;
    }
    tx.set(nonceRef, {
      used: true,
      expiresAt: getTimestamp(payload.exp + 3600000)
    });
  });

  if (alreadyUsed) {
    return { ok: false, reason: "This checkout form was already submitted. Reopen checkout to place a new order." };
  }
  return { ok: true };
}

router.get("/health", (req, res) => {
  res.json({
    ok: true,
    firebaseAdminReady: isReady(),
    emailAlertConfigured: isEmailAlertConfigured(),
    cloudinaryConfigured: isCloudinaryConfigured(),
    error: isReady() ? null : getInitError()
  });
});

const DEFAULT_ANNOUNCEMENT = {
  enabled: true,
  items: [
    "100% Original Brands Guarantee",
    "Free Delivery Nationwide Above PKR 5,000",
    "Use Code BM10 for 10% Off"
  ]
};

// Public catalog (products, brands, categories, storefront settings, hero slides)
router.get("/catalog", requireBackendReady, async (req, res, next) => {
  try {
    const db = getDb();
    const [{ shipping }, prodSnap, brandSnap, catSnap, settingsDoc, heroSnap, revSnap] = await Promise.all([
      getStorePricingSettings(db),
      db.collection(COLLECTIONS.PRODUCTS).orderBy("createdAt", "desc").limit(200).get(),
      db.collection(COLLECTIONS.BRANDS).orderBy("order", "asc").limit(50).get(),
      db.collection(COLLECTIONS.CATEGORIES).orderBy("order", "asc").limit(50).get(),
      db.collection(COLLECTIONS.SETTINGS).doc("storefront").get(),
      db.collection(COLLECTIONS.HERO_SLIDES).orderBy("order", "asc").limit(20).get(),
      db.collection(COLLECTIONS.REVIEWS).limit(500).get()
    ]);

    const ratingBuckets = {};
    revSnap.docs.forEach((d) => {
      const r = d.data() || {};
      const pid = String(r.productId || "");
      const val = Number(r.rating);
      if (!pid || !Number.isFinite(val)) return;
      if (!ratingBuckets[pid]) ratingBuckets[pid] = { sum: 0, count: 0 };
      ratingBuckets[pid].sum += val;
      ratingBuckets[pid].count += 1;
    });
    const ratingSummary = {};
    Object.entries(ratingBuckets).forEach(([pid, b]) => {
      ratingSummary[pid] = {
        avg: Number((b.sum / b.count).toFixed(1)),
        count: b.count
      };
    });

    const settingsData = settingsDoc.exists ? settingsDoc.data() || {} : {};
    const rawAnn = settingsData.announcement || null;
    const announcement = rawAnn
      ? {
          enabled: rawAnn.enabled !== false && Array.isArray(rawAnn.items) && rawAnn.items.length > 0,
          items: Array.isArray(rawAnn.items) ? rawAnn.items.map((s) => String(s || "").trim()).filter(Boolean) : []
        }
      : DEFAULT_ANNOUNCEMENT;

    const heroCustomized = Boolean(settingsData.heroSlidesCustomized);
    const heroSlides = heroCustomized || !heroSnap.empty
      ? heroSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      : DEFAULT_HERO_SLIDES;

    const productInfoSections = Array.isArray(settingsData.productInfoSections)
      ? settingsData.productInfoSections
      : DEFAULT_PRODUCT_INFO_SECTIONS;

    const rawPay = settingsData.paymentAccounts && typeof settingsData.paymentAccounts === "object"
      ? settingsData.paymentAccounts
      : {};
    const paymentAccounts = {
      jazzcashTitle: String(rawPay.jazzcashTitle ?? DEFAULT_PAYMENT_ACCOUNTS.jazzcashTitle).trim(),
      jazzcashNumber: String(rawPay.jazzcashNumber || "").trim(),
      easypaisaTitle: String(rawPay.easypaisaTitle ?? DEFAULT_PAYMENT_ACCOUNTS.easypaisaTitle).trim(),
      easypaisaNumber: String(rawPay.easypaisaNumber || "").trim(),
      bankName: String(rawPay.bankName || "").trim(),
      bankAccountTitle: String(rawPay.bankAccountTitle ?? DEFAULT_PAYMENT_ACCOUNTS.bankAccountTitle).trim(),
      bankIban: String(rawPay.bankIban || "").trim(),
      instructions: String(rawPay.instructions || DEFAULT_PAYMENT_ACCOUNTS.instructions).trim()
    };

    if (req.query.fresh === "1" || req.headers.authorization) {
      res.set("Cache-Control", "private, no-store");
    } else {
      // Cache public catalog on Vercel Edge CDN for 60s to drastically cut Firestore daily reads
      res.set("Cache-Control", "public, max-age=15, s-maxage=60, stale-while-revalidate=120");
    }

    res.json({
      products: prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      brands: brandSnap.docs.map((d) => d.data()),
      categories: catSnap.docs.map((d) => d.data()),
      announcement,
      shipping,
      heroSlides,
      productInfoSections,
      paymentAccounts,
      ratingSummary
    });
  } catch (err) {
    next(err);
  }
});

// Authoritative server-side cart & promo quote (rate-limited against promo brute-forcing)
router.post("/cart/quote", quoteLimiter, requireBackendReady, async (req, res, next) => {
  try {
    const { items, promoCode } = req.body || {};
    const quote = await calculateOrderQuote(items, promoCode);
    const promoInput = String(promoCode || "").trim();

    res.json({
      ...quote,
      promoInvalid: Boolean(promoInput && !quote.promoApplied)
    });
  } catch (err) {
    next(err);
  }
});

// Issue short-lived anti-bot checkout session token
router.get("/orders/checkout-token", quoteLimiter, requireBackendReady, (req, res) => {
  res.json({ checkoutToken: issueCheckoutToken() });
});

// Issue signed Cloudinary upload signature for customer payment proof screenshots (optional)
router.post("/orders/proof-signature", quoteLimiter, requireBackendReady, (req, res) => {
  res.json(signCloudinaryUpload({ folder: "bm-collection/receipts", resourceType: "image" }));
});

// Secure server-side order creation
router.post("/orders", orderLimiter, requireBackendReady, optionalAuth, async (req, res, next) => {
  try {
    const {
      items,
      promoCode,
      customer,
      phone,
      city,
      payment,
      address,
      notes,
      paymentTxnId,
      paymentProofImage,
      checkoutToken,
      website
    } = req.body || {};

    if (String(website || "").trim()) {
      return res.status(400).json({ error: "Invalid order submission." });
    }

    const cleanCustomer = String(customer || "").trim();
    const cleanPhone = normalizePhone11(phone);
    const cleanCity = String(city || "").trim();
    const cleanPayment = String(payment || "").trim();
    const cleanAddress = String(address || "").trim();
    const cleanNotes = String(notes || "").trim().slice(0, 300);

    if (cleanCustomer.length < 2 || cleanCustomer.length > 80) {
      return res.status(400).json({ error: "Please enter a valid full name." });
    }
    if (cleanPhone.length !== 11) {
      return res.status(400).json({ error: "Mobile number must be exactly 11 digits (e.g. 03001234567)." });
    }
    if (cleanCity.length < 2 || cleanCity.length > 60) {
      return res.status(400).json({ error: "Please select a valid city." });
    }
    if (cleanAddress.length < 6 || cleanAddress.length > 300) {
      return res.status(400).json({ error: "Please enter your complete delivery address." });
    }
    if (!ALLOWED_PAYMENT_METHODS.includes(cleanPayment)) {
      return res.status(400).json({ error: "Invalid payment method selected." });
    }

    const quote = await calculateOrderQuote(items, promoCode);
    if (!quote.items.length || quote.total <= 0) {
      return res.status(400).json({ error: "Your shopping bag is empty." });
    }

    const db = getDb();
    const tokenCheck = await verifyAndConsumeCheckoutToken(checkoutToken, db);
    if (!tokenCheck.ok) {
      return res.status(400).json({ error: tokenCheck.reason });
    }

    let orderId = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = "BM-" + crypto.randomBytes(4).toString("hex").toUpperCase();
      const existing = await db.collection(COLLECTIONS.ORDERS).doc(candidate).get();
      if (!existing.exists) {
        orderId = candidate;
        break;
      }
    }
    if (!orderId) {
      orderId = "BM-" + crypto.randomBytes(5).toString("hex").toUpperCase();
    }

    const isPrepaid = cleanPayment !== "Cash on Delivery (COD)";
    const cleanTxnId = isPrepaid ? String(paymentTxnId || "").trim().slice(0, 60) : "";
    const rawProof = isPrepaid ? String(paymentProofImage || "").trim() : "";
    const cleanProofImage =
      rawProof &&
      ((isSafeRasterDataUrl(rawProof) && rawProof.length <= 450000) || isSafeCloudinaryImageUrl(rawProof))
        ? rawProof
        : null;

    if (rawProof && !cleanProofImage) {
      return res.status(400).json({ error: "Payment screenshot is too large or invalid. Please upload a smaller image or share via WhatsApp." });
    }

    const now = Date.now();
    const claimToken = req.user ? null : crypto.randomBytes(16).toString("hex");
    const orderRecord = {
      orderId,
      userId: req.user ? req.user.uid : null,
      userEmail: req.user && req.user.email ? String(req.user.email).toLowerCase() : null,
      ...(claimToken ? { claimToken } : {}),
      date: new Date(now).toLocaleString("en-PK"),
      createdAt: now,
      customer: cleanCustomer,
      phone: cleanPhone,
      phoneDigits: normalizePhone(cleanPhone),
      city: cleanCity,
      payment: cleanPayment,
      ...(cleanTxnId ? { paymentTxnId: cleanTxnId } : {}),
      ...(cleanProofImage ? { paymentProofImage: cleanProofImage } : {}),
      ...(isPrepaid
        ? { paymentProofStatus: cleanTxnId || cleanProofImage ? "Proof Submitted" : "Awaiting Proof" }
        : {}),
      address: cleanAddress,
      notes: cleanNotes,
      promoApplied: quote.promoApplied,
      promoCode: quote.promoCode,
      items: quote.items,
      subtotal: quote.subtotal,
      discount: quote.discount,
      shipping: quote.shipping,
      total: quote.total,
      priceVerified: true,
      status: "Pending Confirmation"
    };

    await db.collection(COLLECTIONS.ORDERS).doc(orderId).set(orderRecord);

    let emailAlertSent = false;
    try {
      const alertResult = await sendOrderAlertEmail(orderRecord);
      emailAlertSent = Boolean(alertResult && alertResult.sent);
    } catch (emailErr) {
      console.warn("[BM Email Alert Warning]", emailErr.message);
    }

    res.status(201).json({
      order: sanitizeOrderForClient(orderRecord),
      ...(claimToken ? { claimToken } : {}),
      emailAlertSent
    });
  } catch (err) {
    next(err);
  }
});

// Secure order tracking: requires matching phone number OR authenticated owner/admin token
router.get("/orders/track/:orderId", trackLimiter, requireBackendReady, optionalAuth, async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || "").trim().toUpperCase();
    const phoneQuery = normalizePhone(req.query.phone || "");

    const doc = await getDb().collection(COLLECTIONS.ORDERS).doc(orderId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: `No order found with ID ${orderId}.` });
    }

    const order = doc.data();
    const isAdmin = Boolean(req.user && (req.user.email || "").toLowerCase() === ADMIN_EMAIL);
    const isOwner = Boolean(req.user && order.userId && order.userId === req.user.uid);
    const queryVariants = getPhoneVariants(phoneQuery);
    const orderVariants = getPhoneVariants(order.phoneDigits || order.phone);
    const phoneMatches = Boolean(
      queryVariants.length && queryVariants.some((v) => orderVariants.includes(v))
    );

    if (!isAdmin && !isOwner && !phoneMatches) {
      return res.status(403).json({
        error: "Enter the mobile number used on this order to view its tracking details."
      });
    }

    const revSnap = await getDb()
      .collection(COLLECTIONS.REVIEWS)
      .where("orderId", "==", order.orderId)
      .get();
    const reviewedProductIds = revSnap.docs.map((d) => d.data()?.productId).filter(Boolean);

    res.json({
      order: {
        orderId: order.orderId,
        status: order.status,
        customer: order.customer,
        city: order.city,
        payment: order.payment,
        total: order.total,
        date: order.date,
        items: order.items,
        reviewedProductIds
      }
    });
  } catch (err) {
    next(err);
  }
});

// Public verified buyer reviews for a product
router.get("/products/:productId/reviews", requireBackendReady, async (req, res, next) => {
  try {
    const productId = String(req.params.productId || "").trim();
    if (!productId) {
      return res.json({ reviews: [], average: 0, count: 0 });
    }
    const snap = await getDb()
      .collection(COLLECTIONS.REVIEWS)
      .where("productId", "==", productId)
      .get();

    const reviews = snap.docs
      .map((d) => {
        const r = d.data() || {};
        return {
          id: d.id,
          productId: r.productId,
          customerName: r.customerName || "Verified Customer",
          city: r.city || "",
          rating: Number(r.rating) || 5,
          comment: r.comment || "",
          photos: Array.isArray(r.photos) ? r.photos : [],
          verifiedBuyer: true,
          date: r.date || "",
          createdAt: Number(r.createdAt) || 0
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    const count = reviews.length;
    const sum = reviews.reduce((s, r) => s + r.rating, 0);
    const average = count ? Number((sum / count).toFixed(1)) : 0;

    if (req.query.fresh === "1") {
      res.set("Cache-Control", "private, no-store");
    } else {
      res.set("Cache-Control", "public, max-age=10, s-maxage=30, stale-while-revalidate=60");
    }

    res.json({ reviews, average, count });
  } catch (err) {
    next(err);
  }
});

// Signed Cloudinary upload credentials for verified buyer review photos
router.post("/reviews/photo-signature", quoteLimiter, requireBackendReady, (req, res) => {
  res.json(signCloudinaryUpload({ folder: "bm-collection/reviews", resourceType: "image" }));
});

// Submit verified buyer review + real photos (only allowed after order is Delivered)
router.post("/reviews", orderLimiter, requireBackendReady, optionalAuth, async (req, res, next) => {
  try {
    const { orderId, productId, phone, rating, comment, photos } = req.body || {};
    const cleanOrderId = String(orderId || "").trim().toUpperCase();
    const cleanProductId = String(productId || "").trim();
    const cleanRating = Math.round(Number(rating));
    const cleanComment = String(comment || "").trim().slice(0, 600);

    if (!cleanOrderId || !cleanProductId) {
      return res.status(400).json({ error: "Order ID and Product ID are required." });
    }
    if (!Number.isFinite(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      return res.status(400).json({ error: "Please select a star rating between 1 and 5." });
    }
    if (cleanComment.length < 4) {
      return res.status(400).json({ error: "Please write a short review (at least 4 characters)." });
    }

    const db = getDb();
    const orderDoc = await db.collection(COLLECTIONS.ORDERS).doc(cleanOrderId).get();
    if (!orderDoc.exists) {
      return res.status(404).json({ error: `Order ${cleanOrderId} not found.` });
    }

    const order = orderDoc.data() || {};
    const isOwner = Boolean(req.user && order.userId && order.userId === req.user.uid);
    const phoneDigits = normalizePhone(phone || "");
    const queryVariants = getPhoneVariants(phoneDigits);
    const orderVariants = getPhoneVariants(order.phoneDigits || order.phone);
    const phoneMatches = Boolean(
      queryVariants.length && queryVariants.some((v) => orderVariants.includes(v))
    );

    if (!isOwner && !phoneMatches) {
      return res.status(403).json({
        error: "Sign in to your order account or enter the exact checkout mobile number to review this order."
      });
    }

    if (order.status !== "Delivered") {
      return res.status(400).json({
        error: "Reviews open once your order has been marked as Delivered."
      });
    }

    const matchedItem = (Array.isArray(order.items) ? order.items : []).find(
      (i) => i && i.id === cleanProductId
    );
    if (!matchedItem) {
      return res.status(400).json({ error: "This product was not found in the selected order." });
    }

    const rawPhotos = Array.isArray(photos) ? photos.slice(0, 3) : [];
    const safePhotos = [];
    for (const p of rawPhotos) {
      const cleanUrl = String(p || "").trim();
      if (!cleanUrl) continue;
      if (isSafeCloudinaryImageUrl(cleanUrl) || (isSafeRasterDataUrl(cleanUrl) && cleanUrl.length <= 450000)) {
        safePhotos.push(cleanUrl);
      } else {
        return res.status(400).json({ error: "One of the uploaded review photos is invalid or too large." });
      }
    }

    const safeProdKey = cleanProductId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
    const reviewId = `${cleanOrderId}_${safeProdKey}`;
    const reviewRef = db.collection(COLLECTIONS.REVIEWS).doc(reviewId);
    const existing = await reviewRef.get();
    const existingData = existing.exists ? existing.data() || {} : null;

    const now = Date.now();
    const review = {
      id: reviewId,
      orderId: cleanOrderId,
      productId: cleanProductId,
      productTitle: String(matchedItem.title || ""),
      userId: req.user ? req.user.uid : order.userId || null,
      customerName: String(order.customer || "Verified Customer").trim().slice(0, 60),
      city: String(order.city || "").trim().slice(0, 40),
      rating: cleanRating,
      comment: cleanComment,
      photos: safePhotos,
      verifiedBuyer: true,
      date: existingData?.date || new Date(now).toLocaleDateString("en-PK"),
      createdAt: existingData?.createdAt || now,
      updatedAt: now
    };

    await reviewRef.set(review, { merge: true });
    res.status(existing.exists ? 200 : 201).json({ review, updated: existing.exists });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
