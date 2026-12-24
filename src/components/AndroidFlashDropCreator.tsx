import React, { useRef, useState } from 'react';
import { Camera, Clock, ImagePlus, Lock, Trash2, X } from 'lucide-react';

export interface NewFlashDropPayload {
  title: string;
  macroCategory: 'market_live' | 'tech' | 'vault' | 'spark' | 'motors' | 'clearout';
  subcategory: string;
  description: string;
  startingBidZAR: number;
  durationSeconds: number;
  gallery: string[];
}

interface AndroidFlashDropCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: NewFlashDropPayload) => void;
  showToast: (msg: string, icon?: string) => void;
}

const CATEGORIES: Array<{
  id: NewFlashDropPayload['macroCategory'];
  name: string;
  defaultSub: string;
}> = [
  { id: 'market_live', name: 'The Market', defaultSub: 'Sneakers & Shoes' },
  { id: 'tech', name: 'Tech', defaultSub: 'Phones & Tablets' },
  { id: 'vault', name: 'Collectibles', defaultSub: 'Timepieces & Luxury' },
  { id: 'spark', name: 'Creatives', defaultSub: 'Original Commissions' },
  { id: 'motors', name: 'Motors', defaultSub: 'Cars' },
  { id: 'clearout', name: 'Clearout', defaultSub: 'Deadstock & Surplus' },
];

const QUICK_SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&auto=format&fit=crop&q=80',
];

