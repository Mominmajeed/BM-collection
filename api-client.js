// ==========================================================================
// BM COLLECTION — Backend API Client
// If hosting frontend + backend together (localhost:3000 or Render), keep "".
// If hosting frontend on Netlify and backend on Render, paste Render URL below.
// ==========================================================================

(function () {
  window.BM_API_BASE = "";

  let backendOnline = false;
  let firebaseAdminReady = false;
  let cloudinaryReady = false;

  function apiUrl(path) {
    const base = String(window.BM_API_BASE || "").replace(/\/+$/, "");
    return `${base}${path}`;
  }

  async function request(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (window.BMFirebase && typeof window.BMFirebase.getIdToken === "function") {
      const token = await window.BMFirebase.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const res = await fetch(apiUrl(path), {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async function checkHealth() {
    try {
      const data = await request("/api/health");
      backendOnline = Boolean(data.ok);
      firebaseAdminReady = Boolean(data.firebaseAdminReady);
      cloudinaryReady = Boolean(data.cloudinaryConfigured);
      return data;
    } catch {
      backendOnline = false;
      firebaseAdminReady = false;
      cloudinaryReady = false;
      return { ok: false, firebaseAdminReady: false, cloudinaryConfigured: false };
    }
  }

  window.BMAPI = {
    isBackendOnline: () => backendOnline,
    isBackendDbReady: () => backendOnline && firebaseAdminReady,
    isCloudinaryReady: () => cloudinaryReady,
    setCloudinaryReady: (val) => {
      cloudinaryReady = Boolean(val);
    },
    checkHealth,
    getCatalog: (fresh = false) => request(fresh ? "/api/catalog?fresh=1" : "/api/catalog"),
    getAdminMediaSignature: (resourceType = "image") =>
      request("/api/admin/media-signature", { method: "POST", body: { resourceType } }),
    getProofUploadSignature: () =>
      request("/api/orders/proof-signature", { method: "POST" }),
    getProductReviews: (productId, fresh = false) =>
      request(`/api/products/${encodeURIComponent(productId)}/reviews${fresh ? "?fresh=1" : ""}`),
    getReviewPhotoSignature: () =>
      request("/api/reviews/photo-signature", { method: "POST" }),
    submitReview: (payload) =>
      request("/api/reviews", { method: "POST", body: payload }),
    quoteCart: (items, promoCode) =>
      request("/api/cart/quote", { method: "POST", body: { items, promoCode } }),
    getCheckoutToken: () => request("/api/orders/checkout-token"),
    placeOrder: (payload) =>
      request("/api/orders", { method: "POST", body: payload }),
    trackOrder: (orderId, phone) =>
      request(`/api/orders/track/${encodeURIComponent(orderId)}?phone=${encodeURIComponent(phone || "")}`),
    getUserOrders: () => request("/api/user/orders"),
    claimOrders: (claims) =>
      request("/api/user/claim-orders", { method: "POST", body: { claims } }),
    getUserProfile: () => request("/api/user/profile"),
    updateUserProfile: (payload) =>
      request("/api/user/profile", { method: "PUT", body: payload }),
    getAdminOverview: () => request("/api/admin/overview"),
    createProduct: (payload) =>
      request("/api/admin/products", { method: "POST", body: payload }),
    updateProduct: (id, payload) =>
      request(`/api/admin/products/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
    deleteProduct: (id) =>
      request(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
    saveBrand: (payload) =>
      request("/api/admin/brands", { method: "POST", body: payload }),
    deleteBrand: (name) =>
      request(`/api/admin/brands/${encodeURIComponent(name)}`, { method: "DELETE" }),
    saveCategory: (payload) =>
      request("/api/admin/categories", { method: "POST", body: payload }),
    deleteCategory: (name) =>
      request(`/api/admin/categories/${encodeURIComponent(name)}`, { method: "DELETE" }),
    updateOrderStatus: (orderId, status, cancelReason = "") =>
      request(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        body: { status, cancelReason }
      }),
    deleteOrder: (orderId) =>
      request(`/api/admin/orders/${encodeURIComponent(orderId)}`, { method: "DELETE" }),
    deleteReview: (reviewId) =>
      request(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, { method: "DELETE" }),
    saveAnnouncement: (payload) =>
      request("/api/admin/announcement", { method: "PUT", body: payload }),
    deleteAnnouncement: () =>
      request("/api/admin/announcement", { method: "DELETE" }),
    saveProductSections: (sections, reset = false) =>
      request("/api/admin/product-sections", { method: "PUT", body: { sections, reset } }),
    savePaymentAccounts: (paymentAccounts) =>
      request("/api/admin/payment-accounts", { method: "PUT", body: paymentAccounts }),
    savePromos: (promoCodes) =>
      request("/api/admin/promos", { method: "PUT", body: { promoCodes } }),
    saveShippingSettings: (shipping) =>
      request("/api/admin/shipping", { method: "PUT", body: shipping }),
    createHeroSlide: (payload) =>
      request("/api/admin/hero-slides", { method: "POST", body: payload }),
    updateHeroSlide: (id, payload) =>
      request(`/api/admin/hero-slides/${encodeURIComponent(id)}`, { method: "PUT", body: payload }),
    deleteHeroSlide: (id) =>
      request(`/api/admin/hero-slides/${encodeURIComponent(id)}`, { method: "DELETE" }),
    resetHeroSlides: () =>
      request("/api/admin/hero-slides/reset", { method: "POST" }),
    seedDefaults: (force = false) =>
      request("/api/admin/seed", { method: "POST", body: { force } })
  };
})();
