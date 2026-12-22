// ==========================================================================
// BM COLLECTION — User Dashboard & Admin Dashboard Logic
// ==========================================================================

(function () {
  const S = window.BMStore;
  if (!S) return;

  const el = {
    // User Dashboard Elements
    userAuthGate: document.getElementById("userAuthGate"),
    userDashWorkspace: document.getElementById("userDashWorkspace"),
    userLoginForm: document.getElementById("userLoginForm"),
    userRegisterForm: document.getElementById("userRegisterForm"),
    userLogoutBtn: document.getElementById("userLogoutBtn"),
    userAvatarInitials: document.getElementById("userAvatarInitials"),
    userSidebarName: document.getElementById("userSidebarName"),
    userSidebarEmail: document.getElementById("userSidebarEmail"),
    userOrdersBadge: document.getElementById("userOrdersBadge"),
    userWishBadge: document.getElementById("userWishBadge"),
    uKpiOrders: document.getElementById("uKpiOrders"),
    uKpiActive: document.getElementById("uKpiActive"),
    uKpiWishlist: document.getElementById("uKpiWishlist"),
    uKpiSpent: document.getElementById("uKpiSpent"),
    userRecentOrders: document.getElementById("userRecentOrders"),
    userOrdersSearch: document.getElementById("userOrdersSearch"),
    userOrdersList: document.getElementById("userOrdersList"),
    userWishlistGrid: document.getElementById("userWishlistGrid"),
    userProfileForm: document.getElementById("userProfileForm"),

    // Admin Dashboard Elements
    adminAuthGate: document.getElementById("adminAuthGate"),
    adminDashWorkspace: document.getElementById("adminDashWorkspace"),
    adminLoginForm: document.getElementById("adminLoginForm"),
    adminEmailInput: document.getElementById("adminEmailInput"),
    adminPassInput: document.getElementById("adminPassInput"),
    adminLoginError: document.getElementById("adminLoginError"),
    adminResetPassBtn: document.getElementById("adminResetPassBtn"),
    adminLogoutBtn: document.getElementById("adminLogoutBtn"),
    firebaseStatusPill: document.getElementById("firebaseStatusPill"),
    cloudinaryStatusPill: document.getElementById("cloudinaryStatusPill"),
    adminProdCount: document.getElementById("adminProdCount"),
    adminOrdersCount: document.getElementById("adminOrdersCount"),
    adminCustCount: document.getElementById("adminCustCount"),
    adminReviewsCount: document.getElementById("adminReviewsCount"),
    aKpiRevenue: document.getElementById("aKpiRevenue"),
    aKpiOrders: document.getElementById("aKpiOrders"),
    aKpiProducts: document.getElementById("aKpiProducts"),
    aKpiBrands: document.getElementById("aKpiBrands"),
    adminCategoryChart: document.getElementById("adminCategoryChart"),
    adminBrandChart: document.getElementById("adminBrandChart"),
    adminRecentOrdersTable: document.getElementById("adminRecentOrdersTable"),

    // Admin Product Form & Inventory
    adminFormHeading: document.getElementById("adminFormHeading"),
    adminAddProductForm: document.getElementById("adminAddProductForm"),
    editingProductId: document.getElementById("editingProductId"),
    prodBrand: document.getElementById("prodBrand"),
    prodCategory: document.getElementById("prodCategory"),
    prodTitle: document.getElementById("prodTitle"),
    prodSubtitle: document.getElementById("prodSubtitle"),
    prodPrice: document.getElementById("prodPrice"),
    prodOldPrice: document.getElementById("prodOldPrice"),
    prodSizes: document.getElementById("prodSizes"),
    prodBadge: document.getElementById("prodBadge"),
    prodImageUrl: document.getElementById("prodImageUrl"),
    prodImageFile: document.getElementById("prodImageFile"),
    prodGalleryUrlInput: document.getElementById("prodGalleryUrlInput"),
    prodAddGalleryUrlBtn: document.getElementById("prodAddGalleryUrlBtn"),
    prodGalleryFiles: document.getElementById("prodGalleryFiles"),
    adminProdGalleryList: document.getElementById("adminProdGalleryList"),
    prodVideoUrl: document.getElementById("prodVideoUrl"),
    prodVideoFile: document.getElementById("prodVideoFile"),
    prodClearVideoBtn: document.getElementById("prodClearVideoBtn"),
    prodDesc: document.getElementById("prodDesc"),
    adminSubmitBtn: document.getElementById("adminSubmitBtn"),
    adminCancelEditBtn: document.getElementById("adminCancelEditBtn"),
    adminInvSearch: document.getElementById("adminInvSearch"),
    resetDemoDataBtn: document.getElementById("resetDemoDataBtn"),
    adminInventoryList: document.getElementById("adminInventoryList"),

    // Admin Orders, Brands, Categories, Customers
    adminOrderStatusFilter: document.getElementById("adminOrderStatusFilter"),
    adminOrdersSearch: document.getElementById("adminOrdersSearch"),
    adminOrdersList: document.getElementById("adminOrdersList"),
    adminRecentOrdersSearch: document.getElementById("adminRecentOrdersSearch"),
    addBrandForm: document.getElementById("addBrandForm"),
    newBrandName: document.getElementById("newBrandName"),
    adminBrandsCloud: document.getElementById("adminBrandsCloud"),
    addCategoryForm: document.getElementById("addCategoryForm"),
    newCategoryName: document.getElementById("newCategoryName"),
    adminCategoriesCloud: document.getElementById("adminCategoriesCloud"),
    adminCustomersSearch: document.getElementById("adminCustomersSearch"),
    adminCustomersList: document.getElementById("adminCustomersList"),
    adminReviewsSearch: document.getElementById("adminReviewsSearch"),
    adminReviewsList: document.getElementById("adminReviewsList"),
    cancelReasonModal: document.getElementById("cancelReasonModal"),
    cancelReasonOrderHeading: document.getElementById("cancelReasonOrderHeading"),
    cancelReasonForm: document.getElementById("cancelReasonForm"),
    cancelPresetRow: document.getElementById("cancelPresetRow"),
    cancelReasonInput: document.getElementById("cancelReasonInput"),
    closeCancelReasonBtn: document.getElementById("closeCancelReasonBtn"),
    abortCancelReasonBtn: document.getElementById("abortCancelReasonBtn"),
    announcementForm: document.getElementById("announcementForm"),
    editingAnnouncementIdx: document.getElementById("editingAnnouncementIdx"),
    announcementLineInput: document.getElementById("announcementLineInput"),
    announcementSubmitBtn: document.getElementById("announcementSubmitBtn"),
    announcementCancelEditBtn: document.getElementById("announcementCancelEditBtn"),
    announcementResetBtn: document.getElementById("announcementResetBtn"),
    announcementDeleteAllBtn: document.getElementById("announcementDeleteAllBtn"),
    adminAnnouncementList: document.getElementById("adminAnnouncementList"),
    promoCodeForm: document.getElementById("promoCodeForm"),
    editingPromoCodeOriginal: document.getElementById("editingPromoCodeOriginal"),
    promoInputCode: document.getElementById("promoInputCode"),
    promoInputType: document.getElementById("promoInputType"),
    promoInputValue: document.getElementById("promoInputValue"),
    promoSubmitBtn: document.getElementById("promoSubmitBtn"),
    promoCancelEditBtn: document.getElementById("promoCancelEditBtn"),
    adminPromoList: document.getElementById("adminPromoList"),
    shippingSettingsForm: document.getElementById("shippingSettingsForm"),
    shippingThresholdInput: document.getElementById("shippingThresholdInput"),
    shippingFeeInput: document.getElementById("shippingFeeInput"),
    heroSlideForm: document.getElementById("heroSlideForm"),
    editingHeroSlideId: document.getElementById("editingHeroSlideId"),
    heroSlideType: document.getElementById("heroSlideType"),
    heroSlideCategory: document.getElementById("heroSlideCategory"),
    heroSlideUrl: document.getElementById("heroSlideUrl"),
    heroSlideFile: document.getElementById("heroSlideFile"),
    heroSlideTitle: document.getElementById("heroSlideTitle"),
    heroSlideSubtitle: document.getElementById("heroSlideSubtitle"),
    heroSlideSubmitBtn: document.getElementById("heroSlideSubmitBtn"),
    heroSlideCancelBtn: document.getElementById("heroSlideCancelBtn"),
    heroResetSlidesBtn: document.getElementById("heroResetSlidesBtn"),
    adminHeroSlidesList: document.getElementById("adminHeroSlidesList"),
    prodCustomizeSectionsBtn: document.getElementById("prodCustomizeSectionsBtn"),
    prodAddSectionBtn: document.getElementById("prodAddSectionBtn"),
    prodResetSectionsBtn: document.getElementById("prodResetSectionsBtn"),
    adminProdSectionsList: document.getElementById("adminProdSectionsList"),
    prodSecForm: document.getElementById("prodSecForm"),
    editingProdSecId: document.getElementById("editingProdSecId"),
    prodSecTitleInput: document.getElementById("prodSecTitleInput"),
    prodSecBodyInput: document.getElementById("prodSecBodyInput"),
    prodSecSubmitBtn: document.getElementById("prodSecSubmitBtn"),
    prodSecCancelBtn: document.getElementById("prodSecCancelBtn"),
    prodSecResetBtn: document.getElementById("prodSecResetBtn"),
    prodSecDeleteAllBtn: document.getElementById("prodSecDeleteAllBtn"),
    adminGlobalProdSecList: document.getElementById("adminGlobalProdSecList"),
    paymentAccountsForm: document.getElementById("paymentAccountsForm"),
    payJazzTitle: document.getElementById("payJazzTitle"),
    payJazzNumber: document.getElementById("payJazzNumber"),
    payEasyTitle: document.getElementById("payEasyTitle"),
    payEasyNumber: document.getElementById("payEasyNumber"),
    payBankName: document.getElementById("payBankName"),
    payBankTitle: document.getElementById("payBankTitle"),
    payBankIban: document.getElementById("payBankIban"),
    payInstructions: document.getElementById("payInstructions")
  };

  function getStatusClass(status) {
    return String(status || "pending").toLowerCase().split(" ")[0];
  }

  function getInitials(name) {
    return String(name || "BM")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  // ========================================================================
  // USER DASHBOARD
  // ========================================================================
  function getUserOrders(user) {
    if (!user) return [];
    const userEmail = user.email ? user.email.toLowerCase() : "";
    return S.state.orders.filter((o) => {
      if (o.userId && o.userId === user.id) return true;
      if (!o.userId && userEmail && o.userEmail && o.userEmail.toLowerCase() === userEmail) return true;
      return false;
    });
  }

  function switchUserTab(tabName, { sync = true } = {}) {
    S.state.activeUserTab = tabName || "overview";
    document.querySelectorAll("[data-user-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.userTab === tabName);
    });
    document.querySelectorAll(".user-tab-panel").forEach((p) => p.classList.add("hidden"));
    const target = document.getElementById(`user-tab-${tabName}`);
    if (target) target.classList.remove("hidden");
    if (sync && S.syncRoute) S.syncRoute();
  }

  function renderOrderCards(orders) {
    if (!orders.length) {
      return `<p style="color:var(--ink-muted); padding:1.25rem 0;">No orders yet. Explore our Stitched, Unstitched, Stoles &amp; Jewelry collections to place your first order!<br/><small style="color:var(--ink-secondary);">Ordered as a guest on another device? Use <strong>Track Your Order</strong> with your Order ID &amp; mobile number.</small></p>`;
    }

    return `<div class="admin-orders-list">` + orders
      .map((o) => {
        const cls = getStatusClass(o.status);
        const itemsText = o.items.map((i) => `${i.brand} ${i.title} (${i.size}) ×${i.qty}`).join(", ");
        const reviewedSet = new Set(Array.isArray(o.reviewedProductIds) ? o.reviewedProductIds : []);
        const canReview = o.status === "Delivered" && Array.isArray(o.items) && o.items.length;
        return `
          <div class="order-row">
            <div style="flex:1 1 200px; min-width:0; overflow-wrap:anywhere;">
              <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap; margin-bottom:0.25rem;">
                <strong>${S.escapeHtml(o.orderId)}</strong>
                <span class="status-pill ${S.escapeHtml(cls)}">${S.escapeHtml(o.status)}</span>
              </div>
              <div style="font-size:0.82rem; color:var(--ink-secondary);">${S.escapeHtml(itemsText)}</div>
              <div style="font-size:0.76rem; color:var(--ink-muted); margin-top:0.2rem;">
                ${S.escapeHtml(o.date)} • ${S.escapeHtml(o.payment)} • ${S.escapeHtml(o.city)}
                ${o.paymentTxnId ? ` • <strong>TID:</strong> ${S.escapeHtml(o.paymentTxnId)}` : ""}
              </div>
              ${S.renderOrderCancelNotice ? S.renderOrderCancelNotice(o) : ""}
              ${canReview
                ? `<div class="order-review-items">
                     ${o.items
                       .map((item) =>
                         reviewedSet.has(item.id)
                           ? `<span class="status-pill delivered">✓ Reviewed: ${S.escapeHtml(item.title)}</span>
                              <button type="button" class="btn btn-outline btn-sm" data-user-rev-order="${S.escapeHtml(o.orderId)}" data-user-rev-prod="${S.escapeHtml(item.id)}" data-user-rev-title="${S.escapeHtml(item.title)}">✎ Add / Edit Photo</button>`
                           : `<button type="button" class="btn btn-outline btn-sm" data-user-rev-order="${S.escapeHtml(o.orderId)}" data-user-rev-prod="${S.escapeHtml(item.id)}" data-user-rev-title="${S.escapeHtml(item.title)}">★ Rate &amp; Upload Photo: ${S.escapeHtml(item.title)}</button>`
                       )
                       .join("")}
                   </div>`
                : ""}
            </div>
            <div style="text-align:right;">
              <strong style="color:var(--bg-emerald); display:block;">${S.formatPKR(o.total)}</strong>
            </div>
          </div>
        `;
      })
      .join("") + `</div>`;
  }

  function renderUserOrdersFiltered() {
    const user = S.getCurrentUser();
    if (!user || !el.userOrdersList) return;
    const allOrders = getUserOrders(user);
    const q = el.userOrdersSearch ? el.userOrdersSearch.value : "";
    const filtered = allOrders.filter((o) =>
      S.matchesSearchQuery(q, [
        o.orderId,
        o.status,
        o.city,
        o.payment,
        o.date,
        o.cancelReason,
        ...(Array.isArray(o.items) ? o.items.map((i) => `${i.brand} ${i.title}`) : [])
      ])
    );
    if (String(q || "").trim() && !filtered.length) {
      el.userOrdersList.innerHTML = `<p style="color:var(--ink-muted); padding:1rem 0;">No orders match your search.</p>`;
      return;
    }
    el.userOrdersList.innerHTML = renderOrderCards(filtered);
  }

  function renderUserDashboard() {
    const user = S.getCurrentUser();
    const isLoggedIn = Boolean(user);

    el.userAuthGate.classList.toggle("hidden", isLoggedIn);
    el.userDashWorkspace.classList.toggle("hidden", !isLoggedIn);
    S.updateHeaderUserLabel();

    if (!user) return;

    const orders = getUserOrders(user);
    const activeOrders = orders.filter((o) => o.status !== "Delivered" && o.status !== "Cancelled").length;
    const totalSpent = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    el.userAvatarInitials.textContent = getInitials(user.name);
    el.userSidebarName.textContent = user.name;
    el.userSidebarEmail.textContent = user.email;
    el.userOrdersBadge.textContent = orders.length;
    el.userWishBadge.textContent = S.state.wishlist.length;

    el.uKpiOrders.textContent = orders.length;
    el.uKpiActive.textContent = activeOrders;
    el.uKpiWishlist.textContent = S.state.wishlist.length;
    el.uKpiSpent.textContent = S.formatPKR(totalSpent);

    el.userRecentOrders.innerHTML = renderOrderCards(orders.slice(0, 3));
    renderUserOrdersFiltered();

    // Wishlist grid
    const saved = S.state.products.filter((p) => S.state.wishlist.includes(p.id));
    if (!saved.length) {
      el.userWishlistGrid.innerHTML = `<p style="color:var(--ink-muted);">Your wishlist is empty.</p>`;
    } else {
      el.userWishlistGrid.innerHTML = saved
        .map(
          (p) => `
        <article class="product-card">
          <div class="product-media">
            <img src="${S.escapeHtml(S.sanitizeImageUrl(p.image))}" alt="${S.escapeHtml(p.title)}" />
          </div>
          <div class="product-body">
            <span class="product-cat-line">${S.escapeHtml(p.brand)}</span>
            <h3 class="product-title">${S.escapeHtml(p.title)}</h3>
            <div class="product-price-row">
              <span class="price-now">${S.formatPKR(p.price)}</span>
            </div>
            <div class="product-card-actions">
              <button class="btn btn-primary btn-sm" data-u-wish-move="${S.escapeHtml(p.id)}">Move to Bag</button>
              <button class="quick-view-icon-btn" data-u-wish-rem="${S.escapeHtml(p.id)}">Remove</button>
            </div>
          </div>
        </article>
      `
        )
        .join("");
    }

    // Profile form values
    document.getElementById("profName").value = user.name || "";
    document.getElementById("profPhone").value = S.sanitizePhone11 ? S.sanitizePhone11(user.phone || "") : (user.phone || "");
    document.getElementById("profEmail").value = user.email || "";
    document.getElementById("profCity").value = user.city || "";
    document.getElementById("profAddress").value = user.address || "";
  }

  // ========================================================================
  // ADMIN DASHBOARD
  // ========================================================================
  function isAdminUnlocked() {
    return Boolean(window.BMFirebase && window.BMFirebase.isEnabled() && window.BMFirebase.isAdminUser());
  }

  function verifyOrderAgainstCatalog(order) {
    if (!order || !Array.isArray(order.items) || !order.items.length) {
      return { valid: false, expectedTotal: 0 };
    }
    let subtotal = 0;
    for (const item of order.items) {
      const prod = S.state.products.find((p) => p.id === item.id);
      if (!prod) return { valid: false, expectedTotal: null };
      const qty = Math.max(1, Math.floor(Number(item.qty) || 1));
      subtotal += Number(prod.price) * qty;
    }
    if (order.priceVerified) {
      const discount = Math.max(0, Number(order.discount || 0));
      const shipping = Math.max(0, Number(order.shipping || 0));
      const expectedTotal = Math.max(0, subtotal - discount) + shipping;
      return { valid: Number(order.total) === expectedTotal, expectedTotal };
    }
    const { freeThreshold, standardFee } = S.getShippingSettings ? S.getShippingSettings() : {
      freeThreshold: S.FREE_SHIPPING_THRESHOLD,
      standardFee: S.STANDARD_SHIPPING_FEE
    };
    const discount = order.promoApplied ? Math.round(subtotal * 0.1) : 0;
    const afterDiscount = subtotal - discount;
    const shipping = afterDiscount >= freeThreshold ? 0 : standardFee;
    const expectedTotal = afterDiscount + shipping;
    return { valid: Number(order.total) === expectedTotal, expectedTotal };
  }

  function switchAdminTab(tabName, { sync = true } = {}) {
    S.state.activeAdminTab = tabName || "analytics";
    document.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.adminTab === tabName);
    });
    document.querySelectorAll(".admin-tab-panel").forEach((p) => p.classList.add("hidden"));
    const target = document.getElementById(`admin-tab-${tabName}`);
    if (target) target.classList.remove("hidden");
    if (sync && S.syncRoute) S.syncRoute();
  }

  function syncAdminSelects() {
    el.prodBrand.innerHTML = S.state.brands
      .map((b) => `<option value="${S.escapeHtml(b.name)}">${S.escapeHtml(b.name)}</option>`)
      .join("");
    el.prodCategory.innerHTML = S.state.categories
      .map((c) => `<option value="${S.escapeHtml(c.name)}">${S.escapeHtml(c.name)}</option>`)
      .join("");
    if (el.heroSlideCategory) {
      el.heroSlideCategory.innerHTML =
        `<option value="All">All Collections</option>` +
        S.state.categories
          .map((c) => `<option value="${S.escapeHtml(c.name)}">${S.escapeHtml(c.name)}</option>`)
          .join("");
    }
  }

  function renderAnalyticsCharts() {
    const totalProducts = S.state.products.length || 1;

    // Category distribution bars
    el.adminCategoryChart.innerHTML = S.state.categories
      .map((c) => {
        const items = S.state.products.filter((p) => p.category === c.name);
        const pct = Math.round((items.length / totalProducts) * 100);
        const avg = items.length
          ? Math.round(items.reduce((s, p) => s + p.price, 0) / items.length)
          : 0;
        return `
          <div class="bar-chart-row">
            <div class="bar-chart-labels">
              <strong>${S.escapeHtml(c.name)}</strong>
              <span>${items.length} items (Avg ${S.formatPKR(avg)})</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // Brand share bars
    el.adminBrandChart.innerHTML = S.state.brands
      .map((b) => {
        const count = S.state.products.filter((p) => p.brand === b.name).length;
        const pct = Math.round((count / totalProducts) * 100);
        return `
          <div class="bar-chart-row">
            <div class="bar-chart-labels">
              <strong>${S.escapeHtml(b.name)}</strong>
              <span>${count} article(s) (${pct}%)</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    renderAdminRecentOrders();
  }

  function renderAdminRecentOrders() {
    if (!el.adminRecentOrdersTable) return;
    if (!S.state.orders.length) {
      el.adminRecentOrdersTable.innerHTML = `<p style="color:var(--ink-muted);">No customer orders recorded yet.</p>`;
      return;
    }
    const q = el.adminRecentOrdersSearch ? el.adminRecentOrdersSearch.value : "";
    const hasQuery = Boolean(String(q || "").trim());
    const matches = S.state.orders.filter((o) =>
      S.matchesSearchQuery(q, [
        o.orderId,
        o.customer,
        o.phone,
        o.city,
        o.status,
        o.payment,
        o.date,
        ...(Array.isArray(o.items) ? o.items.map((i) => `${i.brand} ${i.title}`) : [])
      ])
    );
    const rows = hasQuery ? matches.slice(0, 20) : matches.slice(0, 5);
    if (!rows.length) {
      el.adminRecentOrdersTable.innerHTML = `<p style="color:var(--ink-muted); padding:0.75rem 0;">No recent orders match your search.</p>`;
      return;
    }

    el.adminRecentOrdersTable.innerHTML = `
      <div class="dash-table-wrap">
        <table class="dash-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>City</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (o) => `
              <tr>
                <td><strong>${S.escapeHtml(o.orderId)}</strong></td>
                <td>${S.escapeHtml(o.customer)}</td>
                <td>${S.escapeHtml(o.city)}</td>
                <td><strong>${S.formatPKR(o.total)}</strong></td>
                <td><span class="status-pill ${getStatusClass(o.status)}">${S.escapeHtml(o.status)}</span></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminInventory() {
    const q = (el.adminInvSearch.value || "").trim().toLowerCase();
    const list = S.state.products.filter((p) => {
      if (!q) return true;
      return `${p.title} ${p.brand} ${p.category}`.toLowerCase().includes(q);
    });

    if (!list.length) {
      el.adminInventoryList.innerHTML = `<p style="color:var(--ink-muted); padding:1rem 0;">No products match your search.</p>`;
      return;
    }

    el.adminInventoryList.innerHTML = list
      .map(
        (p) => `
      <div class="inv-row">
        <img src="${S.escapeHtml(S.sanitizeImageUrl(p.image))}" alt="${S.escapeHtml(p.title)}" />
        <div>
          <strong>${S.escapeHtml(p.title)}</strong>
          <div style="font-size:0.78rem; color:var(--ink-muted);">${S.escapeHtml(p.brand)} • ${S.escapeHtml(p.category)} • ${S.escapeHtml(p.subtitle)}</div>
        </div>
        <strong>${S.formatPKR(p.price)}</strong>
        <div class="inv-actions">
          <button class="btn btn-outline btn-sm" data-admin-edit="${S.escapeHtml(p.id)}">Edit</button>
          <button class="btn btn-outline btn-sm" data-admin-del="${S.escapeHtml(p.id)}">Delete</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  function renderAdminOrders() {
    const filter = el.adminOrderStatusFilter.value;
    const q = el.adminOrdersSearch ? el.adminOrdersSearch.value : "";
    const list = S.state.orders.filter(
      (o) =>
        (filter === "All" || o.status === filter) &&
        S.matchesSearchQuery(q, [
          o.orderId,
          o.customer,
          o.phone,
          o.city,
          o.address,
          o.payment,
          o.status,
          o.cancelReason,
          ...(Array.isArray(o.items) ? o.items.map((i) => `${i.brand} ${i.title}`) : [])
        ])
    );

    if (!list.length) {
      el.adminOrdersList.innerHTML = `<p style="color:var(--ink-muted); text-align:center; padding:1.5rem;">No orders found matching your search or filter.</p>`;
      return;
    }

    el.adminOrdersList.innerHTML = list
      .map((o) => {
        const cls = getStatusClass(o.status);
        const itemsSummary = o.items.map((i) => `${i.brand} ${i.title} (${i.size}) x${i.qty}`).join(" | ");
        const check = verifyOrderAgainstCatalog(o);
        const priceBadge = check.valid
          ? `<span class="status-pill delivered">✓ Price Verified</span>`
          : `<span class="status-pill cancelled">⚠ ${check.expectedTotal !== null ? "Expected " + S.formatPKR(check.expectedTotal) : "Unknown Item"}</span>`;
        const isPrepaid = o.payment && o.payment !== "Cash on Delivery (COD)";
        const safeProofImg =
          o.paymentProofImage &&
          (!S.isSafeRasterDataUrl ||
            S.isSafeRasterDataUrl(o.paymentProofImage) ||
            (S.isSafeCloudinaryUrl && S.isSafeCloudinaryUrl(o.paymentProofImage)))
            ? o.paymentProofImage
            : null;
        const proofBadge = isPrepaid
          ? o.paymentTxnId || safeProofImg
            ? `<span class="status-pill confirmed">${o.paymentTxnId ? "TID: " + S.escapeHtml(o.paymentTxnId) : "Proof Attached"}</span>`
            : `<span class="status-pill pending">Awaiting Transfer Proof</span>`
          : "";
        return `
          <div class="order-row">
            <div style="flex:1 1 200px; min-width:0; overflow-wrap:anywhere;">
              <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                <strong>${S.escapeHtml(o.orderId)} — ${S.escapeHtml(o.customer)}</strong>
                <span class="status-pill ${cls}">${S.escapeHtml(o.status)}</span>
                ${priceBadge}
                ${proofBadge}
              </div>
              <div style="font-size:0.8rem; color:var(--ink-secondary); margin-top:0.2rem;">
                ${S.escapeHtml(o.phone)} • ${S.escapeHtml(o.city)} • ${S.escapeHtml(o.address)}
              </div>
              <div style="font-size:0.78rem; color:var(--ink-muted); margin-top:0.2rem;">
                ${S.escapeHtml(itemsSummary)}
              </div>
              <div style="font-size:0.78rem; margin-top:0.25rem;">
                <strong>${S.formatPKR(o.total)}</strong> • ${S.escapeHtml(o.payment)} • ${S.escapeHtml(o.date)}
              </div>
              ${o.status === "Cancelled"
                ? `<div class="order-cancel-notice">
                     <strong>Cancellation Reason</strong>
                     <p>${o.cancelReason ? S.escapeHtml(o.cancelReason) : "No reason saved yet — click Edit Reason below so customer sees why it was cancelled."}</p>
                   </div>
                   <div style="margin-top:0.4rem;">
                     <button type="button" class="btn btn-outline btn-sm" data-edit-cancel-reason="${S.escapeHtml(o.orderId)}">✎ ${o.cancelReason ? "Edit Cancel Reason" : "Add Cancel Reason"}</button>
                   </div>`
                : ""}
              ${safeProofImg
                ? `<div style="margin-top:0.4rem;">
                     <button type="button" class="btn btn-outline btn-sm" data-toggle-proof="${S.escapeHtml(o.orderId)}">View Payment Screenshot</button>
                     <div class="admin-proof-box hidden" id="proof-${S.escapeHtml(o.orderId)}">
                       <img src="${S.escapeHtml(safeProofImg)}" alt="Payment screenshot for ${S.escapeHtml(o.orderId)}" />
                     </div>
                   </div>`
                : ""}
            </div>
            <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
              <select class="select-input" data-order-status="${S.escapeHtml(o.orderId)}">
                <option ${o.status === "Pending Confirmation" ? "selected" : ""}>Pending Confirmation</option>
                <option ${o.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
                <option ${o.status === "Dispatched" ? "selected" : ""}>Dispatched</option>
                <option ${o.status === "Delivered" ? "selected" : ""}>Delivered</option>
                <option ${o.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
              </select>
              <button class="btn btn-outline btn-sm" data-order-del="${S.escapeHtml(o.orderId)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderAdminCustomers() {
    const q = el.adminCustomersSearch ? el.adminCustomersSearch.value : "";
    const list = (S.state.users || []).filter((u) =>
      S.matchesSearchQuery(q, [u.name, u.email, u.phone, u.city])
    );
    if (!list.length) {
      el.adminCustomersList.innerHTML = `<p style="color:var(--ink-muted); padding:1rem 0;">${
        String(q || "").trim() ? "No customers match your search." : "No registered customers found yet."
      }</p>`;
      return;
    }
    el.adminCustomersList.innerHTML = `
      <div class="dash-table-wrap">
        <table class="dash-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Phone</th>
              <th>City</th>
              <th>Orders</th>
              <th>Total Spent</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((u) => {
                const orders = getUserOrders(u);
                const spent = orders.reduce((s, o) => s + Number(o.total || 0), 0);
                return `
                  <tr>
                    <td>
                      <strong>${S.escapeHtml(u.name || "Customer")}</strong>
                      <div style="font-size:0.75rem; color:var(--ink-muted);">${S.escapeHtml(u.email || "—")}</div>
                    </td>
                    <td>${S.escapeHtml(u.phone || "—")}</td>
                    <td>${S.escapeHtml(u.city || "—")}</td>
                    <td>${orders.length}</td>
                    <td><strong>${S.formatPKR(spent)}</strong></td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function updateFirebaseStatusPill() {
    if (!el.firebaseStatusPill) return;
    const api = window.BMAPI;
    const fb = window.BMFirebase;
    if (api && api.isBackendDbReady()) {
      el.firebaseStatusPill.className = "status-pill delivered";
      el.firebaseStatusPill.textContent = `Backend + Firebase Live (${fb ? fb.getProjectId() : "API"})`;
    } else if (api && api.isBackendOnline()) {
      el.firebaseStatusPill.className = "status-pill pending";
      el.firebaseStatusPill.textContent = "Backend Online — Add serviceAccountKey.json";
    } else if (fb && fb.isEnabled()) {
      el.firebaseStatusPill.className = "status-pill pending";
      el.firebaseStatusPill.textContent = "Firebase Only (Start Node Backend)";
    } else {
      el.firebaseStatusPill.className = "status-pill cancelled";
      el.firebaseStatusPill.textContent = "Backend Offline";
    }
    if (el.cloudinaryStatusPill) {
      if (api && api.isCloudinaryReady && api.isCloudinaryReady()) {
        el.cloudinaryStatusPill.className = "status-pill delivered";
        el.cloudinaryStatusPill.textContent = "Cloudinary CDN Connected";
      } else {
        el.cloudinaryStatusPill.className = "status-pill";
        el.cloudinaryStatusPill.textContent = "Media: DB Mode (Cloudinary Optional)";
      }
    }
  }

  function renderAdminDashboard() {
    updateFirebaseStatusPill();
    const unlocked = isAdminUnlocked();
    el.adminAuthGate.classList.toggle("hidden", unlocked);
    el.adminDashWorkspace.classList.toggle("hidden", !unlocked);
    if (!unlocked) return;

    const totalRevenue = S.state.orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    el.adminProdCount.textContent = S.state.products.length;
    el.adminOrdersCount.textContent = S.state.orders.length;
    el.adminCustCount.textContent = S.state.users.length;
    if (el.adminReviewsCount) {
      el.adminReviewsCount.textContent = Array.isArray(S.state.reviews) ? S.state.reviews.length : 0;
    }

    el.aKpiRevenue.textContent = S.formatPKR(totalRevenue);
    el.aKpiOrders.textContent = S.state.orders.length;
    el.aKpiProducts.textContent = S.state.products.length;
    el.aKpiBrands.textContent = S.state.brands.length;

    syncAdminSelects();
    renderAnalyticsCharts();
    renderAdminInventory();
    renderAdminOrders();
    renderAdminCustomers();
    renderAdminReviews();

    el.adminBrandsCloud.innerHTML = S.state.brands
      .map(
        (b) =>
          `<span class="chip-item">${S.escapeHtml(b.name)} <button type="button" class="remove-item-btn" data-del-brand="${S.escapeHtml(b.name)}" title="Remove">×</button></span>`
      )
      .join("");

    el.adminCategoriesCloud.innerHTML = S.state.categories
      .map(
        (c) =>
          `<span class="chip-item">${S.escapeHtml(c.name)} <button type="button" class="remove-item-btn" data-del-cat="${S.escapeHtml(c.name)}" title="Remove">×</button></span>`
      )
      .join("");

    renderAdminAnnouncementList();
    renderAdminGlobalProdSections();
    renderAdminPromoAndShipping();
    renderAdminHeroSlides();
  }

  function renderAdminReviews() {
    if (!el.adminReviewsList) return;
    const allReviews = Array.isArray(S.state.reviews) ? S.state.reviews : [];
    if (!allReviews.length) {
      el.adminReviewsList.innerHTML = `<p class="muted-small" style="margin:0;">No customer reviews submitted yet. Reviews appear here after delivered buyers submit ratings &amp; photos.</p>`;
      return;
    }
    const q = el.adminReviewsSearch ? el.adminReviewsSearch.value : "";
    const list = allReviews.filter((r) =>
      S.matchesSearchQuery(q, [
        r.productTitle,
        r.productId,
        r.customerName,
        r.orderId,
        r.city,
        r.comment,
        `${r.rating} star`
      ])
    );
    if (!list.length) {
      el.adminReviewsList.innerHTML = `<p style="color:var(--ink-muted); padding:0.75rem 0;">No reviews match your search.</p>`;
      return;
    }
    el.adminReviewsList.innerHTML = `<div class="admin-orders-list">` + list
      .map((r) => {
        const stars = "★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)));
        const photos = Array.isArray(r.photos) ? r.photos : [];
        return `
          <div class="order-row">
            <div style="flex:1 1 220px; min-width:0; overflow-wrap:anywhere;">
              <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                <strong>${S.escapeHtml(r.productTitle || r.productId)}</strong>
                <span class="status-pill delivered">${stars} (${Number(r.rating || 5)}/5)</span>
                <span class="muted-small">${S.escapeHtml(r.orderId)}</span>
              </div>
              <div style="font-size:0.8rem; color:var(--ink-secondary); margin-top:0.2rem;">
                By <strong>${S.escapeHtml(r.customerName)}</strong> (${S.escapeHtml(r.city || "Pakistan")}) • ${S.escapeHtml(r.date || "")}
              </div>
              <p style="font-size:0.84rem; margin:0.35rem 0 0; color:var(--ink-primary);">${S.escapeHtml(r.comment)}</p>
              ${photos.length
                ? `<div class="pdp-review-photos" style="margin-top:0.45rem;">
                     ${photos
                       .map(
                         (ph) => `
                         <button type="button" data-admin-rev-img="${S.escapeHtml(ph)}" data-admin-rev-cap="${S.escapeHtml(r.customerName)} — ${S.escapeHtml(r.productTitle || "")}">
                           <img src="${S.escapeHtml(S.sanitizeImageUrl(ph))}" alt="Review photo" />
                         </button>
                       `
                       )
                       .join("")}
                   </div>`
                : ""}
            </div>
            <div>
              <button type="button" class="btn btn-outline btn-sm" data-del-review="${S.escapeHtml(r.id)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("") + `</div>`;
  }

  function compressImageFile(file, maxW, onDone) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function resetHeroSlideForm() {
    if (!el.editingHeroSlideId) return;
    el.editingHeroSlideId.value = "";
    el.heroSlideType.value = "image";
    el.heroSlideCategory.value = "All";
    el.heroSlideUrl.value = "";
    if (el.heroSlideFile) el.heroSlideFile.value = "";
    el.heroSlideTitle.value = "";
    el.heroSlideSubtitle.value = "";
    el.heroSlideSubmitBtn.textContent = "Add Hero Slide";
    el.heroSlideCancelBtn.classList.add("hidden");
  }

  function renderAdminHeroSlides() {
    if (!el.adminHeroSlidesList) return;
    const slides = Array.isArray(S.state.heroSlides) ? S.state.heroSlides : [];
    if (!slides.length) {
      el.adminHeroSlidesList.innerHTML = `<p class="muted-small" style="margin:0;">Hero banner has no slides. Add a picture/video above or click "Restore Defaults".</p>`;
      return;
    }
    el.adminHeroSlidesList.innerHTML = slides
      .map((s) => {
        const thumb =
          s.mediaType === "video"
            ? `<div class="hero-admin-thumb">VIDEO</div>`
            : `<div class="hero-admin-thumb"><img src="${S.escapeHtml(S.sanitizeMediaUrl ? S.sanitizeMediaUrl(s.mediaUrl, "image") : s.mediaUrl)}" alt="${S.escapeHtml(s.title || "Hero")}" /></div>`;
        const titleText = s.title || "(Clean Image / Video — No Text)";
        const meta = `${s.mediaType === "video" ? "Video" : "Picture"} • Click → ${s.linkCategory || "All"}${s.subtitle ? " • " + s.subtitle : ""}`;
        return `
          <div class="announcement-admin-row">
            ${thumb}
            <div class="announcement-admin-text">
              <strong>${S.escapeHtml(titleText)}</strong><br/>
              <small style="color:var(--ink-muted);">${S.escapeHtml(meta)}</small>
            </div>
            <div class="inv-actions">
              <button type="button" class="btn btn-outline btn-sm" data-edit-hero="${S.escapeHtml(s.id)}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm" data-del-hero="${S.escapeHtml(s.id)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function resetPromoForm() {
    if (!el.editingPromoCodeOriginal) return;
    el.editingPromoCodeOriginal.value = "";
    el.promoInputCode.value = "";
    el.promoInputType.value = "percent";
    el.promoInputValue.value = "";
    el.promoSubmitBtn.textContent = "Add Promo Code";
    el.promoCancelEditBtn.classList.add("hidden");
  }

  function renderAdminPromoAndShipping() {
    if (el.shippingThresholdInput && el.shippingFeeInput && S.getShippingSettings) {
      const cfg = S.getShippingSettings();
      el.shippingThresholdInput.value = cfg.freeThreshold;
      el.shippingFeeInput.value = cfg.standardFee;
    }
    if (el.paymentAccountsForm) {
      const acc = S.state.paymentAccounts || {};
      if (el.payJazzTitle) el.payJazzTitle.value = acc.jazzcashTitle || "";
      if (el.payJazzNumber) el.payJazzNumber.value = S.sanitizePhone11 ? S.sanitizePhone11(acc.jazzcashNumber || "") : (acc.jazzcashNumber || "");
      if (el.payEasyTitle) el.payEasyTitle.value = acc.easypaisaTitle || "";
      if (el.payEasyNumber) el.payEasyNumber.value = S.sanitizePhone11 ? S.sanitizePhone11(acc.easypaisaNumber || "") : (acc.easypaisaNumber || "");
      if (el.payBankName) el.payBankName.value = acc.bankName || "";
      if (el.payBankTitle) el.payBankTitle.value = acc.bankAccountTitle || "";
      if (el.payBankIban) el.payBankIban.value = acc.bankIban || "";
      if (el.payInstructions) el.payInstructions.value = acc.instructions || "";
    }
    if (!el.adminPromoList) return;
    const promos = Array.isArray(S.state.promoCodes) ? S.state.promoCodes : [];
    if (!promos.length) {
      el.adminPromoList.innerHTML = `<p class="muted-small" style="margin:0;">No active promo codes. Add a code above (e.g. BM11).</p>`;
      return;
    }
    el.adminPromoList.innerHTML = promos
      .map((p) => {
        const isActive = p.active !== false;
        const badgeCls = isActive ? "delivered" : "cancelled";
        const desc = p.type === "fixed" ? `PKR ${Number(p.value).toLocaleString("en-PK")} Off` : `${p.value}% Off`;
        return `
          <div class="announcement-admin-row">
            <div class="announcement-admin-text">
              <strong>${S.escapeHtml(p.code)}</strong> — ${S.escapeHtml(desc)}
              <span class="status-pill ${badgeCls}" style="margin-left:0.35rem;">${isActive ? "Active" : "Paused"}</span>
            </div>
            <div class="inv-actions">
              <button type="button" class="btn btn-outline btn-sm" data-toggle-promo="${S.escapeHtml(p.code)}">${isActive ? "Pause" : "Activate"}</button>
              <button type="button" class="btn btn-outline btn-sm" data-edit-promo="${S.escapeHtml(p.code)}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm" data-del-promo="${S.escapeHtml(p.code)}">Delete</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function persistPromos(nextPromos, toastMsg) {
    try {
      if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
        S.showToast("Live backend server is required to manage promo codes.");
        return;
      }
      const res = await window.BMAPI.savePromos(nextPromos);
      S.state.promoCodes = Array.isArray(res.promoCodes) ? res.promoCodes : nextPromos;
      renderAdminPromoAndShipping();
      S.showToast(toastMsg);
    } catch (err) {
      S.showToast(err.message || "Failed to update promo codes");
    }
  }

  function resetAnnouncementForm() {
    if (!el.editingAnnouncementIdx) return;
    el.editingAnnouncementIdx.value = "";
    el.announcementLineInput.value = "";
    el.announcementSubmitBtn.textContent = "Add Line";
    el.announcementCancelEditBtn.classList.add("hidden");
  }

  function renderAdminAnnouncementList() {
    if (!el.adminAnnouncementList) return;
    const ann = S.state.announcement || { enabled: false, items: [] };
    const items = Array.isArray(ann.items) ? ann.items : [];
    if (!ann.enabled || !items.length) {
      el.adminAnnouncementList.innerHTML = `<p class="muted-small" style="margin:0;">Top bar is currently hidden/deleted. Add a line above or click "Restore Defaults" to show it again.</p>`;
      return;
    }
    el.adminAnnouncementList.innerHTML = items
      .map(
        (line, idx) => `
          <div class="announcement-admin-row">
            <span class="announcement-admin-text">${S.escapeHtml(line)}</span>
            <div class="inv-actions">
              <button type="button" class="btn btn-outline btn-sm" data-edit-ann="${idx}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm" data-del-ann="${idx}">Delete</button>
            </div>
          </div>
        `
      )
      .join("");
  }

  async function persistAnnouncement(nextAnn, toastMsg) {
    try {
      let saved = nextAnn;
      if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
        const res =
          nextAnn.enabled && nextAnn.items.length
            ? await window.BMAPI.saveAnnouncement(nextAnn)
            : await window.BMAPI.deleteAnnouncement();
        if (res && res.announcement) saved = res.announcement;
      }
      S.state.announcement = saved;
      S.saveToStorage(S.STORAGE_KEYS.ANNOUNCEMENT, saved);
      if (S.renderAnnouncementBar) S.renderAnnouncementBar();
      renderAdminAnnouncementList();
      S.showToast(toastMsg);
    } catch (err) {
      S.showToast(err.message || "Failed to update top announcement bar");
    }
  }

  function resetGlobalProdSecForm() {
    if (!el.editingProdSecId) return;
    el.editingProdSecId.value = "";
    el.prodSecTitleInput.value = "";
    el.prodSecBodyInput.value = "";
    el.prodSecSubmitBtn.textContent = "Add Tab";
    el.prodSecCancelBtn.classList.add("hidden");
  }

  function renderAdminGlobalProdSections() {
    if (!el.adminGlobalProdSecList) return;
    const list = Array.isArray(S.state.productInfoSections) ? S.state.productInfoSections : [];
    if (!list.length) {
      el.adminGlobalProdSecList.innerHTML =
        '<p class="muted-small" style="margin:0;">All product detail tabs are deleted/hidden. Add a tab above or click "Restore Defaults".</p>';
      return;
    }
    el.adminGlobalProdSecList.innerHTML = list
      .map(
        (sec, idx) => `
          <div class="announcement-admin-row">
            <div class="announcement-admin-text">
              <strong>${S.escapeHtml(sec.title)}</strong><br/>
              <small style="color:var(--ink-secondary);">${S.escapeHtml(sec.body)}</small>
            </div>
            <div class="inv-actions">
              <button type="button" class="btn btn-outline btn-sm" data-edit-gsec="${idx}">Edit</button>
              <button type="button" class="btn btn-outline btn-sm" data-del-gsec="${idx}">Delete</button>
            </div>
          </div>
        `
      )
      .join("");
  }

  async function persistGlobalProdSections(nextList, reset, toastMsg) {
    try {
      let saved = nextList;
      if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
        const res = await window.BMAPI.saveProductSections(nextList, reset);
        if (res && Array.isArray(res.productInfoSections)) saved = res.productInfoSections;
      }
      S.state.productInfoSections = saved;
      S.saveToStorage(S.STORAGE_KEYS.PRODUCT_SECTIONS, saved);
      renderAdminGlobalProdSections();
      if (S.refreshActiveProductView) S.refreshActiveProductView();
      S.showToast(toastMsg);
    } catch (err) {
      S.showToast(err.message || "Failed to update product page tabs");
    }
  }

  let adminProductGallery = [];
  let adminProductSections = null;

  function renderAdminProdSectionsEditor() {
    if (!el.adminProdSectionsList) return;
    if (adminProductSections === null) {
      if (el.prodCustomizeSectionsBtn) el.prodCustomizeSectionsBtn.classList.remove("hidden");
      if (el.prodAddSectionBtn) el.prodAddSectionBtn.classList.add("hidden");
      if (el.prodResetSectionsBtn) el.prodResetSectionsBtn.classList.add("hidden");
      el.adminProdSectionsList.innerHTML =
        '<p class="muted-small" style="margin:0;">Using Storewide Defaults (Details, Care Instructions, Delivery &amp; Exchange). Click "Customize for This Product" to edit or delete them for this item.</p>';
      return;
    }

    if (el.prodCustomizeSectionsBtn) el.prodCustomizeSectionsBtn.classList.add("hidden");
    if (el.prodAddSectionBtn) el.prodAddSectionBtn.classList.remove("hidden");
    if (el.prodResetSectionsBtn) el.prodResetSectionsBtn.classList.remove("hidden");

    if (!adminProductSections.length) {
      el.adminProdSectionsList.innerHTML =
        '<p class="muted-small" style="margin:0;">No accordion tabs will show on this product. Click "+ Add Tab" or "Use Store Defaults".</p>';
      return;
    }

    el.adminProdSectionsList.innerHTML = adminProductSections
      .map(
        (sec, idx) => `
          <div class="admin-sec-item" data-psec-idx="${idx}">
            <div class="admin-sec-item-top">
              <input type="text" data-psec-title="${idx}" value="${S.escapeHtml(sec.title)}" maxlength="80" placeholder="Heading (e.g. Care Instructions)" />
              <button type="button" class="btn btn-outline btn-sm" data-psec-del="${idx}">Delete</button>
            </div>
            <textarea rows="2" data-psec-body="${idx}" maxlength="1200" placeholder="Tab description text...">${S.escapeHtml(sec.body)}</textarea>
          </div>
        `
      )
      .join("");
  }

  function renderAdminProdGallery() {
    if (!el.adminProdGalleryList) return;
    if (!adminProductGallery.length) {
      el.adminProdGalleryList.innerHTML =
        '<span class="muted-small">No extra angle photos added yet. Upload multiple files or paste URLs above.</span>';
      return;
    }
    el.adminProdGalleryList.innerHTML = adminProductGallery
      .map(
        (imgUrl, idx) => `
          <div class="admin-gallery-thumb">
            <img src="${S.escapeHtml(S.sanitizeImageUrl(imgUrl))}" alt="Angle ${idx + 1}" />
            <div class="admin-gallery-thumb-actions">
              <button type="button" data-gallery-main="${idx}" title="Set as main cover">Main</button>
              <button type="button" data-gallery-del="${idx}" title="Remove angle">✕</button>
            </div>
          </div>
        `
      )
      .join("");
  }

  function resetAdminProductForm() {
    el.editingProductId.value = "";
    el.adminAddProductForm.reset();
    el.prodImageUrl.value = "assets/images/stitched-emerald.jpg";
    el.prodSizes.value = "S, M, L, XL";
    adminProductGallery = [];
    adminProductSections = null;
    if (el.prodVideoUrl) el.prodVideoUrl.value = "";
    if (el.prodVideoFile) el.prodVideoFile.value = "";
    renderAdminProdGallery();
    renderAdminProdSectionsEditor();
    el.adminFormHeading.textContent = "+ Add New Product";
    el.adminSubmitBtn.textContent = "Publish Product to Store";
    el.adminCancelEditBtn.classList.add("hidden");
  }

  function startEditProduct(productId) {
    const p = S.state.products.find((item) => item.id === productId);
    if (!p) return;
    el.editingProductId.value = p.id;
    el.prodBrand.value = p.brand;
    el.prodCategory.value = p.category;
    el.prodTitle.value = p.title;
    el.prodSubtitle.value = p.subtitle;
    el.prodPrice.value = p.price;
    el.prodOldPrice.value = p.oldPrice || "";
    el.prodSizes.value = (p.sizes || []).join(", ");
    el.prodBadge.value = p.badge || "";
    el.prodImageUrl.value = p.image || "";
    adminProductGallery = Array.isArray(p.gallery)
      ? p.gallery.filter((url) => url && url !== p.image).slice(0, 5)
      : [];
    if (el.prodVideoUrl) el.prodVideoUrl.value = p.videoUrl || "";
    adminProductSections = Array.isArray(p.infoSections)
      ? p.infoSections.map((s) => ({ id: s.id || "", title: s.title || "", body: s.body || "" }))
      : null;
    renderAdminProdGallery();
    el.prodDesc.value = p.description || "";
    renderAdminProdSectionsEditor();
    el.adminFormHeading.textContent = `Editing: ${p.title}`;
    el.adminSubmitBtn.textContent = "Save Product Changes";
    el.adminCancelEditBtn.classList.remove("hidden");
    el.adminFormHeading.scrollIntoView({ behavior: "smooth" });
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    const editingId = el.editingProductId.value;
    const primaryImg = S.sanitizeImageUrl(el.prodImageUrl.value);
    const mergedGallery = [primaryImg, ...adminProductGallery]
      .map((u) => S.sanitizeImageUrl(u))
      .filter((u, idx, arr) => u && arr.indexOf(u) === idx)
      .slice(0, 6);
    const payload = {
      brand: el.prodBrand.value,
      category: el.prodCategory.value,
      title: el.prodTitle.value.trim(),
      subtitle: el.prodSubtitle.value.trim(),
      price: Number(el.prodPrice.value),
      oldPrice: el.prodOldPrice.value ? Number(el.prodOldPrice.value) : null,
      sizes: el.prodSizes.value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      badge: el.prodBadge.value,
      image: primaryImg,
      gallery: mergedGallery,
      videoUrl: el.prodVideoUrl ? el.prodVideoUrl.value.trim() : "",
      infoSections: Array.isArray(adminProductSections)
        ? adminProductSections
            .map((sec, idx) => ({
              id: sec.id || `sec-${idx + 1}`,
              title: String(sec.title || "").trim(),
              body: String(sec.body || "").trim()
            }))
            .filter((sec) => sec.title && sec.body)
        : null,
      description: el.prodDesc.value.trim()
    };

    if (!payload.sizes.length) payload.sizes = ["Free Size"];

    await S.withActionLoader(
      el.adminAddProductForm,
      {
        buttonText: editingId ? "Saving Changes..." : "Publishing...",
        title: editingId ? "Saving Product..." : "Publishing Product...",
        sub: "Please wait"
      },
      async () => {
        let savedProduct = null;
        if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
          try {
            const res = editingId
              ? await window.BMAPI.updateProduct(editingId, payload)
              : await window.BMAPI.createProduct(payload);
            savedProduct = res.product;
          } catch (err) {
            S.showToast(err.message || "Failed to save product on backend");
            return;
          }
        } else {
          savedProduct = { id: editingId || "bm-" + Date.now(), createdAt: Date.now(), ...payload };
          if (window.BMFirebase && window.BMFirebase.isEnabled()) {
            try {
              await window.BMFirebase.saveProduct(savedProduct);
            } catch (err) {
              S.showToast(err.message || "Cloud sync failed");
              return;
            }
          }
        }

        if (editingId) {
          const idx = S.state.products.findIndex((p) => p.id === editingId);
          if (idx !== -1) S.state.products[idx] = savedProduct;
        } else {
          S.state.products.unshift(savedProduct);
        }

        S.saveToStorage(S.STORAGE_KEYS.PRODUCTS, S.state.products);
        resetAdminProductForm();
        S.renderCatalog();
        renderAdminDashboard();
        if (S.refreshActiveProductView) S.refreshActiveProductView();
        S.showToast(editingId ? `Updated "${payload.title}"!` : `Published "${payload.title}" to BM Collection!`);
      }
    );
  }

  // ========================================================================
  // Bind Events
  // ========================================================================
  function bindDashboardEvents() {
    // User Auth (Strict Firebase Authentication — no plaintext local fallback)
    el.userLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const loginId = document.getElementById("loginEmail").value.trim();
      const pass = document.getElementById("loginPassword").value;

      if (!window.BMFirebase || !window.BMFirebase.isEnabled()) {
        S.showToast("Authentication service unavailable. Please configure Firebase.");
        return;
      }

      await S.withActionLoader(
        el.userLoginForm,
        {
          buttonText: "Signing In...",
          title: "Signing In...",
          sub: "Please wait while we verify your account"
        },
        async () => {
          try {
            const profile = await window.BMFirebase.loginUser(loginId, pass);
            if (profile) {
              S.state.currentUserId = profile.id;
              S.state.users = [profile];
              await S.refreshPrivateDataFromBackend();
              el.userLoginForm.reset();
              S.showToast(`Welcome back, ${profile.name}!`);
              renderUserDashboard();
            }
          } catch (err) {
            S.showToast(err.message || "Sign-in failed");
          }
        }
      );
    });

    el.userRegisterForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("regName").value.trim();
      const phone = S.sanitizePhone11
        ? S.sanitizePhone11(document.getElementById("regPhone").value)
        : document.getElementById("regPhone").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const city = document.getElementById("regCity").value.trim();
      const password = document.getElementById("regPassword").value;

      if (phone.length !== 11) {
        S.showToast("Mobile number must be exactly 11 digits (e.g. 03001234567).");
        return;
      }
      if (password.length < 6) {
        S.showToast("Password must be at least 6 characters.");
        return;
      }

      if (!window.BMFirebase || !window.BMFirebase.isEnabled()) {
        S.showToast("Authentication service unavailable. Please configure Firebase.");
        return;
      }

      await S.withActionLoader(
        el.userRegisterForm,
        {
          buttonText: "Creating Account...",
          title: "Creating Account...",
          sub: "Please wait while we set up your profile"
        },
        async () => {
          try {
            const profile = await window.BMFirebase.registerUser({ name, phone, email, city, password });
            if (profile) {
              if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
                try {
                  const saved = await window.BMAPI.updateUserProfile({ name, phone, city, address: "" });
                  if (saved && saved.profile) {
                    Object.assign(profile, saved.profile);
                  }
                } catch (profErr) {
                  console.warn("Initial profile sync warning:", profErr.message);
                }
              }
              S.state.currentUserId = profile.id;
              S.state.users = [profile];
              await S.refreshPrivateDataFromBackend();
              el.userRegisterForm.reset();
              S.showToast(`Account created! Welcome, ${profile.name}`);
              renderUserDashboard();
            }
          } catch (err) {
            S.showToast(err.message || "Registration failed");
          }
        }
      );
    });

    el.userLogoutBtn.addEventListener("click", () =>
      S.withActionLoader(
        el.userLogoutBtn,
        { buttonText: "Signing Out...", title: "Signing Out...", sub: "Please wait" },
        async () => {
          if (window.BMFirebase && window.BMFirebase.isEnabled()) {
            try { await window.BMFirebase.logoutUser(); } catch {}
          }
          S.state.currentUserId = null;
          S.savePrivateToStorage(S.STORAGE_KEYS.CURRENT_USER, null);
          S.showToast("Signed out");
          renderUserDashboard();
        }
      )
    );

    // User Tabs
    document.querySelectorAll("[data-user-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchUserTab(btn.dataset.userTab));
    });
    document.querySelectorAll("[data-jump-user-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchUserTab(btn.dataset.jumpUserTab));
    });

    const onUserReviewClick = (e) => {
      const btn = e.target.closest("[data-user-rev-order]");
      if (!btn || !S.openReviewModal) return;
      const orderId = btn.dataset.userRevOrder;
      const productId = btn.dataset.userRevProd;
      const productTitle = btn.dataset.userRevTitle;
      S.openReviewModal({
        orderId,
        productId,
        productTitle,
        onSubmitted: () => {
          const ord = S.state.orders.find((o) => o.orderId === orderId);
          if (ord) {
            if (!Array.isArray(ord.reviewedProductIds)) ord.reviewedProductIds = [];
            if (!ord.reviewedProductIds.includes(productId)) {
              ord.reviewedProductIds.push(productId);
            }
          }
          renderUserDashboard();
        }
      });
    };
    if (el.userRecentOrders) el.userRecentOrders.addEventListener("click", onUserReviewClick);
    if (el.userOrdersList) el.userOrdersList.addEventListener("click", onUserReviewClick);

    el.userWishlistGrid.addEventListener("click", (e) => {
      const move = e.target.closest("[data-u-wish-move]");
      const rem = e.target.closest("[data-u-wish-rem]");
      if (move) {
        S.addToCart(move.dataset.uWishMove);
        S.toggleWishlist(move.dataset.uWishMove);
      }
      if (rem) S.toggleWishlist(rem.dataset.uWishRem);
    });

    el.userProfileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = S.getCurrentUser();
      if (!user) return;
      const updates = {
        name: document.getElementById("profName").value.trim(),
        phone: S.sanitizePhone11
          ? S.sanitizePhone11(document.getElementById("profPhone").value)
          : document.getElementById("profPhone").value.trim(),
        email: user.email,
        city: document.getElementById("profCity").value.trim(),
        address: document.getElementById("profAddress").value.trim()
      };

      if (updates.phone.length !== 11) {
        S.showToast("Mobile number must be exactly 11 digits (e.g. 03001234567).");
        return;
      }

      await S.withActionLoader(
        el.userProfileForm,
        { buttonText: "Saving...", title: "Saving Profile...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              const res = await window.BMAPI.updateUserProfile(updates);
              Object.assign(user, res.profile || updates);
              await S.refreshPrivateDataFromBackend();
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.updateUserProfile(user.id, updates);
              Object.assign(user, updates);
            }
          } catch (err) {
            S.showToast(err.message || "Could not update profile");
            return;
          }

          S.savePrivateToStorage(S.STORAGE_KEYS.USERS, S.state.users);
          S.updateHeaderUserLabel();
          renderUserDashboard();
          S.showToast("Profile & delivery address saved!");
        }
      );
    });

    // Admin Auth (Firebase Authentication verified against Admin email)
    el.adminLoginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = el.adminEmailInput.value.trim();
      const pass = el.adminPassInput.value;
      if (el.adminLoginError) el.adminLoginError.classList.add("hidden");

      await S.withActionLoader(
        el.adminLoginForm,
        {
          buttonText: "Verifying Admin...",
          title: "Signing In to Admin...",
          sub: "Please wait while we verify your credentials"
        },
        async () => {
          try {
            await window.BMFirebase.loginAdmin(email, pass);
            await S.refreshPrivateDataFromBackend();
            S.updateHeaderUserLabel();
            el.adminLoginForm.reset();
            S.showToast("Admin Dashboard unlocked via Firebase Auth");
            renderAdminDashboard();
          } catch (err) {
            const msg = err.message || "Admin sign-in failed";
            if (el.adminLoginError) {
              el.adminLoginError.textContent = msg;
              el.adminLoginError.classList.remove("hidden");
            }
            S.showToast(msg);
          }
        }
      );
    });

    if (el.adminResetPassBtn) {
      el.adminResetPassBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.adminResetPassBtn,
          { buttonText: "Sending...", title: "Sending Reset Email...", sub: "Please wait" },
          async () => {
            const email = el.adminEmailInput.value.trim() || window.BMFirebase.ADMIN_EMAIL;
            if (el.adminLoginError) el.adminLoginError.classList.add("hidden");
            try {
              await window.BMFirebase.sendPasswordReset(email);
              S.showToast(`Password reset email sent to ${email} (check Inbox & Spam)`);
            } catch (err) {
              const msg = err.message || "Could not send reset email";
              if (el.adminLoginError) {
                el.adminLoginError.textContent = msg;
                el.adminLoginError.classList.remove("hidden");
              }
              S.showToast(msg);
            }
          }
        )
      );
    }

    el.adminLogoutBtn.addEventListener("click", () =>
      S.withActionLoader(
        el.adminLogoutBtn,
        { buttonText: "Locking...", title: "Locking Admin...", sub: "Please wait" },
        async () => {
          if (window.BMFirebase && window.BMFirebase.isEnabled()) {
            try { await window.BMFirebase.logoutUser(); } catch {}
          }
          S.updateHeaderUserLabel();
          S.showToast("Admin Dashboard locked");
          renderAdminDashboard();
        }
      )
    );

    // Admin Tabs
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.dataset.adminTab));
    });
    document.querySelectorAll("[data-jump-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.dataset.jumpAdminTab));
    });

    // Admin Product Form & Inventory (Cloudinary CDN when configured, Canvas compression fallback)
    el.prodImageFile.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      S.showScreenLoader("Uploading Cover Photo...", "Please wait");
      try {
        const url = await S.uploadMediaWithFallback(
          file,
          "image",
          () => window.BMAPI.getAdminMediaSignature("image"),
          () => new Promise((resolve) => compressImageFile(file, 900, resolve))
        );
        el.prodImageUrl.value = url;
        S.showToast(
          S.isSafeCloudinaryUrl && S.isSafeCloudinaryUrl(url)
            ? "Cover photo uploaded to Cloudinary CDN!"
            : "Cover photo compressed & loaded"
        );
      } catch (err) {
        S.showToast(err.message || "Cover upload failed");
      } finally {
        S.hideScreenLoader();
      }
    });

    if (el.prodAddGalleryUrlBtn && el.prodGalleryUrlInput) {
      el.prodAddGalleryUrlBtn.addEventListener("click", () => {
        const raw = el.prodGalleryUrlInput.value.trim();
        if (!raw) return;
        if (adminProductGallery.length >= 5) {
          S.showToast("Maximum 5 extra angle photos per product");
          return;
        }
        adminProductGallery.push(S.sanitizeImageUrl(raw));
        el.prodGalleryUrlInput.value = "";
        renderAdminProdGallery();
      });
    }

    if (el.prodGalleryFiles) {
      el.prodGalleryFiles.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const available = Math.max(0, 5 - adminProductGallery.length);
        if (!available) {
          S.showToast("Maximum 5 extra angle photos reached");
          el.prodGalleryFiles.value = "";
          return;
        }
        const picked = files.slice(0, available);
        S.showScreenLoader(`Uploading ${picked.length} Angle Photo(s)...`, "Please wait");
        try {
          for (const file of picked) {
            try {
              const url = await S.uploadMediaWithFallback(
                file,
                "image",
                () => window.BMAPI.getAdminMediaSignature("image"),
                () => new Promise((resolve) => compressImageFile(file, 850, resolve))
              );
              if (adminProductGallery.length < 5 && url) {
                adminProductGallery.push(url);
                renderAdminProdGallery();
              }
            } catch (err) {
              S.showToast(err.message || "Angle photo upload failed");
            }
          }
          S.showToast(`Added ${picked.length} angle photo(s)`);
        } finally {
          S.hideScreenLoader();
          el.prodGalleryFiles.value = "";
        }
      });
    }

    if (el.adminProdGalleryList) {
      renderAdminProdGallery();
      el.adminProdGalleryList.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-gallery-del]");
        const mainBtn = e.target.closest("[data-gallery-main]");
        if (delBtn) {
          adminProductGallery.splice(Number(delBtn.dataset.galleryDel), 1);
          renderAdminProdGallery();
        } else if (mainBtn) {
          const idx = Number(mainBtn.dataset.galleryMain);
          const chosen = adminProductGallery[idx];
          if (!chosen) return;
          const prevMain = el.prodImageUrl.value.trim();
          el.prodImageUrl.value = chosen;
          adminProductGallery.splice(idx, 1);
          if (prevMain) adminProductGallery.unshift(prevMain);
          renderAdminProdGallery();
          S.showToast("Main cover image swapped");
        }
      });
    }

    if (el.prodVideoFile && el.prodVideoUrl) {
      el.prodVideoFile.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        S.showScreenLoader("Uploading Product Video...", "Please wait");
        try {
          const url = await S.uploadMediaWithFallback(
            file,
            "video",
            () => window.BMAPI.getAdminMediaSignature("video"),
            () =>
              new Promise((resolve, reject) => {
                if (file.size > 600 * 1024) {
                  el.prodVideoFile.value = "";
                  reject(new Error("Video over 600KB — configure Cloudinary or paste an MP4/YouTube URL."));
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error("Could not read video file."));
                reader.readAsDataURL(file);
              })
          );
          el.prodVideoUrl.value = url;
          S.showToast("Product video ready!");
        } catch (err) {
          S.showToast(err.message || "Video upload failed");
        } finally {
          S.hideScreenLoader();
        }
      });
    }

    if (el.prodClearVideoBtn && el.prodVideoUrl) {
      el.prodClearVideoBtn.addEventListener("click", () => {
        el.prodVideoUrl.value = "";
        if (el.prodVideoFile) el.prodVideoFile.value = "";
        S.showToast("Product video cleared");
      });
    }

    // Per-Product Editable / Deletable Accordions
    if (el.adminProdSectionsList) {
      renderAdminProdSectionsEditor();

      el.prodCustomizeSectionsBtn?.addEventListener("click", () => {
        const base = Array.isArray(S.state.productInfoSections) && S.state.productInfoSections.length
          ? S.state.productInfoSections
          : S.DEFAULT_PRODUCT_INFO_SECTIONS || [];
        const shipTxt = S.formatPKR(S.getShippingSettings().freeThreshold);
        const descTxt = el.prodDesc.value.trim() || "Original branded fashion article curated by BM Collection.";
        adminProductSections = base.map((sec, idx) => ({
          id: sec.id || `sec-${idx + 1}`,
          title: sec.title || "",
          body: String(sec.body || "")
            .replace(/\{\{description\}\}/g, descTxt)
            .replace(/\{\{brand\}\}/g, el.prodBrand.value || "")
            .replace(/\{\{category\}\}/g, el.prodCategory.value || "")
            .replace(/\{\{id\}\}/g, el.editingProductId.value || "New Article")
            .replace(/\{\{freeShipping\}\}/g, shipTxt)
        }));
        renderAdminProdSectionsEditor();
      });

      el.prodAddSectionBtn?.addEventListener("click", () => {
        if (!Array.isArray(adminProductSections)) adminProductSections = [];
        if (adminProductSections.length >= 8) {
          S.showToast("Maximum 8 accordion tabs per product");
          return;
        }
        adminProductSections.push({
          id: `sec-${Date.now()}`,
          title: "Custom Section",
          body: ""
        });
        renderAdminProdSectionsEditor();
      });

      el.prodResetSectionsBtn?.addEventListener("click", () => {
        adminProductSections = null;
        renderAdminProdSectionsEditor();
        S.showToast("Switched back to Storewide Default Tabs");
      });

      el.adminProdSectionsList.addEventListener("input", (e) => {
        if (!Array.isArray(adminProductSections)) return;
        const tIdx = e.target.dataset.psecTitle;
        const bIdx = e.target.dataset.psecBody;
        if (tIdx !== undefined && adminProductSections[Number(tIdx)]) {
          adminProductSections[Number(tIdx)].title = e.target.value;
        }
        if (bIdx !== undefined && adminProductSections[Number(bIdx)]) {
          adminProductSections[Number(bIdx)].body = e.target.value;
        }
      });

      el.adminProdSectionsList.addEventListener("click", (e) => {
        const delBtn = e.target.closest("[data-psec-del]");
        if (!delBtn || !Array.isArray(adminProductSections)) return;
        adminProductSections.splice(Number(delBtn.dataset.psecDel), 1);
        renderAdminProdSectionsEditor();
      });
    }

    // Storewide Global Product Tabs CRUD
    if (el.prodSecForm) {
      el.prodSecForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = el.prodSecTitleInput.value.trim();
        const body = el.prodSecBodyInput.value.trim();
        if (!title || !body) return;
        const current = Array.isArray(S.state.productInfoSections) ? [...S.state.productInfoSections] : [];
        const editIdxStr = el.editingProdSecId.value;
        if (editIdxStr === "" && current.length >= 8) {
          S.showToast("Maximum 8 product detail tabs allowed");
          return;
        }
        await S.withActionLoader(
          el.prodSecForm,
          { buttonText: "Saving...", title: "Saving Product Tab...", sub: "Please wait" },
          async () => {
            if (editIdxStr !== "") {
              const idx = Number(editIdxStr);
              if (current[idx]) {
                current[idx] = { ...current[idx], title, body };
              }
              resetGlobalProdSecForm();
              await persistGlobalProdSections(current, false, `Updated "${title}" tab`);
            } else {
              current.push({ id: `sec-${Date.now()}`, title, body });
              resetGlobalProdSecForm();
              await persistGlobalProdSections(current, false, `Added "${title}" tab`);
            }
          }
        );
      });

      el.prodSecCancelBtn.addEventListener("click", resetGlobalProdSecForm);

      el.prodSecResetBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.prodSecResetBtn,
          { buttonText: "Restoring...", title: "Restoring Default Tabs...", sub: "Please wait" },
          async () => {
            resetGlobalProdSecForm();
            await persistGlobalProdSections(S.DEFAULT_PRODUCT_INFO_SECTIONS || [], true, "Default tabs restored!");
          }
        )
      );

      el.prodSecDeleteAllBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.prodSecDeleteAllBtn,
          { buttonText: "Deleting...", title: "Deleting All Tabs...", sub: "Please wait" },
          async () => {
            resetGlobalProdSecForm();
            await persistGlobalProdSections([], false, "All product tabs deleted");
          }
        )
      );

      el.adminGlobalProdSecList.addEventListener("click", async (e) => {
        const editBtn = e.target.closest("[data-edit-gsec]");
        const delBtn = e.target.closest("[data-del-gsec]");
        const current = Array.isArray(S.state.productInfoSections) ? [...S.state.productInfoSections] : [];
        if (editBtn) {
          const idx = Number(editBtn.dataset.editGsec);
          const item = current[idx];
          if (item) {
            el.editingProdSecId.value = String(idx);
            el.prodSecTitleInput.value = item.title;
            el.prodSecBodyInput.value = item.body;
            el.prodSecSubmitBtn.textContent = "Save Tab";
            el.prodSecCancelBtn.classList.remove("hidden");
            el.prodSecTitleInput.focus();
          }
          return;
        }
        if (delBtn) {
          const idx = Number(delBtn.dataset.delGsec);
          const removed = current.splice(idx, 1);
          await S.withActionLoader(
            delBtn,
            { buttonText: "...", title: "Deleting Tab...", sub: "Please wait" },
            async () => {
              resetGlobalProdSecForm();
              await persistGlobalProdSections(current, false, `Deleted "${removed[0]?.title || "tab"}"`);
            }
          );
        }
      });
    }

    if (el.heroSlideFile) {
      el.heroSlideFile.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const isVideo = file.type.startsWith("video/");
        S.showScreenLoader(`Uploading Hero ${isVideo ? "Video" : "Picture"}...`, "Please wait");
        try {
          const url = await S.uploadMediaWithFallback(
            file,
            isVideo ? "video" : "image",
            () => window.BMAPI.getAdminMediaSignature(isVideo ? "video" : "image"),
            () =>
              new Promise((resolve, reject) => {
                if (isVideo) {
                  if (file.size > 600 * 1024) {
                    el.heroSlideFile.value = "";
                    reject(new Error("Video over 600KB — configure Cloudinary or paste an MP4/YouTube URL."));
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => resolve(reader.result);
                  reader.onerror = () => reject(new Error("Could not read video file."));
                  reader.readAsDataURL(file);
                } else {
                  compressImageFile(file, 1100, resolve);
                }
              })
          );
          el.heroSlideType.value = isVideo ? "video" : "image";
          el.heroSlideUrl.value = url;
          S.showToast(
            S.isSafeCloudinaryUrl && S.isSafeCloudinaryUrl(url)
              ? `Hero ${isVideo ? "video" : "picture"} uploaded to Cloudinary CDN!`
              : `Hero ${isVideo ? "video" : "picture"} loaded`
          );
        } catch (err) {
          S.showToast(err.message || "Hero media upload failed");
        } finally {
          S.hideScreenLoader();
        }
      });
    }

    if (el.heroSlideForm) {
      el.heroSlideForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const editingId = el.editingHeroSlideId.value;
        const payload = {
          mediaType: el.heroSlideType.value === "video" ? "video" : "image",
          mediaUrl: el.heroSlideUrl.value.trim(),
          title: el.heroSlideTitle.value.trim(),
          subtitle: el.heroSlideSubtitle.value.trim(),
          linkCategory: el.heroSlideCategory.value || "All"
        };
        if (!payload.mediaUrl) {
          S.showToast("Please add a picture/video URL or upload a file.");
          return;
        }
        if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
          S.showToast("Live backend server is required to save hero slides.");
          return;
        }
        await S.withActionLoader(
          el.heroSlideForm,
          { buttonText: "Saving Slide...", title: "Saving Hero Slide...", sub: "Please wait" },
          async () => {
            try {
              if (editingId) {
                const res = await window.BMAPI.updateHeroSlide(editingId, payload);
                S.state.heroSlides = S.state.heroSlides.map((s) =>
                  s.id === editingId ? res.slide : s
                );
                S.showToast("Hero slide updated!");
              } else {
                const res = await window.BMAPI.createHeroSlide(payload);
                S.state.heroSlides.push(res.slide);
                S.showToast("Hero slide added to website!");
              }
              S.saveToStorage(S.STORAGE_KEYS.HERO_SLIDES, S.state.heroSlides);
              if (S.renderHeroCarousel) S.renderHeroCarousel();
              renderAdminHeroSlides();
              resetHeroSlideForm();
            } catch (err) {
              S.showToast(err.message || "Failed to save hero slide");
            }
          }
        );
      });

      el.heroSlideCancelBtn.addEventListener("click", resetHeroSlideForm);

      el.adminHeroSlidesList.addEventListener("click", async (e) => {
        const editBtn = e.target.closest("[data-edit-hero]");
        const delBtn = e.target.closest("[data-del-hero]");
        if (editBtn) {
          const slide = S.state.heroSlides.find((s) => s.id === editBtn.dataset.editHero);
          if (slide) {
            el.editingHeroSlideId.value = slide.id;
            el.heroSlideType.value = slide.mediaType === "video" ? "video" : "image";
            el.heroSlideCategory.value = slide.linkCategory || "All";
            el.heroSlideUrl.value = slide.mediaUrl || "";
            el.heroSlideTitle.value = slide.title || "";
            el.heroSlideSubtitle.value = slide.subtitle || "";
            el.heroSlideSubmitBtn.textContent = "Save Hero Slide";
            el.heroSlideCancelBtn.classList.remove("hidden");
            el.heroSlideUrl.focus();
          }
          return;
        }
        if (delBtn) {
          const id = delBtn.dataset.delHero;
          if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
            S.showToast("Live backend server is required.");
            return;
          }
          await S.withActionLoader(
            delBtn,
            { buttonText: "...", title: "Deleting Hero Slide...", sub: "Please wait" },
            async () => {
              try {
                await window.BMAPI.deleteHeroSlide(id);
                S.state.heroSlides = S.state.heroSlides.filter((s) => s.id !== id);
                S.saveToStorage(S.STORAGE_KEYS.HERO_SLIDES, S.state.heroSlides);
                if (S.renderHeroCarousel) S.renderHeroCarousel();
                renderAdminHeroSlides();
                resetHeroSlideForm();
                S.showToast("Hero slide deleted");
              } catch (err) {
                S.showToast(err.message || "Failed to delete hero slide");
              }
            }
          );
        }
      });

      el.heroResetSlidesBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.heroResetSlidesBtn,
          { buttonText: "Restoring...", title: "Restoring Hero Showcase...", sub: "Please wait" },
          async () => {
            try {
              if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) return;
              await window.BMAPI.resetHeroSlides();
              S.state.heroSlides = [...(S.DEFAULT_HERO_SLIDES || [])];
              S.saveToStorage(S.STORAGE_KEYS.HERO_SLIDES, S.state.heroSlides);
              if (S.renderHeroCarousel) S.renderHeroCarousel();
              renderAdminHeroSlides();
              resetHeroSlideForm();
              S.showToast("Default hero showcase restored!");
            } catch (err) {
              S.showToast(err.message || "Failed to restore defaults");
            }
          }
        )
      );
    }

    el.adminAddProductForm.addEventListener("submit", handleSaveProduct);
    el.adminCancelEditBtn.addEventListener("click", resetAdminProductForm);
    el.adminInvSearch.addEventListener("input", renderAdminInventory);

    el.resetDemoDataBtn.addEventListener("click", () =>
      S.withActionLoader(
        el.resetDemoDataBtn,
        { buttonText: "Restoring...", title: "Restoring Demo Catalog...", sub: "Please wait" },
        async () => {
          if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
            try {
              await window.BMAPI.seedDefaults(true);
              const cat = await window.BMAPI.getCatalog();
              S.state.products = cat.products || [];
              S.state.brands = cat.brands || [];
              S.state.categories = cat.categories || [];
            } catch (err) {
              S.showToast(err.message || "Seed failed");
              return;
            }
          } else {
            S.state.products = structuredClone(window.BM_DEFAULTS.products);
            S.state.brands = structuredClone(window.BM_DEFAULTS.brands);
            S.state.categories = structuredClone(window.BM_DEFAULTS.categories);
            if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              try { await window.BMFirebase.seedDefaultsIfEmpty(true); } catch {}
            }
          }

          S.saveToStorage(S.STORAGE_KEYS.PRODUCTS, S.state.products);
          S.saveToStorage(S.STORAGE_KEYS.BRANDS, S.state.brands);
          S.saveToStorage(S.STORAGE_KEYS.CATEGORIES, S.state.categories);
          S.renderBrands();
          S.renderCategories();
          S.renderCatalog();
          renderAdminDashboard();
          S.showToast("Demo catalog restored!");
        }
      )
    );

    el.adminInventoryList.addEventListener("click", async (e) => {
      const edit = e.target.closest("[data-admin-edit]");
      const del = e.target.closest("[data-admin-del]");
      if (edit) startEditProduct(edit.dataset.adminEdit);
      if (del) {
        const delId = del.dataset.adminDel;
        await S.withActionLoader(
          del,
          { buttonText: "...", title: "Deleting Product...", sub: "Please wait" },
          async () => {
            try {
              if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
                await window.BMAPI.deleteProduct(delId);
              } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
                await window.BMFirebase.deleteProduct(delId);
              }
            } catch (err) {
              S.showToast(err.message || "Failed to delete product");
              return;
            }
            S.state.products = S.state.products.filter((p) => p.id !== delId);
            S.saveToStorage(S.STORAGE_KEYS.PRODUCTS, S.state.products);
            S.renderCatalog();
            renderAdminDashboard();
            S.showToast("Product deleted");
          }
        );
      }
    });

    // Admin Orders
    let pendingCancelOrderId = null;

    function openCancelReasonModal(order) {
      if (!order || !el.cancelReasonModal) return;
      pendingCancelOrderId = order.orderId;
      if (el.cancelReasonOrderHeading) {
        el.cancelReasonOrderHeading.textContent = `${order.orderId} — ${order.customer} (${S.formatPKR(order.total)})`;
      }
      if (el.cancelReasonInput) {
        el.cancelReasonInput.value = order.cancelReason || "";
      }
      if (S.openOverlay) {
        S.openOverlay(el.cancelReasonModal, null, false);
      } else {
        el.cancelReasonModal.classList.remove("hidden");
      }
      setTimeout(() => el.cancelReasonInput && el.cancelReasonInput.focus(), 40);
    }

    function abortCancelReasonModal() {
      pendingCancelOrderId = null;
      if (S.closeAllOverlays) S.closeAllOverlays(false);
      else if (el.cancelReasonModal) el.cancelReasonModal.classList.add("hidden");
      renderAdminOrders();
    }

    async function persistOrderStatusChange(order, nextStatus, cancelReason = "") {
      if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
        await window.BMAPI.updateOrderStatus(order.orderId, nextStatus, cancelReason);
      } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
        await window.BMFirebase.updateOrderStatus(order.orderId, nextStatus, cancelReason);
      }
      order.status = nextStatus;
      order.cancelReason = nextStatus === "Cancelled" ? cancelReason : "";
      S.savePrivateToStorage(S.STORAGE_KEYS.ORDERS, S.state.orders);
      renderAdminDashboard();
    }

    if (el.cancelPresetRow) {
      el.cancelPresetRow.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-cancel-preset]");
        if (!chip || !el.cancelReasonInput) return;
        el.cancelReasonInput.value = chip.dataset.cancelPreset || "";
        el.cancelReasonInput.focus();
      });
    }
    if (el.closeCancelReasonBtn) {
      el.closeCancelReasonBtn.addEventListener("click", abortCancelReasonModal);
    }
    if (el.abortCancelReasonBtn) {
      el.abortCancelReasonBtn.addEventListener("click", abortCancelReasonModal);
    }
    if (el.cancelReasonForm) {
      el.cancelReasonForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!pendingCancelOrderId) return;
        const order = S.state.orders.find((o) => o.orderId === pendingCancelOrderId);
        if (!order) {
          abortCancelReasonModal();
          return;
        }
        const reason = el.cancelReasonInput ? el.cancelReasonInput.value.trim() : "";
        if (reason.length < 3) {
          S.showToast("Please write a clear cancellation reason for the customer.");
          return;
        }
        await S.withActionLoader(
          el.cancelReasonForm,
          { buttonText: "Cancelling...", title: "Cancelling Order...", sub: "Saving reason for customer" },
          async () => {
            try {
              await persistOrderStatusChange(order, "Cancelled", reason);
              pendingCancelOrderId = null;
              if (S.closeAllOverlays) S.closeAllOverlays(false);
              else if (el.cancelReasonModal) el.cancelReasonModal.classList.add("hidden");
              S.showToast(`Order ${order.orderId} marked Cancelled with reason`);
            } catch (err) {
              S.showToast(err.message || "Failed to cancel order");
            }
          }
        );
      });
    }

    el.adminOrderStatusFilter.addEventListener("change", renderAdminOrders);
    if (el.userOrdersSearch) el.userOrdersSearch.addEventListener("input", renderUserOrdersFiltered);
    if (el.adminRecentOrdersSearch) el.adminRecentOrdersSearch.addEventListener("input", renderAdminRecentOrders);
    if (el.adminOrdersSearch) el.adminOrdersSearch.addEventListener("input", renderAdminOrders);
    if (el.adminCustomersSearch) el.adminCustomersSearch.addEventListener("input", renderAdminCustomers);
    if (el.adminReviewsSearch) el.adminReviewsSearch.addEventListener("input", renderAdminReviews);
    el.adminOrdersList.addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-order-status]");
      if (!sel) return;
      const order = S.state.orders.find((o) => o.orderId === sel.dataset.orderStatus);
      if (!order) return;
      const nextStatus = sel.value;
      if (nextStatus === "Cancelled") {
        sel.value = order.status;
        openCancelReasonModal(order);
        return;
      }
      await S.withActionLoader(
        sel,
        { title: "Updating Order Status...", sub: "Please wait", restoreButton: false },
        async () => {
          try {
            await persistOrderStatusChange(order, nextStatus, "");
            S.showToast(`Order ${order.orderId} marked as ${nextStatus}`);
          } catch (err) {
            S.showToast(err.message || "Failed to update order status");
            renderAdminOrders();
          }
        }
      );
    });
    el.adminOrdersList.addEventListener("click", async (e) => {
      const editReasonBtn = e.target.closest("[data-edit-cancel-reason]");
      if (editReasonBtn) {
        const order = S.state.orders.find((o) => o.orderId === editReasonBtn.dataset.editCancelReason);
        if (order) openCancelReasonModal(order);
        return;
      }
      const toggleProof = e.target.closest("[data-toggle-proof]");
      if (toggleProof) {
        const box = document.getElementById(`proof-${toggleProof.dataset.toggleProof}`);
        if (box) {
          box.classList.toggle("hidden");
          toggleProof.textContent = box.classList.contains("hidden")
            ? "View Payment Screenshot"
            : "Hide Screenshot";
        }
        return;
      }
      const del = e.target.closest("[data-order-del]");
      if (!del) return;
      const orderId = del.dataset.orderDel;
      await S.withActionLoader(
        del,
        { buttonText: "...", title: "Removing Order...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              await window.BMAPI.deleteOrder(orderId);
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.deleteOrder(orderId);
            }
          } catch (err) {
            S.showToast(err.message || "Failed to delete order");
            return;
          }
          S.state.orders = S.state.orders.filter((o) => o.orderId !== orderId);
          S.savePrivateToStorage(S.STORAGE_KEYS.ORDERS, S.state.orders);
          renderAdminDashboard();
          S.showToast("Order removed");
        }
      );
    });

    if (el.adminReviewsList) {
      el.adminReviewsList.addEventListener("click", async (e) => {
        const imgBtn = e.target.closest("[data-admin-rev-img]");
        if (imgBtn && S.openPhotoLightbox) {
          S.openPhotoLightbox(imgBtn.dataset.adminRevImg, imgBtn.dataset.adminRevCap || "");
          return;
        }
        const delBtn = e.target.closest("[data-del-review]");
        if (!delBtn) return;
        const reviewId = delBtn.dataset.delReview;
        await S.withActionLoader(
          delBtn,
          { buttonText: "...", title: "Deleting Review...", sub: "Please wait" },
          async () => {
            try {
              if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
                await window.BMAPI.deleteReview(reviewId);
              }
              S.state.reviews = (S.state.reviews || []).filter((r) => r.id !== reviewId);
              renderAdminDashboard();
              S.showToast("Review deleted");
            } catch (err) {
              S.showToast(err.message || "Failed to delete review");
            }
          }
        );
      });
    }

    // Brands & Categories
    el.addBrandForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = el.newBrandName.value.trim();
      if (!name) return;
      if (S.state.brands.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
        S.showToast("Brand already exists");
        return;
      }
      const brandObj = { name, tagline: "Partner Brand", order: S.state.brands.length };
      await S.withActionLoader(
        el.addBrandForm,
        { buttonText: "Adding...", title: "Adding Brand...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              await window.BMAPI.saveBrand(brandObj);
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.saveBrand(brandObj, S.state.brands.length);
            }
          } catch (err) {
            S.showToast(err.message || "Failed to add brand");
            return;
          }
          S.state.brands.push(brandObj);
          S.saveToStorage(S.STORAGE_KEYS.BRANDS, S.state.brands);
          el.newBrandName.value = "";
          S.renderBrands();
          renderAdminDashboard();
          S.showToast(`Brand "${name}" added!`);
        }
      );
    });

    el.adminBrandsCloud.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-brand]");
      if (!btn) return;
      const name = btn.dataset.delBrand;
      await S.withActionLoader(
        btn,
        { buttonText: "...", title: "Removing Brand...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              await window.BMAPI.deleteBrand(name);
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.deleteBrand(name);
            }
          } catch (err) {
            S.showToast(err.message || "Failed to remove brand");
            return;
          }
          S.state.brands = S.state.brands.filter((b) => b.name !== name);
          S.saveToStorage(S.STORAGE_KEYS.BRANDS, S.state.brands);
          S.renderBrands();
          renderAdminDashboard();
          S.showToast("Brand removed");
        }
      );
    });

    el.addCategoryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = el.newCategoryName.value.trim();
      if (!name) return;
      if (S.state.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        S.showToast("Category already exists");
        return;
      }
      const catObj = {
        name,
        subtitle: "Curated Collection",
        image: "assets/images/stitched-emerald.jpg",
        order: S.state.categories.length
      };
      await S.withActionLoader(
        el.addCategoryForm,
        { buttonText: "Adding...", title: "Adding Category...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              await window.BMAPI.saveCategory(catObj);
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.saveCategory(catObj, S.state.categories.length);
            }
          } catch (err) {
            S.showToast(err.message || "Failed to add category");
            return;
          }
          S.state.categories.push(catObj);
          S.saveToStorage(S.STORAGE_KEYS.CATEGORIES, S.state.categories);
          el.newCategoryName.value = "";
          S.renderCategories();
          renderAdminDashboard();
          S.showToast(`Category "${name}" added!`);
        }
      );
    });

    el.adminCategoriesCloud.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-cat]");
      if (!btn) return;
      const name = btn.dataset.delCat;
      await S.withActionLoader(
        btn,
        { buttonText: "...", title: "Removing Category...", sub: "Please wait" },
        async () => {
          try {
            if (window.BMAPI && window.BMAPI.isBackendDbReady()) {
              await window.BMAPI.deleteCategory(name);
            } else if (window.BMFirebase && window.BMFirebase.isEnabled()) {
              await window.BMFirebase.deleteCategory(name);
            }
          } catch (err) {
            S.showToast(err.message || "Failed to remove category");
            return;
          }
          S.state.categories = S.state.categories.filter((c) => c.name !== name);
          S.saveToStorage(S.STORAGE_KEYS.CATEGORIES, S.state.categories);
          S.renderCategories();
          renderAdminDashboard();
          S.showToast("Category removed");
        }
      );
    });

    // Top Announcement Bar CRUD (Edit, Add, Delete, Hide, Restore)
    if (el.announcementForm) {
      el.announcementForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = el.announcementLineInput.value.trim();
        if (!text) return;
        const currentItems = Array.isArray(S.state.announcement?.items)
          ? [...S.state.announcement.items]
          : [];
        const editIdxRaw = el.editingAnnouncementIdx.value;
        const isEdit = editIdxRaw !== "";
        if (!isEdit && currentItems.length >= 6) {
          S.showToast("Maximum 6 announcement lines allowed");
          return;
        }
        await S.withActionLoader(
          el.announcementForm,
          { buttonText: "Saving...", title: "Saving Announcement...", sub: "Please wait" },
          async () => {
            if (isEdit) {
              const idx = Number(editIdxRaw);
              if (idx >= 0 && idx < currentItems.length) currentItems[idx] = text;
            } else {
              currentItems.push(text);
            }
            await persistAnnouncement(
              { enabled: true, items: currentItems },
              isEdit ? "Top announcement updated!" : "Announcement line added!"
            );
            resetAnnouncementForm();
          }
        );
      });

      el.announcementCancelEditBtn.addEventListener("click", resetAnnouncementForm);

      el.adminAnnouncementList.addEventListener("click", async (e) => {
        const editBtn = e.target.closest("[data-edit-ann]");
        const delBtn = e.target.closest("[data-del-ann]");
        const currentItems = Array.isArray(S.state.announcement?.items)
          ? [...S.state.announcement.items]
          : [];

        if (editBtn) {
          const idx = Number(editBtn.dataset.editAnn);
          if (idx >= 0 && idx < currentItems.length) {
            el.editingAnnouncementIdx.value = String(idx);
            el.announcementLineInput.value = currentItems[idx];
            el.announcementSubmitBtn.textContent = "Save Line";
            el.announcementCancelEditBtn.classList.remove("hidden");
            el.announcementLineInput.focus();
          }
          return;
        }

        if (delBtn) {
          const idx = Number(delBtn.dataset.delAnn);
          const nextItems = currentItems.filter((_, i) => i !== idx);
          await S.withActionLoader(
            delBtn,
            { buttonText: "...", title: "Deleting Announcement...", sub: "Please wait" },
            async () => {
              resetAnnouncementForm();
              await persistAnnouncement(
                { enabled: nextItems.length > 0, items: nextItems },
                nextItems.length ? "Announcement line deleted" : "Top announcement bar deleted"
              );
            }
          );
        }
      });

      el.announcementDeleteAllBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.announcementDeleteAllBtn,
          { buttonText: "Deleting...", title: "Removing Announcement Bar...", sub: "Please wait" },
          async () => {
            resetAnnouncementForm();
            await persistAnnouncement({ enabled: false, items: [] }, "Top announcement bar deleted");
          }
        )
      );

      el.announcementResetBtn.addEventListener("click", () =>
        S.withActionLoader(
          el.announcementResetBtn,
          { buttonText: "Restoring...", title: "Restoring Announcements...", sub: "Please wait" },
          async () => {
            resetAnnouncementForm();
            await persistAnnouncement(
              {
                enabled: true,
                items: [...(S.DEFAULT_ANNOUNCEMENT?.items || [])]
              },
              "Default top announcement restored!"
            );
          }
        )
      );
    }

    // Promo Codes CRUD & Delivery Settings
    if (el.promoCodeForm) {
      el.promoCodeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const code = el.promoInputCode.value.trim().toUpperCase();
        const type = el.promoInputType.value === "fixed" ? "fixed" : "percent";
        const value = Math.round(Number(el.promoInputValue.value));

        if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
          S.showToast("Promo code must be 2–20 letters/numbers (no spaces).");
          return;
        }
        if (type === "percent" && (!Number.isFinite(value) || value < 1 || value > 90)) {
          S.showToast("Percent discount must be between 1% and 90%.");
          return;
        }
        if (type === "fixed" && (!Number.isFinite(value) || value < 50 || value > 50000)) {
          S.showToast("Flat PKR discount must be between PKR 50 and PKR 50,000.");
          return;
        }

        const current = Array.isArray(S.state.promoCodes) ? [...S.state.promoCodes] : [];
        const editingOriginal = el.editingPromoCodeOriginal.value;
        if (
          (editingOriginal && code !== editingOriginal && current.some((p) => p.code === code)) ||
          (!editingOriginal && current.some((p) => p.code === code))
        ) {
          S.showToast(`Promo code "${code}" already exists.`);
          return;
        }

        await S.withActionLoader(
          el.promoCodeForm,
          { buttonText: "Saving...", title: "Saving Promo Code...", sub: "Please wait" },
          async () => {
            if (editingOriginal) {
              const updated = current.map((p) =>
                p.code === editingOriginal ? { ...p, code, type, value } : p
              );
              await persistPromos(updated, `Promo code "${code}" updated!`);
            } else {
              await persistPromos(
                [...current, { code, type, value, active: true }],
                `Promo code "${code}" created!`
              );
            }
            resetPromoForm();
          }
        );
      });

      el.promoCancelEditBtn.addEventListener("click", resetPromoForm);

      el.adminPromoList.addEventListener("click", async (e) => {
        const toggleBtn = e.target.closest("[data-toggle-promo]");
        const editBtn = e.target.closest("[data-edit-promo]");
        const delBtn = e.target.closest("[data-del-promo]");
        const current = Array.isArray(S.state.promoCodes) ? [...S.state.promoCodes] : [];

        if (toggleBtn) {
          const code = toggleBtn.dataset.togglePromo;
          const next = current.map((p) =>
            p.code === code ? { ...p, active: p.active === false } : p
          );
          const target = next.find((p) => p.code === code);
          await S.withActionLoader(
            toggleBtn,
            { buttonText: "...", title: "Updating Promo Code...", sub: "Please wait" },
            () =>
              persistPromos(
                next,
                target && target.active ? `Promo "${code}" activated` : `Promo "${code}" paused`
              )
          );
          return;
        }

        if (editBtn) {
          const code = editBtn.dataset.editPromo;
          const found = current.find((p) => p.code === code);
          if (found) {
            el.editingPromoCodeOriginal.value = found.code;
            el.promoInputCode.value = found.code;
            el.promoInputType.value = found.type === "fixed" ? "fixed" : "percent";
            el.promoInputValue.value = found.value;
            el.promoSubmitBtn.textContent = "Save Code";
            el.promoCancelEditBtn.classList.remove("hidden");
            el.promoInputCode.focus();
          }
          return;
        }

        if (delBtn) {
          const code = delBtn.dataset.delPromo;
          const next = current.filter((p) => p.code !== code);
          await S.withActionLoader(
            delBtn,
            { buttonText: "...", title: "Deleting Promo Code...", sub: "Please wait" },
            async () => {
              resetPromoForm();
              await persistPromos(next, `Promo code "${code}" deleted`);
            }
          );
        }
      });
    }

    if (el.shippingSettingsForm) {
      el.shippingSettingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const freeThreshold = Math.round(Number(el.shippingThresholdInput.value));
        const standardFee = Math.round(Number(el.shippingFeeInput.value));
        if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
          S.showToast("Live backend server is required to save delivery settings.");
          return;
        }
        await S.withActionLoader(
          el.shippingSettingsForm,
          { buttonText: "Saving...", title: "Saving Delivery Settings...", sub: "Please wait" },
          async () => {
            try {
              const res = await window.BMAPI.saveShippingSettings({ freeThreshold, standardFee });
              S.state.shippingSettings = res.shipping;
              S.saveToStorage(S.STORAGE_KEYS.SHIPPING, res.shipping);
              if (S.renderCart) S.renderCart();
              S.showToast("Delivery settings saved!");
            } catch (err) {
              S.showToast(err.message || "Failed to save delivery settings");
            }
          }
        );
      });
    }

    if (el.paymentAccountsForm) {
      el.paymentAccountsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
          jazzcashTitle: el.payJazzTitle.value.trim(),
          jazzcashNumber: S.sanitizePhone11
            ? S.sanitizePhone11(el.payJazzNumber.value)
            : el.payJazzNumber.value.trim(),
          easypaisaTitle: el.payEasyTitle.value.trim(),
          easypaisaNumber: S.sanitizePhone11
            ? S.sanitizePhone11(el.payEasyNumber.value)
            : el.payEasyNumber.value.trim(),
          bankName: el.payBankName.value.trim(),
          bankAccountTitle: el.payBankTitle.value.trim(),
          bankIban: el.payBankIban.value.trim(),
          instructions: el.payInstructions.value.trim()
        };
        if (payload.jazzcashNumber && payload.jazzcashNumber.length !== 11) {
          S.showToast("JazzCash mobile number must be exactly 11 digits.");
          return;
        }
        if (payload.easypaisaNumber && payload.easypaisaNumber.length !== 11) {
          S.showToast("Easypaisa mobile number must be exactly 11 digits.");
          return;
        }
        if (!window.BMAPI || !window.BMAPI.isBackendDbReady()) {
          S.showToast("Live backend server is required to save payment accounts.");
          return;
        }
        await S.withActionLoader(
          el.paymentAccountsForm,
          { buttonText: "Saving...", title: "Saving Payment Accounts...", sub: "Please wait" },
          async () => {
            try {
              const res = await window.BMAPI.savePaymentAccounts(payload);
              S.state.paymentAccounts = res.paymentAccounts || payload;
              S.saveToStorage(S.STORAGE_KEYS.PAYMENT_ACCOUNTS, S.state.paymentAccounts);
              S.showToast("JazzCash / Easypaisa & Bank accounts saved!");
            } catch (err) {
              S.showToast(err.message || "Failed to save payment accounts");
            }
          }
        );
      });
    }
  }

  bindDashboardEvents();

  window.BMDashboards = {
    renderUserDashboard,
    renderAdminDashboard,
    switchUserTab,
    switchAdminTab
  };
})();
