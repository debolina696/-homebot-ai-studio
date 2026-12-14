import React, { useState } from 'react';
import { X, Package, RotateCcw, XCircle, CheckCircle2, Clock } from 'lucide-react';

const RETURN_REASONS = [
  'Damaged or defective item received',
  'Wrong product or color delivered',
  'Quality not as expected',
  'Dimensions do not fit my room',
  'Missing parts or accessories',
  'Other'
];

export default function OrdersModal({ isOpen, onClose, orders, user, onCancelOrder, onReturnOrder, onRequireAuth }) {
  const [returnTargetId, setReturnTargetId] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnNotes, setReturnNotes] = useState('');

  if (!isOpen) return null;

  const submitReturn = async (orderId) => {
    if (!returnReason) return;
    await onReturnOrder(orderId, returnReason, returnNotes.trim());
    setReturnTargetId(null);
    setReturnNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#070d17] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-[#BA7517]" />
            <div>
              <h2 className="font-bold text-lg">My Orders & Returns</h2>
              <p className="text-xs text-slate-300">
                {user ? `Showing orders strictly for ${user.email}` : 'Sign in to view your personal orders'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50">
          {!user || user.role !== 'customer' ? (
            <div className="text-center py-14 bg-white rounded-xl border border-slate-200 p-6">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900">Customer Sign-In Required</h3>
              <p className="text-sm text-slate-500 mt-1 mb-4">
                For your privacy, order tracking is isolated per account. Sign in to view only your orders.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onRequireAuth('Sign in to view your orders.');
                }}
                className="bg-[#BA7517] text-white px-5 py-2.5 rounded-xl text-sm font-bold"
              >
                Sign In Now
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-xl border border-slate-200 p-6">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-bold text-slate-800">No orders placed yet</p>
              <p className="text-sm text-slate-500 mt-1">Your completed orders will appear here with live tracking.</p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-slate-400">ORDER #{order.id}</span>
                    <p className="text-xs text-slate-500">
                      {new Date(order.created_at).toLocaleString('en-IN')} • {order.payment_method}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                        order.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : order.status === 'return_requested' || order.status === 'returned'
                          ? 'bg-amber-100 text-amber-800'
                          : order.status === 'delivered'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {order.status.replace('_', ' ')}
                    </span>
                    <span className="font-extrabold text-base text-[#BA7517]">
                      ₹{Number(order.grand_total || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-2">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-sm">
                      <img
                        src={item.image || item.image_url || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=200&q=75'}
                        alt={item.title || item.name}
                        className="w-12 h-12 rounded-lg object-cover bg-slate-100 border border-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{item.title || item.name}</p>
                        <p className="text-xs text-slate-500">
                          Qty: {item.quantity || 1} × ₹{Number(item.price).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Return Info if requested */}
                {order.return_reason && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                    <p className="font-bold">Return Reason: {order.return_reason}</p>
                    {order.return_notes && <p className="mt-0.5">Notes: {order.return_notes}</p>}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    {order.status === 'delivered' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Clock className="w-4 h-4 text-blue-600" />
                    )}
                    <span>{order.address || 'Standard Delivery'}</span>
                  </div>

                  <div className="flex gap-2">
                    {order.status === 'processing' && (
                      <button
                        onClick={() => onCancelOrder(order.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Order
                      </button>
                    )}
                    {(order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered') && (
                      <button
                        onClick={() => setReturnTargetId(returnTargetId === order.id ? null : order.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 hover:bg-amber-100 flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Return Item
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Return Form */}
                {returnTargetId === order.id && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5 mt-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase">Request Return</h4>
                    <select
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {RETURN_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      placeholder="Explain the issue (optional)..."
                      value={returnNotes}
                      onChange={(e) => setReturnNotes(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setReturnTargetId(null)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => submitReturn(order.id)}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#BA7517] text-white"
                      >
                        Submit Return Request
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
