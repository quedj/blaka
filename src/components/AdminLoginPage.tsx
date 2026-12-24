import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import { CurrentUser, UserRole, AppView } from '../types';
import { signInAdmin } from '../services/apiClient';

interface AdminLoginPageProps {
  onNavigate: (view: AppView) => void;
  onAdminLoginSuccess: (user: CurrentUser) => void;
  showToast: (msg: string, icon?: string) => void;
}

export default function AdminLoginPage({
  onNavigate,
  onAdminLoginSuccess,
  showToast,
}: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanIdentifier = email.trim();
    if (!cleanIdentifier) {
      setErrorMsg('Please enter your administrator @handle or email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your administrator password.');
      return;
    }

    setIsLoading(true);
    const res = await signInAdmin(cleanIdentifier, password);
    setIsLoading(false);

    if (res.success && res.user) {
      showToast(`Admin session verified (${res.user.handle})`, 'verified_user');
      onAdminLoginSuccess(res.user);
    } else {
      const msg = res.error || 'Administrator sign-in failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="min-h-full w-full bg-[#0D0F14] text-white flex flex-col justify-between px-4 sm:px-8 py-6 antialiased selection:bg-[#0A0A0A] selection:text-[#CCFF00]">
      {/* Top Bar */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
          <KeyRound className="w-3.5 h-3.5 text-[#CCFF00]" />
          <span>RESTRICTED ADMIN PORTAL</span>
        </div>
      </div>

      {/* Centered Security Card */}
      <div className="w-full max-w-[420px] mx-auto my-auto py-8">
        <div className="bg-white text-[#0D0F14] rounded-2xl border border-neutral-200 shadow-2xl p-6 sm:p-8 space-y-6">
          {/* Header Lockup */}
          <div className="space-y-2.5 text-center">
            <div className="flex items-center justify-center gap-2">
              <img
                src="/assets/aistudio/image_5d41d7ca.png"
                alt="BLAKA mark"
                referrerPolicy="no-referrer"
                className="h-8 w-8 object-contain mix-blend-multiply"
              />
              <img
                src="/assets/aistudio/image_fe01f239.png"
                alt="BLAKA"
                referrerPolicy="no-referrer"
                className="h-6 w-auto object-contain mix-blend-multiply"
              />
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">
                Admin
              </span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-[#0D0F14]">
              Administrator Sign In
            </h1>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Separate high-privilege login for Blaka Operations. Google OAuth is disabled on this portal for added security.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-left">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-red-900 leading-snug">{errorMsg}</p>
            </div>
          )}

          {/* Handle / Email + Password ONLY Form (No Google Login) */}
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-800">
                Administrator @Handle or Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="@tr16945 or admin@blaka.co.za"
                  className="w-full h-11 pl-10 pr-4 bg-[#F7F8FA] focus:bg-white border border-neutral-300 focus:border-[#0D0F14] rounded-xl text-xs font-medium text-[#0D0F14] placeholder-neutral-400 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-neutral-800">
                Administrator Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full h-11 pl-10 pr-10 bg-[#F7F8FA] focus:bg-white border border-neutral-300 focus:border-[#0D0F14] rounded-xl text-xs font-medium text-[#0D0F14] placeholder-neutral-400 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-[#8941FF] hover:bg-[#0A0A0A] text-white rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{isLoading ? 'Verifying Admin Role...' : 'Sign In to Admin Console'}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="pt-4 border-t border-neutral-100 flex items-center justify-between text-[11px]">
            <span className="text-neutral-500">Buyer or Seller?</span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#0D0F14] hover:text-[#8941FF] hover:underline cursor-pointer"
            >
              Use Standard Log In â†’
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Notice */}
      <p className="w-full max-w-5xl mx-auto text-center text-[11px] text-neutral-500 font-mono">
        Blaka Security Gate Â· Role verification enforced via Clerk Auth &amp; Neon PostgreSQL
      </p>
    </div>
  );
}
