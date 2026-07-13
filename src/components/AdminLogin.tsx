/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Mail, Eye, EyeOff, AlertCircle, ChevronLeft } from 'lucide-react';
import { login, Session } from '../utils/db';

interface AdminLoginProps {
  onLoginSuccess: (session: Session) => void;
  onGoBack: () => void;
}

export default function AdminLogin({ onLoginSuccess, onGoBack }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Mohon isi email/username dan password.');
      return;
    }

    setLoading(true);

    // Simulate small latency for secure feel
    setTimeout(() => {
      const result = login(email.trim(), password);
      setLoading(false);

      if (result.success && result.session) {
        onLoginSuccess(result.session);
      } else {
        setError(result.message);
      }
    }, 450);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      {/* Back button */}
      <div className="absolute top-6 left-6 z-10">
        <button
          onClick={onGoBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4a4a4a] hover:text-[#1a1a1a] transition-colors"
        >
          <ChevronLeft size={16} />
          Kembali ke Lowongan Kerja
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        {/* Brand icon */}
        <div className="mx-auto w-12 h-12 rounded-xl bg-[#1a1a1a] flex items-center justify-center text-white font-black text-xl shadow-sm">
          H
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-[#1a1a1a] tracking-tight">
          Masuk Dashboard Admin
        </h2>
        <p className="mt-2 text-center text-xs text-[#9e9e9e]">
          Masukkan kredensial Anda untuk mengelola lowongan dan data pelamar.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="bg-white py-8 px-6 sm:px-10 border border-[#e5e5e5] rounded-[24px] shadow-sm">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-100 rounded-xl p-4 flex items-start gap-2.5 text-xs text-red-600">
              <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Gagal Masuk:</span> {error}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* EMAIL / USERNAME */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-[#4a4a4a] tracking-wide uppercase mb-1">
                Username atau Email *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#9e9e9e]">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  type="text"
                  placeholder="superadmin atau nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all font-medium"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-[#4a4a4a] tracking-wide uppercase mb-1">
                Password *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#9e9e9e]">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-[#fafafa] border border-[#e5e5e5] rounded-xl text-xs text-[#1a1a1a] placeholder-[#9e9e9e] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/10 focus:border-[#1a1a1a] transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9e9e9e] hover:text-[#1a1a1a]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-[#1a1a1a] hover:bg-[#333333] transition-all disabled:opacity-75 flex justify-center items-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Memverifikasi...
                  </>
                ) : (
                  'Masuk Dashboard'
                )}
              </button>
            </div>
          </form>

          {/* Seed credentials info card */}
          <div className="mt-8 pt-6 border-t border-[#e5e5e5] bg-[#fafafa] -mx-6 -mb-8 px-6 pb-8 rounded-b-[24px]">
            <span className="text-[10px] font-extrabold uppercase text-[#9e9e9e] block mb-2">
              Kredensial Penginstalan Default:
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[#4a4a4a]">
              <p className="bg-white border border-[#e5e5e5] p-2 rounded-lg">
                <span className="font-semibold block text-[#9e9e9e]">Username:</span>
                <code className="text-[#1a1a1a] font-bold select-all">superadmin</code>
              </p>
              <p className="bg-white border border-[#e5e5e5] p-2 rounded-lg">
                <span className="font-semibold block text-[#9e9e9e]">Password:</span>
                <code className="text-[#1a1a1a] font-bold select-all">superadmin</code>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
