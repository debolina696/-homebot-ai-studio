import {
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config.js';
import initialProducts from '../data/products.json';

export const DIRECTOR_EMAIL = 'debolina696@gmail.com';
export const DIRECTOR_PASSWORD = '555555';

const LS_KEYS = {
  PRODUCTS: 'hb_products_v3',
  ORDERS: 'hb_orders_v3',
  CARTS: 'hb_customer_carts_v3',
  REVIEWS: 'hb_reviews_v3',
  TICKETS: 'hb_tickets_v3',
  SUB_ADMINS: 'hb_sub_admins_v3',
  USERS: 'hb_users_v3',
  SESSION: 'hb_session_v3'
};

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write warning:', err);
  }
}

// ---------------- AUTH & ROLES ----------------
export function getCurrentSession() {
  return readLS(LS_KEYS.SESSION, null);
}

export function setCurrentSession(session) {
  if (session) writeLS(LS_KEYS.SESSION, session);
  else localStorage.removeItem(LS_KEYS.SESSION);
}

export async function loginAdmin(identifier, password) {
  const cleanId = (identifier || '').trim().toLowerCase();
  if (cleanId === DIRECTOR_EMAIL.toLowerCase() && password === DIRECTOR_PASSWORD) {
    const session = {
      uid: 'director-admin',
      email: DIRECTOR_EMAIL,
      name: 'Director Admin',
      role: 'director'
    };
    setCurrentSession(session);
    return session;
  }

  const subAdmins = await fetchSubAdmins();
  const matched = subAdmins.find(
    (s) =>
      (s.username?.toLowerCase() === cleanId || s.email?.toLowerCase() === cleanId) &&
      s.password === password &&
      s.active !== false
  );
  if (matched) {
    const session = {
      uid: `sub-${matched.id}`,
      email: matched.email || matched.username,
      username: matched.username,
      name: matched.name || matched.username,
      role: 'sub_admin'
    };
    setCurrentSession(session);
    return session;
  }
  throw new Error('Invalid admin credentials.');
}

