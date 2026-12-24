import React from 'react';
import { Check, GraduationCap, Lock, Sparkles } from 'lucide-react';
import {
  MAX_STREAM_SUBTAGS,
  PrimaryCategoryId,
  STREAM_FORMAT_META,
  STREAM_TAXONOMY_CATEGORIES,
  StreamFormatTag,
  getAllowedFormatsForSelection,
  getClassEligibilityStatus,
  getPrimaryCategoryById,
  validateStreamSetup,
} from '../services/streamTaxonomy';
import { BlakaMascot } from './BlakaMascots';

interface StreamSetupTaxonomyPickerProps {
  primaryCategoryId: PrimaryCategoryId;
  subTagIds: string[];
  format: StreamFormatTag;
  onChange: (next: {
    primaryCategoryId: PrimaryCategoryId;
    subTagIds: string[];
    format: StreamFormatTag;
  }) => void;
  compact?: boolean;
}

const ALL_FORMAT_ORDER: StreamFormatTag[] = ['DROP', 'AUCTION', 'LIVE', 'CLASS'];

export default function StreamSetupTaxonomyPicker({
  primaryCategoryId,
  subTagIds,
  format,
  onChange,
  compact = false,
}: StreamSetupTaxonomyPickerProps) {
  const category = getPrimaryCategoryById(primaryCategoryId) || STREAM_TAXONOMY_CATEGORIES[0];
  const allowedFormats = getAllowedFormatsForSelection(category.id, subTagIds);
  const classStatus = getClassEligibilityStatus(category.id, subTagIds);
  const validation = validateStreamSetup({
    primaryCategoryId: category.id,
    subTagIds,
    format,
  });

  const handleSelectCategory = (nextCatId: PrimaryCategoryId) => {
    const nextCat = getPrimaryCategoryById(nextCatId) || STREAM_TAXONOMY_CATEGORIES[0];
    const defaultSub = nextCat.subTags[0] ? [nextCat.subTags[0].id] : [];
    const nextAllowed = getAllowedFormatsForSelection(nextCat.id, defaultSub);
    const nextFormat = nextAllowed.includes(nextCat.defaultFormat)
      ? nextCat.defaultFormat
      : nextAllowed[0] || 'LIVE';
    onChange({
      primaryCategoryId: nextCat.id,
      subTagIds: defaultSub,
      format: nextFormat,
    });
  };

  const handleToggleSubTag = (subId: string) => {
    let nextSubs: string[];
    if (subTagIds.includes(subId)) {
      nextSubs = subTagIds.filter((id) => id !== subId);
    } else if (subTagIds.length >= MAX_STREAM_SUBTAGS) {
      // Replace oldest selection so user smoothly stays at max 2 sub-tags
      nextSubs = [subTagIds[1], subId];
    } else {
      nextSubs = [...subTagIds, subId];
    }

    const nextAllowed = getAllowedFormatsForSelection(category.id, nextSubs);
    const nextFormat = nextAllowed.includes(format)
      ? format
      : nextAllowed.includes(category.defaultFormat)
        ? category.defaultFormat
        : nextAllowed[0] || 'LIVE';

    onChange({
      primaryCategoryId: category.id,
      subTagIds: nextSubs,
      format: nextFormat,
    });
  };

  const handleSelectFormat = (nextFmt: StreamFormatTag) => {
    if (!allowedFormats.includes(nextFmt)) return;
    onChange({
      primaryCategoryId: category.id,
      subTagIds,
      format: nextFmt,
    });
  };

  return (
    <div className={`space-y-4 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* STEP 1: PRIMARY CATEGORY (Required: 1) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-black uppercase tracking-wider text-[#CCFF00]">
            1. Primary Category <span className="text-white/50 font-bold">(Required · 1)</span>
          </p>
          <span className="text-[10px] font-bold text-white/55">
            {category.classFit === 'full'
              ? 'CLASS Supported'
              : category.classFit === 'partial'
                ? 'Selective CLASS'
                : 'No CLASS'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {STREAM_TAXONOMY_CATEGORIES.map((cat) => {
            const active = cat.id === category.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#CCFF00] text-[#000000] border-[#CCFF00] font-black'
                    : 'bg-[#14141A] text-white/80 border-white/12 hover:border-white/30 hover:text-white'
                }`}
              >
                <BlakaMascot
                  name={cat.mascot}
                  color={active ? '#000000' : cat.mascotColor}
                  eyeColor={active ? '#CCFF00' : '#000000'}
                  size={15}
                />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: SUB-TAGS (Up to 2) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-black uppercase tracking-wider text-[#8941FF]">
            2. Topic Sub-Tags <span className="text-white/50 font-bold">(Pick 1–2 · {subTagIds.length}/{MAX_STREAM_SUBTAGS})</span>
          </p>
          <span className="text-[10px] font-semibold text-white/50">
            Grad cap = CLASS eligible
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {category.subTags.map((sub) => {
            const selected = subTagIds.includes(sub.id);
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => handleToggleSubTag(sub.id)}
                className={`flex items-start justify-between gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#8941FF]/20 border-[#8941FF] text-white'
                    : 'bg-[#111116] border-white/10 text-white/75 hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold leading-snug">{sub.label}</span>
                    {sub.classEligible && (
                      <span
                        title="Eligible for CLASS format"
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#CCFF00]/15 text-[#CCFF00] text-[9px] font-black uppercase"
                      >
                        <GraduationCap className="w-2.5 h-2.5" />
                        CLASS
                      </span>
                    )}
                  </div>
                  {sub.description && (
                    <p className="text-[10px] text-white/50 mt-0.5">{sub.description}</p>
                  )}
                </div>
                <span
                  className={`w-4 h-4 rounded-full shrink-0 mt-0.5 flex items-center justify-center border ${
                    selected
                      ? 'bg-[#CCFF00] border-[#CCFF00] text-[#000000]'
                      : 'border-white/25'
                  }`}
                >
                  {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 3: STREAM FORMAT TAG (DROP | AUCTION | LIVE | CLASS) */}
      <div className="space-y-2">
        <p className="text-[11px] font-black uppercase tracking-wider text-[#FF6915]">
          3. Stream Format Tag <span className="text-white/50 font-bold">(Required · 1)</span>
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ALL_FORMAT_ORDER.map((fmt) => {
            const meta = STREAM_FORMAT_META[fmt];
            const isAllowed = allowedFormats.includes(fmt);
            const isSelected = format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                disabled={!isAllowed}
                onClick={() => handleSelectFormat(fmt)}
                className={`relative p-2.5 rounded-xl border text-left transition-all ${
                  !isAllowed
                    ? 'bg-[#0B0B0E] border-white/5 text-white/30 cursor-not-allowed opacity-60'
                    : isSelected
                      ? 'bg-[#181822] border-[#CCFF00] text-white ring-1 ring-[#CCFF00]/60 cursor-pointer'
                      : 'bg-[#111116] border-white/12 text-white/80 hover:border-white/30 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-black tracking-wider"
                    style={{
                      backgroundColor: isAllowed ? meta.badgeBg : '#222228',
                      color: isAllowed ? meta.badgeText : '#666670',
                    }}
                  >
                    {meta.label}
                  </span>
                  {!isAllowed && <Lock className="w-3 h-3 text-white/35" />}
                </div>
                <p className="text-[10px] leading-tight text-white/60 line-clamp-2">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* CLASS Eligibility & Monetization Guidance */}
        <div
          className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${
            classStatus.eligible
              ? 'bg-[#8941FF]/12 border-[#8941FF]/35 text-[#E4E4E4]'
              : 'bg-[#14141A] border-white/10 text-white/70'
          }`}
        >
          <div className="flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#CCFF00] shrink-0 mt-0.5" />
            <p className="leading-snug font-semibold">{classStatus.reason}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/45">
              Monetization:
            </span>
            {category.monetizationHints.map((hint) => (
              <span
                key={hint}
                className="px-2 py-0.5 rounded-full bg-black/50 border border-white/10 text-[10px] font-semibold text-white/85"
              >
                {hint}
              </span>
            ))}
          </div>
        </div>

        {!validation.valid && (
          <div className="p-2.5 rounded-xl bg-[#FF6915]/15 border border-[#FF6915]/40 text-[#FF6915] text-[11px] font-bold">
            {validation.errors[0]}
          </div>
        )}
      </div>
    </div>
  );
}
