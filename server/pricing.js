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

/**
 * Resolves requested cart items against authoritative Firestore product records
 * and computes subtotal, promo discount, shipping fee, and final total.
 */
async function calculateOrderQuote(rawItems, rawPromoCode) {
  if (!Array.isArray(rawItems) || !rawItems.length) {
    return {
      items: [],
      subtotal: 0,
      discount: 0,
      shipping: STANDARD_SHIPPING_FEE,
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

  const db = getDb();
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
  const promo = code ? PROMO_CODES[code] : null;
  let discount = 0;
  if (promo && promo.type === "percent") {
    discount = Math.round(subtotal * (promo.value / 100));
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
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

module.exports = { calculateOrderQuote };