export async function loginOrRegisterCustomer({ name, email, password, isRegister }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !password) throw new Error('Email and password are required.');
  if (cleanEmail === DIRECTOR_EMAIL.toLowerCase()) {
    throw new Error('Please use the Admin Login portal for Director access.');
  }

  const users = readLS(LS_KEYS.USERS, []);
  const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (isRegister) {
    if (existing) throw new Error('An account with this email already exists.');
    const newUser = {
      uid: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: name?.trim() || cleanEmail.split('@')[0],
      email: cleanEmail,
      password,
      role: 'customer',
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    writeLS(LS_KEYS.USERS, users);
    const session = { uid: newUser.uid, name: newUser.name, email: newUser.email, role: 'customer' };
    setCurrentSession(session);
    return session;
  } else {
    if (!existing) {
      // Auto-create demo customer on first login if not registered yet, or verify password
      const newUser = {
        uid: `cust_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
        name: name?.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        password,
        role: 'customer',
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      writeLS(LS_KEYS.USERS, users);
      const session = { uid: newUser.uid, name: newUser.name, email: newUser.email, role: 'customer' };
      setCurrentSession(session);
      return session;
    }
    if (existing.password !== password) throw new Error('Incorrect password.');
    const session = { uid: existing.uid, name: existing.name, email: existing.email, role: 'customer' };
    setCurrentSession(session);
    return session;
  }
}

// ---------------- SUB-ADMINS ----------------
export async function fetchSubAdmins() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'subAdmins'));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      writeLS(LS_KEYS.SUB_ADMINS, list);
      return list;
    } catch (e) {
      console.warn('Firestore subAdmins fallback:', e);
    }
  }
  return readLS(LS_KEYS.SUB_ADMINS, []);
}

export async function createSubAdmin(subAdmin) {
  const item = {
    id: `sa_${Date.now()}`,
    username: subAdmin.username.trim(),
    email: (subAdmin.email || '').trim(),
    name: subAdmin.name.trim() || subAdmin.username.trim(),
    password: subAdmin.password,
    active: true,
    createdAt: new Date().toISOString()
  };
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'subAdmins', item.id), item);
    } catch (e) {
      console.warn('Firestore createSubAdmin fallback:', e);
    }
  }
  const list = readLS(LS_KEYS.SUB_ADMINS, []);
  list.push(item);
  writeLS(LS_KEYS.SUB_ADMINS, list);
  return item;
}

export async function deleteSubAdmin(id) {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'subAdmins', String(id)));
    } catch (e) {
      console.warn('Firestore deleteSubAdmin fallback:', e);
    }
  }
  const list = readLS(LS_KEYS.SUB_ADMINS, []).filter((s) => String(s.id) !== String(id));
  writeLS(LS_KEYS.SUB_ADMINS, list);
}

// ---------------- PRODUCTS ----------------
export async function fetchProducts() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'products'));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        writeLS(LS_KEYS.PRODUCTS, list);
        return list;
      }
    } catch (e) {
      console.warn('Firestore products fallback:', e);
    }
  }
  const local = readLS(LS_KEYS.PRODUCTS, null);
  if (local && local.length > 0) return local;
  writeLS(LS_KEYS.PRODUCTS, initialProducts);
  return initialProducts;
}

export async function saveProduct(product) {
  const list = await fetchProducts();
  const id = product.id || Date.now();
  const clean = {
    ...product,
    id,
    price: Number(product.price) || 0,
    originalPrice: Number(product.originalPrice) || Number(product.price) || 0,
    stock: Number(product.stock) || 10,
    rating: Number(product.rating) || 4.8,
    reviewsCount: Number(product.reviewsCount) || 0,
    image: product.image || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75',
    gallery: product.gallery?.length
      ? product.gallery
      : [product.image || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75'],
    dimensions: product.dimensions || { length: 4, width: 3, height: 2.5, unit: 'ft' },
    cadShape: product.cadShape || 'rect',
    cadColor: product.cadColor || '#BA7517',
    model3dType: product.model3dType || 'sofa'
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'products', String(id)), clean);
    } catch (e) {
      console.warn('Firestore saveProduct fallback:', e);
    }
  }

  const idx = list.findIndex((p) => String(p.id) === String(id));
  const updated = idx >= 0 ? list.map((p, i) => (i === idx ? clean : p)) : [clean, ...list];
  writeLS(LS_KEYS.PRODUCTS, updated);
  return clean;
}

export async function removeProduct(id) {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'products', String(id)));
    } catch (e) {
      console.warn('Firestore removeProduct fallback:', e);
    }
  }
  const list = (await fetchProducts()).filter((p) => String(p.id) !== String(id));
  writeLS(LS_KEYS.PRODUCTS, list);
}

// ---------------- CARTS (SYNCED FOR ADMIN VISIBILITY) ----------------
export async function syncCustomerCart(user, items) {
  const uid = user?.uid || 'guest';
  const subtotal = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst;
  const payload = {
    uid,
    customerName: user?.name || 'Guest Customer',
    customerEmail: user?.email || 'guest@homebot.ai',
    items: items.map((i) => ({
      id: i.id,
      title: i.title || i.name,
      price: Number(i.price || 0),
      quantity: Number(i.quantity || 1),
      image: i.image || i.image_url || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75'
    })),
    subtotal,
    gst,
    total,
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'carts', uid), payload);
    } catch (e) {
      console.warn('Firestore syncCart fallback:', e);
    }
  }

  const allCarts = readLS(LS_KEYS.CARTS, {});
  if (items.length === 0) {
    delete allCarts[uid];
  } else {
    allCarts[uid] = payload;
  }
  writeLS(LS_KEYS.CARTS, allCarts);
}

export async function fetchAllCarts() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'carts'));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((c) => c.items?.length > 0);
    } catch (e) {
      console.warn('Firestore fetchAllCarts fallback:', e);
    }
  }
  const allCarts = readLS(LS_KEYS.CARTS, {});
  return Object.values(allCarts).filter((c) => c.items?.length > 0);
}

// ---------------- ORDERS & RETURNS ----------------
export async function fetchOrders(userUid = null) {
  if (isFirebaseConfigured && db) {
    try {
      const q = userUid
        ? query(collection(db, 'orders'), where('userId', '==', userUid))
        : collection(db, 'orders');
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ docId: d.id, ...d.data() }));
      return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } catch (e) {
      console.warn('Firestore fetchOrders fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.ORDERS, []);
  const filtered = userUid ? all.filter((o) => o.userId === userUid) : all;
  return filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function createOrder(order) {
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'orders', String(order.id)), order);
    } catch (e) {
      console.warn('Firestore createOrder fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.ORDERS, []);
  all.unshift(order);
  writeLS(LS_KEYS.ORDERS, all);
  return order;
}

export async function updateOrderStatus(orderId, updates) {
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'orders', String(orderId)), updates);
    } catch (e) {
      console.warn('Firestore updateOrderStatus fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.ORDERS, []).map((o) =>
    String(o.id) === String(orderId) ? { ...o, ...updates } : o
  );
  writeLS(LS_KEYS.ORDERS, all);
}

// ---------------- REVIEWS & RATINGS ----------------
export async function fetchReviews(productId = null) {
  if (isFirebaseConfigured && db) {
    try {
      const q = productId
        ? query(collection(db, 'reviews'), where('productId', '==', String(productId)))
        : collection(db, 'reviews');
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (e) {
      console.warn('Firestore fetchReviews fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.REVIEWS, []);
  const filtered = productId ? all.filter((r) => String(r.productId) === String(productId)) : all;
  return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function addReview(review) {
  const entry = {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    productId: String(review.productId),
    productTitle: review.productTitle,
    userId: review.userId,
    userName: review.userName,
    rating: Number(review.rating),
    comment: review.comment.trim(),
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'reviews', entry.id), entry);
    } catch (e) {
      console.warn('Firestore addReview fallback:', e);
    }
  }

  const all = readLS(LS_KEYS.REVIEWS, []);
  all.unshift(entry);
  writeLS(LS_KEYS.REVIEWS, all);
  return entry;
}

// ---------------- HELP / SUPPORT TICKETS ----------------
export async function fetchTickets(userUid = null) {
  if (isFirebaseConfigured && db) {
    try {
      const q = userUid
        ? query(collection(db, 'tickets'), where('userId', '==', userUid))
        : collection(db, 'tickets');
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (e) {
      console.warn('Firestore fetchTickets fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.TICKETS, []);
  const filtered = userUid ? all.filter((t) => t.userId === userUid) : all;
  return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createTicket(ticket) {
  const entry = {
    id: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
    ...ticket,
    status: 'Open',
    adminReply: '',
    createdAt: new Date().toISOString()
  };
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'tickets', entry.id), entry);
    } catch (e) {
      console.warn('Firestore createTicket fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.TICKETS, []);
  all.unshift(entry);
  writeLS(LS_KEYS.TICKETS, all);
  return entry;
}

export async function updateTicket(ticketId, updates) {
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'tickets', String(ticketId)), updates);
    } catch (e) {
      console.warn('Firestore updateTicket fallback:', e);
    }
  }
  const all = readLS(LS_KEYS.TICKETS, []).map((t) =>
    String(t.id) === String(ticketId) ? { ...t, ...updates } : t
  );
  writeLS(LS_KEYS.TICKETS, all);
}

// ---------------- DIRECTOR ONLY: RESET DATA ----------------
export async function resetOperationalData() {
  if (isFirebaseConfigured && db) {
    const collectionsToClear = ['orders', 'carts', 'tickets'];
    for (const colName of collectionsToClear) {
      try {
        const snap = await getDocs(collection(db, colName));
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      } catch (e) {
        console.warn(`Firestore reset ${colName} fallback:`, e);
      }
    }
  }
  writeLS(LS_KEYS.ORDERS, []);
  writeLS(LS_KEYS.CARTS, {});
  writeLS(LS_KEYS.TICKETS, []);
}
