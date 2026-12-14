import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import {
  ShoppingCart, Search, Package, LifeBuoy, Bot, Grid, Box,
  Store, ShieldCheck, LogOut, User, Heart, Eye, Scale, Sparkles
} from 'lucide-react';
import {
  fetchProducts, fetchOrders, createOrder, updateOrderStatus,
  syncCustomerCart, getCurrentSession, setCurrentSession
} from './firebase/db.js';
import { isFirebaseConfigured } from './firebase/config.js';
import CartDrawer from './components/CartDrawer.jsx';
import OrdersModal from './components/OrdersModal.jsx';
import ProductDetailModal from './components/ProductDetailModal.jsx';
import AuthModal from './components/AuthModal.jsx';

const Cad2DView = lazy(() => import('./components/Cad2DView.jsx'));
const Room3DView = lazy(() => import('./components/Room3DView.jsx'));
const MultilingualAiChat = lazy(() => import('./components/MultilingualAiChat.jsx'));
const ComplaintSystem = lazy(() => import('./components/ComplaintSystem.jsx'));
const AdminPanel = lazy(() => import('./components/AdminPanel.jsx'));

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75';
const ROOMS = ['all', 'living', 'bedroom', 'dining', 'kitchen', 'office', 'kids', 'bathroom', 'balcony'];

