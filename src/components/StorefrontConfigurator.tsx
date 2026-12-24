import React, { useState, useRef } from 'react';
import {
  StorefrontConfig,
  StorefrontSectionsConfig,
  StorefrontTemplateId,
} from '../types';
import {
  STOREFRONT_TEMPLATES,
  STOREFRONT_COLLECTION_OPTIONS,
  getStorefrontTemplate,
} from '../services/storefrontTemplates';
import { uploadDataUrlToR2 } from '../services/r2Storage';
import {
  Check,
  Upload,
  Palette,
  LayoutTemplate,
  Sparkles,
  ExternalLink,
  RotateCcw,
  Image as ImageIcon,
  Layers,
  Globe,
  Flame,
  Sun,
  Percent,
  Trash2,
} from 'lucide-react';

interface StorefrontConfiguratorProps {
  value: StorefrontConfig;
  onChange: (next: StorefrontConfig) => void;
  onSave?: () => void | Promise<void>;
  onPreview?: () => void;
  isSaving?: boolean;
  compact?: boolean;
  showToast?: (msg: string, icon?: string) => void;
}

function compressImageFileToDataUrl(
  file: File,
  maxWidth: number,
  maxHeight: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function StorefrontConfigurator({
  value,
  onChange,
  onSave,
  onPreview,
  isSaving = false,
  compact = false,
  showToast,
}: StorefrontConfiguratorProps) {
  const [activeEditorTab, setActiveEditorTab] = useState<
    'templates' | 'brand' | 'design' | 'sections'
  >('templates');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const secondaryInputRef = useRef<HTMLInputElement>(null);

  const selectedTemplate = getStorefrontTemplate(value.templateId);

  const handleSelectTemplate = (tplId: StorefrontTemplateId) => {
    const tpl = getStorefrontTemplate(tplId);
    onChange({
      ...value,
      templateId: tpl.id,
      primaryColor: tpl.defaultColors.primaryColor,
      accentColor: tpl.defaultColors.accentColor,
      backgroundColor: tpl.defaultColors.backgroundColor,
      textColor: tpl.defaultColors.textColor,
      fontStyle: tpl.defaultFontStyle,
      heroHeadline:
        !value.heroHeadline ||
        STOREFRONT_TEMPLATES.some((t) => t.defaultHeroHeadline === value.heroHeadline)
          ? tpl.defaultHeroHeadline
          : value.heroHeadline,
      heroSubheadline:
        !value.heroSubheadline ||
        STOREFRONT_TEMPLATES.some((t) => t.defaultHeroSubheadline === value.heroSubheadline)
          ? tpl.defaultHeroSubheadline
          : value.heroSubheadline,
      heroCtaLabel:
        !value.heroCtaLabel ||
        STOREFRONT_TEMPLATES.some((t) => t.defaultCtaLabel === value.heroCtaLabel)
          ? tpl.defaultCtaLabel
          : value.heroCtaLabel,
    });
    showToast?.(`Selected "${tpl.name}" storefront layout`, 'palette');
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'coverArtUrl' | 'secondaryBannerUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast?.('Please choose a PNG, JPG, or WEBP image file.', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(
        file,
        field === 'logoUrl' ? 420 : 1280,
        field === 'logoUrl' ? 420 : 720
      );
      const r2Res = await uploadDataUrlToR2(dataUrl, 'storefronts', file.name);
      const finalUrl = r2Res.ok && r2Res.url ? r2Res.url : dataUrl;
      onChange({ ...value, [field]: finalUrl });
      showToast?.(
        field === 'logoUrl'
          ? 'Custom storefront logo uploaded to R2'
          : field === 'coverArtUrl'
          ? 'Custom storefront cover art uploaded to R2'
          : 'Secondary campaign banner uploaded to R2',
        'check_circle'
      );
    } catch {
      showToast?.('Could not process that image. Try a smaller JPG or PNG.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const toggleSection = (key: keyof StorefrontSectionsConfig) => {
    onChange({
      ...value,
      sections: {
        ...value.sections,
        [key]: !value.sections[key],
      },
    });
  };

  const handleUploadSectionImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    key: keyof StorefrontSectionsConfig
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast?.('Please choose a PNG, JPG, or WEBP image file.', 'error');
      return;
    }
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 640, 640);
      const r2Res = await uploadDataUrlToR2(dataUrl, 'storefronts', file.name);
      const finalUrl = r2Res.ok && r2Res.url ? r2Res.url : dataUrl;
      onChange({
        ...value,
        sectionImages: {
          ...(value.sectionImages || {}),
          [key]: finalUrl,
        },
      });
      showToast?.('Section image uploaded to R2', 'check_circle');
    } catch {
      showToast?.('Could not process that image. Try a smaller JPG or PNG.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSectionImageUrlChange = (
    key: keyof StorefrontSectionsConfig,
    url: string
  ) => {
    onChange({
      ...value,
      sectionImages: {
        ...(value.sectionImages || {}),
        [key]: url,
      },
    });
  };

  const renderSectionDefaultIcon = (key: keyof StorefrontSectionsConfig) => {
    switch (key) {
      case 'newArrivals':
        return <Sparkles className="w-5 h-5 text-[#8941FF]" />;
      case 'bestSellers':
        return <Flame className="w-5 h-5 text-amber-600" />;
      case 'seasonal':
        return <Sun className="w-5 h-5 text-emerald-700" />;
      case 'clearOut':
        return <Percent className="w-5 h-5 text-rose-600" />;
    }
  };

  const handleResetTemplateColors = () => {
    onChange({
      ...value,
      primaryColor: selectedTemplate.defaultColors.primaryColor,
      accentColor: selectedTemplate.defaultColors.accentColor,
      backgroundColor: selectedTemplate.defaultColors.backgroundColor,
      textColor: selectedTemplate.defaultColors.textColor,
      fontStyle: selectedTemplate.defaultFontStyle,
    });
    showToast?.(`Restored default palette for ${selectedTemplate.name}`, 'palette');
  };

  const enabledSectionsCount = Object.values(value.sections).filter(Boolean).length;

  return (
    <div className="space-y-6 text-left">
      {/* Top Header + Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8941FF] block">
            Independent Seller Storefront
          </span>
          <h3 className="text-lg sm:text-xl font-black text-[#0A0A0A] tracking-tight mt-0.5">
            {compact ? 'Choose Your Shop Layout & Sections' : 'Storefront Theme & Brand Studio'}
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Your storefront runs with its own logo, cover art, colors, and layoutâ€”completely distinct from Blaka. Pick one of our 9 curated layouts below.
          </p>
        </div>

        {!compact && (
          <div className="flex items-center gap-2.5 shrink-0">
            {onPreview && (
              <button
                type="button"
                onClick={onPreview}
                className="px-4 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Preview Storefront</span>
              </button>
            )}
            {onSave && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onSave}
                className="px-5 py-2.5 rounded-xl bg-[#8941FF] hover:bg-[#0A0A0A] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Publishing...' : 'Save & Publish Storefront'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Editor Sub-Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-neutral-100 rounded-xl overflow-x-auto scrollbar-none">
        {(
          [
            { id: 'templates', label: '1. Shop Templates (9)', icon: LayoutTemplate },
            { id: 'brand', label: '2. Logo & Cover Art', icon: ImageIcon },
            { id: 'sections', label: `3. Store Sections (${enabledSectionsCount}/4)`, icon: Layers },
            { id: 'design', label: '4. Colors, Fonts & Copy', icon: Palette },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeEditorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveEditorTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-[#0A0A0A] shadow-xs'
                  : 'text-neutral-600 hover:text-[#0A0A0A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* PANEL 1: 9 CURATED SHOP TEMPLATES (NO BLANK TEMPLATE)     */}
      {/* ========================================================= */}
      {activeEditorTab === 'templates' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-neutral-600">
              Active layout: <strong className="text-[#0A0A0A]">{selectedTemplate.name}</strong> Â·{' '}
              <span>{selectedTemplate.subtitle}</span>
            </p>
            <span className="text-[11px] text-neutral-500">
              9 curated storefront designs available Â· Every element is customizable
            </span>
          </div>

          <div
            className={`grid gap-4 ${
              compact ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {STOREFRONT_TEMPLATES.map((tpl) => {
              const isSelected = value.templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`group rounded-2xl border-2 text-left overflow-hidden transition-all cursor-pointer flex flex-col bg-white ${
                    isSelected
                      ? 'border-[#8941FF] ring-2 ring-[#CCFF00]/50 shadow-md'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  {/* Visual Reference Preview */}
                  <div className="relative aspect-[16/10] w-full bg-neutral-100 overflow-hidden border-b border-neutral-100">
                    <img
                      src={tpl.previewImage}
                      alt={`${tpl.name} storefront template preview`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    {isSelected && (
                      <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#8941FF] text-[#CCFF00] flex items-center justify-center shadow-md">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    )}
                    {/* Color Swatch Preview Bar */}
                    <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1 bg-white/95 backdrop-blur-xs px-2 py-1 rounded-lg border border-black/10">
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: tpl.defaultColors.backgroundColor }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: tpl.defaultColors.primaryColor }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-black/15"
                        style={{ backgroundColor: tpl.defaultColors.accentColor }}
                      />
                    </div>
                  </div>

                  {/* Template Meta */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-black text-[#0A0A0A]">{tpl.name}</h4>
                        <span className="text-[11px] font-semibold text-neutral-500">
                          {isSelected ? 'Selected' : 'Select'}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#8941FF] mt-0.5">{tpl.vibe}</p>
                      <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* PANEL 2: OWN LOGO, COVER ART & BRAND IDENTITY             */}
      {/* ========================================================= */}
      {activeEditorTab === 'brand' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Storefront Brand Name
              </label>
              <input
                type="text"
                value={value.storeName}
                onChange={(e) => onChange({ ...value, storeName: e.target.value })}
                placeholder="e.g. Maboneng Atelier"
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold text-[#0A0A0A] outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Brand Tagline
              </label>
              <input
                type="text"
                value={value.tagline}
                onChange={(e) => onChange({ ...value, tagline: e.target.value })}
                placeholder="e.g. Small-batch Johannesburg streetwear & rare archive"
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium text-[#0A0A0A] outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              About Your Store / Brand Manifesto
            </label>
            <textarea
              rows={3}
              value={value.bio}
              onChange={(e) => onChange({ ...value, bio: e.target.value })}
              placeholder="Tell shoppers what makes your store unique..."
              className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-[#0A0A0A] outline-none focus:border-[#0A0A0A]"
            />
          </div>

          {/* Own Logo & Cover Art Uploaders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Custom Logo */}
            <div className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#0A0A0A]">Custom Store Logo</span>
                {value.logoUrl && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...value, logoUrl: '' })}
                    className="text-[11px] font-bold text-neutral-500 hover:text-red-600 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-white border border-neutral-200 overflow-hidden flex items-center justify-center shrink-0">
                  {value.logoUrl ? (
                    <img
                      src={value.logoUrl}
                      alt="Store logo preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <span className="text-lg font-black text-neutral-400">
                      {(value.storeName || 'ST').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImage(e, 'logoUrl')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#0A0A0A] hover:bg-[#8941FF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo</span>
                  </button>
                  <input
                    type="url"
                    value={value.logoUrl.startsWith('data:') ? '' : value.logoUrl}
                    onChange={(e) => onChange({ ...value, logoUrl: e.target.value })}
                    placeholder="Or paste logo image URL (https://...)"
                    className="w-full px-3 py-1.5 bg-white border border-neutral-200 rounded-lg text-[11px] font-mono outline-none focus:border-[#0A0A0A]"
                  />
                </div>
              </div>
            </div>

            {/* Custom Cover Art */}
            <div className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#0A0A0A]">Hero Cover Art / Banner</span>
                {value.coverArtUrl && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...value, coverArtUrl: '' })}
                    className="text-[11px] font-bold text-neutral-500 hover:text-red-600 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                <div className="h-24 w-full rounded-xl bg-neutral-200 overflow-hidden border border-neutral-200 flex items-center justify-center">
                  {value.coverArtUrl ? (
                    <img
                      src={value.coverArtUrl}
                      alt="Cover art preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-semibold text-neutral-500">
                      Upload wide hero cover art (16:9 recommended)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImage(e, 'coverArtUrl')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#0A0A0A] hover:bg-[#8941FF] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Cover Art</span>
                  </button>
                  <input
                    type="url"
                    value={value.coverArtUrl.startsWith('data:') ? '' : value.coverArtUrl}
                    onChange={(e) => onChange({ ...value, coverArtUrl: e.target.value })}
                    placeholder="Or paste cover art URL"
                    className="flex-1 px-3 py-2 bg-white border border-neutral-200 rounded-lg text-[11px] font-mono outline-none focus:border-[#0A0A0A]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Optional Secondary Editorial Banner & Social Links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Instagram Handle
              </label>
              <input
                type="text"
                value={value.instagramHandle || ''}
                onChange={(e) => onChange({ ...value, instagramHandle: e.target.value })}
                placeholder="@yourstore"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                TikTok Handle
              </label>
              <input
                type="text"
                value={value.tiktokHandle || ''}
                onChange={(e) => onChange({ ...value, tiktokHandle: e.target.value })}
                placeholder="@yourstore"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1 flex items-center gap-1">
                <Globe className="w-3 h-3" />
                <span>External Website (Optional)</span>
              </label>
              <input
                type="url"
                value={value.websiteUrl || ''}
                onChange={(e) => onChange({ ...value, websiteUrl: e.target.value })}
                placeholder="https://yourbrand.co.za"
                className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          {/* Secondary Campaign Banner */}
          <div className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-black text-[#0A0A0A] block">
                Secondary Editorial Campaign Banner (Optional)
              </span>
              <span className="text-[11px] text-neutral-500">
                Displayed in mid-page lookbook spotlights on editorial templates.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={secondaryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadImage(e, 'secondaryBannerUrl')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => secondaryInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-white border border-neutral-300 hover:border-[#0A0A0A] text-xs font-bold text-[#0A0A0A] cursor-pointer"
              >
                {value.secondaryBannerUrl ? 'Change Banner' : 'Upload Campaign Art'}
              </button>
              {value.secondaryBannerUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ ...value, secondaryBannerUrl: '' })}
                  className="text-xs font-bold text-neutral-500 hover:text-red-600 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* PANEL 3: STOREFRONT COLLECTION SECTION CHECKBOXES         */}
      {/* ========================================================= */}
      {activeEditorTab === 'sections' && (
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-black text-[#0A0A0A]">
              Enable Storefront Merchandise Sections
            </h4>
            <p className="text-xs text-neutral-500 mt-0.5">
              Check the curated shelves you want shoppers to browse on your standalone storefront. You can tag individual items to these sections in your Inventory or Item Analytics page.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {STOREFRONT_COLLECTION_OPTIONS.map((opt) => {
              const checked = value.sections[opt.sectionKey];
              const customImg = value.sectionImages?.[opt.sectionKey] || '';
              return (
                <div
                  key={opt.tag}
                  className={`p-4 rounded-2xl border-2 transition-all space-y-3 ${
                    checked
                      ? 'border-[#8941FF] bg-[#000000]'
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSection(opt.sectionKey)}
                        className="mt-1 w-4 h-4 accent-[#8941FF] cursor-pointer shrink-0"
                      />
                      <div className="space-y-0.5">
                        <span className="text-sm font-black text-[#0A0A0A] block">{opt.label}</span>
                        <span className="text-xs text-neutral-600 leading-relaxed block">
                          {opt.description}
                        </span>
                      </div>
                    </div>

                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-neutral-200 shrink-0 flex items-center justify-center">
                      {customImg ? (
                        <img
                          src={customImg}
                          alt={opt.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        renderSectionDefaultIcon(opt.sectionKey)
                      )}
                    </div>
                  </label>

                  {/* Custom Section Artwork Upload / URL */}
                  <div className="pt-2.5 border-t border-black/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-neutral-600">
                        Section Image <span className="font-normal text-neutral-400">(optional â€” uses icon if empty)</span>
                      </span>
                      {customImg && (
                        <button
                          type="button"
                          onClick={() => handleSectionImageUrlChange(opt.sectionKey, '')}
                          className="text-[11px] font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Reset to Icon</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-300 hover:border-[#0A0A0A] text-[11px] font-bold text-[#0A0A0A] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload className="w-3 h-3" />
                        <span>{customImg ? 'Change' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleUploadSectionImage(e, opt.sectionKey)}
                        />
                      </label>
                      <input
                        type="url"
                        value={customImg.startsWith('data:') ? '' : customImg}
                        onChange={(e) => handleSectionImageUrlChange(opt.sectionKey, e.target.value)}
                        placeholder="or paste image URL..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-neutral-200 rounded-lg text-[11px] outline-none focus:border-[#0A0A0A]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Promo Bar & Vacation Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-neutral-100">
            <div className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 space-y-3">
              <span className="text-xs font-black text-[#0A0A0A] block">
                Announcement &amp; Promo Code
              </span>
              <input
                type="text"
                value={value.announcementText || ''}
                onChange={(e) => onChange({ ...value, announcementText: e.target.value })}
                placeholder="e.g. Free PUDO shipping on orders over R 1,200"
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs outline-none focus:border-[#0A0A0A]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={value.promoCode || ''}
                  onChange={(e) => onChange({ ...value, promoCode: e.target.value.toUpperCase() })}
                  placeholder="PROMO CODE (e.g. DROP15)"
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-mono font-bold uppercase outline-none focus:border-[#0A0A0A]"
                />
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={value.discountPercent || ''}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      discountPercent: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="% Off (e.g. 15)"
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-mono font-bold outline-none focus:border-[#0A0A0A]"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span className="text-xs font-black text-[#0A0A0A] block">Vacation Mode</span>
                  <span className="text-[11px] text-neutral-500">
                    Temporarily pause direct checkout while keeping your catalog visible.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(value.vacationMode)}
                  onChange={(e) => onChange({ ...value, vacationMode: e.target.checked })}
                  className="w-4 h-4 accent-[#8941FF] cursor-pointer"
                />
              </label>
              {value.vacationMode && (
                <input
                  type="text"
                  value={value.vacationReturnDate || ''}
                  onChange={(e) => onChange({ ...value, vacationReturnDate: e.target.value })}
                  placeholder="Return date (e.g. Back Monday 10:00 SAST)"
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs outline-none focus:border-[#0A0A0A]"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* PANEL 4: COLORS, TYPOGRAPHY & HERO COPY                   */}
      {/* ========================================================= */}
      {activeEditorTab === 'design' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-black text-[#0A0A0A]">Look &amp; Feel Palette</h4>
              <p className="text-xs text-neutral-500">
                Customize every color and typography style to match your independent brand identity.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetTemplateColors}
              className="px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to {selectedTemplate.name} Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                { key: 'backgroundColor', label: 'Page Canvas' },
                { key: 'primaryColor', label: 'Primary / Buttons' },
                { key: 'accentColor', label: 'Accent Highlight' },
                { key: 'textColor', label: 'Primary Text' },
              ] as const
            ).map((colorField) => (
              <div
                key={colorField.key}
                className="p-3 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-2"
              >
                <span className="text-[11px] font-bold text-neutral-700 block">
                  {colorField.label}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={value[colorField.key]}
                    onChange={(e) => onChange({ ...value, [colorField.key]: e.target.value })}
                    className="w-8 h-8 rounded-lg border border-neutral-300 cursor-pointer bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={value[colorField.key]}
                    onChange={(e) => onChange({ ...value, [colorField.key]: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-neutral-200 rounded-lg text-[11px] font-mono uppercase outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Font Style */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-2">
              Typography Personality
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: 'minimal', label: 'Minimal', sample: 'Clean Sans' },
                  { id: 'editorial', label: 'Editorial', sample: 'Serif Lookbook' },
                  { id: 'street', label: 'Street', sample: 'BOLD CONDENSED' },
                  { id: 'luxury', label: 'Luxury', sample: 'Prestige Serif' },
                  { id: 'bold', label: 'Bold', sample: 'Heavy Impact' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChange({ ...value, fontStyle: f.id })}
                  className={`p-3 rounded-xl border-2 text-left cursor-pointer transition-all ${
                    value.fontStyle === f.id
                      ? 'border-[#8941FF] bg-[#000000]'
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <span className="text-xs font-black text-[#0A0A0A] block">{f.label}</span>
                  <span className="text-[11px] text-neutral-500 block mt-0.5">{f.sample}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Hero Copy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={value.heroHeadline}
                onChange={(e) => onChange({ ...value, heroHeadline: e.target.value })}
                placeholder={selectedTemplate.defaultHeroHeadline}
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Primary Button Label
              </label>
              <input
                type="text"
                value={value.heroCtaLabel}
                onChange={(e) => onChange({ ...value, heroCtaLabel: e.target.value })}
                placeholder={selectedTemplate.defaultCtaLabel}
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Hero Subheadline
            </label>
            <input
              type="text"
              value={value.heroSubheadline}
              onChange={(e) => onChange({ ...value, heroSubheadline: e.target.value })}
              placeholder={selectedTemplate.defaultHeroSubheadline}
              className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs outline-none focus:border-[#0A0A0A]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