export default function AndroidFlashDropCreator({
  isOpen,
  onClose,
  onCreate,
  showToast,
}: AndroidFlashDropCreatorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [macroCategory, setMacroCategory] =
    useState<NewFlashDropPayload['macroCategory']>('market_live');
  const [description, setDescription] = useState('');
  const [startingBid, setStartingBid] = useState('1500');
  const [hours, setHours] = useState('12');
  const [minutes, setMinutes] = useState('0');
  const [gallery, setGallery] = useState<string[]>([QUICK_SAMPLE_IMAGES[0]]);

  if (!isOpen) return null;

  const parsedHours = Math.max(0, Math.min(24, Number(hours) || 0));
  const parsedMinutes = parsedHours === 24 ? 0 : Math.max(0, Math.min(59, Number(minutes) || 0));
  const totalMinutes = Math.min(24 * 60, parsedHours * 60 + parsedMinutes);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 6 - gallery.length);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setGallery((prev) => [...prev.slice(0, 5), reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Enter a product title for your Flash Drop', 'warning');
      return;
    }
    if (totalMinutes < 1) {
      showToast('Set a show duration between 1 minute and 24 hours', 'warning');
      return;
    }
    const startPrice = Math.max(50, Number(startingBid) || 500);
    const catMeta = CATEGORIES.find((c) => c.id === macroCategory) || CATEGORIES[0];

    onCreate({
      title: title.trim(),
      macroCategory,
      subcategory: catMeta.defaultSub,
      description:
        description.trim() ||
        'Verified seller upload with Blaka Escrow protection. Highest locked offer at end of show goes to seller approval and instant checkout.',
      startingBidZAR: startPrice,
      durationSeconds: totalMinutes * 60,
      gallery: gallery.length > 0 ? gallery : [QUICK_SAMPLE_IMAGES[0]],
    });

    setTitle('');
    setDescription('');
    setStartingBid('1500');
    setHours('12');
    setMinutes('0');
    setGallery([QUICK_SAMPLE_IMAGES[0]]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-[2px] flex flex-col justify-end animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[92dvh] rounded-t-[28px] bg-white text-[#0A0A0A] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-neutral-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-[#0A0A0A]">Create Flash Drop</h2>
            <p className="text-[11px] font-medium text-neutral-500">
              Timed show (max 24h) · Timer starts immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F4F5F6] flex items-center justify-center text-[#0A0A0A] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
          {/* Product Photos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-[#0A0A0A]">
                Product Images ({gallery.length}/6)
              </label>
              <button
                type="button"
                onClick={() => {
                  const nextSample = QUICK_SAMPLE_IMAGES[gallery.length % QUICK_SAMPLE_IMAGES.length];
                  if (!gallery.includes(nextSample)) {
                    setGallery((prev) => [...prev.slice(0, 5), nextSample]);
                  }
                }}
                className="text-[11px] font-bold text-[#14532D] cursor-pointer"
              >
                + Add sample photo
              </button>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-16 h-16 rounded-2xl border-2 border-dashed border-[#14532D]/40 bg-[#E4FCD6]/40 text-[#14532D] flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer active:scale-95"
              >
                <ImagePlus className="w-5 h-5" />
                <span className="text-[9px] font-black">Upload</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />

              {gallery.map((img, idx) => (
                <div
                  key={idx}
                  className="relative w-16 h-16 rounded-2xl overflow-hidden bg-neutral-100 shrink-0 border border-neutral-200"
                >
                  <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Remove image"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-neutral-500">
              All uploaded images stay attached if you switch this Flash Drop to a Live Show later.
            </p>
          </div>

          {/* Product Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-[#0A0A0A]">Item Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Nike Dunk Low Panda UK 9 (Deadstock)"
              className="w-full h-11 px-4 rounded-2xl bg-[#F4F5F6] border border-neutral-200/80 text-xs font-medium outline-none focus:border-[#14532D] focus:bg-white"
            />
          </div>

          {/* Blaka Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-[#0A0A0A]">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMacroCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                    macroCategory === cat.id
                      ? 'bg-[#0A0A0A] text-[#7CE84E]'
                      : 'bg-[#F4F5F6] text-neutral-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Starting Bid + Duration (Max 24 Hours) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-[#0A0A0A]">Starting Offer (ZAR)</label>
              <input
                type="number"
                min={50}
                value={startingBid}
                onChange={(e) => setStartingBid(e.target.value)}
                className="w-full h-11 px-4 rounded-2xl bg-[#F4F5F6] border border-neutral-200/80 text-xs font-bold outline-none focus:border-[#14532D] focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-[#0A0A0A] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#14532D]" />
                Show Length (Max 24h)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={hours}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                      setHours(String(v));
                      if (v === 24) setMinutes('0');
                    }}
                    className="w-full h-11 pl-3 pr-7 rounded-2xl bg-[#F4F5F6] border border-neutral-200/80 text-xs font-bold outline-none focus:border-[#14532D]"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-neutral-500">
                    hr
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={59}
                    disabled={parsedHours === 24}
                    value={parsedHours === 24 ? '0' : minutes}
                    onChange={(e) => {
                      const v = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                      setMinutes(String(v));
                    }}
                    className="w-full h-11 pl-3 pr-8 rounded-2xl bg-[#F4F5F6] border border-neutral-200/80 text-xs font-bold outline-none focus:border-[#14532D] disabled:opacity-50"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-neutral-500">
                    min
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Duration Presets */}
          <div className="flex items-center gap-1.5">
            {[
              { label: '30m', h: '0', m: '30' },
              { label: '2h', h: '2', m: '0' },
              { label: '6h', h: '6', m: '0' },
              { label: '12h', h: '12', m: '0' },
              { label: '24h (Max)', h: '24', m: '0' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setHours(p.h);
                  setMinutes(p.m);
                }}
                className={`px-3 py-1 rounded-full text-[10.5px] font-bold cursor-pointer ${
                  hours === p.h && minutes === p.m
                    ? 'bg-[#14532D] text-[#7CE84E]'
                    : 'bg-[#E4FCD6]/60 text-[#14532D]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Product Details */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-[#0A0A0A]">Details &amp; Condition</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include size, condition, box/receipt details, and shipping notes..."
              className="w-full p-3.5 rounded-2xl bg-[#F4F5F6] border border-neutral-200/80 text-xs font-medium outline-none focus:border-[#14532D] focus:bg-white resize-none"
            />
          </div>

          {/* Locked Bid & Approval Notice */}
          <div className="rounded-2xl bg-[#E4FCD6]/60 border border-[#14532D]/15 p-3 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#14532D] leading-snug">
              <strong>Locked Offer Window:</strong> Once buyers place a bid/offer, it is locked and
              cannot be reversed. When the timer ends (or you pre-end), approve the highest bidder to
              send them straight to Checkout, or decline to reverse their bid.
            </p>
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#0A0A0A] text-[#7CE84E] text-xs font-black inline-flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Launch Flash Drop Now ({parsedHours}h {parsedMinutes}m)</span>
          </button>
        </form>
      </div>
    </div>
  );
}
