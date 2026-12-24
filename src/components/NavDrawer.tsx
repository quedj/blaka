import React, { useState } from 'react';
import { 
  X, 
  Menu, 
  Clock, 
  Sparkles, 
  Lock, 
  Store, 
  Recycle, 
  QrCode, 
  Bookmark, 
  Package, 
  ShieldCheck, 
  ChevronDown, 
  Moon, 
  Sun,
  ExternalLink,
  Home,
  LogIn
} from 'lucide-react';
import { AppView, UserRole } from '../types';

interface NavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onNavigateCategory?: (categoryName: string) => void;
  showToast?: (msg: string, icon?: string) => void;
  onOpenLogin?: () => void;
  onOpenSignup?: () => void;
  isAuthenticated?: boolean;
  role?: UserRole;
  onRoleChange?: (newRole: UserRole) => void;
}

export default function NavDrawer({
  isOpen,
  onClose,
  onNavigate,
  onNavigateCategory,
  showToast,
  onOpenLogin,
  onOpenSignup,
  isAuthenticated = false,
  role = 'buyer',
  onRoleChange,
}: NavDrawerProps) {
  const [selectedTheme, setSelectedTheme] = useState<'light' | 'dark'>('light');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 select-none">
      {/* Dark backdrop with smooth fade */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 animate-fadeIn"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer attached to the LEFT side of the screen */}
      <aside 
        style={{ fontFamily: "'Lato', sans-serif" }}
        className="fixed inset-y-0 left-0 w-full max-w-[340px] bg-[#000000] text-[#0A0A0A] shadow-2xl border-r border-[#8941FF]/15 flex flex-col justify-between p-5 z-50 transform transition-transform duration-300 ease-out animate-slideInLeft overflow-y-auto scrollbar-none font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header: Hamburger Toggle + Blaka Logo */}
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#8941FF]/15">
            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#16161C] hover:bg-[#CCFF00]/60 flex items-center justify-center text-[#0A0A0A] transition-colors cursor-pointer"
                title="Close Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <img
                  src="/assets/aistudio/image_5d41d7ca.png"
                  alt="BLAKA mark"
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 object-contain shrink-0 mix-blend-multiply"
                />
                <img
                  src="/assets/aistudio/image_fe01f239.png"
                  alt="BLAKA"
                  referrerPolicy="no-referrer"
                  className="h-6 w-auto object-contain shrink-0 mix-blend-multiply"
                />
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#16161C] hover:bg-[#CCFF00]/60 flex items-center justify-center text-[#8941FF] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Auth Banner for Guest users */}
          {!isAuthenticated && onOpenLogin && onOpenSignup && (
            <div className="mt-3.5 p-3 rounded-2xl bg-[#16161C] border border-[#8941FF]/15 space-y-2">
              <div className="text-left">
                <span className="text-xs font-black text-[#0A0A0A] block">Join Blaka</span>
                <span className="text-[10px] text-[#8941FF] font-medium">Sign in to bid, stream, and appraise grails</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="flex-1 py-1.5 rounded-full border border-[#8941FF]/25 hover:border-[#0A0A0A] text-xs font-bold text-[#0A0A0A] transition-colors cursor-pointer bg-white"
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenSignup();
                  }}
                  className="flex-1 py-1.5 rounded-full bg-[#0A0A0A] hover:bg-[#8941FF] text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
                >
                  Sign Up
                </button>
              </div>
            </div>
          )}

          {/* Invite a friend Pill Banner */}
          <div className="my-3.5">
            <button
              onClick={() => {
                onNavigate('refer-friends');
                onClose();
              }}
              className="w-full py-2.5 px-4 bg-[#8941FF] hover:bg-[#0A0A0A] text-white rounded-full font-black text-xs flex items-center justify-between shadow-md shadow-[#8941FF]/20 cursor-pointer transition-all active:scale-[0.98]"
            >
              <span>Invite a friend</span>
              <span className="px-2 py-0.5 rounded-full bg-[#CCFF00] text-[#0A0A0A] text-[10px] font-black uppercase">Earn</span>
            </button>
          </div>

          {/* Navigation Menu Links (Matching system clean white theme) */}
          <div className="space-y-1 py-1">
            {/* 0. Browse Marketplace (Unauthenticated & Authenticated) */}
            <button
              onClick={() => {
                onNavigate('home');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer group text-left border border-transparent hover:border-neutral-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Home className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="text-xs font-black block leading-tight text-neutral-900">
                    Browse Marketplace
                  </span>
                  <span className="text-[10px] text-neutral-500">Curated live drops, timed auctions &amp; items</span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#8941FF] text-white text-[9px] font-black uppercase tracking-wider">
                Browse
              </span>
            </button>

            {/* 0b. Welcome Landing Page */}
            <button
              onClick={() => {
                onNavigate('landing');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Home className="w-4 h-4 text-neutral-500" />
                <span className="text-xs font-bold">Welcome Landing Page</span>
              </div>
            </button>

            {/* 1. Timed Auctions (CRITICAL) */}
            <button
              onClick={() => {
                onNavigate('timed-auctions');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer group text-left border border-transparent hover:border-neutral-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Clock className="w-4 h-4 text-[#8941FF]" />
                </div>
                <div>
                  <span className="text-xs font-black block leading-tight text-neutral-900">
                    Timed Auctions
                  </span>
                  <span className="text-[10px] text-neutral-500">Scheduled drops with live clocks</span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[9px] font-black uppercase tracking-wider">
                Live
              </span>
            </button>

            {/* 2. Appraise Item (Renamed from Scanner & Web Scraper) */}
            <button
              onClick={() => {
                onNavigate('scanner');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer group text-left border border-transparent hover:border-neutral-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <span className="text-xs font-black block leading-tight text-neutral-900">
                    Appraise Item
                  </span>
                  <span className="text-[10px] text-neutral-500">ZAR valuations &amp; sold comps</span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black border border-emerald-200">
                AI Comps
              </span>
            </button>

            {/* 3. Collactables Vault */}
            <button
              onClick={() => {
                if (onNavigateCategory) onNavigateCategory('Collactables');
                onNavigate('home');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">Collactables (Grails &amp; Vault)</span>
              </div>
            </button>

            {/* 4. Creatives Studio */}
            <button
              onClick={() => {
                onNavigate('creatives-explore');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span className="text-xs font-bold">Creatives (3D &amp; Art Studio)</span>
              </div>
            </button>

            {/* 5. The Market Live */}
            <button
              onClick={() => {
                if (onNavigateCategory) onNavigateCategory('The Market');
                onNavigate('home');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Store className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold">The Market (Sneakers &amp; Apparel)</span>
              </div>
            </button>

            {/* 6. Clearout Rescue */}
            <button
              onClick={() => {
                if (onNavigateCategory) onNavigateCategory('Clearout');
                onNavigate('home');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Recycle className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold">Clearout (Deadstock &amp; Upcycling)</span>
              </div>
            </button>

            {/* 7. Saved Items & Watchlist */}
            <button
              onClick={() => {
                onNavigate('saved');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <Bookmark className="w-4 h-4 text-neutral-500" />
                <span className="text-xs font-bold">Saved Items</span>
              </div>
            </button>

            {/* 8. Escrow Orders & Payouts */}
            <button
              onClick={() => {
                onNavigate('purchases');
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-700 hover:text-black transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold">Escrow Orders &amp; Parcels</span>
              </div>
            </button>

            {/* SELLER MODE EXCLUSIVES (When active role is seller) */}
            {role === 'seller' && (
              <div className="pt-2 mt-2 border-t border-neutral-200/80 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#8941FF] px-3 block">
                  Seller Studio Tools
                </span>
                <button
                  onClick={() => {
                    onNavigate('seller-dashboard');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3">
                    <Store className="w-4 h-4 text-[#8941FF]" />
                    <span className="text-xs font-bold">Seller Studio Dashboard</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#8941FF] text-white text-[9px] font-black uppercase">
                    Pro
                  </span>
                </button>

                <button
                  onClick={() => {
                    onNavigate('seller-live');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer text-left"
                  title="Test equipment & broadcast live with HD video stream"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-red-500 ml-1" />
                    <span className="text-xs font-bold">Test &amp; Go Live (HD Stream)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[9px] font-black uppercase">
                    Host
                  </span>
                </button>

                <button
                  onClick={() => {
                    onNavigate('seller-add-item');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3">
                    <Package className="w-4 h-4 text-neutral-700" />
                    <span className="text-xs font-bold">List New Auction Lot</span>
                  </div>
                  <span className="material-symbols-outlined text-[16px] text-neutral-400">add</span>
                </button>
              </div>
            )}

            {/* ADMIN MODE EXCLUSIVES (When active role is admin) */}
            {role === 'admin' && (
              <div className="pt-2 mt-2 border-t border-neutral-200/80 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-red-600 px-3 block">
                  Trust &amp; Safety Moderation
                </span>
                <button
                  onClick={() => {
                    onNavigate('admin-dashboard');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-2xl hover:bg-neutral-100 text-neutral-800 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 text-red-600" />
                    <span className="text-xs font-bold">Admin Command Console</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[9px] font-black uppercase">
                    Root
                  </span>
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Bottom Area: Region & Theme Toggle (Social links removed per prompt) */}
        <div className="pt-4 border-t border-neutral-200 space-y-3">
          <div className="flex items-center justify-between px-3 py-2 bg-neutral-50 rounded-2xl border border-neutral-200">
            <div className="flex items-center gap-2.5">
              <span className="text-base leading-none">ðŸ‡¿ðŸ‡¦</span>
              <span className="text-xs font-bold text-neutral-900">South Africa (ZAR)</span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
          </div>

          {/* Theme Toggle Pill: Light (Default) | Dark */}
          <div className="flex bg-neutral-100 p-1 rounded-full border border-neutral-200">
            <button
              onClick={() => setSelectedTheme('light')}
              className={`flex-1 py-1.5 rounded-full text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                selectedTheme === 'light'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              onClick={() => setSelectedTheme('dark')}
              className={`flex-1 py-1.5 rounded-full text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                selectedTheme === 'dark'
                  ? 'bg-black text-white shadow-xs'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
