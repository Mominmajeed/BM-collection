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
  normalizePhone,
  normalizePhone11,
  getPhoneVariants,
  sanitizeOrderForClient
} = require("../config");
const {
  COLLECTIONS,
  getDb,
  isReady,
  getInitError,
  requireBackendReady,
  optionalAuth
} = require("../firebaseAdmin");
const { calculateOrderQuote, getStorePricingSettings } = require("../pricing");
const { isEmailAlertConfigured, sendOrderAlertEmail } = require("../notifications");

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

router.get("/health", (req, res) => {
  res.json({
    ok: true,
    firebaseAdminReady: isReady(),
    emailAlertConfigured: isEmailAlertConfigured(),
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
    const [{ shipping }, prodSnap, brandSnap, catSnap, settingsDoc, heroSnap] = await Promise.all([
      getStorePricingSettings(db),
      db.collection(COLLECTIONS.PRODUCTS).orderBy("createdAt", "desc").get(),
      db.collection(COLLECTIONS.BRANDS).orderBy("order", "asc").get(),
      db.collection(COLLECTIONS.CATEGORIES).orderBy("order", "asc").get(),
      db.collection(COLLECTIONS.SETTINGS).doc("storefront").get(),
      db.collection(COLLECTIONS.HERO_SLIDES).orderBy("order", "asc").get()
    ]);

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

    res.json({
      products: prodSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      brands: brandSnap.docs.map((d) => d.data()),
      categories: catSnap.docs.map((d) => d.data()),
      announcement,
      shipping,
      heroSlides,
      productInfoSections,
      paymentAccounts
    });
  } catch (err) {
    next(err);
  }
});

// Authoritative server-side cart & promo quote
router.post("/cart/quote", requireBackendReady, async (req, res, next) => {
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

// Secure server-side order creation
router.post("/orders", orderLimiter, requireBackendReady, optionalAuth, async (req, res, next) => {
  try {
    const { items, promoCode, customer, phone, city, payment, address, notes, paymentTxnId, paymentProofImage } = req.body || {};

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
      rawProof && isSafeRasterDataUrl(rawProof) && rawProof.length <= 450000 ? rawProof : null;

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

    res.json({
      order: {
        orderId: order.orderId,
        status: order.status,
        customer: order.customer,
        city: order.city,
        payment: order.payment,
        total: order.total,
        date: order.date,
        items: order.items
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
