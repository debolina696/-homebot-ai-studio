import React, { useState, useEffect } from 'react';
import { X, Star, ShoppingCart, MessageCircle, Ruler, Shield } from 'lucide-react';
import { fetchReviews, addReview } from '../firebase/db.js';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=640&q=75';

export default function ProductDetailModal({ product, onClose, onAddToCart, user, onRequireAuth }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product) return;
    fetchReviews(product.id).then(setReviews);
  }, [product]);

  if (!product) return null;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length).toFixed(1)
      : product.rating || 4.8;

  const totalReviews = (product.reviewsCount || 0) + reviews.length;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'customer') {
      onRequireAuth('Please sign in as a customer to post a review.');
      return;
    }
    if (!comment.trim()) return;
    setSubmitting(true);
    const created = await addReview({
      productId: product.id,
      productTitle: product.title,
      userId: user.uid,
      userName: user.name || user.email,
      rating,
      comment
    });
    setReviews((prev) => [created, ...prev]);
    setComment('');
    setRating(5);
    setSubmitting(false);
  };

  const shareWhatsApp = () => {
    const text = `Check out "${product.title}" on HomeBot AI for ₹${Number(product.price).toLocaleString('en-IN')}!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-7">
          {/* Left: Images */}
          <div>
            <img
              src={product.image || FALLBACK_IMG}
              alt={product.title}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_IMG;
              }}
              className="w-full h-64 sm:h-80 object-cover rounded-xl bg-slate-100 shadow"
            />
            <button
              onClick={shareWhatsApp}
              className="w-full mt-3.5 bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow transition"
            >
              <MessageCircle className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>

          {/* Right: Specs & Actions */}
          <div className="flex flex-col">
            <span className="text-xs font-bold text-[#BA7517] uppercase tracking-wider">
              {product.room} • {product.brand || 'HomeBot'}
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">{product.title}</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                {avgRating}
              </span>
              <span className="text-xs text-slate-500">({totalReviews} reviews)</span>
            </div>

            <div className="flex items-baseline gap-3 mt-4">
              <span className="text-2xl font-extrabold text-[#BA7517]">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-sm text-slate-400 line-through">
                  ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 mt-3 leading-relaxed">{product.description}</p>

            <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#BA7517]" />
                <span>
                  {product.dimensions?.length}×{product.dimensions?.width}×{product.dimensions?.height} ft
                </span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>{product.warranty || '3 Years Warranty'}</span>
              </div>
            </div>

            <button
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              className="mt-5 w-full bg-[#BA7517] hover:bg-[#965d10] text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow transition"
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>
          </div>
        </div>

        {/* Customer Reviews & Ratings */}
        <div className="border-t border-slate-200 p-5 sm:p-7 bg-slate-50">
          <h3 className="font-extrabold text-lg text-slate-900 mb-4">Customer Reviews & Ratings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleReviewSubmit} className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">Write a Review</h4>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'fill-[#BA7517] text-[#BA7517]' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-semibold text-slate-500 ml-2">{rating} / 5</span>
              </div>
              <textarea
                rows={3}
                required
                placeholder="Share your experience with quality, finish, and delivery..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
              />
              <button
                disabled={submitting}
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-lg"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded-xl border border-slate-200">
                  No customer reviews submitted yet. Be the first to review this item!
                </p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{rev.userName}</span>
                      <span className="text-xs font-bold text-[#BA7517]">
                        {'★'.repeat(rev.rating)}
                        {'☆'.repeat(5 - rev.rating)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{rev.comment}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
