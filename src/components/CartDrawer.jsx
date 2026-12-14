import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, CreditCard, Truck, ShieldCheck } from 'lucide-react';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  user,
  onRequireAuth
}) {
  const [paying, setPaying] = useState(false);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
  const gstAmount = Math.round(subtotal * 0.18);
  const shippingFee = subtotal === 0 ? 0 : subtotal >= 15000 ? 0 : 499;
  const amountToPay = subtotal + gstAmount + shippingFee;

  const handleCheckout = async (method) => {
    if (cart.length === 0) return;
    if (!user || user.role !== 'customer') {
      onRequireAuth('Please sign in as a customer to complete your order.');
      return;
    }
    if (!address.trim() || !phone.trim()) {
      alert('Please enter your delivery address and phone number.');
      return;
    }

    if (method === 'razorpay' && typeof window.Razorpay === 'function') {
      setPaying(true);
      const options = {
        key: 'rzp_test_1DP5mmOlF5G5ag',
        amount: amountToPay * 100,
        currency: 'INR',
        name: 'HomeBot AI Interiors',
        description: `Order for ${cart.length} item(s) incl. 18% GST`,
        image: FALLBACK_IMG,
        prefill: {
          name: user.name || 'Customer',
          email: user.email || '',
          contact: phone
        },
        theme: { color: '#BA7517' },
        handler: async (res) => {
          setPaying(false);
          await onPlaceOrder({
            paymentId: res.razorpay_payment_id || `pay_${Date.now()}`,
            paymentMethod: 'Razorpay (UPI / Card / NetBanking)',
            subtotal,
            gstAmount,
            shippingFee,
            amountToPay,
            address: address.trim(),
            phone: phone.trim()
          });
        },
        modal: {
          ondismiss: () => setPaying(false)
        }
      };
      try {
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', () => {
          setPaying(false);
          alert('Payment failed or cancelled. You can retry or use Pay on Delivery.');
        });
        rzp.open();
      } catch {
        setPaying(false);
        await onPlaceOrder({
          paymentId: `cod_${Date.now()}`,
          paymentMethod: 'Pay on Delivery (COD)',
          subtotal,
          gstAmount,
          shippingFee,
          amountToPay,
          address: address.trim(),
          phone: phone.trim()
        });
      }
    } else {
      await onPlaceOrder({
        paymentId: `cod_${Date.now()}`,
        paymentMethod: 'Pay on Delivery (COD)',
        subtotal,
        gstAmount,
        shippingFee,
        amountToPay,
        address: address.trim(),
        phone: phone.trim()
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-[#070d17] text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#BA7517]" />
            <h2 className="font-bold text-lg">Your Shopping Cart ({cart.reduce((a, b) => a + (b.quantity || 1), 0)})</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {cart.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="font-semibold text-slate-700">Your cart is empty</p>
              <p className="text-sm mt-1">Add luxury furnishings from the storefront to get started.</p>
            </div>
          ) : (
            cart.map((item) => {
              const imgSrc = item.image || item.image_url || FALLBACK_IMG;
              const qty = Number(item.quantity || 1);
              const lineTotal = Number(item.price || 0) * qty;
              return (
                <div key={item.id} className="bg-white rounded-xl p-3 border border-slate-200 shadow-sm flex gap-3">
                  <img
                    src={imgSrc}
                    alt={item.title || item.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMG;
                    }}
                    className="w-20 h-20 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-slate-900 line-clamp-2">{item.title || item.name}</h4>
                      <button
                        onClick={() => onRemoveItem(item.id)}
                        className="text-slate-400 hover:text-red-600 p-1 transition"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.brand || 'HomeBot'} • ₹{Number(item.price).toLocaleString('en-IN')} each</p>
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                        <button
                          onClick={() => onUpdateQty(item.id, qty - 1)}
                          className="px-2 py-1 hover:bg-slate-100 text-slate-700"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 py-0.5 text-xs font-bold text-slate-900">{qty}</span>
                        <button
                          onClick={() => onUpdateQty(item.id, qty + 1)}
                          className="px-2 py-1 hover:bg-slate-100 text-slate-700"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-extrabold text-sm text-[#BA7517]">
                        ₹{lineTotal.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {cart.length > 0 && (
            <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2.5 mt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Delivery Details</h4>
              <input
                type="tel"
                placeholder="Mobile Number (+91...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
              />
              <textarea
                rows={2}
                placeholder="Full Delivery Address, City, PIN Code"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
              />
            </div>
          )}
        </div>

        {/* Totals & Amount to Pay */}
        {cart.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-white space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (18%)</span>
                <span className="font-semibold text-slate-900">₹{gstAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="font-semibold text-emerald-600">
                  {shippingFee === 0 ? 'FREE' : `₹${shippingFee.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                <span className="font-extrabold text-base text-slate-900">Amount to Pay</span>
                <span className="font-extrabold text-xl text-[#BA7517]">
                  ₹{amountToPay.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                disabled={paying}
                onClick={() => handleCheckout('razorpay')}
                className="bg-[#BA7517] hover:bg-[#965d10] text-white font-bold py-2.5 px-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                {paying ? 'Opening...' : 'Pay Online'}
              </button>
              <button
                disabled={paying}
                onClick={() => handleCheckout('cod')}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition disabled:opacity-60"
              >
                <Truck className="w-4 h-4" />
                Pay on Delivery
              </button>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Secure checkout • Free delivery on orders above ₹15,000
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
