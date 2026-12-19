// ==========================================================================
// BM COLLECTION — Authoritative Server-Side Cart & Price Calculation
// Never trusts prices, discounts, shipping, or totals sent by the browser.
// ==========================================================================

const {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  PROMO_CODES,
  sanitizeImageUrl
} = require("./config");
const { COLLECTIONS, getDb } = require("./firebaseAdmin");

function getDefaultPromoCodes() {
  return Object.entries(PROMO_CODES || {}).map(([code, cfg]) => ({
    code: String(code).toUpperCase(),
    type: cfg.type === "fixed" ? "fixed" : "percent",
    value: Number(cfg.value) || 10,
    label: cfg.label || `${cfg.value}% Off (${code})`,
    active: true
  }));
}

function normalizePromoList(rawList) {
  return rawList
    .map((p) => {
      const code = String(p?.code || "").trim().toUpperCase();
      if (!/^[A-Z0-9_-]{2,20}$/.test(code)) return null;
      const type = p?.type === "fixed" ? "fixed" : "percent";
      const value = Math.round(Number(p?.value));
      if (!Number.isFinite(value)) return null;
      if (type === "percent" && (value < 1 || value > 90)) return null;
      if (type === "fixed" && (value < 50 || value > 50000)) return null;
      const label =
        type === "percent"
          ? `${value}% Off (${code})`
          : `PKR ${value.toLocaleString("en-PK")} Off (${code})`;
      return {
        code,
        type,
        value,
        label,
        active: p?.active !== false
      };
    })
    .filter(Boolean);
}

function normalizeShippingSettings(raw) {
  const freeRaw = Number(raw?.freeThreshold);
  const feeRaw = Number(raw?.standardFee);
  const freeThreshold = Number.isFinite(freeRaw) && freeRaw >= 0 && freeRaw <= 500000
    ? Math.round(freeRaw)
    : FREE_SHIPPING_THRESHOLD;
  const standardFee = Number.isFinite(feeRaw) && feeRaw >= 0 && feeRaw <= 10000
    ? Math.round(feeRaw)
    : STANDARD_SHIPPING_FEE;
  return { freeThreshold, standardFee };
}

async function getStorePricingSettings(db = getDb()) {
  try {
    const doc = await db.collection(COLLECTIONS.SETTINGS).doc("storefront").get();
    const data = doc.exists ? doc.data() || {} : {};
    const promoCodes = Array.isArray(data.promoCodes)
      ? normalizePromoList(data.promoCodes)
      : getDefaultPromoCodes();
    const shipping = data.shipping ? normalizeShippingSettings(data.shipping) : {
      freeThreshold: FREE_SHIPPING_THRESHOLD,
      standardFee: STANDARD_SHIPPING_FEE
    };
    return { promoCodes, shipping };
  } catch {
    return {
      promoCodes: getDefaultPromoCodes(),
      shipping: { freeThreshold: FREE_SHIPPING_THRESHOLD, standardFee: STANDARD_SHIPPING_FEE }
    };
  }
}

/**
 * Resolves requested cart items against authoritative Firestore product records
 * and computes subtotal, promo discount, shipping fee, and final total.
 */
async function calculateOrderQuote(rawItems, rawPromoCode) {
  const db = getDb();
  const { promoCodes, shipping: shippingCfg } = await getStorePricingSettings(db);

  if (!Array.isArray(rawItems) || !rawItems.length) {
    return {
      items: [],
      subtotal: 0,
      discount: 0,
      shipping: shippingCfg.standardFee,
      total: 0,
      promoApplied: false,
      promoCode: null,
      promoLabel: null
    };
  }

  if (rawItems.length > 50) {
    const err = new Error("Cart exceeds maximum allowed 50 line items.");
    err.status = 400;
    throw err;
  }

  const requestedIds = [...new Set(rawItems.map((i) => String(i.id || "").trim()).filter(Boolean))];

  const productMap = new Map();
  if (requestedIds.length) {
    const refs = requestedIds.map((id) => db.collection(COLLECTIONS.PRODUCTS).doc(id));
    const docs = await db.getAll(...refs);
    for (const doc of docs) {
      if (doc.exists) {
        productMap.set(doc.id, { id: doc.id, ...doc.data() });
      }
    }
  }

  const verifiedItems = [];
  for (const raw of rawItems) {
    const id = String(raw.id || "").trim();
    const product = productMap.get(id);
    if (!product) {
      const err = new Error(`Product "${id}" is no longer available in store catalog.`);
      err.status = 400;
      throw err;
    }

    const qty = Math.floor(Number(raw.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
      const err = new Error(`Invalid quantity for "${product.title}" (allowed 1–20).`);
      err.status = 400;
      throw err;
    }

    const allowedSizes = Array.isArray(product.sizes) && product.sizes.length ? product.sizes : ["Free Size"];
    const requestedSize = String(raw.size || allowedSizes[0]).trim();
    const size = allowedSizes.includes(requestedSize) ? requestedSize : allowedSizes[0];

    verifiedItems.push({
      id: product.id,
      title: String(product.title),
      brand: String(product.brand),
      price: Number(product.price),
      image: sanitizeImageUrl(product.image),
      size,
      qty
    });
  }

  const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);

  const code = String(rawPromoCode || "").trim().toUpperCase();
  const promo = code ? promoCodes.find((p) => p.active !== false && p.code === code) : null;
  let discount = 0;
  if (promo && promo.type === "percent") {
    discount = Math.round(subtotal * (promo.value / 100));
  } else if (promo && promo.type === "fixed") {
    discount = Math.min(subtotal, Math.round(promo.value));
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || afterDiscount >= shippingCfg.freeThreshold ? 0 : shippingCfg.standardFee;
  const total = afterDiscount + shipping;

  return {
    items: verifiedItems,
    subtotal,
    discount,
    shipping,
    total,
    promoApplied: Boolean(promo),
    promoCode: promo ? code : null,
    promoLabel: promo ? promo.label : null
  };
}

module.exports = {
  calculateOrderQuote,
  getStorePricingSettings,
  normalizePromoList,
  normalizeShippingSettings
};
