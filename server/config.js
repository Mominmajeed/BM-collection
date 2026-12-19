// ==========================================================================
// BM COLLECTION — Server-Side Business Rules (Never Exposed to Browser)
// ==========================================================================

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "collectionbm456@gmail.com").toLowerCase();

const FREE_SHIPPING_THRESHOLD = 5000;
const STANDARD_SHIPPING_FEE = 250;

// Promo codes live exclusively on the server
const PROMO_CODES = {
  BM10: {
    type: "percent",
    value: 10,
    label: "10% Off (BM10)"
  }
};

const ALLOWED_PAYMENT_METHODS = [
  "Cash on Delivery (COD)",
  "JazzCash / Easypaisa",
  "Bank Transfer / Raast"
];

const ALLOWED_ORDER_STATUSES = [
  "Pending Confirmation",
  "Confirmed",
  "Dispatched",
  "Delivered",
  "Cancelled"
];

function sanitizeImageUrl(url) {
  const clean = String(url || "").trim();
  if (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("assets/") ||
    clean.startsWith("data:image/")
  ) {
    return clean;
  }
  return "assets/images/stitched-emerald.jpg";
}

function slugId(text) {
  return String(text || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function getPhoneVariants(phone) {
  const digits = normalizePhone(phone);
  if (!digits || digits.length < 10) return [];
  const variants = new Set([digits]);
  const last10 = digits.slice(-10);
  if (last10.length === 10 && last10.startsWith("3")) {
    variants.add("0" + last10);
    variants.add("92" + last10);
    variants.add(last10);
  }
  return [...variants].slice(0, 10);
}

function sanitizeOrderForClient(order) {
  if (!order || typeof order !== "object") return order;
  const { claimToken, ...rest } = order;
  return rest;
}

module.exports = {
  ADMIN_EMAIL,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  PROMO_CODES,
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_ORDER_STATUSES,
  sanitizeImageUrl,
  slugId,
  normalizePhone,
  getPhoneVariants,
  sanitizeOrderForClient
};
