// ==========================================================================
// BM COLLECTION — Core Storefront, Cart, Checkout & View Router
// ==========================================================================

(function () {
  const STORAGE_KEYS = {
    PRODUCTS: "bm_collection_products_v1",
    BRANDS: "bm_collection_brands_v1",
    CATEGORIES: "bm_collection_categories_v1",
    CART: "bm_collection_cart_v1",
    WISHLIST: "bm_collection_wishlist_v1",
    ORDERS: "bm_collection_orders_v1",
    USERS: "bm_collection_users_v1",
    CURRENT_USER: "bm_collection_current_user_v1",
    ANNOUNCEMENT: "bm_collection_announcement_v1",
    SHIPPING: "bm_collection_shipping_v1",
    GUEST_CLAIMS: "bm_collection_guest_claims_v1",
    HERO_SLIDES: "bm_collection_hero_slides_v1",
    GRID_COLS: "bm_collection_grid_cols_v1",
    PRODUCT_SECTIONS: "bm_collection_product_sections_v1",
    PAYMENT_ACCOUNTS: "bm_collection_payment_accounts_v1"
  };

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

  const DEFAULT_SHIPPING = {
    freeThreshold: 5000,
    standardFee: 250
  };

  const DEFAULT_ANNOUNCEMENT = {
    enabled: true,
    items: [
      "100% Original Brands Guarantee",
      "Free Delivery Nationwide Above PKR 5,000",
      "Use Code BM10 for 10% Off"
    ]
  };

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
    instructions: "Transfer the exact total amount and enter your Transaction ID (TID) below or send your payment screenshot on WhatsApp (+92 313 4973336) after confirming."
  };

  const FREE_SHIPPING_THRESHOLD = 5000;
  const STANDARD_SHIPPING_FEE = 250;

  function loadFromStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function isCloudMode() {
    return Boolean(window.BMFirebase && window.BMFirebase.isEnabled());
  }

  function saveToStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn("Storage write failed:", err);
    }
  }

  // Never persist customer PII (orders/users) in localStorage when Firebase Cloud is active
  function savePrivateToStorage(key, value) {
    try {
      if (isCloudMode()) {
        localStorage.removeItem(key);
        return;
      }
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn("Storage write failed:", err);
    }
  }

  function sanitizePhone11(phone) {
    let digits = String(phone || "").replace(/\D/g, "");
    if (digits.startsWith("923") && digits.length === 12) {
      digits = "0" + digits.slice(2);
    }
    return digits.slice(0, 11);
  }

  function getPhoneVariants(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!digits || digits.length < 10) return [];
    const variants = new Set([digits]);
    const last10 = digits.slice(-10);
    if (last10.length === 10 && last10.startsWith("3")) {
      variants.add("0" + last10);
      variants.add("92" + last10);
      variants.add(last10);
    }
    return [...variants];
  }

  function isSafeRasterDataUrl(clean) {
    return (
      clean.startsWith("data:image/jpeg;base64,") ||
      clean.startsWith("data:image/jpg;base64,") ||
      clean.startsWith("data:image/png;base64,") ||
      clean.startsWith("data:image/webp;base64,") ||
      clean.startsWith("data:image/gif;base64,")
    );
  }

  function isSafeCloudinaryUrl(clean) {
    return typeof clean === "string" && clean.startsWith("https://res.cloudinary.com/") && clean.length <= 500;
  }

  async function uploadMediaWithFallback(file, resourceType, getSigFn, onFallback) {
    if (window.BMAPI && window.BMAPI.isBackendDbReady() && typeof getSigFn === "function") {
      try {
        const sig = await getSigFn();
        if (sig && sig.configured && sig.uploadUrl) {
          const maxBytes = resourceType === "video" ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
          if (file.size > maxBytes) {
            throw new Error(
              resourceType === "video"
                ? "Video must be 50MB or smaller."
                : "Image must be 10MB or smaller."
            );
          }
          const fd = new FormData();
          fd.append("file", file);
          fd.append("api_key", sig.apiKey);
          fd.append("timestamp", String(sig.timestamp));
          fd.append("folder", sig.folder);
          fd.append("signature", sig.signature);
          const upRes = await fetch(sig.uploadUrl, { method: "POST", body: fd });
          const upJson = await upRes.json().catch(() => ({}));
          if (!upRes.ok || !upJson.secure_url) {
            console.warn("[BM Media Fallback]", upJson.error?.message || `HTTP ${upRes.status}`);
            return onFallback();
          }
          return upJson.secure_url;
        }
      } catch (err) {
        if (err && /must be \d+MB/i.test(err.message)) {
          throw err;
        }
        console.warn("[BM Media Fallback]", err?.message || err);
      }
    }
    return onFallback();
  }

  function isSafeWebOrLocalUrl(clean) {
    return (
      clean.startsWith("https://") ||
      clean.startsWith("http://localhost") ||
      clean.startsWith("http://127.0.0.1")
    );
  }

  function sanitizeMediaUrl(url, mediaType = "image") {
    const clean = String(url || "").trim();
    const isHttp = window.location.protocol !== "file:";
    if (isSafeWebOrLocalUrl(clean) || isSafeRasterDataUrl(clean)) {
      return clean;
    }
    if (
      mediaType === "video" &&
      (clean.startsWith("data:video/mp4;") || clean.startsWith("data:video/webm;"))
    ) {
      return clean;
    }
    if (clean.startsWith("/assets/")) {
      return isHttp ? clean : clean.slice(1);
    }
    if (clean.startsWith("assets/")) {
      return isHttp ? `/${clean}` : clean;
    }
    return isHttp ? "/assets/images/hero-banner.jpg" : "assets/images/hero-banner.jpg";
  }

  function getYouTubeEmbedUrl(url, interactive = false) {
    const clean = String(url || "").trim();
    const match = clean.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (!match) return null;
    const vid = match[1];
    const controls = interactive ? 1 : 0;
    return `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&mute=1&loop=1&playlist=${vid}&controls=${controls}&playsinline=1&rel=0`;
  }

  function sanitizeImageUrl(url) {
    const clean = String(url || "").trim();
    const isHttp = window.location.protocol !== "file:";
    if (isSafeWebOrLocalUrl(clean) || isSafeRasterDataUrl(clean)) {
      return clean;
    }
    if (clean.startsWith("/assets/")) {
      return isHttp ? clean : clean.slice(1);
    }
    if (clean.startsWith("assets/")) {
      return isHttp ? `/${clean}` : clean;
    }
    return isHttp ? "/assets/images/stitched-emerald.jpg" : "assets/images/stitched-emerald.jpg";
  }

  if (isCloudMode()) {
    try {
      localStorage.removeItem(STORAGE_KEYS.ORDERS);
      localStorage.removeItem(STORAGE_KEYS.USERS);
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    } catch {}
  }

  // Shared Application State
  const state = {
    products: loadFromStorage(STORAGE_KEYS.PRODUCTS, window.BM_DEFAULTS.products),
    brands: loadFromStorage(STORAGE_KEYS.BRANDS, window.BM_DEFAULTS.brands),
    categories: loadFromStorage(STORAGE_KEYS.CATEGORIES, window.BM_DEFAULTS.categories),
    announcement: loadFromStorage(STORAGE_KEYS.ANNOUNCEMENT, DEFAULT_ANNOUNCEMENT),
    shippingSettings: loadFromStorage(STORAGE_KEYS.SHIPPING, DEFAULT_SHIPPING),
    heroSlides: loadFromStorage(STORAGE_KEYS.HERO_SLIDES, DEFAULT_HERO_SLIDES),
    productInfoSections: loadFromStorage(STORAGE_KEYS.PRODUCT_SECTIONS, DEFAULT_PRODUCT_INFO_SECTIONS),
    paymentAccounts: loadFromStorage(STORAGE_KEYS.PAYMENT_ACCOUNTS, DEFAULT_PAYMENT_ACCOUNTS),
    gridCols: loadFromStorage(STORAGE_KEYS.GRID_COLS, null),
    promoCodes: [],
    ratingSummary: {},
    reviews: [],
    cart: loadFromStorage(STORAGE_KEYS.CART, []),
    wishlist: loadFromStorage(STORAGE_KEYS.WISHLIST, []),
    orders: isCloudMode() ? [] : loadFromStorage(STORAGE_KEYS.ORDERS, []),
    users: isCloudMode() ? [] : loadFromStorage(STORAGE_KEYS.USERS, []),
    currentUserId: isCloudMode() ? null : loadFromStorage(STORAGE_KEYS.CURRENT_USER, null),
    filters: {
      category: "All",
      brand: "All",
      priceRange: "all",
      search: "",
      sort: "featured",
      saleOnly: false
    },
    promoApplied: false,
    promoCode: "",
    promoLabel: null,
    serverQuote: null,
    quickViewProductId: null,
    quickViewSelectedSize: null,
    quickViewQty: 1,
    activeView: "storefront",
    activeUserTab: "overview",
    activeAdminTab: "analytics",
    activeOverlay: null
  };

  // DOM References
  const el = {
    announcementBar: document.getElementById("announcementBar"),
    announcementInner: document.getElementById("announcementInner"),
    heroCarouselViewport: document.getElementById("heroCarouselViewport"),
    heroCarouselTrack: document.getElementById("heroCarouselTrack"),
    heroPrevBtn: document.getElementById("heroPrevBtn"),
    heroNextBtn: document.getElementById("heroNextBtn"),
    heroCarouselDots: document.getElementById("heroCarouselDots"),
    storefrontView: document.getElementById("storefrontView"),
    userDashboardView: document.getElementById("userDashboardView"),
    adminDashboardView: document.getElementById("adminDashboardView"),
    productDetailView: document.getElementById("productDetailView"),
    productDetailBody: document.getElementById("productDetailBody"),

    siteHeader: document.getElementById("siteHeader"),
    mainNav: document.getElementById("mainNav"),
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    mobileNavCloseBtn: document.getElementById("mobileNavCloseBtn"),
    mobileNavBackdrop: document.getElementById("mobileNavBackdrop"),
    logoReset: document.getElementById("logoReset"),
    searchToggleBtn: document.getElementById("searchToggleBtn"),
    searchDrawer: document.getElementById("searchDrawer"),
    headerSearchInput: document.getElementById("headerSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),

    userDashOpenBtn: document.getElementById("userDashOpenBtn"),
    userDashBtnLabel: document.getElementById("userDashBtnLabel"),
    adminDashOpenBtn: document.getElementById("adminDashOpenBtn"),
    trackOrderOpenBtn: document.getElementById("trackOrderOpenBtn"),
    footerTrackBtn: document.getElementById("footerTrackBtn"),
    footerUserBtn: document.getElementById("footerUserBtn"),
    footerAdminBtn: document.getElementById("footerAdminBtn"),

    brandsStrip: document.getElementById("brandsStrip"),
    categoriesGrid: document.getElementById("categoriesGrid"),
    categoryPills: document.getElementById("categoryPills"),
    brandSelect: document.getElementById("brandSelect"),
    priceRangeSelect: document.getElementById("priceRangeSelect"),
    sortSelect: document.getElementById("sortSelect"),
    saleOnlyToggle: document.getElementById("saleOnlyToggle"),
    catalogTitle: document.getElementById("catalogTitle"),
    catalogCount: document.getElementById("catalogCount"),
    activeFiltersBar: document.getElementById("activeFiltersBar"),
    activeFilterText: document.getElementById("activeFilterText"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    resetAllFiltersTop: document.getElementById("resetAllFiltersTop"),
    catalogViewModes: document.getElementById("catalogViewModes"),
    productGrid: document.getElementById("productGrid"),

    backdrop: document.getElementById("backdrop"),
    cartOpenBtn: document.getElementById("cartOpenBtn"),
    closeCartBtn: document.getElementById("closeCartBtn"),
    cartDrawer: document.getElementById("cartDrawer"),
    cartBadge: document.getElementById("cartBadge"),
    drawerCartCount: document.getElementById("drawerCartCount"),
    cartItemsContainer: document.getElementById("cartItemsContainer"),
    cartFooter: document.getElementById("cartFooter"),
    shippingProgressText: document.getElementById("shippingProgressText"),
    shippingProgressBar: document.getElementById("shippingProgressBar"),
    promoCodeInput: document.getElementById("promoCodeInput"),
    applyPromoBtn: document.getElementById("applyPromoBtn"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    discountLine: document.getElementById("discountLine"),
    discountLabel: document.getElementById("discountLabel"),
    cartDiscount: document.getElementById("cartDiscount"),
    cartShipping: document.getElementById("cartShipping"),
    cartTotal: document.getElementById("cartTotal"),
    proceedCheckoutBtn: document.getElementById("proceedCheckoutBtn"),
    whatsappCartBtn: document.getElementById("whatsappCartBtn"),

    wishlistOpenBtn: document.getElementById("wishlistOpenBtn"),
    closeWishlistBtn: document.getElementById("closeWishlistBtn"),
    wishlistDrawer: document.getElementById("wishlistDrawer"),
    wishlistBadge: document.getElementById("wishlistBadge"),
    drawerWishlistCount: document.getElementById("drawerWishlistCount"),
    wishlistItemsContainer: document.getElementById("wishlistItemsContainer"),

    checkoutModal: document.getElementById("checkoutModal"),
    closeCheckoutBtn: document.getElementById("closeCheckoutBtn"),
    checkoutFormContainer: document.getElementById("checkoutFormContainer"),
    checkoutForm: document.getElementById("checkoutForm"),
    checkoutSummaryBox: document.getElementById("checkoutSummaryBox"),
    orderSuccessContainer: document.getElementById("orderSuccessContainer"),
    custPayment: document.getElementById("custPayment"),
    checkoutPaymentBox: document.getElementById("checkoutPaymentBox"),
    checkoutPayAmountHint: document.getElementById("checkoutPayAmountHint"),
    checkoutPaymentAccounts: document.getElementById("checkoutPaymentAccounts"),
    checkoutPaymentInstructions: document.getElementById("checkoutPaymentInstructions"),
    custTxnId: document.getElementById("custTxnId"),
    custPaymentProofFile: document.getElementById("custPaymentProofFile"),
    custProofPreview: document.getElementById("custProofPreview"),

    trackOrderModal: document.getElementById("trackOrderModal"),
    closeTrackOrderBtn: document.getElementById("closeTrackOrderBtn"),
    trackOrderForm: document.getElementById("trackOrderForm"),
    trackOrderInput: document.getElementById("trackOrderInput"),
    trackOrderPhone: document.getElementById("trackOrderPhone"),
    trackOrderResult: document.getElementById("trackOrderResult"),

    reviewModal: document.getElementById("reviewModal"),
    closeReviewModalBtn: document.getElementById("closeReviewModalBtn"),
    reviewProductHeading: document.getElementById("reviewProductHeading"),
    reviewForm: document.getElementById("reviewForm"),
    reviewStarPicker: document.getElementById("reviewStarPicker"),
    reviewStarLabel: document.getElementById("reviewStarLabel"),
    reviewCommentInput: document.getElementById("reviewCommentInput"),
    reviewPhotoFiles: document.getElementById("reviewPhotoFiles"),
    reviewPhotosPreview: document.getElementById("reviewPhotosPreview"),
    submitReviewBtn: document.getElementById("submitReviewBtn"),

    photoLightboxModal: document.getElementById("photoLightboxModal"),
    closeLightboxBtn: document.getElementById("closeLightboxBtn"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCaption: document.getElementById("lightboxCaption"),

    cancelReasonModal: document.getElementById("cancelReasonModal"),

    toastContainer: document.getElementById("toastContainer")
  };

  function formatPKR(amount) {
    return "PKR " + Number(amount || 0).toLocaleString("en-PK");
  }

  function matchesSearchQuery(query, fields) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    return (Array.isArray(fields) ? fields : [fields]).some((f) =>
      String(f ?? "").toLowerCase().includes(q)
    );
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let activeLoaderDepth = 0;

  function showScreenLoader(title = "Please wait...", sub = "Processing your request") {
    activeLoaderDepth += 1;
    const overlay = document.getElementById("globalLoaderOverlay");
    const tEl = document.getElementById("globalLoaderTitle");
    const sEl = document.getElementById("globalLoaderSub");
    if (tEl) tEl.textContent = title;
    if (sEl) sEl.textContent = sub;
    if (overlay) overlay.classList.remove("hidden");
  }

  function hideScreenLoader(force = false) {
    activeLoaderDepth = force ? 0 : Math.max(0, activeLoaderDepth - 1);
    if (activeLoaderDepth === 0) {
      const overlay = document.getElementById("globalLoaderOverlay");
      if (overlay) overlay.classList.add("hidden");
    }
  }

  async function withActionLoader(target, opts, fn) {
    if (typeof opts === "function") {
      fn = opts;
      opts = {};
    }
    const options = opts || {};
    const lockNode = target || document.body;
    if (lockNode.dataset.bmLoading === "1") return undefined;

    let btn = null;
    if (target && target.tagName === "FORM") {
      btn = target.querySelector('button[type="submit"], button:not([type]), input[type="submit"]');
    } else if (target && (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "SELECT")) {
      btn = target;
    }
    if (btn && btn.dataset.bmLoading === "1") return undefined;

    lockNode.dataset.bmLoading = "1";
    let origBtnText = "";
    let origBtnDisabled = false;
    if (btn) {
      btn.dataset.bmLoading = "1";
      origBtnDisabled = Boolean(btn.disabled);
      origBtnText = btn.tagName === "INPUT" ? btn.value : btn.textContent;
      btn.disabled = true;
      btn.classList.add("is-loading");
      if (options.buttonText && btn.tagName !== "SELECT") {
        if (btn.tagName === "INPUT") btn.value = options.buttonText;
        else btn.textContent = options.buttonText;
      }
    }

    const useScreen = options.screen !== false;
    if (useScreen) {
      showScreenLoader(
        options.title || "Please wait...",
        options.sub || "Processing your request"
      );
    }

    try {
      return await fn();
    } finally {
      if (useScreen) hideScreenLoader();
      delete lockNode.dataset.bmLoading;
      if (btn) {
        delete btn.dataset.bmLoading;
        btn.classList.remove("is-loading");
        btn.disabled = origBtnDisabled;
        if (options.restoreButton !== false && btn.tagName !== "SELECT" && origBtnText) {
          if (btn.tagName === "INPUT") btn.value = origBtnText;
          else btn.textContent = origBtnText;
        }
      }
    }
  }

  function renderOrderCancelNotice(order) {
    if (!order || order.status !== "Cancelled") return "";
    const reason = String(order.cancelReason || "").trim();
    return `
      <div class="order-cancel-notice">
        <strong>Order Cancelled</strong>
        <p>${reason ? `Reason: ${escapeHtml(reason)}` : "This order was cancelled. Please contact BM Collection on WhatsApp (+92 313 4973336) for details."}</p>
      </div>
    `;
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  function getCurrentUser() {
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.id === state.currentUserId) || null;
  }

  function updateHeaderUserLabel() {
    const user = getCurrentUser();
    el.userDashBtnLabel.textContent = user ? user.name.split(" ")[0] : "My Account";
    const isAdmin = Boolean(window.BMFirebase && window.BMFirebase.isAdminUser());
    if (el.adminDashOpenBtn) el.adminDashOpenBtn.classList.toggle("hidden", !isAdmin);
    const mobileAdminBtn = document.getElementById("mobileAdminNavBtn");
    if (mobileAdminBtn) mobileAdminBtn.classList.toggle("hidden", !isAdmin);
    const footerAdminItem = document.getElementById("footerAdminItem");
    if (footerAdminItem) footerAdminItem.classList.toggle("hidden", !isAdmin);
  }

  // ========================================================================
  // Client-Side History Router (Clean URLs + Back/Forward Support)
  // ========================================================================
  let isApplyingRoute = false;
  let hasUserNavigated = false;

  const USER_TAB_TO_PATH = {
    overview: "/account",
    orders: "/account/orders",
    wishlist: "/account/wishlist",
    profile: "/account/profile"
  };

  const ADMIN_TAB_TO_PATH = {
    analytics: "/admin",
    products: "/admin/products",
    orders: "/admin/orders",
    brandsCats: "/admin/brands",
    customers: "/admin/customers",
    reviews: "/admin/reviews"
  };

  const USER_TAB_LABELS = {
    overview: "My Account",
    orders: "My Orders",
    wishlist: "Saved Wishlist",
    profile: "Profile & Address"
  };

  const ADMIN_TAB_LABELS = {
    analytics: "Admin Dashboard",
    products: "Admin Inventory",
    orders: "Admin Orders",
    brandsCats: "Admin Brands & Categories",
    customers: "Admin Customers",
    reviews: "Admin Customer Reviews"
  };

  function slugify(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/&/g, "-")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function findBySlug(list, slug) {
    const cleanSlug = slugify(slug);
    return list.find((item) => slugify(item.name) === cleanSlug) || null;
  }

  function buildRouteFromState() {
    const baseTitle = "BM Collection — Multi-Brand Pakistani Fashion House";

    if ((state.activeView === "product" || state.activeOverlay === "quickview") && state.quickViewProductId) {
      const prod = state.products.find((p) => p.id === state.quickViewProductId);
      return {
        url: `/product/${encodeURIComponent(state.quickViewProductId)}`,
        title: prod ? `${prod.title} — BM Collection` : baseTitle
      };
    }
    if (state.activeOverlay === "track") {
      return { url: "/track-order", title: "Track Your Order — BM Collection" };
    }
    if (state.activeOverlay === "cart") {
      return { url: "/cart", title: "Shopping Bag — BM Collection" };
    }
    if (state.activeOverlay === "wishlist") {
      return { url: "/wishlist", title: "Wishlist — BM Collection" };
    }
    if (state.activeOverlay === "checkout") {
      return { url: "/checkout", title: "Checkout — BM Collection" };
    }

    if (state.activeView === "user") {
      const tab = state.activeUserTab || "overview";
      return {
        url: USER_TAB_TO_PATH[tab] || "/account",
        title: `${USER_TAB_LABELS[tab] || "My Account"} — BM Collection`
      };
    }

    if (state.activeView === "admin") {
      const tab = state.activeAdminTab || "analytics";
      return {
        url: ADMIN_TAB_TO_PATH[tab] || "/admin",
        title: `${ADMIN_TAB_LABELS[tab] || "Admin Dashboard"} — BM Collection`
      };
    }

    let pathname = "/";
    const params = new URLSearchParams();
    const titleParts = [];

    if (state.filters.category !== "All") {
      pathname = `/category/${slugify(state.filters.category)}`;
      titleParts.push(state.filters.category);
      if (state.filters.brand !== "All") {
        params.set("brand", slugify(state.filters.brand));
        titleParts.push(state.filters.brand);
      }
    } else if (state.filters.brand !== "All") {
      pathname = `/brand/${slugify(state.filters.brand)}`;
      titleParts.push(state.filters.brand);
    }

    if (state.filters.saleOnly) params.set("sale", "1");
    if (state.filters.priceRange !== "all") params.set("price", state.filters.priceRange);
    if (state.filters.sort !== "featured") params.set("sort", state.filters.sort);
    if (state.filters.search.trim()) params.set("q", state.filters.search.trim());

    const qs = params.toString();
    return {
      url: qs ? `${pathname}?${qs}` : pathname,
      title: titleParts.length ? `${titleParts.join(" • ")} — BM Collection` : baseTitle
    };
  }

  function syncRoute({ replace = false } = {}) {
    if (isApplyingRoute || window.location.protocol === "file:") return;
    if (!replace) hasUserNavigated = true;

    const { url, title } = buildRouteFromState();
    document.title = title;

    const current = window.location.pathname + window.location.search;
    if (current !== url) {
      try {
        if (replace) {
          window.history.replaceState({ bmRoute: url }, title, url);
        } else {
          window.history.pushState({ bmRoute: url }, title, url);
        }
      } catch (err) {
        console.warn("History update skipped:", err);
      }
    }
  }

  function applyStorefrontFilterInputs() {
    el.headerSearchInput.value = state.filters.search || "";
    el.priceRangeSelect.value = state.filters.priceRange || "all";
    el.sortSelect.value = state.filters.sort || "featured";
    el.saleOnlyToggle.checked = Boolean(state.filters.saleOnly);
    renderBrands();
    renderCategories();
    renderCatalog();
  }

  function applyRouteFromLocation({ replace = false } = {}) {
    if (window.location.protocol === "file:") return;
    isApplyingRoute = true;
    try {
      const rawPath = window.location.pathname.replace(/\/+$/, "") || "/";
      const params = new URLSearchParams(window.location.search);

      // Account routes
      const userTabEntry = Object.entries(USER_TAB_TO_PATH).find(([, p]) => p === rawPath);
      if (userTabEntry) {
        closeAllOverlays(false);
        state.activeUserTab = userTabEntry[0];
        showView("user", { sync: false, tab: userTabEntry[0] });
        return;
      }

      // Admin routes
      const adminTabEntry = Object.entries(ADMIN_TAB_TO_PATH).find(([, p]) => p === rawPath);
      if (adminTabEntry) {
        closeAllOverlays(false);
        state.activeAdminTab = adminTabEntry[0];
        showView("admin", { sync: false, tab: adminTabEntry[0] });
        return;
      }

      // Storefront filters from query params
      state.filters.category = "All";
      state.filters.brand = "All";
      state.filters.saleOnly = params.get("sale") === "1";
      state.filters.priceRange = params.get("price") || "all";
      state.filters.sort = params.get("sort") || "featured";
      state.filters.search = params.get("q") || "";

      if (rawPath.startsWith("/category/")) {
        const slug = decodeURIComponent(rawPath.slice("/category/".length));
        const matchedCat = findBySlug(state.categories, slug);
        if (matchedCat) state.filters.category = matchedCat.name;
      } else if (rawPath.startsWith("/brand/")) {
        const slug = decodeURIComponent(rawPath.slice("/brand/".length));
        const matchedBrand = findBySlug(state.brands, slug);
        if (matchedBrand) state.filters.brand = matchedBrand.name;
      }

      const qBrand = params.get("brand");
      if (qBrand) {
        const matchedBrand = findBySlug(state.brands, qBrand);
        if (matchedBrand) state.filters.brand = matchedBrand.name;
      }

      showView("storefront", { sync: false, scroll: false });
      applyStorefrontFilterInputs();
      closeAllOverlays(false);

      if (rawPath === "/track-order") {
        el.trackOrderResult.innerHTML = "";
        openOverlay(el.trackOrderModal, "track", false);
      } else if (rawPath === "/cart") {
        openOverlay(el.cartDrawer, "cart", false);
      } else if (rawPath === "/wishlist") {
        openOverlay(el.wishlistDrawer, "wishlist", false);
      } else if (rawPath === "/checkout") {
        if (state.cart.length) {
          openCheckout(false);
        } else {
          openOverlay(el.cartDrawer, "cart", false);
        }
      } else if (rawPath.startsWith("/product/")) {
        const productId = decodeURIComponent(rawPath.slice("/product/".length));
        if (state.products.some((p) => p.id === productId)) {
          openQuickView(productId, false);
        }
      } else if (rawPath.startsWith("/category/") || rawPath.startsWith("/brand/")) {
        const catalogEl = document.getElementById("catalog");
        if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
      }
    } finally {
      isApplyingRoute = false;
      const { title } = buildRouteFromState();
      document.title = title;
      if (replace) syncRoute({ replace: true });
    }
  }

  // ========================================================================
  // View Switching (Storefront <-> User Dashboard <-> Admin Dashboard)
  // ========================================================================
  function closeMobileNav() {
    if (el.siteHeader) el.siteHeader.classList.remove("menu-open");
    if (el.mainNav) el.mainNav.classList.remove("open");
    if (el.mobileNavBackdrop) el.mobileNavBackdrop.classList.add("hidden");
    if (!state.activeOverlay) document.body.style.overflow = "";
  }

  function openMobileNav() {
    closeAllOverlays(false);
    if (el.siteHeader) el.siteHeader.classList.add("menu-open");
    if (el.mainNav) el.mainNav.classList.add("open");
    if (el.mobileNavBackdrop) el.mobileNavBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function showView(viewName, { sync = true, tab = null, scroll = true } = {}) {
    state.activeView = viewName;
    closeMobileNav();
    closeAllOverlays(false);

    el.storefrontView.classList.toggle("hidden", viewName !== "storefront");
    el.userDashboardView.classList.toggle("hidden", viewName !== "user");
    el.adminDashboardView.classList.toggle("hidden", viewName !== "admin");
    if (el.productDetailView) {
      el.productDetailView.classList.toggle("hidden", viewName !== "product");
    }
    if (viewName !== "product") {
      state.quickViewProductId = null;
    }

    if (scroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (viewName === "user" && window.BMDashboards) {
      if (tab) state.activeUserTab = tab;
      window.BMDashboards.renderUserDashboard();
      if (window.BMDashboards.switchUserTab) {
        window.BMDashboards.switchUserTab(state.activeUserTab || "overview", { sync: false });
      }
    } else if (viewName === "admin" && window.BMDashboards) {
      if (tab) state.activeAdminTab = tab;
      window.BMDashboards.renderAdminDashboard();
      if (window.BMDashboards.switchAdminTab) {
        window.BMDashboards.switchAdminTab(state.activeAdminTab || "analytics", { sync: false });
      }
    }

    if (sync) syncRoute();
  }

  // ========================================================================
  // Render Top Announcement Bar, Brands, Categories & Catalog
  // ========================================================================
  function renderAnnouncementBar() {
    if (!el.announcementBar || !el.announcementInner) return;
    const ann = state.announcement || DEFAULT_ANNOUNCEMENT;
    const items = Array.isArray(ann.items) ? ann.items.map((s) => String(s || "").trim()).filter(Boolean) : [];
    const active = ann.enabled !== false && items.length > 0;
    el.announcementBar.classList.toggle("hidden", !active);
    if (!active) {
      el.announcementInner.innerHTML = "";
      return;
    }
    el.announcementInner.innerHTML = items
      .map((line) => `<span>${escapeHtml(line)}</span>`)
      .join('<span class="dot">•</span>');
  }

  let heroTimer = null;
  let heroIndex = 0;
  let heroTotalSlides = 0;
  let heroVisibleCount = 3;
  let heroTouchStartX = 0;

  function stopHeroAutoplay() {
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function updateHeroTransform(animate = true) {
    if (!el.heroCarouselTrack) return;
    el.heroCarouselTrack.style.transition = animate
      ? "transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)"
      : "none";
    const pct = (heroIndex * 100) / Math.max(1, heroVisibleCount);
    el.heroCarouselTrack.style.transform = `translateX(-${pct}%)`;

    if (el.heroCarouselDots && heroTotalSlides > 0) {
      const activeDot = ((heroIndex % heroTotalSlides) + heroTotalSlides) % heroTotalSlides;
      el.heroCarouselDots.querySelectorAll(".hero-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === activeDot);
      });
    }
  }

  function stepHero(delta) {
    if (heroTotalSlides <= 1) return;
    heroIndex += delta;
    updateHeroTransform(true);
  }

  function startHeroAutoplay() {
    stopHeroAutoplay();
    if (heroTotalSlides <= 1) return;
    // Positive step moves panels smoothly from Right to Left
    heroTimer = setInterval(() => {
      if (state.activeView === "storefront" && !document.hidden) {
        stepHero(1);
      }
    }, 4200);
  }

  function renderHeroSlideMarkup(slide) {
    const isVideo = slide.mediaType === "video";
    const url = sanitizeMediaUrl(slide.mediaUrl, slide.mediaType);
    const ytEmbed = isVideo ? getYouTubeEmbedUrl(url) : null;
    let mediaHtml = "";
    if (ytEmbed) {
      mediaHtml = `<iframe src="${escapeHtml(ytEmbed)}" title="${escapeHtml(slide.title || "BM Collection Video")}" allow="autoplay; encrypted-media" loading="lazy"></iframe>`;
    } else if (isVideo) {
      mediaHtml = `<video src="${escapeHtml(url)}" autoplay muted loop playsinline preload="metadata"></video>`;
    } else {
      mediaHtml = `<img src="${escapeHtml(url)}" alt="${escapeHtml(slide.title || "BM Collection Editorial")}" decoding="async" />`;
    }

    const hasText = Boolean(slide.title || slide.subtitle);
    return `
      <div class="hero-slide-panel" data-hero-cat="${escapeHtml(slide.linkCategory || "All")}">
        ${mediaHtml}
        <div class="hero-slide-overlay ${hasText ? "" : "plain"}">
          ${slide.title ? `<span class="hero-slide-title">${escapeHtml(slide.title)}</span>` : ""}
          ${slide.subtitle ? `<span class="hero-slide-subtitle">${escapeHtml(slide.subtitle)}</span>` : ""}
        </div>
      </div>
    `;
  }

  function renderHeroCarousel() {
    if (!el.heroCarouselViewport || !el.heroCarouselTrack) return;
    stopHeroAutoplay();

    const slides = Array.isArray(state.heroSlides) ? state.heroSlides : [];
    heroTotalSlides = slides.length;
    el.heroCarouselViewport.classList.toggle("hidden", heroTotalSlides === 0);
    if (!heroTotalSlides) {
      el.heroCarouselTrack.innerHTML = "";
      if (el.heroCarouselDots) el.heroCarouselDots.innerHTML = "";
      return;
    }

    const w = window.innerWidth;
    heroVisibleCount = w > 900 ? Math.min(3, heroTotalSlides) : w > 600 ? Math.min(2, heroTotalSlides) : 1;
    el.heroCarouselViewport.style.setProperty("--hero-visible", String(heroVisibleCount));

    const showNav = heroTotalSlides > 1;
    if (el.heroPrevBtn) el.heroPrevBtn.classList.toggle("hidden", !showNav);
    if (el.heroNextBtn) el.heroNextBtn.classList.toggle("hidden", !showNav);
    if (el.heroCarouselDots) el.heroCarouselDots.classList.toggle("hidden", !showNav);

    const trackSlides = showNav ? [...slides, ...slides, ...slides] : slides;
    el.heroCarouselTrack.innerHTML = trackSlides.map(renderHeroSlideMarkup).join("");
    heroIndex = showNav ? heroTotalSlides : 0;

    if (el.heroCarouselDots) {
      el.heroCarouselDots.innerHTML = showNav
        ? slides.map((_, idx) => `<button type="button" class="hero-dot ${idx === 0 ? "active" : ""}" data-hero-dot="${idx}" aria-label="Go to slide ${idx + 1}"></button>`).join("")
        : "";
    }

    updateHeroTransform(false);
    startHeroAutoplay();
  }

  function applyGridCols(cols) {
    if (!el.productGrid) return;
    const w = window.innerWidth;
    const fallback = w > 860 ? 4 : 2;
    let active = Number(cols || state.gridCols || fallback);
    if (w <= 560 && active > 2) active = 2;
    else if (w <= 860 && active > 3) active = 3;

    if (state.gridCols) {
      el.productGrid.setAttribute("data-cols", String(active));
    } else {
      el.productGrid.removeAttribute("data-cols");
    }

    if (el.catalogViewModes) {
      el.catalogViewModes.querySelectorAll(".grid-mode-btn").forEach((btn) => {
        btn.classList.toggle("active", Number(btn.dataset.gridCols) === active);
      });
    }
  }

  function renderBrands() {
    el.brandsStrip.innerHTML = state.brands
      .map((b) => {
        const active = state.filters.brand === b.name ? "active" : "";
        return `
          <button class="brand-card ${active}" data-brand="${escapeHtml(b.name)}">
            <strong>${escapeHtml(b.name)}</strong>
            <span>${escapeHtml(b.tagline || "Original Collection")}</span>
          </button>
        `;
      })
      .join("");

    const currentBrand = state.filters.brand;
    el.brandSelect.innerHTML =
      `<option value="All">All Brands</option>` +
      state.brands
        .map((b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`)
        .join("");
    el.brandSelect.value = currentBrand;
  }

  function renderCategories() {
    el.categoriesGrid.innerHTML = state.categories
      .map((c) => {
        const active = state.filters.category === c.name ? "active" : "";
        return `
          <div class="category-card ${active}" data-cat="${escapeHtml(c.name)}">
            <img src="${escapeHtml(sanitizeImageUrl(c.image))}" alt="${escapeHtml(c.name)}" loading="lazy" decoding="async" />
            <div class="category-overlay">
              <h3>${escapeHtml(c.name)}</h3>
              <span>${escapeHtml(c.subtitle || "Explore Collection")}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const allCats = ["All", ...state.categories.map((c) => c.name)];
    el.categoryPills.innerHTML = allCats
      .map((catName) => {
        const active = state.filters.category === catName ? "active" : "";
        return `<button class="filter-pill ${active}" data-cat="${escapeHtml(catName)}">${escapeHtml(catName)}</button>`;
      })
      .join("");

    el.mainNav.querySelectorAll(".nav-link").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cat === state.filters.category);
    });
  }

  function getFilteredProducts() {
    const { category, brand, priceRange, search, sort, saleOnly } = state.filters;
    const q = search.trim().toLowerCase();

    let list = state.products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (brand !== "All" && p.brand !== brand) return false;
      if (priceRange === "under-3000" && p.price >= 3000) return false;
      if (priceRange === "3000-6000" && (p.price < 3000 || p.price > 6000)) return false;
      if (priceRange === "above-6000" && p.price <= 6000) return false;
      if (saleOnly && !(p.oldPrice && p.oldPrice > p.price)) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.subtitle} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (sort === "newest") {
      list = [...list].reverse();
    }

    return list;
  }

  function renderCatalog() {
    const items = getFilteredProducts();

    const titleParts = [];
    if (state.filters.brand !== "All") titleParts.push(state.filters.brand);
    if (state.filters.category !== "All") titleParts.push(state.filters.category);
    el.catalogTitle.textContent = titleParts.length ? titleParts.join(" — ") : "All Collections";
    el.catalogCount.textContent = `Showing ${items.length} ${items.length === 1 ? "article" : "articles"}`;

    const activeNotes = [];
    if (state.filters.category !== "All") activeNotes.push(`Category: ${state.filters.category}`);
    if (state.filters.brand !== "All") activeNotes.push(`Brand: ${state.filters.brand}`);
    if (state.filters.priceRange !== "all") activeNotes.push(`Price: ${state.filters.priceRange}`);
    if (state.filters.saleOnly) activeNotes.push("On Sale");
    if (state.filters.search.trim()) activeNotes.push(`Search: "${state.filters.search.trim()}"`);

    if (activeNotes.length) {
      el.activeFiltersBar.classList.remove("hidden");
      el.activeFilterText.textContent = "Active Filters: " + activeNotes.join("  •  ");
    } else {
      el.activeFiltersBar.classList.add("hidden");
    }

    if (!items.length) {
      el.productGrid.innerHTML = `
        <div class="empty-state">
          <h3>No matching articles found</h3>
          <p>Try clearing your filters or searching for another brand or category.</p>
          <button class="btn btn-primary" id="emptyResetBtn">Show All Products</button>
        </div>
      `;
      const emptyBtn = document.getElementById("emptyResetBtn");
      if (emptyBtn) emptyBtn.addEventListener("click", resetFilters);
      return;
    }

    el.productGrid.innerHTML = items
      .map((p) => {
        const isSaved = state.wishlist.includes(p.id);
        const isOnSale = p.oldPrice && p.oldPrice > p.price;
        const discountPct = isOnSale ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
        const uniqueImgs = [sanitizeImageUrl(p.image), ...(Array.isArray(p.gallery) ? p.gallery.map((g) => sanitizeImageUrl(g)) : [])]
          .filter((url, idx, arr) => url && arr.indexOf(url) === idx);
        const hasVideo = Boolean(p.videoUrl);
        const mediaBadge = hasVideo && uniqueImgs.length > 1
          ? `▶ Video • ${uniqueImgs.length} Angles`
          : hasVideo
            ? "▶ Video"
            : uniqueImgs.length > 1
              ? `${uniqueImgs.length} Angles`
              : "";

        const rStat = state.ratingSummary && state.ratingSummary[p.id];
        const ratingLine = rStat && rStat.count
          ? `<div class="product-rating-line">★ ${escapeHtml(String(rStat.avg))} <span>(${rStat.count})</span></div>`
          : "";

        return `
          <article class="product-card" data-id="${escapeHtml(p.id)}">
            <div class="product-media" data-action="quickview" data-id="${escapeHtml(p.id)}">
              <img src="${escapeHtml(sanitizeImageUrl(p.image))}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" />
              <div class="product-badges">
                <span class="p-badge brand">${escapeHtml(p.brand)}</span>
                ${isOnSale ? `<span class="p-badge sale">-${discountPct}% OFF</span>` : ""}
                ${!isOnSale && p.badge ? `<span class="p-badge tag">${escapeHtml(p.badge)}</span>` : ""}
              </div>
              ${mediaBadge ? `<span class="p-badge-media">${escapeHtml(mediaBadge)}</span>` : ""}
              <button class="wishlist-card-btn ${isSaved ? "saved" : ""}" data-action="wishlist" data-id="${escapeHtml(p.id)}" aria-label="Save to wishlist">
                ${isSaved ? "♥" : "♡"}
              </button>
            </div>
            <div class="product-body">
              <span class="product-cat-line">${escapeHtml(p.category)}</span>
              <h3 class="product-title" data-action="quickview" data-id="${escapeHtml(p.id)}">${escapeHtml(p.title)}</h3>
              ${ratingLine}
              <p class="product-sub">${escapeHtml(p.subtitle)}</p>
              <div class="product-price-row">
                <span class="price-now">${formatPKR(p.price)}</span>
                ${isOnSale ? `<span class="price-old">${formatPKR(p.oldPrice)}</span>` : ""}
              </div>
              <div class="product-card-actions">
                <button class="btn btn-primary btn-sm" data-action="add" data-id="${escapeHtml(p.id)}">Add to Bag</button>
                <button class="quick-view-icon-btn" data-action="quickview" data-id="${escapeHtml(p.id)}">View</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function setCategoryFilter(cat, shouldScroll = false, sync = true) {
    if (state.activeView !== "storefront") showView("storefront", { sync: false, scroll: false });
    state.filters.category = cat;
    renderCategories();
    renderCatalog();
    if (sync !== false) syncRoute();
    if (shouldScroll) {
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    }
  }

  function setBrandFilter(brand, shouldScroll = false, sync = true) {
    if (state.activeView !== "storefront") showView("storefront", { sync: false, scroll: false });
    state.filters.brand = state.filters.brand === brand && brand !== "All" ? "All" : brand;
    renderBrands();
    renderCatalog();
    if (sync !== false) syncRoute();
    if (shouldScroll) {
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    }
  }

  function resetFilters(sync = true) {
    state.filters = {
      category: "All",
      brand: "All",
      priceRange: "all",
      search: "",
      sort: "featured",
      saleOnly: false
    };
    el.headerSearchInput.value = "";
    el.priceRangeSelect.value = "all";
    el.sortSelect.value = "featured";
    el.saleOnlyToggle.checked = false;
    renderBrands();
    renderCategories();
    renderCatalog();
    if (sync !== false) syncRoute();
  }

  // ========================================================================
  // Cart & Wishlist Logic
  // ========================================================================
  function addToCart(productId, size = null, qty = 1) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const chosenSize = size || (product.sizes && product.sizes[0]) || "Free Size";
    const existing = state.cart.find((item) => item.id === productId && item.size === chosenSize);

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id: product.id,
        title: product.title,
        brand: product.brand,
        price: product.price,
        image: product.image,
        size: chosenSize,
        qty
      });
    }

    saveToStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
    syncServerQuote();
    showToast(`Added "${product.title}" (${chosenSize}) to bag`);
  }

  function updateCartQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart.splice(index, 1);
    saveToStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
    syncServerQuote();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveToStorage(STORAGE_KEYS.CART, state.cart);
    renderCart();
    syncServerQuote();
  }

  function getVerifiedCartItems() {
    const verified = [];
    for (const item of state.cart) {
      const product = state.products.find((p) => p.id === item.id);
      if (!product) continue;
      const qty = Math.max(1, Math.min(20, Math.floor(Number(item.qty) || 1)));
      verified.push({
        id: product.id,
        title: product.title,
        brand: product.brand,
        price: Number(product.price),
        image: sanitizeImageUrl(product.image),
        size: String(item.size || (product.sizes && product.sizes[0]) || "Free Size"),
        qty
      });
    }
    return verified;
  }

  async function syncServerQuote() {
    if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) return null;
    if (!state.cart.length) {
      state.serverQuote = null;
      state.promoApplied = false;
      state.promoLabel = null;
      renderCart();
      return null;
    }

    try {
      const payloadItems = state.cart.map((i) => ({ id: i.id, size: i.size, qty: i.qty }));
      const quote = await window.BMAPI.quoteCart(payloadItems, state.promoCode);
      state.serverQuote = quote;
      state.cart = quote.items || [];
      state.promoApplied = Boolean(quote.promoApplied);
      state.promoLabel = quote.promoLabel || null;
      saveToStorage(STORAGE_KEYS.CART, state.cart);
      renderCart();
      return quote;
    } catch (err) {
      console.warn("Server quote warning:", err.message);
      return null;
    }
  }

  function getShippingSettings() {
    const cfg = state.shippingSettings || DEFAULT_SHIPPING;
    const freeThreshold = Number.isFinite(Number(cfg.freeThreshold)) ? Math.max(0, Number(cfg.freeThreshold)) : FREE_SHIPPING_THRESHOLD;
    const standardFee = Number.isFinite(Number(cfg.standardFee)) ? Math.max(0, Number(cfg.standardFee)) : STANDARD_SHIPPING_FEE;
    return { freeThreshold, standardFee };
  }

  function getCartTotals() {
    const items = getVerifiedCartItems();
    if (state.serverQuote && Array.isArray(state.serverQuote.items) && items.length) {
      return {
        items: state.serverQuote.items,
        subtotal: state.serverQuote.subtotal,
        discount: state.serverQuote.discount,
        shipping: state.serverQuote.shipping,
        total: state.serverQuote.total,
        promoLabel: state.serverQuote.promoLabel
      };
    }
    const { freeThreshold, standardFee } = getShippingSettings();
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shipping = subtotal === 0 || subtotal >= freeThreshold ? 0 : standardFee;
    return { items, subtotal, discount: 0, shipping, total: subtotal + shipping, promoLabel: null };
  }

  function renderCart() {
    const { items, subtotal, discount, shipping, total } = getCartTotals();
    const { freeThreshold } = getShippingSettings();
    state.cart = items;
    const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
    el.cartBadge.textContent = totalQty;
    el.drawerCartCount.textContent = totalQty;

    const remaining = freeThreshold === 0 ? 0 : Math.max(0, freeThreshold - (subtotal - discount));
    const pct = freeThreshold === 0 ? 100 : Math.min(100, Math.round(((subtotal - discount) / freeThreshold) * 100));
    el.shippingProgressBar.style.width = `${pct}%`;
    el.shippingProgressText.innerHTML =
      remaining === 0 && subtotal > 0
        ? "<strong>Unlocked!</strong> You get Free Nationwide Delivery."
        : `Add <strong>${formatPKR(remaining)}</strong> more for Free Nationwide Delivery`;

    if (!items.length) {
      el.cartItemsContainer.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem 1rem;">
          <h3>Your bag is empty</h3>
          <p>Explore Khaadi, Zellbury, Sapphire &amp; more to fill your bag.</p>
        </div>
      `;
      el.cartFooter.classList.add("hidden");
      return;
    }

    el.cartFooter.classList.remove("hidden");
    el.cartItemsContainer.innerHTML = items
      .map(
        (item, idx) => `
      <div class="cart-item">
        <img src="${escapeHtml(sanitizeImageUrl(item.image))}" alt="${escapeHtml(item.title)}" />
        <div>
          <div class="cart-item-top">
            <span class="cart-item-brand">${escapeHtml(item.brand)}</span>
            <button class="remove-item-btn" data-cart-remove="${idx}">Remove</button>
          </div>
          <div class="cart-item-title">${escapeHtml(item.title)}</div>
          <div class="cart-item-meta">Size: ${escapeHtml(item.size)} • ${formatPKR(item.price)}</div>
          <div class="cart-item-bottom">
            <div class="qty-stepper">
              <button data-cart-dec="${idx}" aria-label="Decrease quantity">−</button>
              <span>${item.qty}</span>
              <button data-cart-inc="${idx}" aria-label="Increase quantity">+</button>
            </div>
            <strong>${formatPKR(item.price * item.qty)}</strong>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    el.cartSubtotal.textContent = formatPKR(subtotal);
    if (discount > 0) {
      el.discountLine.classList.remove("hidden");
      if (el.discountLabel) el.discountLabel.textContent = state.promoLabel || "Discount";
      el.cartDiscount.textContent = "- " + formatPKR(discount);
    } else {
      el.discountLine.classList.add("hidden");
    }
    el.cartShipping.textContent = shipping === 0 ? "FREE" : formatPKR(shipping);
    el.cartTotal.textContent = formatPKR(total);
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    if (idx === -1) {
      state.wishlist.push(productId);
      showToast("Saved to Wishlist");
    } else {
      state.wishlist.splice(idx, 1);
      showToast("Removed from Wishlist");
    }
    saveToStorage(STORAGE_KEYS.WISHLIST, state.wishlist);
    renderWishlist();
    renderCatalog();
    if (state.activeView === "user" && window.BMDashboards) {
      window.BMDashboards.renderUserDashboard();
    }
  }

  function renderWishlist() {
    el.wishlistBadge.textContent = state.wishlist.length;
    el.drawerWishlistCount.textContent = state.wishlist.length;

    const savedProducts = state.products.filter((p) => state.wishlist.includes(p.id));
    if (!savedProducts.length) {
      el.wishlistItemsContainer.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem 1rem;">
          <h3>No saved favorites yet</h3>
          <p>Tap the heart icon on any suit, stole or jewelry piece to save it here.</p>
        </div>
      `;
      return;
    }

    el.wishlistItemsContainer.innerHTML = savedProducts
      .map(
        (p) => `
      <div class="cart-item">
        <img src="${escapeHtml(sanitizeImageUrl(p.image))}" alt="${escapeHtml(p.title)}" />
        <div>
          <div class="cart-item-top">
            <span class="cart-item-brand">${escapeHtml(p.brand)}</span>
            <button class="remove-item-btn" data-wish-remove="${escapeHtml(p.id)}">Remove</button>
          </div>
          <div class="cart-item-title">${escapeHtml(p.title)}</div>
          <div class="cart-item-meta">${formatPKR(p.price)}</div>
          <button class="btn btn-primary btn-sm" data-wish-move="${escapeHtml(p.id)}">Move to Bag</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  // ========================================================================
  // Full-Page Product Detail View (Multi-Angle Gallery, Video & Zoom)
  // ========================================================================
  function getProductMediaList(p) {
    const items = [];
    const seen = new Set();
    const candidates = [p.image, ...(Array.isArray(p.gallery) ? p.gallery : [])];
    candidates.forEach((raw) => {
      if (!raw) return;
      const clean = sanitizeImageUrl(raw);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        items.push({ type: "image", url: clean });
      }
    });
    if (p.videoUrl) {
      const cleanVid = sanitizeMediaUrl(p.videoUrl, "video");
      if (cleanVid) {
        items.push({ type: "video", url: cleanVid });
      }
    }
    return items;
  }

  function resolveProductSections(p) {
    const rawList = Array.isArray(p.infoSections)
      ? p.infoSections
      : Array.isArray(state.productInfoSections)
        ? state.productInfoSections
        : DEFAULT_PRODUCT_INFO_SECTIONS;

    const shipThreshold = formatPKR(getShippingSettings().freeThreshold);
    const desc = p.description || "Original branded fashion article curated by BM Collection.";

    return rawList
      .map((sec) => ({
        id: sec?.id || "",
        title: String(sec?.title || "").trim(),
        body: String(sec?.body || "")
          .replace(/\{\{description\}\}/g, desc)
          .replace(/\{\{brand\}\}/g, p.brand || "")
          .replace(/\{\{category\}\}/g, p.category || "")
          .replace(/\{\{id\}\}/g, p.id || "")
          .replace(/\{\{freeShipping\}\}/g, shipThreshold)
          .trim()
      }))
      .filter((sec) => sec.title && sec.body);
  }

  function formatSectionBodyHtml(text) {
    return escapeHtml(text).replace(/\n/g, "<br/>");
  }

  function openQuickView(productId, sync = true) {
    const p = state.products.find((item) => item.id === productId);
    if (!p || !el.productDetailBody) return;

    state.quickViewProductId = p.id;
    const sizes = p.sizes && p.sizes.length ? p.sizes : ["Free Size"];
    state.quickViewSelectedSize = sizes[0];
    state.quickViewQty = 1;
    const isOnSale = p.oldPrice && p.oldPrice > p.price;
    const discountPct = isOnSale ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
    const isSaved = state.wishlist.includes(p.id);
    const mediaList = getProductMediaList(p);
    const infoSections = resolveProductSections(p);

    let activeMediaIdx = 0;
    let manualZoom = 1;
    let hoverZoomActive = false;
    let focusX = 50;
    let focusY = 50;
    let touchScale = 1;
    let panX = 0;
    let panY = 0;
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    let panStartX = 0;
    let panStartY = 0;
    let panOriginX = 0;
    let panOriginY = 0;
    let lastTouchTs = 0;
    let lastTapTs = 0;
    const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    el.productDetailBody.innerHTML = `
      <div class="pdp-topbar">
        <button type="button" class="pdp-back-btn" id="pdpBackBtn">← Back to Collection</button>
        <div class="pdp-crumbs">
          <button type="button" id="pdpCrumbHome">Home</button>
          <span>/</span>
          <button type="button" id="pdpCrumbCat">${escapeHtml(p.category)}</button>
          <span>/</span>
          <button type="button" id="pdpCrumbBrand">${escapeHtml(p.brand)}</button>
          <span>/</span>
          <strong>${escapeHtml(p.title)}</strong>
        </div>
      </div>

      <div class="pdp-layout">
        <div class="pdp-media-gallery">
          <div class="pdp-thumbs" id="pdpThumbs">
            ${mediaList
              .map((m, idx) =>
                m.type === "video"
                  ? `<button type="button" class="pdp-thumb-btn ${idx === 0 ? "active" : ""}" data-media-idx="${idx}" aria-label="Play product video">
                       <div class="pdp-thumb-video">
                         <span class="pdp-thumb-play">▶</span>
                         <span>VIDEO</span>
                       </div>
                     </button>`
                  : `<button type="button" class="pdp-thumb-btn ${idx === 0 ? "active" : ""}" data-media-idx="${idx}" aria-label="View angle ${idx + 1}">
                       <img src="${escapeHtml(m.url)}" alt="${escapeHtml(p.title)} angle ${idx + 1}" />
                     </button>`
              )
              .join("")}
          </div>

          <div class="pdp-stage-wrap">
            <div class="pdp-stage is-image" id="pdpStage"></div>
            <div class="pdp-stage-badge" id="pdpStageBadge">1 / ${mediaList.length}</div>
          </div>
        </div>

        <div class="pdp-info-panel">
          <span class="eyebrow">${escapeHtml(p.brand)} • ${escapeHtml(p.category)}</span>
          <h1 class="pdp-title">${escapeHtml(p.title)}</h1>
          <p class="pdp-subtitle">${escapeHtml(p.subtitle)}</p>

          <div class="pdp-price-row">
            <span class="price-now">${formatPKR(p.price)}</span>
            ${isOnSale ? `<span class="price-old">${formatPKR(p.oldPrice)}</span>` : ""}
            ${isOnSale ? `<span class="pdp-save-pill">SAVE ${discountPct}%</span>` : ""}
          </div>

          <div class="size-picker">
            <label>Select Size / Option:</label>
            <div class="size-options" id="qvSizeOptions">
              ${sizes
                .map(
                  (sz, i) => `
                <button type="button" class="size-btn ${i === 0 ? "active" : ""}" data-size="${escapeHtml(sz)}">${escapeHtml(sz)}</button>
              `
                )
                .join("")}
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:0.85rem; margin-bottom:0.5rem;">
            <span style="font-size:0.82rem; font-weight:600;">Quantity:</span>
            <div class="qty-stepper">
              <button type="button" id="qvQtyDec">−</button>
              <span id="qvQtyVal">1</span>
              <button type="button" id="qvQtyInc">+</button>
            </div>
          </div>

          <div class="pdp-actions">
            <button class="btn btn-primary btn-block" id="qvAddToBagBtn">Add to Shopping Bag</button>
            <button class="btn btn-whatsapp btn-block" id="qvWhatsAppBtn">Order Instantly via WhatsApp</button>
            <button class="btn btn-outline btn-block" id="pdpWishlistBtn">
              ${isSaved ? "♥ Saved in Wishlist" : "♡ Save to Wishlist"}
            </button>
          </div>

          ${infoSections.length
            ? `<div class="pdp-accordions">
                ${infoSections
                  .map(
                    (sec, idx) => `
                    <details class="pdp-accordion" ${idx === 0 ? "open" : ""}>
                      <summary>${escapeHtml(sec.title)}</summary>
                      <div class="pdp-accordion-body">${formatSectionBodyHtml(sec.body)}</div>
                    </details>
                  `
                  )
                  .join("")}
              </div>`
            : ""}
        </div>
      </div>

      <section class="pdp-reviews-section" id="pdpReviewsSection">
        <p class="muted-small">Loading verified buyer reviews...</p>
      </section>
    `;

    const stage = document.getElementById("pdpStage");
    const stageBadge = document.getElementById("pdpStageBadge");
    const thumbsWrap = document.getElementById("pdpThumbs");

    function clampPan() {
      const rect = stage.getBoundingClientRect();
      const maxX = Math.max(0, ((touchScale - 1) * rect.width) / 2);
      const maxY = Math.max(0, ((touchScale - 1) * rect.height) / 2);
      panX = Math.max(-maxX, Math.min(maxX, panX));
      panY = Math.max(-maxY, Math.min(maxY, panY));
    }

    function updateStageTransform() {
      const img = stage.querySelector("img");
      if (!img) return;
      if (touchScale > 1) {
        clampPan();
        img.style.transformOrigin = "50% 50%";
        img.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${touchScale})`;
        stage.style.touchAction = "none";
        stage.classList.add("is-zoomed");
        return;
      }
      stage.style.touchAction = "pan-y";
      const scale = manualZoom > 1 ? manualZoom : hoverZoomActive ? 2.15 : 1;
      img.style.transformOrigin = `${focusX}% ${focusY}%`;
      img.style.transform = `scale(${scale})`;
      stage.classList.toggle("is-zoomed", scale > 1);
    }

    function resetZoomState() {
      manualZoom = 1;
      hoverZoomActive = false;
      focusX = 50;
      focusY = 50;
      touchScale = 1;
      panX = 0;
      panY = 0;
      pinchStartDist = 0;
      stage.classList.remove("is-pinching");
    }

    function renderStage() {
      const item = mediaList[activeMediaIdx] || mediaList[0];
      resetZoomState();

      if (stageBadge) {
        stageBadge.textContent = item.type === "video" ? "Product Video" : `${activeMediaIdx + 1} / ${mediaList.length}`;
      }

      if (item.type === "video") {
        stage.classList.remove("is-image", "is-zoomed");
        stage.style.touchAction = "auto";
        const yt = getYouTubeEmbedUrl(item.url, true);
        stage.innerHTML = yt
          ? `<iframe src="${escapeHtml(yt)}" title="${escapeHtml(p.title)} Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
          : `<video src="${escapeHtml(item.url)}" controls autoplay muted loop playsinline></video>`;
      } else {
        stage.classList.add("is-image");
        stage.innerHTML = `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(p.title)}" draggable="false" />`;
        updateStageTransform();
      }

      thumbsWrap.querySelectorAll(".pdp-thumb-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === activeMediaIdx);
      });
    }

    renderStage();

    thumbsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-media-idx]");
      if (!btn) return;
      activeMediaIdx = Number(btn.dataset.mediaIdx) || 0;
      renderStage();
    });

    function updateFocusFromPointer(e) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      focusX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      focusY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    }

    // Desktop mouse hover & click zoom
    stage.addEventListener("mouseenter", (e) => {
      if (!canHover || Date.now() - lastTouchTs < 700 || !stage.classList.contains("is-image")) return;
      hoverZoomActive = true;
      updateFocusFromPointer(e);
      updateStageTransform();
    });

    stage.addEventListener("mousemove", (e) => {
      if (!canHover || Date.now() - lastTouchTs < 700 || !stage.classList.contains("is-image")) return;
      if (hoverZoomActive || manualZoom > 1) {
        updateFocusFromPointer(e);
        updateStageTransform();
      }
    });

    stage.addEventListener("mouseleave", () => {
      if (!canHover || !stage.classList.contains("is-image")) return;
      hoverZoomActive = false;
      if (manualZoom <= 1) {
        focusX = 50;
        focusY = 50;
      }
      updateStageTransform();
    });

    stage.addEventListener("click", (e) => {
      if (Date.now() - lastTouchTs < 700 || !stage.classList.contains("is-image")) return;
      updateFocusFromPointer(e);
      manualZoom = manualZoom > 1 ? 1 : 2.2;
      updateStageTransform();
    });

    // Mobile two-finger pinch-to-zoom, 1-finger pan while zoomed, and double-tap zoom
    function getTouchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    stage.addEventListener(
      "touchstart",
      (e) => {
        if (!stage.classList.contains("is-image")) return;
        lastTouchTs = Date.now();
        hoverZoomActive = false;
        manualZoom = 1;

        if (e.touches.length === 2) {
          e.preventDefault();
          stage.classList.add("is-pinching");
          pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
          pinchStartScale = touchScale;
        } else if (e.touches.length === 1) {
          if (touchScale > 1) {
            stage.classList.add("is-pinching");
            panStartX = e.touches[0].clientX;
            panStartY = e.touches[0].clientY;
            panOriginX = panX;
            panOriginY = panY;
          }
          const now = Date.now();
          if (now - lastTapTs < 280) {
            e.preventDefault();
            if (touchScale > 1) {
              touchScale = 1;
              panX = 0;
              panY = 0;
            } else {
              const rect = stage.getBoundingClientRect();
              const dx = rect.width / 2 - (e.touches[0].clientX - rect.left);
              const dy = rect.height / 2 - (e.touches[0].clientY - rect.top);
              touchScale = 2.25;
              panX = dx;
              panY = dy;
            }
            stage.classList.remove("is-pinching");
            updateStageTransform();
            lastTapTs = 0;
          } else {
            lastTapTs = now;
          }
        }
      },
      { passive: false }
    );

    stage.addEventListener(
      "touchmove",
      (e) => {
        if (!stage.classList.contains("is-image")) return;
        lastTouchTs = Date.now();

        if (e.touches.length === 2 && pinchStartDist > 0) {
          e.preventDefault();
          const dist = getTouchDist(e.touches[0], e.touches[1]);
          touchScale = Math.max(1, Math.min(4, pinchStartScale * (dist / pinchStartDist)));
          updateStageTransform();
        } else if (e.touches.length === 1 && touchScale > 1) {
          e.preventDefault();
          panX = panOriginX + (e.touches[0].clientX - panStartX);
          panY = panOriginY + (e.touches[0].clientY - panStartY);
          updateStageTransform();
        }
      },
      { passive: false }
    );

    stage.addEventListener(
      "touchend",
      (e) => {
        if (!stage.classList.contains("is-image")) return;
        lastTouchTs = Date.now();
        if (e.touches.length < 2) {
          pinchStartDist = 0;
        }
        if (e.touches.length === 0) {
          stage.classList.remove("is-pinching");
          if (touchScale <= 1.05) {
            touchScale = 1;
            panX = 0;
            panY = 0;
          }
          updateStageTransform();
        } else if (e.touches.length === 1 && touchScale > 1) {
          panStartX = e.touches[0].clientX;
          panStartY = e.touches[0].clientY;
          panOriginX = panX;
          panOriginY = panY;
        }
      },
      { passive: true }
    );

    document.getElementById("pdpBackBtn").addEventListener("click", () => {
      showView("storefront");
    });
    document.getElementById("pdpCrumbHome").addEventListener("click", () => {
      resetFilters(false);
      showView("storefront");
    });
    document.getElementById("pdpCrumbCat").addEventListener("click", () => {
      setCategoryFilter(p.category, true);
    });
    document.getElementById("pdpCrumbBrand").addEventListener("click", () => {
      setBrandFilter(p.brand, true);
    });

    el.productDetailBody.querySelectorAll(".size-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        el.productDetailBody.querySelectorAll(".size-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.quickViewSelectedSize = btn.dataset.size;
      });
    });

    const qtyVal = document.getElementById("qvQtyVal");
    document.getElementById("qvQtyDec").addEventListener("click", () => {
      state.quickViewQty = Math.max(1, state.quickViewQty - 1);
      qtyVal.textContent = state.quickViewQty;
    });
    document.getElementById("qvQtyInc").addEventListener("click", () => {
      state.quickViewQty += 1;
      qtyVal.textContent = state.quickViewQty;
    });

    document.getElementById("qvAddToBagBtn").addEventListener("click", () => {
      addToCart(p.id, state.quickViewSelectedSize, state.quickViewQty);
      openOverlay(el.cartDrawer, "cart");
    });

    document.getElementById("qvWhatsAppBtn").addEventListener("click", () => {
      const msg = `Assalam-o-Alaikum BM Collection! I want to order:\n• Brand: ${p.brand}\n• Item: ${p.title}\n• Size: ${state.quickViewSelectedSize}\n• Qty: ${state.quickViewQty}\n• Total: ${formatPKR(p.price * state.quickViewQty)}`;
      window.open(`https://wa.me/${window.BM_DEFAULTS.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    });

    const pdpWishBtn = document.getElementById("pdpWishlistBtn");
    pdpWishBtn.addEventListener("click", () => {
      toggleWishlist(p.id);
      const nowSaved = state.wishlist.includes(p.id);
      pdpWishBtn.textContent = nowSaved ? "♥ Saved in Wishlist" : "♡ Save to Wishlist";
    });

    loadAndRenderProductReviews(p.id);
    showView("product", { sync });
  }

  function renderStarsText(rating) {
    const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    return "★".repeat(r) + "☆".repeat(5 - r);
  }

  function openPhotoLightbox(url, caption = "") {
    if (!el.photoLightboxModal || !el.lightboxImg) return;
    el.lightboxImg.src = sanitizeImageUrl(url);
    if (el.lightboxCaption) el.lightboxCaption.textContent = caption;
    openOverlay(el.photoLightboxModal, null, false);
  }

  async function loadAndRenderProductReviews(productId, fresh = false) {
    const sec = document.getElementById("pdpReviewsSection");
    if (!sec) return;
    if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
      sec.innerHTML = `
        <div class="pdp-reviews-head">
          <div>
            <span class="eyebrow">Verified Buyers</span>
            <h2>Customer Reviews &amp; Photos</h2>
          </div>
        </div>
        <p class="muted-small">No verified buyer reviews yet. Be the first to review after delivery!</p>
      `;
      return;
    }

    try {
      const data = await window.BMAPI.getProductReviews(productId, fresh);
      const reviews = Array.isArray(data.reviews) ? data.reviews : [];
      const count = Number(data.count || reviews.length || 0);
      const average = Number(data.average || 0);

      if (count > 0) {
        state.ratingSummary[productId] = { avg: average, count };
      }

      if (!count) {
        sec.innerHTML = `
          <div class="pdp-reviews-head">
            <div>
              <span class="eyebrow">Verified Buyers</span>
              <h2>Customer Reviews &amp; Photos</h2>
            </div>
          </div>
          <p class="muted-small">No reviews yet. Customers can upload real parcel photos and rate this item from <strong>My Orders</strong> or <strong>Track Order</strong> once delivered.</p>
        `;
        return;
      }

      const dist = [5, 4, 3, 2, 1].map((star) => {
        const n = reviews.filter((r) => Math.round(r.rating) === star).length;
        return { star, n, pct: Math.round((n / count) * 100) };
      });
      const allPhotos = reviews.flatMap((r) =>
        (Array.isArray(r.photos) ? r.photos : []).map((url) => ({
          url,
          caption: `${r.customerName}${r.city ? " • " + r.city : ""} (${r.rating}★)`
        }))
      );

      const renderPdpReviewCards = (items) =>
        items.length
          ? items
              .map((r) => {
                const photos = Array.isArray(r.photos) ? r.photos : [];
                return `
                  <article class="pdp-review-card">
                    <div class="pdp-review-top">
                      <div>
                        <strong>${escapeHtml(r.customerName)}</strong>
                        <div class="muted-small">${escapeHtml(r.city || "Pakistan")}${r.date ? " • " + escapeHtml(r.date) : ""}</div>
                      </div>
                      <span class="pdp-review-verified">✓ Verified Buyer</span>
                    </div>
                    <div class="pdp-rating-stars" aria-label="${r.rating} out of 5 stars">${renderStarsText(r.rating)}</div>
                    <p class="pdp-review-comment">${escapeHtml(r.comment)}</p>
                    ${photos.length
                      ? `<div class="pdp-review-photos">
                           ${photos
                             .map(
                               (ph) => `
                               <button type="button" data-lightbox-url="${escapeHtml(ph)}" data-lightbox-cap="${escapeHtml(r.customerName)} (${r.rating}★)">
                                 <img src="${escapeHtml(sanitizeImageUrl(ph))}" alt="Buyer parcel photo" loading="lazy" />
                               </button>
                             `
                             )
                             .join("")}
                         </div>`
                      : ""}
                  </article>
                `;
              })
              .join("")
          : `<p class="muted-small">No reviews match your search.</p>`;

      sec.innerHTML = `
        <div class="pdp-reviews-head">
          <div class="pdp-rating-overview">
            <div class="pdp-rating-big">
              <span class="eyebrow">Verified Buyers</span>
              <strong>${escapeHtml(average.toFixed(1))} ★</strong>
              <span class="muted-small">Based on ${count} ${count === 1 ? "review" : "reviews"}</span>
            </div>
            <div class="pdp-rating-bars">
              ${dist
                .map(
                  (d) => `
                  <div class="pdp-rbar-row">
                    <span>${d.star} ★</span>
                    <div class="pdp-rbar-track"><div class="pdp-rbar-fill" style="width:${d.pct}%"></div></div>
                    <span>${d.n}</span>
                  </div>
                `
                )
                .join("")}
            </div>
          </div>
          <input type="search" id="pdpReviewsSearch" class="select-input dash-search-input" placeholder="Search reviews (name, city, text)..." />
        </div>

        ${allPhotos.length
          ? `<div class="pdp-cust-photos-strip">
               ${allPhotos
                 .map(
                   (ph) => `
                   <button type="button" class="pdp-cust-photo-tile" data-lightbox-url="${escapeHtml(ph.url)}" data-lightbox-cap="${escapeHtml(ph.caption)}" aria-label="View customer photo">
                     <img src="${escapeHtml(sanitizeImageUrl(ph.url))}" alt="${escapeHtml(ph.caption)}" loading="lazy" />
                   </button>
                 `
                 )
                 .join("")}
             </div>`
          : ""}

        <div class="pdp-reviews-grid" id="pdpReviewsGrid">
          ${renderPdpReviewCards(reviews)}
        </div>
      `;

      const bindLightboxClicks = (root) => {
        if (!root) return;
        root.querySelectorAll("[data-lightbox-url]").forEach((btn) => {
          btn.addEventListener("click", () => {
            openPhotoLightbox(btn.dataset.lightboxUrl, btn.dataset.lightboxCap || "");
          });
        });
      };
      bindLightboxClicks(sec);

      const revSearch = document.getElementById("pdpReviewsSearch");
      const revGrid = document.getElementById("pdpReviewsGrid");
      if (revSearch && revGrid) {
        revSearch.addEventListener("input", () => {
          const filtered = reviews.filter((r) =>
            matchesSearchQuery(revSearch.value, [r.customerName, r.city, r.comment, r.date, `${r.rating} star`])
          );
          revGrid.innerHTML = renderPdpReviewCards(filtered);
          bindLightboxClicks(revGrid);
        });
      }
    } catch {
      sec.innerHTML = `<p class="muted-small">Could not load customer reviews right now.</p>`;
    }
  }

  let activeReviewCtx = null;
  let reviewSelectedStars = 5;
  let reviewPhotosList = [];
  let isUploadingReviewPhotos = false;

  function compressImageToDataUrl(file, maxW = 680, maxChars = 320000) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read selected image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image format."));
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          let quality = 0.72;
          let out = canvas.toDataURL("image/jpeg", quality);
          while (out.length > maxChars && quality > 0.35) {
            quality -= 0.1;
            out = canvas.toDataURL("image/jpeg", quality);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderReviewStarPicker() {
    if (!el.reviewStarPicker) return;
    el.reviewStarPicker.querySelectorAll("[data-star]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.star) <= reviewSelectedStars);
    });
    if (el.reviewStarLabel) {
      el.reviewStarLabel.textContent = `${reviewSelectedStars} / 5 Stars`;
    }
  }

  function renderReviewPhotosPreview() {
    if (!el.reviewPhotosPreview) return;
    el.reviewPhotosPreview.innerHTML = reviewPhotosList
      .map(
        (url, idx) => `
          <div class="review-photo-chip">
            <img src="${escapeHtml(sanitizeImageUrl(url))}" alt="Review upload ${idx + 1}" />
            <button type="button" data-rev-photo-del="${idx}" aria-label="Remove photo">✕</button>
          </div>
        `
      )
      .join("");
  }

  let reviewSubmitDefaultLabel = "Submit Review";

  function openReviewModal({ orderId, productId, productTitle, phone = "", onSubmitted = null }) {
    if (!el.reviewModal) return;
    activeReviewCtx = { orderId, productId, productTitle, phone, onSubmitted };
    reviewSelectedStars = 5;
    reviewPhotosList = [];
    reviewSubmitDefaultLabel = "Submit Review";
    if (el.reviewProductHeading) {
      el.reviewProductHeading.textContent = `${productTitle} (Order ${orderId})`;
    }
    if (el.reviewCommentInput) el.reviewCommentInput.value = "";
    if (el.reviewPhotoFiles) el.reviewPhotoFiles.value = "";
    if (el.submitReviewBtn) {
      el.submitReviewBtn.disabled = false;
      el.submitReviewBtn.textContent = reviewSubmitDefaultLabel;
    }
    renderReviewStarPicker();
    renderReviewPhotosPreview();
    openOverlay(el.reviewModal, null, false);

    if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
      const targetKey = `${String(orderId || "").trim().toUpperCase()}_${String(productId || "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60)}`;
      window.BMAPI.getProductReviews(productId, true)
        .then((data) => {
          if (!activeReviewCtx || activeReviewCtx.orderId !== orderId || activeReviewCtx.productId !== productId) {
            return;
          }
          const reviews = Array.isArray(data && data.reviews) ? data.reviews : [];
          const existing = reviews.find((r) => r && r.id === targetKey);
          if (!existing) return;
          reviewSubmitDefaultLabel = "Update Review";
          if (el.submitReviewBtn && !isUploadingReviewPhotos) {
            el.submitReviewBtn.textContent = reviewSubmitDefaultLabel;
          }
          if (el.reviewCommentInput && !el.reviewCommentInput.value.trim()) {
            el.reviewCommentInput.value = existing.comment || "";
          }
          if (!reviewPhotosList.length && Array.isArray(existing.photos) && existing.photos.length) {
            reviewPhotosList = existing.photos.slice(0, 3);
            renderReviewPhotosPreview();
          }
          reviewSelectedStars = Number(existing.rating) || 5;
          renderReviewStarPicker();
        })
        .catch(() => {});
    }
  }

  // ========================================================================
  // COD Checkout & Order Confirmation (Auto-fills from Logged-in User)
  // ========================================================================
  let checkoutProofDataUrl = "";
  let checkoutSessionToken = "";

  function renderProofPreview() {
    if (!el.custProofPreview) return;
    if (!checkoutProofDataUrl) {
      el.custProofPreview.classList.add("hidden");
      el.custProofPreview.innerHTML = "";
      return;
    }
    el.custProofPreview.classList.remove("hidden");
    el.custProofPreview.innerHTML = `
      <img src="${escapeHtml(checkoutProofDataUrl)}" alt="Payment screenshot preview" />
      <span style="flex:1;">Screenshot ready to attach with order</span>
      <button type="button" class="btn btn-outline btn-sm" id="clearProofPreviewBtn">Remove</button>
    `;
    const clr = document.getElementById("clearProofPreviewBtn");
    if (clr) {
      clr.addEventListener("click", () => {
        checkoutProofDataUrl = "";
        if (el.custPaymentProofFile) el.custPaymentProofFile.value = "";
        renderProofPreview();
      });
    }
  }

  function renderCheckoutPaymentBox() {
    if (!el.checkoutPaymentBox || !el.custPayment) return;
    const method = el.custPayment.value;
    if (method === "Cash on Delivery (COD)") {
      el.checkoutPaymentBox.classList.add("hidden");
      return;
    }

    el.checkoutPaymentBox.classList.remove("hidden");
    const { total } = getCartTotals();
    if (el.checkoutPayAmountHint) {
      el.checkoutPayAmountHint.textContent = `Payable: ${formatPKR(total)}`;
    }

    const acc = state.paymentAccounts || DEFAULT_PAYMENT_ACCOUNTS;
    const cards = [];

    if (method === "JazzCash / Easypaisa") {
      if (acc.jazzcashNumber) {
        cards.push({
          label: `JazzCash (${acc.jazzcashTitle || "BM Collection"})`,
          value: acc.jazzcashNumber
        });
      }
      if (acc.easypaisaNumber) {
        cards.push({
          label: `Easypaisa (${acc.easypaisaTitle || "BM Collection"})`,
          value: acc.easypaisaNumber
        });
      }
    } else if (method === "Bank Transfer / Raast") {
      if (acc.bankIban) {
        cards.push({
          label: `${acc.bankName || "Bank / Raast"} (${acc.bankAccountTitle || "BM Collection"})`,
          value: acc.bankIban
        });
      }
    }

    if (el.checkoutPaymentAccounts) {
      el.checkoutPaymentAccounts.innerHTML = cards.length
        ? cards
            .map(
              (c) => `
              <div class="pay-account-card">
                <div class="pay-account-meta">
                  <strong>${escapeHtml(c.label)}</strong>
                  <span>${escapeHtml(c.value)}</span>
                </div>
                <button type="button" class="btn btn-outline btn-sm" data-copy-pay="${escapeHtml(c.value)}">Copy</button>
              </div>
            `
            )
            .join("")
        : `<div class="pay-account-card"><div class="pay-account-meta"><strong>Confirm Account via WhatsApp</strong><span>Please message +92 313 4973336 on WhatsApp for our ${escapeHtml(method)} number after confirming your order.</span></div></div>`;
    }

    if (el.checkoutPaymentInstructions) {
      el.checkoutPaymentInstructions.textContent =
        acc.instructions || DEFAULT_PAYMENT_ACCOUNTS.instructions;
    }
  }

  async function openCheckout(sync = true) {
    if (!state.cart.length) {
      showToast("Your shopping bag is empty");
      return;
    }

    const tokenPromise =
      window.BMAPI && window.BMAPI.isBackendDbReady()
        ? window.BMAPI.getCheckoutToken()
            .then((r) => {
              checkoutSessionToken = r?.checkoutToken || "";
            })
            .catch(() => {})
        : Promise.resolve();

    await Promise.all([syncServerQuote(), tokenPromise]);

    const user = getCurrentUser();
    if (user) {
      if (!document.getElementById("custName").value) document.getElementById("custName").value = user.name || "";
      if (!document.getElementById("custPhone").value) {
        document.getElementById("custPhone").value = sanitizePhone11(user.phone || "");
      }
      if (user.city && document.getElementById("custCity").querySelector(`option[value="${user.city}"]`)) {
        document.getElementById("custCity").value = user.city;
      }
      if (!document.getElementById("custAddress").value) document.getElementById("custAddress").value = user.address || "";
    }

    const { subtotal, discount, shipping, total, promoLabel } = getCartTotals();
    el.checkoutSummaryBox.innerHTML = `
      <div class="summary-line"><span>Items (${state.cart.reduce((s, i) => s + i.qty, 0)})</span><strong>${formatPKR(subtotal)}</strong></div>
      ${discount ? `<div class="summary-line discount"><span>${escapeHtml(promoLabel || "Discount")}</span><strong>- ${formatPKR(discount)}</strong></div>` : ""}
      <div class="summary-line"><span>Nationwide Delivery</span><strong>${shipping === 0 ? "FREE" : formatPKR(shipping)}</strong></div>
      <div class="summary-line total" style="margin-top:0.4rem;"><span>Total Payable</span><strong>${formatPKR(total)}</strong></div>
    `;
    renderCheckoutPaymentBox();
    renderProofPreview();
    el.checkoutFormContainer.classList.remove("hidden");
    el.orderSuccessContainer.classList.add("hidden");
    openOverlay(el.checkoutModal, "checkout", sync);
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    const { items: verifiedItems } = getCartTotals();
    if (!verifiedItems.length) {
      showToast("Your shopping bag is empty");
      return;
    }

    const customer = document.getElementById("custName").value.trim();
    const phone = sanitizePhone11(document.getElementById("custPhone").value);
    const city = document.getElementById("custCity").value;
    const payment = document.getElementById("custPayment").value;
    const address = document.getElementById("custAddress").value.trim();
    const notes = document.getElementById("custNotes").value.trim();
    const paymentTxnId = el.custTxnId ? el.custTxnId.value.trim() : "";
    const hpInput = document.getElementById("custCompanyWebsite");
    const website = hpInput ? hpInput.value : "";

    if (phone.length !== 11) {
      showToast("Mobile number must be exactly 11 digits (e.g. 03001234567).");
      return;
    }

    if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
      showToast("Backend server is required to place verified orders.");
      return;
    }

    await withActionLoader(
      el.checkoutForm,
      {
        buttonText: "Confirming Order...",
        title: "Confirming Your Order...",
        sub: "Please wait while we verify and save your order"
      },
      async () => {
        if (!checkoutSessionToken) {
          try {
            const tRes = await window.BMAPI.getCheckoutToken();
            checkoutSessionToken = tRes?.checkoutToken || "";
          } catch {}
        }

        let createdOrder;
        try {
          const res = await window.BMAPI.placeOrder({
            items: verifiedItems.map((i) => ({ id: i.id, size: i.size, qty: i.qty })),
            promoCode: state.promoCode,
            customer,
            phone,
            city,
            payment,
            paymentTxnId,
            paymentProofImage: payment !== "Cash on Delivery (COD)" ? checkoutProofDataUrl : "",
            checkoutToken: checkoutSessionToken,
            website,
            address,
            notes
          });
          checkoutSessionToken = "";
          createdOrder = res.order;
          if (res.claimToken && createdOrder && createdOrder.orderId) {
            const claims = loadFromStorage(STORAGE_KEYS.GUEST_CLAIMS, []);
            const nextClaims = [
              ...claims.filter((c) => c && c.orderId !== createdOrder.orderId),
              { orderId: createdOrder.orderId, claimToken: res.claimToken }
            ].slice(-20);
            saveToStorage(STORAGE_KEYS.GUEST_CLAIMS, nextClaims);
          }
        } catch (err) {
          checkoutSessionToken = "";
          window.BMAPI.getCheckoutToken()
            .then((r) => {
              checkoutSessionToken = r?.checkoutToken || "";
            })
            .catch(() => {});
          showToast(err.message || "Order submission failed");
          return;
        }

        const orderId = createdOrder.orderId;
        const total = createdOrder.total;
        const isPrepaidOrder = createdOrder.payment !== "Cash on Delivery (COD)";

        if (!state.orders.some((o) => o.orderId === orderId)) {
          state.orders.unshift(createdOrder);
        }

        const waSummary = createdOrder.items
          .map((i) => `- ${i.brand} | ${i.title} (${i.size}) x${i.qty} = ${formatPKR(i.price * i.qty)}`)
          .join("\n");
        const tidLine = createdOrder.paymentTxnId ? `\nTransaction ID (TID): ${createdOrder.paymentTxnId}` : "";
        const waText = `Assalam-o-Alaikum BM Collection! New Order *${orderId}*\nName: ${createdOrder.customer}\nPhone: ${createdOrder.phone}\nCity: ${createdOrder.city}\nAddress: ${createdOrder.address}\nPayment: ${createdOrder.payment}${tidLine}\n\nItems:\n${waSummary}\n\nTotal: ${formatPKR(total)}`;

        state.cart = [];
        state.promoApplied = false;
        state.promoCode = "";
        state.promoLabel = null;
        state.serverQuote = null;
        checkoutProofDataUrl = "";
        if (el.promoCodeInput) el.promoCodeInput.value = "";
        if (el.custTxnId) el.custTxnId.value = "";
        if (el.custPaymentProofFile) el.custPaymentProofFile.value = "";
        renderProofPreview();
        saveToStorage(STORAGE_KEYS.CART, state.cart);
        renderCart();

        el.checkoutFormContainer.classList.add("hidden");
        el.orderSuccessContainer.classList.remove("hidden");
        el.orderSuccessContainer.innerHTML = `
          <div class="success-icon">✓</div>
          <span class="eyebrow">Order Confirmed</span>
          <h2>Thank You, ${escapeHtml(createdOrder.customer)}!</h2>
          <p style="margin: 0.6rem 0 1.1rem; color: var(--ink-secondary);">
            Your order <strong>${escapeHtml(orderId)}</strong> for <strong>${formatPKR(total)}</strong> (${escapeHtml(createdOrder.payment)}) has been verified and saved for delivery to <strong>${escapeHtml(createdOrder.city)}</strong>.
            ${createdOrder.paymentTxnId ? `<br/>TID recorded: <strong>${escapeHtml(createdOrder.paymentTxnId)}</strong>` : ""}
            ${isPrepaidOrder && !createdOrder.paymentProofImage ? "<br/>Please share your payment screenshot on WhatsApp so we can verify and dispatch quickly." : ""}
          </p>
          <div style="display:flex; flex-direction:column; gap:0.65rem; max-width:340px; margin:0 auto;">
            <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${window.BM_DEFAULTS.whatsappNumber}?text=${encodeURIComponent(waText)}">${isPrepaidOrder ? "Send Payment Screenshot &amp; Receipt on WhatsApp" : "Send Order Receipt on WhatsApp"}</a>
            <button class="btn btn-primary" id="viewMyOrdersAfterBtn">View in My Dashboard</button>
            <button class="btn btn-outline" id="doneOrderBtn">Continue Shopping</button>
          </div>
        `;

        document.getElementById("viewMyOrdersAfterBtn").addEventListener("click", () => {
          el.checkoutForm.reset();
          showView("user", { tab: "orders" });
        });

        document.getElementById("doneOrderBtn").addEventListener("click", () => {
          el.checkoutForm.reset();
          closeAllOverlays();
        });
      }
    );
  }

  // ========================================================================
  // Track Order Modal
  // ========================================================================
  async function handleTrackOrder(e) {
    e.preventDefault();
    const query = el.trackOrderInput.value.trim().toUpperCase();
    const phone = el.trackOrderPhone ? sanitizePhone11(el.trackOrderPhone.value) : "";

    if (phone.length !== 11) {
      el.trackOrderResult.innerHTML = `
        <div class="active-filters-bar" style="margin-bottom:0;">
          <span>Please enter a valid 11-digit mobile number (e.g. 03001234567).</span>
        </div>
      `;
      return;
    }

    let order = null;
    if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
      let trackFailed = false;
      await withActionLoader(
        el.trackOrderForm,
        { buttonText: "Checking...", title: "Checking Order Status...", sub: "Please wait" },
        async () => {
          try {
            const res = await window.BMAPI.trackOrder(query, phone);
            order = res.order;
          } catch (err) {
            trackFailed = true;
            el.trackOrderResult.innerHTML = `
              <div class="active-filters-bar" style="margin-bottom:0;">
                <span>${escapeHtml(err.message || "Order not found.")}</span>
              </div>
            `;
          }
        }
      );
      if (trackFailed) return;
    }

    if (!order) {
      el.trackOrderResult.innerHTML = `
        <div class="active-filters-bar" style="margin-bottom:0;">
          <span>No order found with ID <strong>${escapeHtml(query)}</strong>.</span>
        </div>
      `;
      return;
    }

    const statusClass = order.status.toLowerCase().split(" ")[0];
    const reviewedSet = new Set(Array.isArray(order.reviewedProductIds) ? order.reviewedProductIds : []);
    const canReview = order.status === "Delivered" && Array.isArray(order.items) && order.items.length;

    el.trackOrderResult.innerHTML = `
      <div class="checkout-summary-box">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
          <strong>Order ${escapeHtml(order.orderId)}</strong>
          <span class="status-pill ${escapeHtml(statusClass)}">${escapeHtml(order.status)}</span>
        </div>
        <div style="font-size:0.84rem; color:var(--ink-secondary);">
          <div>Customer: <strong>${escapeHtml(order.customer)}</strong> (${escapeHtml(order.city)})</div>
          <div>Payment: ${escapeHtml(order.payment)} • Total: <strong>${formatPKR(order.total)}</strong></div>
          <div>Placed on: ${escapeHtml(order.date)}</div>
        </div>
        ${renderOrderCancelNotice(order)}
        ${canReview
          ? `<div class="order-review-items">
               ${order.items
                 .map((item) =>
                   reviewedSet.has(item.id)
                     ? `<span class="status-pill delivered">✓ Reviewed: ${escapeHtml(item.title)}</span>
                        <button type="button" class="btn btn-outline btn-sm" data-track-rev-id="${escapeHtml(item.id)}" data-track-rev-title="${escapeHtml(item.title)}">✎ Edit / Add Photo</button>`
                     : `<button type="button" class="btn btn-outline btn-sm" data-track-rev-id="${escapeHtml(item.id)}" data-track-rev-title="${escapeHtml(item.title)}">★ Rate &amp; Photo: ${escapeHtml(item.title)}</button>`
                 )
                 .join("")}
             </div>`
          : ""}
      </div>
    `;

    el.trackOrderResult.querySelectorAll("[data-track-rev-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openReviewModal({
          orderId: order.orderId,
          productId: btn.dataset.trackRevId,
          productTitle: btn.dataset.trackRevTitle,
          phone,
          onSubmitted: () => {
            if (!Array.isArray(order.reviewedProductIds)) order.reviewedProductIds = [];
            order.reviewedProductIds.push(btn.dataset.trackRevId);
          }
        });
      });
    });
  }

  // ========================================================================
  // Overlay Management
  // ========================================================================
  function closeAllOverlays(sync = true) {
    el.backdrop.classList.add("hidden");
    el.cartDrawer.classList.add("hidden");
    el.wishlistDrawer.classList.add("hidden");
    el.checkoutModal.classList.add("hidden");
    el.trackOrderModal.classList.add("hidden");
    if (el.reviewModal) el.reviewModal.classList.add("hidden");
    if (el.photoLightboxModal) el.photoLightboxModal.classList.add("hidden");
    if (el.cancelReasonModal) el.cancelReasonModal.classList.add("hidden");
    document.body.style.overflow = "";
    state.activeOverlay = null;
    if (state.activeView !== "product") {
      state.quickViewProductId = null;
    }
    if (sync !== false) syncRoute();
  }

  function openOverlay(target, overlayKey = null, sync = true) {
    closeMobileNav();
    closeAllOverlays(false);
    el.backdrop.classList.remove("hidden");
    target.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    state.activeOverlay = overlayKey;
    if (sync !== false) syncRoute();
  }

  // ========================================================================
  // Event Wiring
  // ========================================================================
  function bindEvents() {
    el.mobileMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (el.mainNav.classList.contains("open")) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });

    if (el.mobileNavCloseBtn) {
      el.mobileNavCloseBtn.addEventListener("click", closeMobileNav);
    }
    if (el.mobileNavBackdrop) {
      el.mobileNavBackdrop.addEventListener("click", closeMobileNav);
    }

    document.addEventListener("click", (e) => {
      if (el.mainNav.classList.contains("open") && !e.target.closest("#mainNav") && !e.target.closest("#mobileMenuBtn")) {
        closeMobileNav();
      }
    });

    el.logoReset.addEventListener("click", (e) => {
      e.preventDefault();
      showView("storefront", { sync: false });
      resetFilters(false);
      syncRoute();
    });

    document.querySelectorAll("[data-back-store]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        showView("storefront");
      });
    });

    el.userDashOpenBtn.addEventListener("click", () => showView("user"));
    el.footerUserBtn.addEventListener("click", () => showView("user"));
    el.adminDashOpenBtn.addEventListener("click", () => showView("admin"));
    el.footerAdminBtn.addEventListener("click", () => showView("admin"));

    el.trackOrderOpenBtn.addEventListener("click", () => {
      el.trackOrderResult.innerHTML = "";
      openOverlay(el.trackOrderModal, "track");
    });
    el.footerTrackBtn.addEventListener("click", () => {
      el.trackOrderResult.innerHTML = "";
      openOverlay(el.trackOrderModal, "track");
    });
    el.closeTrackOrderBtn.addEventListener("click", () => closeAllOverlays());
    el.trackOrderForm.addEventListener("submit", handleTrackOrder);

    el.mainNav.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-mobile-action]");
      if (actionBtn) {
        closeMobileNav();
        const act = actionBtn.dataset.mobileAction;
        if (act === "track") {
          el.trackOrderResult.innerHTML = "";
          openOverlay(el.trackOrderModal, "track");
        } else if (act === "user") {
          showView("user");
        } else if (act === "admin") {
          showView("admin");
        }
        return;
      }
      const btn = e.target.closest(".nav-link");
      if (!btn || !btn.dataset.cat) return;
      closeMobileNav();
      setCategoryFilter(btn.dataset.cat, true);
    });

    el.searchToggleBtn.addEventListener("click", () => {
      el.searchDrawer.classList.toggle("open");
      if (el.searchDrawer.classList.contains("open")) el.headerSearchInput.focus();
    });
    el.headerSearchInput.addEventListener("input", (e) => {
      if (state.activeView !== "storefront") showView("storefront", { sync: false, scroll: false });
      state.filters.search = e.target.value;
      renderCatalog();
      syncRoute({ replace: true });
    });
    el.clearSearchBtn.addEventListener("click", () => {
      state.filters.search = "";
      el.headerSearchInput.value = "";
      renderCatalog();
      syncRoute({ replace: true });
    });

    el.heroCarouselTrack.addEventListener("transitionend", () => {
      if (heroTotalSlides <= 1) return;
      if (heroIndex < heroTotalSlides) {
        heroIndex += heroTotalSlides;
        updateHeroTransform(false);
      } else if (heroIndex >= heroTotalSlides * 2) {
        heroIndex -= heroTotalSlides;
        updateHeroTransform(false);
      }
    });

    el.heroCarouselTrack.addEventListener("click", (e) => {
      const panel = e.target.closest("[data-hero-cat]");
      if (!panel) return;
      const cat = panel.dataset.heroCat || "All";
      setCategoryFilter(cat, true);
    });

    if (el.heroPrevBtn) {
      el.heroPrevBtn.addEventListener("click", () => {
        stepHero(-1);
        startHeroAutoplay();
      });
    }
    if (el.heroNextBtn) {
      el.heroNextBtn.addEventListener("click", () => {
        stepHero(1);
        startHeroAutoplay();
      });
    }
    if (el.heroCarouselDots) {
      el.heroCarouselDots.addEventListener("click", (e) => {
        const dot = e.target.closest("[data-hero-dot]");
        if (!dot) return;
        heroIndex = heroTotalSlides + Number(dot.dataset.heroDot);
        updateHeroTransform(true);
        startHeroAutoplay();
      });
    }
    if (el.heroCarouselViewport) {
      el.heroCarouselViewport.addEventListener("mouseenter", stopHeroAutoplay);
      el.heroCarouselViewport.addEventListener("mouseleave", startHeroAutoplay);
      el.heroCarouselViewport.addEventListener("touchstart", (e) => {
        heroTouchStartX = e.changedTouches[0]?.clientX || 0;
        stopHeroAutoplay();
      }, { passive: true });
      el.heroCarouselViewport.addEventListener("touchend", (e) => {
        const dx = (e.changedTouches[0]?.clientX || 0) - heroTouchStartX;
        if (Math.abs(dx) > 40) {
          stepHero(dx > 0 ? -1 : 1);
        }
        startHeroAutoplay();
      }, { passive: true });
    }
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const nextCount = heroTotalSlides ? (w > 900 ? Math.min(3, heroTotalSlides) : w > 600 ? Math.min(2, heroTotalSlides) : 1) : 1;
      if (nextCount !== heroVisibleCount) {
        renderHeroCarousel();
      }
      applyGridCols();
    });

    if (el.catalogViewModes) {
      el.catalogViewModes.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-grid-cols]");
        if (!btn) return;
        const cols = Number(btn.dataset.gridCols);
        state.gridCols = cols;
        saveToStorage(STORAGE_KEYS.GRID_COLS, cols);
        applyGridCols(cols);
      });
    }

    el.brandsStrip.addEventListener("click", (e) => {
      const card = e.target.closest(".brand-card");
      if (card) setBrandFilter(card.dataset.brand, true);
    });

    el.categoriesGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".category-card");
      if (card) setCategoryFilter(card.dataset.cat, true);
    });
    el.categoryPills.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (pill) setCategoryFilter(pill.dataset.cat, false);
    });

    el.brandSelect.addEventListener("change", (e) => {
      state.filters.brand = e.target.value;
      renderBrands();
      renderCatalog();
      syncRoute();
    });
    el.priceRangeSelect.addEventListener("change", (e) => {
      state.filters.priceRange = e.target.value;
      renderCatalog();
      syncRoute();
    });
    el.sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      renderCatalog();
      syncRoute();
    });
    el.saleOnlyToggle.addEventListener("change", (e) => {
      state.filters.saleOnly = e.target.checked;
      renderCatalog();
      syncRoute();
    });
    el.clearFiltersBtn.addEventListener("click", () => resetFilters());
    el.resetAllFiltersTop.addEventListener("click", () => {
      resetFilters();
      document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    });

    document.querySelectorAll("[data-footer-cat]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        setCategoryFilter(link.dataset.footerCat, true);
      });
    });
    document.querySelectorAll("[data-footer-brand]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        setBrandFilter(link.dataset.footerBrand, true);
      });
    });

    el.productGrid.addEventListener("click", (e) => {
      const target = e.target.closest("[data-action]");
      if (!target) return;
      const { action, id } = target.dataset;
      if (action === "add") addToCart(id);
      if (action === "quickview") openQuickView(id);
      if (action === "wishlist") toggleWishlist(id);
    });

    el.cartOpenBtn.addEventListener("click", () => openOverlay(el.cartDrawer, "cart"));
    el.closeCartBtn.addEventListener("click", () => closeAllOverlays());
    el.cartItemsContainer.addEventListener("click", (e) => {
      const inc = e.target.closest("[data-cart-inc]");
      const dec = e.target.closest("[data-cart-dec]");
      const rem = e.target.closest("[data-cart-remove]");
      if (inc) updateCartQty(Number(inc.dataset.cartInc), 1);
      if (dec) updateCartQty(Number(dec.dataset.cartDec), -1);
      if (rem) removeCartItem(Number(rem.dataset.cartRemove));
    });
    el.applyPromoBtn.addEventListener("click", () =>
      withActionLoader(el.applyPromoBtn, { buttonText: "...", screen: false }, async () => {
        const code = el.promoCodeInput.value.trim().toUpperCase();
        if (!code) {
          state.promoCode = "";
          state.promoApplied = false;
          state.promoLabel = null;
          await syncServerQuote();
          showToast("Promo code cleared");
          return;
        }
        if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
          showToast("Promo verification requires the live backend server.");
          return;
        }
        state.promoCode = code;
        const quote = await syncServerQuote();
        if (quote && quote.promoApplied) {
          showToast(`Promo applied: ${quote.promoLabel}!`);
        } else {
          state.promoCode = "";
          state.promoApplied = false;
          state.promoLabel = null;
          showToast("Invalid or expired promo code");
        }
      })
    );
    el.proceedCheckoutBtn.addEventListener("click", () =>
      withActionLoader(
        el.proceedCheckoutBtn,
        { buttonText: "Opening Checkout...", title: "Preparing Checkout...", sub: "Please wait" },
        () => openCheckout()
      )
    );
    el.whatsappCartBtn.addEventListener("click", () => {
      if (!state.cart.length) return;
      const { total } = getCartTotals();
      const lines = state.cart
        .map((i) => `• ${i.brand} — ${i.title} (${i.size}) x${i.qty} = ${formatPKR(i.price * i.qty)}`)
        .join("\n");
      const msg = `Assalam-o-Alaikum BM Collection! I would like to order:\n\n${lines}\n\nEstimated Total: ${formatPKR(total)}`;
      window.open(`https://wa.me/${window.BM_DEFAULTS.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    });

    el.wishlistOpenBtn.addEventListener("click", () => openOverlay(el.wishlistDrawer, "wishlist"));
    el.closeWishlistBtn.addEventListener("click", () => closeAllOverlays());
    el.wishlistItemsContainer.addEventListener("click", (e) => {
      const move = e.target.closest("[data-wish-move]");
      const rem = e.target.closest("[data-wish-remove]");
      if (move) {
        addToCart(move.dataset.wishMove);
        toggleWishlist(move.dataset.wishMove);
      }
      if (rem) toggleWishlist(rem.dataset.wishRemove);
    });

    el.backdrop.addEventListener("click", () => closeAllOverlays());
    el.closeCheckoutBtn.addEventListener("click", () => closeAllOverlays());
    el.checkoutForm.addEventListener("submit", handlePlaceOrder);

    if (el.closeReviewModalBtn) {
      el.closeReviewModalBtn.addEventListener("click", () => closeAllOverlays());
    }
    if (el.closeLightboxBtn) {
      el.closeLightboxBtn.addEventListener("click", () => closeAllOverlays());
    }
    if (el.reviewStarPicker) {
      el.reviewStarPicker.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-star]");
        if (!btn) return;
        reviewSelectedStars = Number(btn.dataset.star) || 5;
        renderReviewStarPicker();
      });
    }
    if (el.reviewPhotosPreview) {
      el.reviewPhotosPreview.addEventListener("click", (e) => {
        const del = e.target.closest("[data-rev-photo-del]");
        if (!del) return;
        reviewPhotosList.splice(Number(del.dataset.revPhotoDel), 1);
        renderReviewPhotosPreview();
      });
    }
    if (el.reviewPhotoFiles) {
      el.reviewPhotoFiles.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const available = Math.max(0, 3 - reviewPhotosList.length);
        if (!available) {
          showToast("Maximum 3 photos allowed per review.");
          el.reviewPhotoFiles.value = "";
          return;
        }
        const picked = files.slice(0, available);
        isUploadingReviewPhotos = true;
        if (el.submitReviewBtn) {
          el.submitReviewBtn.disabled = true;
          el.submitReviewBtn.textContent = "Uploading Photo(s)...";
        }
        showScreenLoader("Uploading Photo(s)...", "Please wait while we attach your photo");
        try {
          for (const file of picked) {
            try {
              const url = await uploadMediaWithFallback(
                file,
                "image",
                () => window.BMAPI.getReviewPhotoSignature(),
                () => compressImageToDataUrl(file, 680, 320000)
              );
              if (url && reviewPhotosList.length < 3) {
                reviewPhotosList.push(url);
                renderReviewPhotosPreview();
              }
            } catch (err) {
              showToast(err.message || "Could not upload review photo");
            }
          }
          if (reviewPhotosList.length) {
            showToast(`${reviewPhotosList.length} photo(s) attached — now click Submit Review!`);
          }
        } finally {
          hideScreenLoader();
          isUploadingReviewPhotos = false;
          if (el.submitReviewBtn) {
            el.submitReviewBtn.disabled = false;
            el.submitReviewBtn.textContent = reviewSubmitDefaultLabel || "Submit Review";
          }
          el.reviewPhotoFiles.value = "";
        }
      });
    }
    if (el.reviewForm) {
      el.reviewForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!activeReviewCtx) return;
        if (isUploadingReviewPhotos) {
          showToast("Please wait a moment, photo is still finishing upload...");
          return;
        }
        const comment = el.reviewCommentInput.value.trim();
        if (comment.length < 4) {
          showToast("Please write at least 4 characters for your review.");
          return;
        }
        if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
          showToast("Backend server is required to submit reviews.");
          return;
        }
        await withActionLoader(
          el.reviewForm,
          {
            buttonText: "Submitting...",
            title: "Saving Your Review...",
            sub: "Please wait",
            restoreButton: false
          },
          async () => {
            try {
              const { orderId, productId, phone, onSubmitted } = activeReviewCtx;
              const res = await window.BMAPI.submitReview({
                orderId,
                productId,
                phone,
                rating: reviewSelectedStars,
                comment,
                photos: reviewPhotosList
              });
              if (!res.updated) {
                const cur = state.ratingSummary[productId] || { avg: 0, count: 0 };
                const nextCount = cur.count + 1;
                const nextAvg = Number((((cur.avg * cur.count) + reviewSelectedStars) / nextCount).toFixed(1));
                state.ratingSummary[productId] = { avg: nextAvg, count: nextCount };
              }
              renderCatalog();
              if (state.activeView === "product" && state.quickViewProductId === productId) {
                loadAndRenderProductReviews(productId, true);
              }
              if (typeof onSubmitted === "function") onSubmitted();
              closeAllOverlays(false);
              showToast("Thank you! Your verified review & photo are now live.");
            } catch (err) {
              showToast(err.message || "Could not submit review");
              if (el.submitReviewBtn) {
                el.submitReviewBtn.textContent = reviewSubmitDefaultLabel || "Submit Review";
              }
            }
          }
        );
      });
    }

    ["regPhone", "profPhone", "payJazzNumber", "payEasyNumber", "custPhone", "trackOrderPhone"].forEach((id) => {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener("input", () => {
        const clean = sanitizePhone11(input.value);
        if (input.value !== clean) input.value = clean;
      });
    });
    if (el.custPayment) {
      el.custPayment.addEventListener("change", renderCheckoutPaymentBox);
    }
    if (el.checkoutPaymentAccounts) {
      el.checkoutPaymentAccounts.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-copy-pay]");
        if (!btn) return;
        const val = btn.dataset.copyPay || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(val);
            showToast(`Copied: ${val}`);
          } else {
            showToast(val);
          }
        } catch {
          showToast(val);
        }
      });
    }
    if (el.custPaymentProofFile) {
      el.custPaymentProofFile.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const compressFallback = () =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              const img = new Image();
              img.onload = () => {
                const scale = Math.min(1, 750 / img.width);
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.72));
              };
              img.src = reader.result;
            };
            reader.readAsDataURL(file);
          });

        showScreenLoader("Uploading Screenshot...", "Please wait");
        try {
          checkoutProofDataUrl = await uploadMediaWithFallback(
            file,
            "image",
            () => window.BMAPI.getProofUploadSignature(),
            compressFallback
          );
          renderProofPreview();
          showToast("Payment screenshot attached");
        } catch (err) {
          showToast(err.message || "Could not attach screenshot");
        } finally {
          hideScreenLoader();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobileNav();
        closeAllOverlays();
      }
    });

    window.addEventListener("popstate", () => {
      hasUserNavigated = true;
      applyRouteFromLocation({ replace: true });
    });
  }

  async function refreshPrivateDataFromBackend() {
    if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) return;

    if (window.BMFirebase && window.BMFirebase.isAdminUser()) {
      try {
        const [data, freshCat] = await Promise.all([
          window.BMAPI.getAdminOverview(),
          window.BMAPI.getCatalog(true).catch(() => null)
        ]);
        state.orders = data.orders || [];
        state.users = data.users || [];
        state.reviews = Array.isArray(data.reviews) ? data.reviews : [];
        if (Array.isArray(data.promoCodes)) state.promoCodes = data.promoCodes;
        if (data.shipping) {
          state.shippingSettings = data.shipping;
          saveToStorage(STORAGE_KEYS.SHIPPING, data.shipping);
        }
        if (typeof data.cloudinaryConfigured === "boolean" && window.BMAPI.setCloudinaryReady) {
          window.BMAPI.setCloudinaryReady(data.cloudinaryConfigured);
        }
        if (freshCat && freshCat.products?.length) {
          state.products = freshCat.products;
          saveToStorage(STORAGE_KEYS.PRODUCTS, freshCat.products);
          renderCatalog();
        }
      } catch (err) {
        console.warn("Admin backend fetch warning:", err.message);
      }
    } else if (window.BMFirebase && window.BMFirebase.getCurrentUid()) {
      try {
        const pendingClaims = loadFromStorage(STORAGE_KEYS.GUEST_CLAIMS, []);
        if (Array.isArray(pendingClaims) && pendingClaims.length) {
          try {
            const claimRes = await window.BMAPI.claimOrders(pendingClaims);
            const claimedSet = new Set(claimRes.claimed || []);
            const remaining = pendingClaims.filter((c) => c && !claimedSet.has(c.orderId));
            if (remaining.length) {
              saveToStorage(STORAGE_KEYS.GUEST_CLAIMS, remaining);
            } else {
              localStorage.removeItem(STORAGE_KEYS.GUEST_CLAIMS);
            }
          } catch {}
        }
        const [ordersRes, profRes] = await Promise.all([
          window.BMAPI.getUserOrders(),
          window.BMAPI.getUserProfile()
        ]);
        state.orders = ordersRes.orders || [];
        if (profRes.profile) {
          state.users = [profRes.profile];
        }
      } catch (err) {
        console.warn("User backend fetch warning:", err.message);
      }
    }
  }

  async function initFirebaseSync() {
    if (window.BMAPI) {
      await window.BMAPI.checkHealth();
      if (window.BMAPI.isBackendDbReady()) {
        try {
          const isAdmin = Boolean(window.BMFirebase && window.BMFirebase.isAdminUser());
          const cat = await window.BMAPI.getCatalog(isAdmin);
          if (cat.products?.length) {
            state.products = cat.products;
            saveToStorage(STORAGE_KEYS.PRODUCTS, cat.products);
          }
          if (cat.brands?.length) {
            state.brands = cat.brands;
            saveToStorage(STORAGE_KEYS.BRANDS, cat.brands);
          }
          if (cat.categories?.length) {
            state.categories = cat.categories;
            saveToStorage(STORAGE_KEYS.CATEGORIES, cat.categories);
          }
          if (cat.announcement) {
            state.announcement = cat.announcement;
            saveToStorage(STORAGE_KEYS.ANNOUNCEMENT, cat.announcement);
            renderAnnouncementBar();
          }
          if (cat.shipping) {
            state.shippingSettings = cat.shipping;
            saveToStorage(STORAGE_KEYS.SHIPPING, cat.shipping);
            renderCart();
          }
          if (Array.isArray(cat.heroSlides)) {
            state.heroSlides = cat.heroSlides;
            saveToStorage(STORAGE_KEYS.HERO_SLIDES, cat.heroSlides);
            renderHeroCarousel();
          }
          if (Array.isArray(cat.productInfoSections)) {
            state.productInfoSections = cat.productInfoSections;
            saveToStorage(STORAGE_KEYS.PRODUCT_SECTIONS, cat.productInfoSections);
          }
          if (cat.paymentAccounts) {
            state.paymentAccounts = cat.paymentAccounts;
            saveToStorage(STORAGE_KEYS.PAYMENT_ACCOUNTS, cat.paymentAccounts);
          }
          if (cat.ratingSummary && typeof cat.ratingSummary === "object") {
            state.ratingSummary = cat.ratingSummary;
          }
          renderBrands();
          renderCategories();
          renderCatalog();
          syncServerQuote();
          if (!hasUserNavigated) {
            applyRouteFromLocation({ replace: true });
          }
        } catch (err) {
          console.warn("Catalog backend load warning:", err.message);
        }
      }
    }

    if (!window.BMFirebase || !window.BMFirebase.isEnabled()) return;

    try {
      window.BMFirebase.subscribePublicCatalog({
        onProducts: (list) => {
          if (list.length) {
            state.products = list;
            saveToStorage(STORAGE_KEYS.PRODUCTS, list);
            renderCatalog();
            if (state.activeView === "product" && state.quickViewProductId) {
              openQuickView(state.quickViewProductId, false);
            } else if (state.activeView === "admin" && window.BMDashboards) {
              window.BMDashboards.renderAdminDashboard();
            }
          }
        },
        onBrands: (list) => {
          if (list.length) {
            state.brands = list;
            saveToStorage(STORAGE_KEYS.BRANDS, list);
            renderBrands();
            if (state.activeView === "admin" && window.BMDashboards) {
              window.BMDashboards.renderAdminDashboard();
            }
          }
        },
        onCategories: (list) => {
          if (list.length) {
            state.categories = list;
            saveToStorage(STORAGE_KEYS.CATEGORIES, list);
            renderCategories();
            if (state.activeView === "admin" && window.BMDashboards) {
              window.BMDashboards.renderAdminDashboard();
            }
          }
        }
      });

      window.BMFirebase.onAuthChange(async (profile) => {
        if (profile) {
          state.currentUserId = profile.id;
          state.users = [profile];

          if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
            if (window.BMFirebase.isAdminUser()) {
              try {
                await window.BMAPI.seedDefaults(false);
              } catch {}
            }
            await refreshPrivateDataFromBackend();
          }
        } else {
          state.currentUserId = null;
          state.orders = [];
          state.users = [];
        }

        savePrivateToStorage(STORAGE_KEYS.USERS, state.users);
        savePrivateToStorage(STORAGE_KEYS.CURRENT_USER, state.currentUserId);
        updateHeaderUserLabel();

        if (state.activeView === "user" && window.BMDashboards) {
          window.BMDashboards.renderUserDashboard();
        } else if (state.activeView === "admin" && window.BMDashboards) {
          window.BMDashboards.renderAdminDashboard();
        }
      });
    } catch (err) {
      console.error("Firebase sync error:", err);
    }
  }

  function init() {
    renderAnnouncementBar();
    renderHeroCarousel();
    renderBrands();
    renderCategories();
    renderCatalog();
    applyGridCols();
    renderCart();
    renderWishlist();
    updateHeaderUserLabel();
    bindEvents();
    applyRouteFromLocation({ replace: true });
    initFirebaseSync();
  }

  // Export clean API for dashboards.js
  window.BMStore = {
    STORAGE_KEYS,
    DEFAULT_ANNOUNCEMENT,
    DEFAULT_HERO_SLIDES,
    DEFAULT_PRODUCT_INFO_SECTIONS,
    FREE_SHIPPING_THRESHOLD,
    STANDARD_SHIPPING_FEE,
    getShippingSettings,
    state,
    loadFromStorage,
    saveToStorage,
    savePrivateToStorage,
    sanitizeImageUrl,
    sanitizeMediaUrl,
    isSafeRasterDataUrl,
    isSafeCloudinaryUrl,
    uploadMediaWithFallback,
    sanitizePhone11,
    getPhoneVariants,
    formatPKR,
    escapeHtml,
    matchesSearchQuery,
    showToast,
    renderOrderCancelNotice,
    openOverlay,
    closeAllOverlays,
    showScreenLoader,
    hideScreenLoader,
    withActionLoader,
    getCurrentUser,
    updateHeaderUserLabel,
    refreshPrivateDataFromBackend,
    showView,
    syncRoute,
    renderAnnouncementBar,
    renderHeroCarousel,
    renderCart,
    renderBrands,
    renderCategories,
    renderCatalog,
    renderWishlist,
    openReviewModal,
    openPhotoLightbox,
    refreshActiveProductView: () => {
      if (state.activeView === "product" && state.quickViewProductId) {
        openQuickView(state.quickViewProductId, false);
      }
    },
    addToCart,
    toggleWishlist
  };

  init();
})();
