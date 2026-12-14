import React, { useState } from 'react';
import { X, User, ShieldCheck, Lock } from 'lucide-react';
import { loginOrRegisterCustomer, loginAdmin } from '../firebase/db.js';

export default function AuthModal({ isOpen, onClose, onSuccess, message }) {
  const [mode, setMode] = useState('customer'); // 'customer' | 'admin'
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let session;
      if (mode === 'admin') {
        session = await loginAdmin(identifier, password);
      } else {
        session = await loginOrRegisterCustomer({
          name,
          email: identifier,
          password,
          isRegister
        });
      }
      onSuccess(session);
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        <div className="bg-[#070d17] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === 'admin' ? <ShieldCheck className="w-5 h-5 text-[#BA7517]" /> : <User className="w-5 h-5 text-[#BA7517]" />}
            <h2 className="font-extrabold text-base">
              {mode === 'admin' ? 'Admin & Team Portal' : isRegister ? 'Create Customer Account' : 'Customer Sign In'}
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Switcher */}
        <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode('customer'); setError(''); }}
            className={`py-3 ${mode === 'customer' ? 'text-[#BA7517] border-b-2 border-[#BA7517] bg-amber-50/40' : 'text-slate-500'}`}
          >
            Customer Account
          </button>
          <button
            type="button"
            onClick={() => { setMode('admin'); setError(''); }}
            className={`py-3 ${mode === 'admin' ? 'text-[#BA7517] border-b-2 border-[#BA7517] bg-amber-50/40' : 'text-slate-500'}`}
          >
            Admin / Sub-Admin
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {message && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-3 py-2 rounded-lg">
              {message}
            </div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-lg font-semibold">
              {error}
            </div>
          )}

          {mode === 'customer' && isRegister && (
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">
              {mode === 'admin' ? 'Admin Email or Sub-Admin Username' : 'Email Address'}
            </label>
            <input
              type={mode === 'admin' ? 'text' : 'email'}
              required
              placeholder={mode === 'admin' ? 'debolina696@gmail.com or username' : 'you@example.com'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Password</label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#BA7517]"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-[#BA7517] hover:bg-[#965d10] text-white font-bold py-2.5 rounded-xl text-sm shadow transition"
          >
            {loading ? 'Signing in...' : mode === 'admin' ? 'Sign In to Admin Panel' : isRegister ? 'Create Account' : 'Sign In'}
          </button>

          {mode === 'customer' && (
            <p className="text-center text-xs text-slate-500">
              {isRegister ? 'Already have an account?' : 'New to HomeBot AI?'}{' '}
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                className="text-[#BA7517] font-bold hover:underline"
              >
                {isRegister ? 'Sign In' : 'Create Account'}
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
