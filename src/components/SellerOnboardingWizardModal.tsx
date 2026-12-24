import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import { CurrentUser, StorefrontConfig, StorefrontTemplateId } from '../types';
import {
  STOREFRONT_TEMPLATES,
  normalizeStorefrontConfig,
} from '../services/storefrontTemplates';
import {
  PrimaryCategoryId,
  StreamFormatTag,
  getPrimaryCategoryById,
  validateStreamSetup,
} from '../services/streamTaxonomy';
import StreamSetupTaxonomyPicker from './StreamSetupTaxonomyPicker';
import { BlakaMascot, BlakaSingleColorLogo } from './BlakaMascots';

interface SellerOnboardingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: CurrentUser;
  isAuthenticated: boolean;
  onCompleteFullSellerSetup: (payload: {
    mode: 'new_seller' | 'convert_buyer';
    account?: {
      fullName: string;
      email: string;
      handle: string;
      phone: string;
      city: string;
    };
    storeName: string;
    storeBio: string;
    primaryCategoryId: PrimaryCategoryId;
    subTagIds: string[];
    streamFormat: StreamFormatTag;
    storefrontConfig: StorefrontConfig;
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    idNumber: string;
    returnAddress: string;
    preferredCourier: string;
    idempotencyKey: string;
  }) => Promise<void> | void;
  showToast: (msg: string, icon?: string) => void;
}

const DRAFT_STORAGE_KEY = 'blaka_seller_wizard_draft_v1';
const SA_BANKS = ['FNB', 'Capitec', 'Standard Bank', 'Nedbank', 'ABSA', 'TymeBank', 'Investec'];

