// ==========================================================================
// BM COLLECTION — Firebase Firestore & Authentication Service Layer
// Gracefully falls back to Local Demo Mode if firebase-config.js has placeholders.
// ==========================================================================

(function () {
  const COLLECTIONS = {
    PRODUCTS: "products",
    BRANDS: "brands",
    CATEGORIES: "categories",
    ORDERS: "orders",
    USERS: "users"
  };

  let app = null;
  let db = null;
  let auth = null;
  let enabled = false;

  function isConfigured(cfg) {
    return Boolean(
      cfg &&
        cfg.apiKey &&
        !cfg.apiKey.includes("YOUR_") &&
        cfg.projectId &&
        !cfg.projectId.includes("YOUR_")
    );
  }

  function init() {
    const cfg = window.BM_FIREBASE_CONFIG;
    if (!window.firebase || !isConfigured(cfg)) {
      enabled = false;
      return false;
    }

    try {
      app = window.firebase.apps.length
        ? window.firebase.app()
        : window.firebase.initializeApp(cfg);
      db = window.firebase.firestore();
      auth = window.firebase.auth();
      enabled = true;
      console.info("[BM Collection] Connected to Firebase Project:", cfg.projectId);
      return true;
    } catch (err) {
      console.error("[BM Collection] Firebase initialization error:", err);
      enabled = false;
      return false;
    }
  }

  // Seed default products, brands, and categories if Firestore is empty
  async function seedDefaultsIfEmpty(force = false) {
    if (!enabled) return false;

    const batch = db.batch();
    let writeCount = 0;

    const prodSnap = await db.collection(COLLECTIONS.PRODUCTS).limit(1).get();
    if (force || prodSnap.empty) {
      window.BM_DEFAULTS.products.forEach((p) => {
        const ref = db.collection(COLLECTIONS.PRODUCTS).doc(p.id);
        batch.set(ref, { ...p, createdAt: Date.now() });
        writeCount++;
      });
    }

    const brandSnap = await db.collection(COLLECTIONS.BRANDS).limit(1).get();
    if (force || brandSnap.empty) {
      window.BM_DEFAULTS.brands.forEach((b, idx) => {
        const ref = db.collection(COLLECTIONS.BRANDS).doc(slugId(b.name));
        batch.set(ref, { ...b, order: idx });
        writeCount++;
      });
    }

    const catSnap = await db.collection(COLLECTIONS.CATEGORIES).limit(1).get();
    if (force || catSnap.empty) {
      window.BM_DEFAULTS.categories.forEach((c, idx) => {
        const ref = db.collection(COLLECTIONS.CATEGORIES).doc(slugId(c.name));
        batch.set(ref, { ...c, order: idx });
        writeCount++;
      });
    }

    if (writeCount > 0) {
      await batch.commit();
    }
    return writeCount > 0;
  }

  function slugId(text) {
    return String(text || "item")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  // Real-time Firestore listeners
  function subscribeAll(handlers) {
    if (!enabled) return () => {};

    const unsubs = [];

    unsubs.push(
      db
        .collection(COLLECTIONS.PRODUCTS)
        .orderBy("createdAt", "desc")
        .onSnapshot(
          (snap) => {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            handlers.onProducts?.(list);
          },
          (err) => console.warn("Products snapshot error:", err)
        )
    );

    unsubs.push(
      db
        .collection(COLLECTIONS.BRANDS)
        .orderBy("order", "asc")
        .onSnapshot(
          (snap) => {
            const list = snap.docs.map((d) => d.data());
            handlers.onBrands?.(list);
          },
          (err) => console.warn("Brands snapshot error:", err)
        )
    );

    unsubs.push(
      db
        .collection(COLLECTIONS.CATEGORIES)
        .orderBy("order", "asc")
        .onSnapshot(
          (snap) => {
            const list = snap.docs.map((d) => d.data());
            handlers.onCategories?.(list);
          },
          (err) => console.warn("Categories snapshot error:", err)
        )
    );

    unsubs.push(
      db
        .collection(COLLECTIONS.ORDERS)
        .orderBy("createdAt", "desc")
        .onSnapshot(
          (snap) => {
            const list = snap.docs.map((d) => ({ docId: d.id, ...d.data() }));
            handlers.onOrders?.(list);
          },
          (err) => console.warn("Orders snapshot error:", err)
        )
    );

    unsubs.push(
      db.collection(COLLECTIONS.USERS).onSnapshot(
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          handlers.onUsers?.(list);
        },
        (err) => console.warn("Users snapshot error:", err)
      )
    );

    return () => unsubs.forEach((fn) => fn());
  }

  // Products CRUD
  async function saveProduct(product) {
    if (!enabled) return;
    await db
      .collection(COLLECTIONS.PRODUCTS)
      .doc(product.id)
      .set({ ...product, createdAt: product.createdAt || Date.now() }, { merge: true });
  }

  async function deleteProduct(id) {
    if (!enabled) return;
    await db.collection(COLLECTIONS.PRODUCTS).doc(id).delete();
  }

  // Brands & Categories CRUD
  async function saveBrand(brand, orderIndex = 99) {
    if (!enabled) return;
    await db
      .collection(COLLECTIONS.BRANDS)
      .doc(slugId(brand.name))
      .set({ ...brand, order: orderIndex });
  }

  async function deleteBrand(name) {
    if (!enabled) return;
    await db.collection(COLLECTIONS.BRANDS).doc(slugId(name)).delete();
  }

  async function saveCategory(cat, orderIndex = 99) {
    if (!enabled) return;
    await db
      .collection(COLLECTIONS.CATEGORIES)
      .doc(slugId(cat.name))
      .set({ ...cat, order: orderIndex });
  }

  async function deleteCategory(name) {
    if (!enabled) return;
    await db.collection(COLLECTIONS.CATEGORIES).doc(slugId(name)).delete();
  }

  // Orders CRUD
  async function createOrder(order) {
    if (!enabled) return;
    await db
      .collection(COLLECTIONS.ORDERS)
      .doc(order.orderId)
      .set({ ...order, createdAt: Date.now() });
  }

  async function updateOrderStatus(orderId, status) {
    if (!enabled) return;
    await db.collection(COLLECTIONS.ORDERS).doc(orderId).update({ status });
  }

  async function deleteOrder(orderId) {
    if (!enabled) return;
    await db.collection(COLLECTIONS.ORDERS).doc(orderId).delete();
  }

  async function findOrderById(orderId) {
    if (!enabled) return null;
    const doc = await db.collection(COLLECTIONS.ORDERS).doc(orderId).get();
    return doc.exists ? doc.data() : null;
  }

  // Firebase Authentication + User Profiles
  function onAuthChange(cb) {
    if (!enabled) return () => {};
    return auth.onAuthStateChanged(async (fbUser) => {
      if (!fbUser) {
        cb(null);
        return;
      }
      const doc = await db.collection(COLLECTIONS.USERS).doc(fbUser.uid).get();
      if (doc.exists) {
        cb({ id: fbUser.uid, ...doc.data() });
      } else {
        cb({
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email.split("@")[0],
          email: fbUser.email,
          phone: "",
          city: "",
          address: ""
        });
      }
    });
  }

  async function registerUser({ name, phone, email, city, password }) {
    if (!enabled) return null;
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName: name });
    const profile = {
      id: cred.user.uid,
      name,
      phone,
      email,
      city,
      address: "",
      createdAt: Date.now()
    };
    await db.collection(COLLECTIONS.USERS).doc(cred.user.uid).set(profile);
    return profile;
  }

  async function loginUser(email, password) {
    if (!enabled) return null;
    const cred = await auth.signInWithEmailAndPassword(email, password);
    const doc = await db.collection(COLLECTIONS.USERS).doc(cred.user.uid).get();
    return doc.exists
      ? { id: cred.user.uid, ...doc.data() }
      : { id: cred.user.uid, name: cred.user.displayName || email, email };
  }

  async function logoutUser() {
    if (!enabled) return;
    await auth.signOut();
  }

  async function updateUserProfile(uid, updates) {
    if (!enabled || !uid) return;
    await db.collection(COLLECTIONS.USERS).doc(uid).set(updates, { merge: true });
  }

  init();

  window.BMFirebase = {
    isEnabled: () => enabled,
    getProjectId: () => window.BM_FIREBASE_CONFIG?.projectId || "",
    seedDefaultsIfEmpty,
    subscribeAll,
    saveProduct,
    deleteProduct,
    saveBrand,
    deleteBrand,
    saveCategory,
    deleteCategory,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    findOrderById,
    onAuthChange,
    registerUser,
    loginUser,
    logoutUser,
    updateUserProfile
  };
})();
