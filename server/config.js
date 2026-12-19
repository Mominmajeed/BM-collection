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

const DEFAULT_HERO_SLIDES = [
  {
    id: "hero-1",
    mediaType: "image",
    mediaUrl: "assets/images/hero-banner.jpg",
    title: "KHAAS",
    subtitle: "festive pret & luxury wear",
    linkCategory: "Stitched",
    order: 0
  },
  {
    id: "hero-2",
    mediaType: "image",
    mediaUrl: "assets/images/stitched-ivory.jpg",
    title: "",
    subtitle: "",
    linkCategory: "All",
    order: 1
  },
  {
    id: "hero-3",
    mediaType: "image",
    mediaUrl: "assets/images/unstitched-maroon.jpg",
    title: "EVENING MUSE",
    subtitle: "ready to wear winter collection",
    linkCategory: "Unstitched",
    order: 2
  },
  {
    id: "hero-4",
    mediaType: "image",
    mediaUrl: "assets/images/stole-pashmina.jpg",
    title: "WINTER SHAWLS",
    subtitle: "pashmina & jacquard edit",
    linkCategory: "Stoles & Shawls",
    order: 3
  }
];

const DEFAULT_PRODUCT_INFO_SECTIONS = [
  {
    id: "sec-details",
    title: "Details",
    body: "{{description}}\n\nBrand: {{brand}} • Category: {{category}} • Code: {{id}}"
  },
  {
    id: "sec-care",
    title: "Care Instructions",
    body: "Dry clean recommended for embroidered organza, silk, and festive wear. Wash delicate cotton/lawn articles separately in cold water using mild detergent; do not bleach or dry in direct sunlight."
  },
  {
    id: "sec-delivery",
    title: "Delivery & Exchange",
    body: "Dispatched nationwide within 24–48 working hours via Cash on Delivery. Free shipping on orders above {{freeShipping}}. Easy 7-day exchange for unused articles with original brand tags intact."
  }
];

const DEFAULT_PAYMENT_ACCOUNTS = {
  jazzcashTitle: "BM Collection",
  jazzcashNumber: "",
  easypaisaTitle: "BM Collection",
  easypaisaNumber: "",
  bankName: "",
  bankAccountTitle: "BM Collection",
  bankIban: "",
  instructions: "Transfer the exact total amount and enter your Transaction ID (TID) or upload/send payment screenshot on WhatsApp (+92 313 4973336) after confirming."
};

function sanitizeImageUrl(url) {
  const clean = String(url || "").trim();
  if (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("assets/") ||
    clean.startsWith("/assets/") ||
    clean.startsWith("data:image/")
  ) {
    return clean;
  }
  return "assets/images/stitched-emerald.jpg";
}

function sanitizeMediaUrl(url, mediaType = "image") {
  const clean = String(url || "").trim();
  if (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("assets/") ||
    clean.startsWith("/assets/") ||
    clean.startsWith("data:image/") ||
    (mediaType === "video" && clean.startsWith("data:video/"))
  ) {
    return clean;
  }
  return null;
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

function normalizePhone11(phone) {
  let digits = normalizePhone(phone);
  if (digits.startsWith("923") && digits.length === 12) {
    digits = "0" + digits.slice(2);
  }
  return digits.slice(0, 11);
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
  DEFAULT_HERO_SLIDES,
  DEFAULT_PRODUCT_INFO_SECTIONS,
  DEFAULT_PAYMENT_ACCOUNTS,
  sanitizeImageUrl,
  sanitizeMediaUrl,
  slugId,
  normalizePhone,
  normalizePhone11,
  getPhoneVariants,
  sanitizeOrderForClient
};
