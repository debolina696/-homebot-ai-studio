import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert, Package, ShoppingCart, LifeBuoy, PlusCircle,
  Users, Download, Trash2, Edit3, CheckCircle2, Lock
} from 'lucide-react';
import {
  fetchOrders, updateOrderStatus, fetchAllCarts,
  fetchTickets, updateTicket,
  saveProduct, removeProduct,
  fetchSubAdmins, createSubAdmin, deleteSubAdmin,
  resetOperationalData
} from '../firebase/db.js';

export default function AdminPanel({ user, products, onProductsChanged, onRequireAdminAuth }) {
  const isDirector = user?.role === 'director';
  const isSubAdmin = user?.role === 'sub_admin';

  const [tab, setTab] = useState(isDirector ? 'orders' : 'tickets');
  const [orders, setOrders] = useState([]);
  const [carts, setCarts] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [subAdmins, setSubAdmins] = useState([]);

  // Order Filters
  const [filterDate, setFilterDate] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Product Form
  const [editingId, setEditingId] = useState(null);
  const [prodForm, setProdForm] = useState({
    title: '',
    room: 'living',
    brand: 'HomeBot',
    style: 'Modern Minimalist',
    price: '',
    originalPrice: '',
    stock: '12',
    image: '',
    description: ''
  });

  // Sub-admin Form
  const [saForm, setSaForm] = useState({ name: '', username: '', email: '', password: '' });
  const [replyText, setReplyText] = useState({});

  const loadAdminData = async () => {
    const tList = await fetchTickets(null);
    setTickets(tList);
    if (isDirector) {
      const [oList, cList, saList] = await Promise.all([
        fetchOrders(null),
        fetchAllCarts(),
        fetchSubAdmins()
      ]);
      setOrders(oList);
      setCarts(cList);
      setSubAdmins(saList);
    }
  };

  useEffect(() => {
    if (isDirector || isSubAdmin) {
      setTab(isDirector ? 'orders' : 'tickets');
      loadAdminData();
    }
  }, [user]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = new Date(o.created_at);
      if (filterStatus !== 'all' && o.status !== filterStatus) return false;
      if (filterDate) {
        const iso = d.toISOString().slice(0, 10);
        if (iso !== filterDate) return false;
      }
      if (filterMonth) {
        const m = String(d.getMonth() + 1).padStart(2, '0');
        if (m !== filterMonth) return false;
      }
      if (filterYear) {
        if (String(d.getFullYear()) !== filterYear) return false;
      }
      return true;
    });
  }, [orders, filterDate, filterMonth, filterYear, filterStatus]);

  if (!isDirector && !isSubAdmin) {
    return (
      <div className="max-w-xl mx-auto my-12 bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <ShieldAlert className="w-12 h-12 text-[#BA7517] mx-auto mb-3" />
        <h2 className="font-extrabold text-xl text-slate-900">Admin Access Restricted</h2>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Sign in with your Director Admin or Sub-Admin credentials to access the management console.
        </p>
        <button
          onClick={onRequireAdminAuth}
          className="bg-[#070d17] text-white font-bold px-6 py-2.5 rounded-xl text-sm"
        >
          Open Admin Login
        </button>
      </div>
    );
  }

  const exportOrdersCSV = () => {
    const headers = [
      'OrderID', 'Date', 'CustomerName', 'CustomerEmail', 'Phone',
      'Status', 'PaymentMethod', 'Subtotal', 'GST', 'Shipping', 'AmountToPay',
      'ReturnReason', 'ReturnNotes', 'Items'
    ];
    const rows = filteredOrders.map((o) => [
      o.id,
      new Date(o.created_at).toISOString(),
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      o.customerEmail || '',
      o.phone || '',
      o.status,
      `"${(o.payment_method || '').replace(/"/g, '""')}"`,
      o.subtotal || 0,
      o.gst_amount || 0,
      o.shipping_fee || 0,
      o.grand_total || 0,
      `"${(o.return_reason || '').replace(/"/g, '""')}"`,
      `"${(o.return_notes || '').replace(/"/g, '""')}"`,
      `"${(o.items || []).map((i) => `${i.title} (x${i.quantity})`).join('; ').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HomeBot_Orders_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetData = async () => {
    if (!isDirector) return;
    const ok = window.confirm(
      'DIRECTOR WARNING: Have you exported your CSV first?\n\nThis will permanently delete all Orders, Active Carts, and Support Tickets to free Firebase storage.'
    );
    if (!ok) return;
    await resetOperationalData();
    await loadAdminData();
    alert('Operational data (orders, carts, tickets) has been reset.');
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    await saveProduct({
      ...prodForm,
      id: editingId || undefined
    });
    setEditingId(null);
    setProdForm({
      title: '', room: 'living', brand: 'HomeBot', style: 'Modern Minimalist',
      price: '', originalPrice: '', stock: '12', image: '', description: ''
    });
    onProductsChanged();
  };

  const handleEditProduct = (p) => {
    setEditingId(p.id);
    setProdForm({
      title: p.title || '',
      room: p.room || 'living',
      brand: p.brand || 'HomeBot',
      style: p.style || 'Modern Minimalist',
      price: String(p.price || ''),
      originalPrice: String(p.originalPrice || ''),
      stock: String(p.stock || 10),
      image: p.image || '',
      description: p.description || ''
    });
    setTab('products');
  };

  const handleCreateSubAdmin = async (e) => {
    e.preventDefault();
    if (!isDirector) return;
    if (!saForm.username.trim() || !saForm.password.trim()) return;
    await createSubAdmin(saForm);
    setSaForm({ name: '', username: '', email: '', password: '' });
    loadAdminData();
  };

  const handleReplyTicket = async (tId) => {
    const reply = (replyText[tId] || '').trim();
    if (!reply) return;
    await updateTicket(tId, { adminReply: reply, status: 'Resolved' });
    loadAdminData();
  };

  const totalRevenue = filteredOrders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
    .reduce((s, o) => s + Number(o.grand_total || 0), 0);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="bg-[#070d17] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-[#BA7517] text-white">
              {isDirector ? 'Director Admin' : 'Sub-Admin (Restricted)'}
            </span>
            <span className="text-xs text-slate-300">{user.email || user.username}</span>
          </div>
          <h2 className="font-extrabold text-xl mt-1">HomeBot AI Command Console</h2>
        </div>

        {isDirector && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportOrdersCSV}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Export CSV ({filteredOrders.length})
            </button>
            <button
              onClick={handleResetData}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Reset Data
            </button>
          </div>
        )}
      </div>

      {/* Sub-Admin Restriction Notice */}
      {isSubAdmin && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-xs text-amber-900">
          <Lock className="w-5 h-5 text-amber-700 shrink-0" />
          <span>
            <strong>Sub-Admin Access Level:</strong> You can manage customer support tickets. Sensitive operations
            (full order records, customer carts, product catalog edits, team management, and data resets) are restricted to the Director Admin.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {isDirector && (
          <>
            <button
              onClick={() => setTab('orders')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                tab === 'orders' ? 'bg-[#070d17] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Package className="w-4 h-4" /> Orders & Returns ({orders.length})
            </button>
            <button
              onClick={() => setTab('carts')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                tab === 'carts' ? 'bg-[#070d17] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <ShoppingCart className="w-4 h-4" /> Live Carts ({carts.length})
            </button>
            <button
              onClick={() => setTab('products')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                tab === 'products' ? 'bg-[#070d17] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> Products ({products.length})
            </button>
            <button
              onClick={() => setTab('team')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                tab === 'team' ? 'bg-[#070d17] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Users className="w-4 h-4" /> Sub-Admins ({subAdmins.length})
            </button>
          </>
        )}
        <button
          onClick={() => setTab('tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
            tab === 'tickets' ? 'bg-[#070d17] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <LifeBuoy className="w-4 h-4" /> Support Tickets ({tickets.length})
        </button>
      </div>

      {/* DIRECTOR TAB: ORDERS & RETURNS */}
      {isDirector && tab === 'orders' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Exact Date</label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Month</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="">All Months</option>
                {Array.from({ length: 12 }, (_, i) => {
                  const m = String(i + 1).padStart(2, '0');
                  return <option key={m} value={m}>{m}</option>;
                })}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Year</label>
              <input
                type="text"
                placeholder="e.g. 2026"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="w-24 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="return_requested">Return Requested</option>
                <option value="returned">Returned</option>
              </select>
            </div>
            <button
              onClick={() => { setFilterDate(''); setFilterMonth(''); setFilterYear(''); setFilterStatus('all'); }}
              className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-lg"
            >
              Clear Filters
            </button>
            <div className="ml-auto text-right">
              <span className="text-[11px] text-slate-500 block">Filtered Revenue</span>
              <span className="font-extrabold text-lg text-[#BA7517]">₹{totalRevenue.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No orders match the selected filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => (
                <div key={o.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <span className="font-extrabold text-sm text-slate-900">Order #{o.id}</span>
                      <p className="text-xs text-slate-500">
                        {o.customerName} ({o.customerEmail}) • {o.phone || 'No phone'} • {new Date(o.created_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await updateOrderStatus(o.id, { status: e.target.value });
                          loadAdminData();
                        }}
                        className="px-2.5 py-1 text-xs font-bold border border-slate-200 rounded-lg bg-slate-50"
                      >
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="return_requested">Return Requested</option>
                        <option value="returned">Returned</option>
                      </select>
                      <span className="font-extrabold text-base text-[#BA7517]">
                        ₹{Number(o.grand_total || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-slate-700">Items:</p>
                      {(o.items || []).map((it, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <img src={it.image} alt="" className="w-8 h-8 rounded object-cover" />
                          <span>{it.title} × {it.quantity} (₹{Number(it.price).toLocaleString('en-IN')})</span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl space-y-1">
                      <p><strong>Subtotal:</strong> ₹{Number(o.subtotal || 0).toLocaleString('en-IN')}</p>
                      <p><strong>GST (18%):</strong> ₹{Number(o.gst_amount || 0).toLocaleString('en-IN')}</p>
                      <p><strong>Shipping:</strong> ₹{Number(o.shipping_fee || 0).toLocaleString('en-IN')}</p>
                      <p><strong>Address:</strong> {o.address || 'N/A'}</p>
                    </div>
                  </div>

                  {o.return_reason && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                      <strong>Customer Return Reason:</strong> {o.return_reason}
                      {o.return_notes && <p className="mt-0.5"><strong>Notes:</strong> {o.return_notes}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DIRECTOR TAB: LIVE CUSTOMER CARTS */}
      {isDirector && tab === 'carts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {carts.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No active customer carts right now.
            </div>
          ) : (
            carts.map((c) => (
              <div key={c.uid} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{c.customerName}</p>
                    <p className="text-xs text-slate-500">{c.customerEmail}</p>
                  </div>
                  <span className="font-extrabold text-sm text-[#BA7517]">₹{Number(c.total || 0).toLocaleString('en-IN')}</span>
                </div>
                {(c.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 text-xs">
                    <img src={item.image} alt="" className="w-10 h-10 rounded object-cover" />
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="text-slate-500">Qty: {item.quantity} • ₹{Number(item.price).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {/* DIRECTOR TAB: PRODUCT MANAGEMENT */}
      {isDirector && tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveProduct} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-base text-slate-900">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h3>
            <input
              type="text"
              required
              placeholder="Product Title"
              value={prodForm.title}
              onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={prodForm.room}
                onChange={(e) => setProdForm({ ...prodForm, room: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="living">Living</option>
                <option value="bedroom">Bedroom</option>
                <option value="dining">Dining</option>
                <option value="kitchen">Kitchen</option>
                <option value="office">Office</option>
                <option value="kids">Kids</option>
                <option value="bathroom">Bathroom</option>
                <option value="balcony">Balcony</option>
              </select>
              <input
                type="text"
                placeholder="Brand"
                value={prodForm.brand}
                onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                placeholder="Price (₹)"
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                placeholder="Original Price (₹)"
                value={prodForm.originalPrice}
                onChange={(e) => setProdForm({ ...prodForm, originalPrice: e.target.value })}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <input
              type="url"
              required
              placeholder="Image URL (https://...)"
              value={prodForm.image}
              onChange={(e) => setProdForm({ ...prodForm, image: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <textarea
              rows={3}
              placeholder="Product Description"
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-[#BA7517] text-white font-bold py-2.5 rounded-xl text-sm">
                {editingId ? 'Update Product' : 'Add Product'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setProdForm({
                      title: '', room: 'living', brand: 'HomeBot', style: 'Modern Minimalist',
                      price: '', originalPrice: '', stock: '12', image: '', description: ''
                    });
                  }}
                  className="px-3 py-2 bg-slate-100 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-2 space-y-2.5">
            {products.map((p) => (
              <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
                <img src={p.image} alt={p.title} className="w-14 h-14 rounded-lg object-cover bg-slate-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 truncate">{p.title}</h4>
                  <p className="text-xs text-slate-500">
                    {p.room} • {p.brand} • <strong className="text-[#BA7517]">₹{Number(p.price).toLocaleString('en-IN')}</strong>
                  </p>
                </div>
                <button
                  onClick={() => handleEditProduct(p)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={async () => {
                    if (window.confirm(`Delete "${p.title}"?`)) {
                      await removeProduct(p.id);
                      onProductsChanged();
                    }
                  }}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DIRECTOR TAB: SUB-ADMIN TEAM */}
      {isDirector && tab === 'team' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleCreateSubAdmin} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-base text-slate-900">Create Sub-Admin Team Member</h3>
            <p className="text-xs text-slate-500">
              Sub-admins can handle Support Tickets but cannot access orders, products, or data reset.
            </p>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={saForm.name}
              onChange={(e) => setSaForm({ ...saForm, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Custom Username (e.g. support_riya)"
              value={saForm.username}
              onChange={(e) => setSaForm({ ...saForm, username: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={saForm.email}
              onChange={(e) => setSaForm({ ...saForm, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="password"
              required
              placeholder="Assign Password"
              value={saForm.password}
              onChange={(e) => setSaForm({ ...saForm, password: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button type="submit" className="w-full bg-[#070d17] text-white font-bold py-2.5 rounded-xl text-sm">
              Invite / Create Sub-Admin
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-extrabold text-base text-slate-900">Active Sub-Admins ({subAdmins.length})</h3>
            {subAdmins.length === 0 ? (
              <p className="text-sm text-slate-500">No sub-admins created yet.</p>
            ) : (
              subAdmins.map((sa) => (
                <div key={sa.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{sa.name}</p>
                    <p className="text-xs text-slate-500">Username: <strong>{sa.username}</strong></p>
                  </div>
                  <button
                    onClick={async () => {
                      await deleteSubAdmin(sa.id);
                      loadAdminData();
                    }}
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                    title="Revoke Access"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TICKETS TAB (DIRECTOR + SUB-ADMIN) */}
      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No support tickets submitted yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-[#BA7517]">{t.id}</span>
                    <h4 className="font-bold text-sm text-slate-900">{t.subject}</h4>
                    <p className="text-xs text-slate-500">
                      From: {t.customerName} ({t.customerEmail}) • {t.category}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      t.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg">{t.message}</p>
                {t.adminReply ? (
                  <p className="text-xs text-emerald-700 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Reply sent: {t.adminReply}
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Write support reply..."
                      value={replyText[t.id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                    <button
                      onClick={() => handleReplyTicket(t.id)}
                      className="px-4 py-1.5 bg-[#BA7517] text-white text-xs font-bold rounded-lg"
                    >
                      Reply & Resolve
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