export default function SellerOnboardingWizardModal({
  isOpen,
  onClose,
  currentUser,
  isAuthenticated,
  onCompleteFullSellerSetup,
  showToast,
}: SellerOnboardingWizardModalProps) {
  const mode: 'convert_buyer' | 'new_seller' = isAuthenticated ? 'convert_buyer' : 'new_seller';

  // Load persisted draft so refresh/background/back never wipes progress
  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };
  const initialDraft = useMemo(() => loadDraft(), []);

  // Step indices:
  // New seller: 1 Account -> 2 Storefront & Template -> 3 Categories & Formats -> 4 KYC & Payouts -> 5 Review & Activate
  // Existing buyer: 1 Storefront & Template -> 2 Categories & Formats -> 3 KYC & Payouts -> 4 Review & Activate
  const steps = useMemo(
    () =>
      mode === 'new_seller'
        ? [
            { num: 1, label: 'Account Details' },
            { num: 2, label: 'Storefront & Theme' },
            { num: 3, label: 'Categories & Formats' },
            { num: 4, label: 'KYC & Payouts' },
            { num: 5, label: 'Activate Studio' },
          ]
        : [
            { num: 1, label: 'Storefront & Theme' },
            { num: 2, label: 'Categories & Formats' },
            { num: 3, label: 'KYC & Payouts' },
            { num: 4, label: 'Activate Studio' },
          ],
    [mode]
  );

  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Seller Account fields
  const [fullName, setFullName] = useState<string>(
    initialDraft.fullName || (currentUser?.name && currentUser.name !== 'Guest' ? currentUser.name : '')
  );
  const [email, setEmail] = useState<string>(initialDraft.email || currentUser?.email || '');
  const [handle, setHandle] = useState<string>(
    initialDraft.handle ||
      (currentUser?.handle && currentUser.handle !== '@guest'
        ? currentUser.handle.replace(/^@/, '')
        : '')
  );
  const [phone, setPhone] = useState<string>(initialDraft.phone || currentUser?.phone || '');
  const [city, setCity] = useState<string>(
    initialDraft.city ||
      (currentUser?.location && currentUser.location !== 'South Africa (ZAR)'
        ? currentUser.location
        : 'Johannesburg, Gauteng')
  );
  const [password, setPassword] = useState<string>('');

  // Storefront Details & Template
  const [storeName, setStoreName] = useState<string>(
    initialDraft.storeName || currentUser?.sellerApplication?.storeName || ''
  );
  const [storeBio, setStoreBio] = useState<string>(
    initialDraft.storeBio || currentUser?.sellerApplication?.storeBio || ''
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<StorefrontTemplateId>(
    initialDraft.selectedTemplateId || currentUser?.storefrontConfig?.templateId || 'guza'
  );

  // Taxonomy & Formats
  const [primaryCategoryId, setPrimaryCategoryId] = useState<PrimaryCategoryId>(
    initialDraft.primaryCategoryId || 'fashion_beauty'
  );
  const [subTagIds, setSubTagIds] = useState<string[]>(initialDraft.subTagIds || ['sneakers']);
  const [streamFormat, setStreamFormat] = useState<StreamFormatTag>(
    initialDraft.streamFormat || 'AUCTION'
  );

  // KYC & Payouts
  const [idNumber, setIdNumber] = useState<string>(initialDraft.idNumber || '');
  const [bankName, setBankName] = useState<string>(initialDraft.bankName || 'FNB');
  const [accountHolder, setAccountHolder] = useState<string>(
    initialDraft.accountHolder || fullName || currentUser?.name || ''
  );
  const [accountNumber, setAccountNumber] = useState<string>(initialDraft.accountNumber || '');
  const [returnAddress, setReturnAddress] = useState<string>(
    initialDraft.returnAddress || currentUser?.sellerApplication?.returnStreet || ''
  );
  const [preferredCourier, setPreferredCourier] = useState<string>(
    initialDraft.preferredCourier || 'PUDO Smart Locker'
  );
  const [acceptedSellerTerms, setAcceptedSellerTerms] = useState<boolean>(false);

  // Persist non-sensitive draft fields to localStorage automatically
  useEffect(() => {
    if (!isOpen) return;
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          fullName,
          email,
          handle,
          phone,
          city,
          storeName,
          storeBio,
          selectedTemplateId,
          primaryCategoryId,
          subTagIds,
          streamFormat,
          bankName,
          accountHolder,
          returnAddress,
          preferredCourier,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    isOpen,
    fullName,
    email,
    handle,
    phone,
    city,
    storeName,
    storeBio,
    selectedTemplateId,
    primaryCategoryId,
    subTagIds,
    streamFormat,
    bankName,
    accountHolder,
    returnAddress,
    preferredCourier,
  ]);

  if (!isOpen) return null;

  const logicalStepKey =
    mode === 'new_seller'
      ? (['account', 'storefront', 'taxonomy', 'kyc', 'review'] as const)[step - 1]
      : (['storefront', 'taxonomy', 'kyc', 'review'] as const)[step - 1];

  const handleNext = () => {
    if (logicalStepKey === 'account') {
      if (!fullName.trim() || !email.trim() || !handle.trim() || !phone.trim() || password.length < 8) {
        showToast(
          'Enter your full name, valid email, @handle, SA phone number, and an 8+ character password.',
          'info'
        );
        return;
      }
      if (!accountHolder.trim()) setAccountHolder(fullName.trim());
    }
    if (logicalStepKey === 'storefront') {
      if (!storeName.trim()) {
        showToast('Enter your Storefront Name before continuing.', 'store');
        return;
      }
    }
    if (logicalStepKey === 'taxonomy') {
      const check = validateStreamSetup({
        primaryCategoryId,
        subTagIds,
        format: streamFormat,
      });
      if (!check.valid) {
        showToast(check.errors[0], 'error');
        return;
      }
    }
    if (logicalStepKey === 'kyc') {
      if (!idNumber.trim() || !accountHolder.trim() || !accountNumber.trim() || !returnAddress.trim()) {
        showToast('Complete your SA ID/Passport, payout bank details, and return address.', 'verified_user');
        return;
      }
    }
    setStep((s) => Math.min(steps.length, s + 1));
  };

  const handleActivate = async () => {
    if (isSubmitting) return;
    if (!acceptedSellerTerms) {
      showToast('Please accept the Blaka ZAR Escrow & Seller Standards agreement.', 'info');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedTemplate =
        STOREFRONT_TEMPLATES.find((t) => t.id === selectedTemplateId) || STOREFRONT_TEMPLATES[0];
      const storefrontConfig = normalizeStorefrontConfig(
        {
          templateId: selectedTemplate.id,
          storeName: storeName.trim(),
          bio: storeBio.trim() || `Official ${storeName.trim()} storefront on Blaka.`,
          primaryColor: selectedTemplate.defaultColors.primaryColor,
          accentColor: selectedTemplate.defaultColors.accentColor,
          backgroundColor: selectedTemplate.defaultColors.backgroundColor,
          textColor: selectedTemplate.defaultColors.textColor,
          fontStyle: selectedTemplate.defaultFontStyle,
        },
        {
          storeName: storeName.trim(),
          bio: storeBio.trim(),
        }
      );

      const idempotencyKey = `seller-activate-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      await onCompleteFullSellerSetup({
        mode,
        account:
          mode === 'new_seller'
            ? {
                fullName: fullName.trim(),
                email: email.trim(),
                handle: `@${handle.trim().replace(/^@+/, '').toLowerCase()}`,
                phone: phone.trim(),
                city: city.trim(),
              }
            : undefined,
        storeName: storeName.trim(),
        storeBio: storeBio.trim(),
        primaryCategoryId,
        subTagIds,
        streamFormat,
        storefrontConfig,
        bankName,
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        idNumber: idNumber.trim(),
        returnAddress: returnAddress.trim(),
        preferredCourier,
        idempotencyKey,
      });

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {}
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/88 backdrop-blur-md flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
    >
      {/* Expanded spacious modal window (max-w-5xl, zero squashed cards!) */}
      <div
        className="w-full max-w-5xl max-h-[92dvh] rounded-3xl bg-[#0D0D12] border border-[#525252]/65 shadow-[0_32px_95px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-white/10 bg-[#08080B] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BlakaSingleColorLogo color="#CCFF00" eyeColor="#000000" size="sm" />
            <div className="h-5 w-px bg-white/15 hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-white truncate">
                  {mode === 'convert_buyer'
                    ? 'Convert Your Buyer Account to a Seller'
                    : 'Register as a Blaka Seller'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[#8941FF]/25 border border-[#8941FF]/50 text-[#CCFF00] text-[10px] font-black uppercase">
                  {mode === 'convert_buyer' ? `${currentUser?.handle || 'Buyer'} → Seller` : 'New Seller Account'}
                </span>
              </div>
              <p className="text-[11px] text-white/55 hidden sm:block">
                Draft auto-saved · Complete all steps for immediate full access to Seller Studio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close Seller Registration"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spacious Step Progress Bar */}
        <div className="px-6 py-3 bg-[#111117] border-b border-white/[0.07] overflow-x-auto shrink-0">
          <div className="flex items-center gap-2 sm:gap-4 min-w-max">
            {steps.map((s, idx) => {
              const isDone = s.num < step;
              const isCurrent = s.num === step;
              return (
                <React.Fragment key={s.num}>
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num <= step) setStep(s.num);
                    }}
                    className={`inline-flex items-center gap-2 text-xs font-bold transition-colors ${
                      s.num <= step ? 'cursor-pointer' : 'cursor-default opacity-45'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                        isDone
                          ? 'bg-[#CCFF00] text-[#000000]'
                          : isCurrent
                            ? 'bg-[#8941FF] text-white ring-2 ring-[#8941FF]/40'
                            : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
                    </span>
                    <span className={isCurrent ? 'text-[#CCFF00] font-black' : 'text-white/75'}>
                      {s.label}
                    </span>
                  </button>
                  {idx < steps.length - 1 && <div className="w-6 sm:w-10 h-px bg-white/15" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Main Scrollable Step Content */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* STEP: NEW SELLER ACCOUNT DETAILS */}
          {logicalStepKey === 'account' && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#8941FF]/15 border border-[#8941FF]/40">
                <UserPlus className="w-5 h-5 text-[#CCFF00] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <h3 className="text-sm font-black text-white">Create Your Blaka Seller Account</h3>
                  <p className="text-xs text-[#E4E4E4]/75">
                    New to Blaka? Enter your full account details below — we&apos;ll create your verified profile and connect it straight to your Seller Studio.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Naledi Dlamini"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@brand.co.za"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Creator / Seller Handle *</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#CCFF00]">
                      @
                    </span>
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                      placeholder="naledi_archive"
                      className="w-full min-h-[44px] py-2.5 pl-8 pr-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">South African Mobile Number *</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+27 82 555 0142"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">City &amp; Province *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Cape Town, Western Cape"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Account Password (8+ chars) *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP: STOREFRONT DETAILS & SPACIOUS TEMPLATE PICKER */}
          {logicalStepKey === 'storefront' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Storefront Name *</label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Jozi Archive Kicks or Thandi Academy"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Short Store Bio</label>
                  <input
                    type="text"
                    value={storeBio}
                    onChange={(e) => setStoreBio(e.target.value)}
                    placeholder="What you drop, auction, or teach live on Blaka..."
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#CCFF00]">
                    Choose Your Standalone Storefront Template (9 Editorial Layouts)
                  </h3>
                  <span className="text-[11px] text-white/55">Customizable anytime in Seller Studio</span>
                </div>

                {/* Spacious 3-Column Grid (never squashed!) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {STOREFRONT_TEMPLATES.map((tpl) => {
                    const active = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplateId(tpl.id)}
                        className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col gap-3 ${
                          active
                            ? 'bg-[#1A1628] border-[#CCFF00] ring-2 ring-[#CCFF00]/40'
                            : 'bg-[#121218] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="relative h-24 rounded-xl overflow-hidden bg-[#000000] border border-white/10">
                          <img
                            src={tpl.previewImage}
                            alt={tpl.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-1 rounded-full bg-black/75 backdrop-blur-sm">
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: tpl.defaultColors.primaryColor }}
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: tpl.defaultColors.accentColor }}
                            />
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: tpl.defaultColors.backgroundColor }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black text-white">{tpl.name}</span>
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                active
                                  ? 'bg-[#CCFF00] text-[#000000]'
                                  : 'bg-white/10 text-white/70'
                              }`}
                            >
                              {active ? 'Selected' : 'Select'}
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-[#8941FF]">{tpl.vibe}</p>
                          <p className="text-xs text-[#E4E4E4]/65 leading-snug line-clamp-2">
                            {tpl.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP: CATEGORIES & STREAM FORMATS (Enforces Canonical Taxonomy) */}
          {logicalStepKey === 'taxonomy' && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#14141B] border border-white/10">
                <BlakaMascot name="spark" color="#CCFF00" eyeColor="#000000" size={28} />
                <div>
                  <h3 className="text-sm font-black text-white">Default Stream Category &amp; Format</h3>
                  <p className="text-xs text-[#E4E4E4]/70">
                    Pick your primary selling or teaching category, up to 2 sub-tags, and default format (`DROP`, `AUCTION`, `LIVE`, or `CLASS`).
                  </p>
                </div>
              </div>

              <StreamSetupTaxonomyPicker
                primaryCategoryId={primaryCategoryId}
                subTagIds={subTagIds}
                format={streamFormat}
                onChange={(next) => {
                  setPrimaryCategoryId(next.primaryCategoryId);
                  setSubTagIds(next.subTagIds);
                  setStreamFormat(next.format);
                }}
              />
            </div>
          )}

          {/* STEP: SA KYC, PAYOUT BANK & COURIER */}
          {logicalStepKey === 'kyc' && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FF6915]/12 border border-[#FF6915]/35">
                <Building2 className="w-5 h-5 text-[#FF6915] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-black text-white">South African KYC &amp; ZAR Bank Payouts</h3>
                  <p className="text-xs text-[#E4E4E4]/75">
                    Used strictly to verify identity and settle your escrow payouts directly to your SA bank account.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">SA ID / Passport Number *</label>
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder="13-digit SA ID or Passport"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">South African Bank *</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  >
                    {SA_BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Bank Account Holder *</label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="Full legal name or PTY LTD"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#E4E4E4]">Bank Account Number *</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="e.g. 62819402819"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm font-mono text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-[#E4E4E4]">Dispatch &amp; Return Address *</label>
                  <input
                    type="text"
                    value={returnAddress}
                    onChange={(e) => setReturnAddress(e.target.value)}
                    placeholder="Street address, Suburb, City, Postal Code"
                    className="w-full min-h-[44px] py-2.5 px-3.5 rounded-xl bg-[#16161D] border border-white/15 focus:border-[#CCFF00] text-sm text-white outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-[#E4E4E4]">Preferred SA Courier</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['PUDO Smart Locker', 'The Courier Guy'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setPreferredCourier(c)}
                        className={`min-h-[44px] py-2.5 rounded-xl border text-xs font-black cursor-pointer transition-all ${
                          preferredCourier === c
                            ? 'bg-[#CCFF00] text-[#000000] border-[#CCFF00]'
                            : 'bg-[#16161D] text-white/80 border-white/15 hover:border-white/30'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP: FINAL REVIEW & FULL SELLER ACCESS ACTIVATION */}
          {logicalStepKey === 'review' && (
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="rounded-2xl bg-[#14141B] border border-[#CCFF00]/40 p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#CCFF00] shrink-0" />
                  <div>
                    <h3 className="text-base font-black text-white">Ready to Activate Your Seller Studio</h3>
                    <p className="text-xs text-[#E4E4E4]/70">
                      Review your details below — activating grants immediate access to Seller Studio, Inventory, Storefront Builder, and Live Broadcasts.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10">
                  <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                    <p className="text-white/50 text-[10px] font-black uppercase">Seller Account</p>
                    <p className="font-black text-white mt-0.5">
                      {mode === 'new_seller' ? fullName : currentUser?.name} (
                      {mode === 'new_seller' ? `@${handle}` : currentUser?.handle})
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                    <p className="text-white/50 text-[10px] font-black uppercase">Storefront &amp; Template</p>
                    <p className="font-black text-[#CCFF00] mt-0.5">
                      {storeName} · {selectedTemplateId.toUpperCase()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                    <p className="text-white/50 text-[10px] font-black uppercase">Primary Category &amp; Format</p>
                    <p className="font-black text-white mt-0.5">
                      {getPrimaryCategoryById(primaryCategoryId)?.label} · {streamFormat}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-black/50 border border-white/10">
                    <p className="text-white/50 text-[10px] font-black uppercase">Payout Bank &amp; Courier</p>
                    <p className="font-black text-white mt-0.5">
                      {bankName} (•••• {accountNumber.slice(-4) || '0000'}) · {preferredCourier}
                    </p>
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#16161D] border border-white/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedSellerTerms}
                  onChange={(e) => setAcceptedSellerTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#CCFF00] cursor-pointer"
                />
                <span className="text-xs text-[#E4E4E4]/85 leading-relaxed">
                  I agree to Blaka&apos;s ZAR Escrow payout terms, authentic-item guarantee, 48-hour dispatch window via PUDO / The Courier Guy, and community stream guidelines.
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#08080B] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : onClose())}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{step > 1 ? 'Previous Step' : 'Close'}</span>
          </button>

          {step < steps.length ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-[#CCFF00] hover:bg-white text-[#000000] text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Continue to Step {step + 1}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleActivate}
              className="px-7 py-3 rounded-xl bg-[#CCFF00] hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed text-[#000000] text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? 'Activating Seller Studio…'
                  : mode === 'convert_buyer'
                    ? 'Convert to Seller & Open Studio'
                    : 'Create Seller Account & Open Studio'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