export default function App() {
  const [activeTab, setActiveTab] = useState('store'); // store | cad | 3d | ai | help | admin
  const [products, setProducts] = useState([]);
  const [user, setUser] = useState(() => getCurrentSession());
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hb_local_cart_v3') || '[]');
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState([]);
  const [compareList, setCompareList] = useState([]);
  const [orders, setOrders] = useState([]);

  // UI Filters & Modals
  const [search, setSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState('all');
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPromptMsg, setAuthPromptMsg] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadProducts = async () => {
    const list = await fetchProducts();
    setProducts(list);
  };

  const loadUserOrders = async (currentUser) => {
    if (currentUser && currentUser.role === 'customer') {
      const list = await fetchOrders(currentUser.uid);
      setOrders(list);
    } else {
      setOrders([]);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    loadUserOrders(user);
  }, [user]);

  useEffect(() => {
    localStorage.setItem('hb_local_cart_v3', JSON.stringify(cart));
    syncCustomerCart(user, cart);
  }, [cart, user]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (roomFilter !== 'all' && p.room !== roomFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (p.title || '').toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q) ||
          (p.style || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, roomFilter, search]);

  const addToCart = (product) => {
    const img = product.image || product.image_url || FALLBACK_IMG;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: (i.quantity || 1) + 1, image: img } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title || product.name,
          brand: product.brand || 'HomeBot',
          price: Number(product.price || 0),
          image: img,
          quantity: 1
        }
      ];
    });
    showToast(`Added "${product.title}" to cart`);
  };

  const updateCartQty = (id, qty) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id));
    } else {
      setCart((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
    }
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const handlePlaceOrder = async ({ paymentId, paymentMethod, subtotal, gstAmount, shippingFee, amountToPay, address, phone }) => {
    const order = {
      id: Math.floor(100000 + Math.random() * 900000),
      userId: user.uid,
      customerName: user.name,
      customerEmail: user.email,
      phone,
      address,
      payment_id: paymentId,
      payment_method: paymentMethod,
      items: cart.map((c) => ({ ...c })),
      subtotal,
      gst_amount: gstAmount,
      shipping_fee: shippingFee,
      grand_total: amountToPay,
      status: 'processing',
      created_at: new Date().toISOString()
    };
    await createOrder(order);
    setCart([]);
    setCartOpen(false);
    await loadUserOrders(user);
    setOrdersOpen(true);
    showToast(`Order #${order.id} placed successfully!`);
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    await updateOrderStatus(orderId, { status: 'cancelled' });
    await loadUserOrders(user);
    showToast(`Order #${orderId} cancelled.`);
  };

  const handleReturnOrder = async (orderId, reason, notes) => {
    await updateOrderStatus(orderId, {
      status: 'return_requested',
      return_reason: reason,
      return_notes: notes,
      return_requested_at: new Date().toISOString()
    });
    await loadUserOrders(user);
    showToast(`Return request submitted for Order #${orderId}.`);
  };

  const handleLogout = () => {
    setCurrentSession(null);
    setUser(null);
    if (activeTab === 'admin') setActiveTab('store');
    showToast('Signed out.');
  };

  const openAuth = (msg = '') => {
    setAuthPromptMsg(msg);
    setAuthModalOpen(true);
  };

  const cartCount = cart.reduce((a, b) => a + (b.quantity || 1), 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#070d17] text-white border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('store')}>
            <img src="/icons/icon-192.png" alt="HomeBot AI" className="w-9 h-9 rounded-xl shadow" />
            <div>
              <span className="font-display font-bold text-lg tracking-tight">HomeBot AI</span>
              <span className="hidden sm:block text-[10px] text-[#BA7517] font-bold uppercase tracking-widest">
                Luxury CAD & Furnishings
              </span>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="flex flex-wrap items-center gap-1 text-xs font-bold">
            {[
              { id: 'store', label: 'Storefront', icon: Store },
              { id: 'cad', label: '2D CAD', icon: Grid },
              { id: '3d', label: '3D Room', icon: Box },
              { id: 'ai', label: 'AI Chat', icon: Bot },
              { id: 'help', label: 'Help Desk', icon: LifeBuoy },
              { id: 'admin', label: 'Admin', icon: ShieldCheck }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition ${
                  activeTab === id ? 'bg-[#BA7517] text-white' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOrdersOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5"
            >
              <Package className="w-3.5 h-3.5 text-[#BA7517]" />
              <span className="hidden sm:inline">My Orders</span>
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative px-3 py-2 rounded-xl bg-[#BA7517] hover:bg-[#965d10] text-xs font-bold flex items-center gap-1.5"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="bg-white text-[#070d17] text-[10px] font-extrabold px-1.5 py-0.2 rounded-full">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 pl-1">
                <span className="hidden md:inline text-xs text-slate-300 font-semibold">{user.name}</span>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 rounded-xl bg-white/10 hover:bg-red-600/80 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuth()}
                className="px-3 py-2 rounded-xl bg-white text-[#070d17] text-xs font-extrabold flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Firebase Mode Banner if env not yet configured */}
      {!isFirebaseConfigured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-[11px] text-amber-900">
          Running in <strong>Preview / Local Storage Mode</strong> — add your Firebase keys in <code>.env</code> to sync live with Cloud Firestore.
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'store' && (
          <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
            {/* Hero */}
            <div className="bg-gradient-to-r from-[#070d17] via-[#111c33] to-[#1e293b] text-white rounded-3xl p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
              <div className="space-y-3 max-w-xl">
                <span className="inline-flex items-center gap-1.5 bg-[#BA7517]/20 text-[#f5b962] px-3 py-1 rounded-full text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> Festival Season Sale — Up to 30% Off
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                  Design Your Dream Space in 2D CAD & 3D
                </h1>
                <p className="text-sm text-slate-300">
                  Shop handcrafted Indian & modern furnishings, plan exact dimensions in our 2D CAD Studio, and walk through your room in 3D.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveTab('cad')}
                  className="bg-[#BA7517] hover:bg-[#965d10] text-white px-5 py-3 rounded-xl text-sm font-bold"
                >
                  Open 2D CAD
                </button>
                <button
                  onClick={() => setActiveTab('3d')}
                  className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-xl text-sm font-bold"
                >
                  Launch 3D Room
                </button>
              </div>
            </div>

            {/* Search & Room Filters */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search sofas, beds, dining tables, brands..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROOMS.map((room) => (
                  <button
                    key={room}
                    onClick={() => setRoomFilter(room)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                      roomFilter === room
                        ? 'bg-[#070d17] text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {room}
                  </button>
                ))}
              </div>
            </div>

            {/* Compare Bar */}
            {compareList.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-blue-900">
                  Comparing {compareList.length} item(s): {compareList.map((c) => c.title).join(' vs ')}
                </span>
                <button onClick={() => setCompareList([])} className="text-blue-700 font-bold underline">
                  Clear Compare
                </button>
              </div>
            )}

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((p) => {
                const isWish = wishlist.includes(p.id);
                const isComp = compareList.some((c) => c.id === p.id);
                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col"
                  >
                    <div className="relative h-56 bg-slate-100 overflow-hidden">
                      <img
                        src={p.image || FALLBACK_IMG}
                        alt={p.title}
                        onClick={() => setSelectedProduct(p)}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        className="w-full h-full object-cover cursor-pointer hover:scale-105 transition duration-300"
                      />
                      {p.festivalSale && (
                        <span className="absolute top-3 left-3 bg-[#BA7517] text-white text-[10px] font-extrabold px-2.5 py-1 rounded-md shadow">
                          FESTIVAL SALE
                        </span>
                      )}
                      <button
                        onClick={() =>
                          setWishlist((prev) =>
                            prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          )
                        }
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow"
                        title="Wishlist"
                      >
                        <Heart className={`w-4 h-4 ${isWish ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} />
                      </button>
                      <span className="absolute bottom-2.5 left-3 bg-black/60 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded">
                        {p.style || 'Modern'}
                      </span>
                    </div>

                    <div className="p-4 flex flex-col flex-1">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-slate-400 uppercase">{p.brand || 'HomeBot'}</span>
                        <span className="font-bold text-emerald-600">⭐ {p.rating || 4.8} ({p.reviewsCount || 0})</span>
                      </div>
                      <h3
                        onClick={() => setSelectedProduct(p)}
                        className="font-bold text-sm text-slate-900 cursor-pointer hover:text-[#BA7517] line-clamp-2"
                      >
                        {p.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>

                      <div className="mt-auto pt-3 border-t border-slate-100">
                        <div className="flex items-baseline gap-2 mb-3">
                          <span className="text-lg font-extrabold text-[#BA7517]">
                            ₹{Number(p.price).toLocaleString('en-IN')}
                          </span>
                          {p.originalPrice > p.price && (
                            <span className="text-xs text-slate-400 line-through">
                              ₹{Number(p.originalPrice).toLocaleString('en-IN')}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400 ml-auto">
                            {p.dimensions?.length || 4}×{p.dimensions?.width || 3} ft
                          </span>
                        </div>
                        <div className="grid grid-cols-[1fr_auto_auto] gap-2">
                          <button
                            onClick={() => addToCart(p)}
                            className="bg-[#BA7517] hover:bg-[#965d10] text-white font-bold py-2 px-3 rounded-xl text-xs transition"
                          >
                            + Add to Cart
                          </button>
                          <button
                            onClick={() => setSelectedProduct(p)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-xl"
                            title="Quick View & Reviews"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              setCompareList((prev) =>
                                prev.some((c) => c.id === p.id)
                                  ? prev.filter((c) => c.id !== p.id)
                                  : prev.length < 3
                                  ? [...prev, p]
                                  : prev
                              )
                            }
                            className={`p-2 rounded-xl ${isComp ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}`}
                            title="Compare"
                          >
                            <Scale className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading module...</div>}>
          {activeTab === 'cad' && <Cad2DView products={products} onAddToCart={addToCart} />}
          {activeTab === '3d' && <Room3DView products={products} />}
          {activeTab === 'ai' && <MultilingualAiChat products={products} />}
          {activeTab === 'help' && (
            <ComplaintSystem user={user} onRequireAuth={(msg) => openAuth(msg)} />
          )}
          {activeTab === 'admin' && (
            <AdminPanel
              user={user}
              products={products}
              onProductsChanged={loadProducts}
              onRequireAdminAuth={() => openAuth('Sign in with Director or Sub-Admin credentials.')}
            />
          )}
        </Suspense>
      </main>

      {/* Modals & Drawers */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onPlaceOrder={handlePlaceOrder}
        user={user}
        onRequireAuth={(msg) => openAuth(msg)}
      />

      <OrdersModal
        isOpen={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        orders={orders}
        user={user}
        onCancelOrder={handleCancelOrder}
        onReturnOrder={handleReturnOrder}
        onRequireAuth={(msg) => openAuth(msg)}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
        user={user}
        onRequireAuth={(msg) => openAuth(msg)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(session) => {
          setUser(session);
          showToast(`Welcome, ${session.name}!`);
        }}
        message={authPromptMsg}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#070d17] text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold border border-[#BA7517]">
          {toast}
        </div>
      )}
    </div>
  );
}
