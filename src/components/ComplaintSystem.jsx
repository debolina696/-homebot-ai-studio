import React, { useState, useEffect } from 'react';
import { LifeBuoy, Send, Lock, CheckCircle2, Clock } from 'lucide-react';
import { fetchTickets, createTicket } from '../firebase/db.js';

export default function ComplaintSystem({ user, onRequireAuth }) {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [category, setCategory] = useState('Order / Delivery Issue');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && user.role === 'customer') {
      fetchTickets(user.uid).then(setTickets);
    } else {
      setTickets([]);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'customer') {
      onRequireAuth('Please sign in as a customer to submit a support ticket.');
      return;
    }
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    const created = await createTicket({
      userId: user.uid,
      customerName: user.name,
      customerEmail: user.email,
      subject: subject.trim(),
      orderRef: orderRef.trim(),
      category,
      message: message.trim()
    });
    setTickets((prev) => [created, ...prev]);
    setSubject('');
    setOrderRef('');
    setMessage('');
    setSubmitting(false);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="bg-[#070d17] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#BA7517]/20 flex items-center justify-center">
            <LifeBuoy className="w-6 h-6 text-[#BA7517]" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold">Help & Grievance Support Desk</h2>
            <p className="text-xs text-slate-300">
              Private customer support — you can only view and track your own tickets.
            </p>
          </div>
        </div>
      </div>

      {!user || user.role !== 'customer' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
          <Lock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-lg text-slate-900">Sign In to Access Your Support Desk</h3>
          <p className="text-sm text-slate-500 mt-1 mb-5 max-w-md mx-auto">
            Tickets and complaints are strictly isolated per customer account so no one else can see your details.
          </p>
          <button
            onClick={() => onRequireAuth('Sign in to submit or track your support tickets.')}
            className="bg-[#BA7517] hover:bg-[#965d10] text-white font-bold px-6 py-2.5 rounded-xl text-sm"
          >
            Customer Sign In
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Submit Ticket */}
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="font-extrabold text-base text-slate-900">Submit a Complaint / Support Ticket</h3>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              >
                <option>Order / Delivery Issue</option>
                <option>Return & Refund Status</option>
                <option>Damaged / Defective Item</option>
                <option>Payment / Billing Query</option>
                <option>2D CAD / 3D Room Design Help</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Order ID (Optional)</label>
              <input
                type="text"
                placeholder="e.g. 482910"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Subject</label>
              <input
                type="text"
                required
                placeholder="Brief summary of your issue"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Description</label>
              <textarea
                rows={4}
                required
                placeholder="Describe what happened..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <button
              disabled={submitting}
              type="submit"
              className="w-full bg-[#BA7517] hover:bg-[#965d10] text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </form>

          {/* My Tickets Only */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="font-extrabold text-base text-slate-900">
              My Support Tickets ({tickets.length})
            </h3>
            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                You have not submitted any tickets yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {tickets.map((t) => (
                  <div key={t.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#BA7517]">{t.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                          t.status === 'Resolved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.status === 'Resolved' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {t.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{t.subject}</h4>
                    <p className="text-xs text-slate-600">{t.message}</p>
                    {t.adminReply && (
                      <div className="mt-2 p-2.5 rounded-lg bg-white border border-emerald-200 text-xs text-slate-700">
                        <strong className="text-emerald-700">Support Reply:</strong> {t.adminReply}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {t.category} • {new Date(t.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
