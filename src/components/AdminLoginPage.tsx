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
  Sparkles,
} from 'lucide-react';
import { CurrentUser, AppView } from '../types';
import { signInAdmin } from '../services/apiClient';
import { DEMO_ACCOUNTS, authenticateDemoAccount, saveDemoSession } from '../services/demoAccounts';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';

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

  const demoAdmin = DEMO_ACCOUNTS.find((a) => a.role === 'admin');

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

    // Check demo admin credentials first for instant QA / staging sign-in
    const matchedDemo = authenticateDemoAccount(cleanIdentifier, password);
    if (matchedDemo && matchedDemo.role === 'admin') {
      saveDemoSession(matchedDemo.user, 'admin');
      showToast(`Demo Admin session active (${matchedDemo.handle})`, 'verified_user');
      onAdminLoginSuccess(matchedDemo.user);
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
    <div className="relative min-h-full w-full bg-[#000000] text-[#FFFFFF] flex flex-col justify-between px-4 sm:px-8 py-6 antialiased overflow-hidden selection:bg-[#CCFF00] selection:text-[#000000]">
      {/* Ambient Brand Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#8941FF]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#FF6915]/18 blur-3xl" />

      {/* Top Bar */}
      <div className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#E4E4E4] hover:text-[#CCFF00] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono text-[#E4E4E4]/75">
          <KeyRound className="w-3.5 h-3.5 text-[#CCFF00]" />
          <span>RESTRICTED ADMIN PORTAL</span>
        </div>
      </div>

      {/* Centered Security Card in Blaka 7-Color Dark Theme */}
      <div className="relative z-10 w-full max-w-[440px] mx-auto my-auto py-8">
        <div className="bg-[#0E0E13] text-[#FFFFFF] rounded-3xl border border-[#525252]/60 shadow-[0_32px_90px_rgba(0,0,0,0.95)] p-6 sm:p-8 space-y-6">
          {/* Header Lockup */}
          <div className="space-y-2.5 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="md" />
              <span className="px-2 py-0.5 rounded-full bg-[#FF6915] text-white text-[10px] font-black uppercase tracking-wider">
                Admin
              </span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-white">
              Administrator Sign In
            </h1>
            <p className="text-xs text-[#E4E4E4]/65 leading-relaxed">
              High-privilege Blaka Operations console for KYC verification, user moderation, escrow disputes, and platform CMS.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FF6915]/15 border border-[#FF6915]/45 flex items-start gap-2.5 text-left">
              <ShieldAlert className="w-4 h-4 text-[#FF6915] shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-white leading-snug">{errorMsg}</p>
            </div>
          )}

          {/* Handle / Email + Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#E4E4E4]">
                Admin Handle or Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@blaka.co.za"
                  className="w-full min-h-[44px] py-2.5 pl-10 pr-3.5 rounded-xl bg-[#181820] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#E4E4E4]">
                Administrator Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full min-h-[44px] py-2.5 pl-10 pr-10 rounded-xl bg-[#181820] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#CCFF00] hover:bg-white disabled:opacity-50 text-[#000000] text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>{isLoading ? 'Verifying…' : 'Sign In to Admin Console'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Demo Admin Login */}
          {demoAdmin && (
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#CCFF00]">
                <span className="inline-flex items-center gap-1.5">
                  <BlakaMascot name="shield" color="#8941FF" eyeColor="#FFFFFF" size={16} />
                  <span>Demo Admin Access</span>
                </span>
                <span className="font-mono text-white/55">{demoAdmin.email}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  saveDemoSession(demoAdmin.user, 'admin');
                  showToast(`Signed in as ${demoAdmin.label} (${demoAdmin.handle})`, 'verified_user');
                  onAdminLoginSuccess(demoAdmin.user);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#8941FF] hover:bg-[#9D5EFF] text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#CCFF00]" />
                <span>1-Click Demo Admin Login ({demoAdmin.password})</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 text-center text-[11px] text-white/40">
        Blaka Operations · Protected Admin Portal
      </div>
    </div>
  );
}
