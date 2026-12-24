import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Sparkles, Tag, CheckCircle2, ShieldCheck, Upload, Camera, Image as ImageIcon, Trash2 } from 'lucide-react';
import { InventoryItem, StorefrontCollectionTag } from '../types';
import { MARKETPLACE_CATEGORIES } from '../services/mockBackend';
import { STOREFRONT_COLLECTION_OPTIONS } from '../services/storefrontTemplates';
import { uploadImageToR2 } from '../services/r2Storage';

interface SellerAddItemProps {
  initialData?: {
    title?: string;
    price?: number;
    estimatedValue?: string;
    imageUrl?: string;
    description?: string;
    category?: string;
    subcategory?: string;
  } | null;
  onAddItem: (item: InventoryItem) => void;
  onCancel: () => void;
  showToast: (msg: string, icon?: string) => void;
}

const SELLER_ADD_ITEM_DRAFT_KEY = 'blaka_seller_add_item_draft_v1';

export default function SellerAddItem({
  initialData,
  onAddItem,
  onCancel,
  showToast,
}: SellerAddItemProps) {
  const savedDraft = (() => {
    if (initialData?.title) return null;
    try {
      const raw = localStorage.getItem(SELLER_ADD_ITEM_DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [listingType, setListingType] = useState<'sell-only' | 'auction'>(
    savedDraft?.listingType || 'sell-only'
  );
  const [title, setTitle] = useState(initialData?.title || savedDraft?.title || '');
  const [price, setPrice] = useState(
    initialData?.price ? String(initialData.price) : savedDraft?.price || '250'
  );
  const [startingBid, setStartingBid] = useState(savedDraft?.startingBid || '100');
  const [category, setCategory] = useState(
    initialData?.category || savedDraft?.category || MARKETPLACE_CATEGORIES[0].name
  );
  const [subcategory, setSubcategory] = useState(
    initialData?.subcategory ||
      savedDraft?.subcategory ||
      MARKETPLACE_CATEGORIES[0].subcategories[0]?.name ||
      ''
  );
  const [type, setType] = useState<'Physical' | 'Digital'>(savedDraft?.type || 'Physical');
  const [stockCount, setStockCount] = useState(savedDraft?.stockCount || '1');
  const [description, setDescription] = useState(
    initialData?.description || savedDraft?.description || ''
  );
  const [collections, setCollections] = useState<StorefrontCollectionTag[]>(
    Array.isArray(savedDraft?.collections) ? savedDraft.collections : ['new_arrivals']
  );

  // Dynamic fields for MOTORS
  const [motorType, setMotorType] = useState<'Car' | 'Boat' | 'Motorcycle' | 'Parts'>('Car');
  const [motorMake, setMotorMake] = useState('');
  const [motorModel, setMotorModel] = useState('');
  const [motorYear, setMotorYear] = useState('');
  const [motorMileageOrHours, setMotorMileageOrHours] = useState('');
  const [motorVinOrHull, setMotorVinOrHull] = useState('');
  const [motorTransmission, setMotorTransmission] = useState('Manual');
  const [motorFuelType, setMotorFuelType] = useState('Petrol');
  const [motorCondition, setMotorCondition] = useState('Concours Restored');

  // Dynamic fields for TECH
  const [techType, setTechType] = useState<'Phone' | 'Laptop' | 'Camera' | 'Audio' | 'Gaming'>('Laptop');
  const [techBrand, setTechBrand] = useState('');
  const [techModel, setTechModel] = useState('');
  const [techStorageSize, setTechStorageSize] = useState('');
  const [techBatteryHealth, setTechBatteryHealth] = useState('100');
  const [techConnectivity, setTechConnectivity] = useState('Wi-Fi 6E + 5G');
  const [techCondition, setTechCondition] = useState('Brand New Sealed');
  const [imageUrl, setImageUrl] = useState(
    initialData?.imageUrl ||
      'https://images.unsplash.com/photo-1563089145-599997674d42?w=500&auto=format&fit=crop&q=80'
  );
  const [imageFileName, setImageFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [goLiveTiming, setGoLiveTiming] = useState<'instant' | 'scheduled'>('instant');
  const [scheduledDate, setScheduledDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [scheduledTime, setScheduledTime] = useState<string>('18:00');
  const [auctionDuration, setAuctionDuration] = useState<number>(60);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-save Seller Add Item draft to localStorage so refreshes/backgrounding never lose work
  useEffect(() => {
    try {
      localStorage.setItem(
        SELLER_ADD_ITEM_DRAFT_KEY,
        JSON.stringify({
          listingType,
          title,
          price,
          startingBid,
          category,
          subcategory,
          type,
          stockCount,
          description,
          collections,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [listingType, title, price, startingBid, category, subcategory, type, stockCount, description, collections]);

  const processUploadedPhoto = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP)', 'error');
      return;
    }
    setImageFileName(file.name);
    const r2Res = await uploadImageToR2(file, 'items');
    if (r2Res.ok && r2Res.url) {
      setImageUrl(r2Res.url);
      showToast(`Photo "${file.name}" uploaded to Cloudflare R2!`, 'check_circle');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setImageUrl(result);
        showToast(`Photo "${file.name}" attached!`, 'check_circle');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processUploadedPhoto(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processUploadedPhoto(file);
    }
  };

  const selectedCatObj =
    MARKETPLACE_CATEGORIES.find((c) => c.name === category) || MARKETPLACE_CATEGORIES[0];

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    const cat = MARKETPLACE_CATEGORIES.find((c) => c.name === newCat);
    if (cat && cat.subcategories.length > 0) {
      setSubcategory(cat.subcategories[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter an item title', 'error');
      return;
    }
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      showToast(
        listingType === 'sell-only'
          ? 'Please enter a valid fixed price in Rands (R)'
          : 'Please enter a valid starting bid in Rands (R)',
        'error'
      );
      return;
    }

    // Dynamic attributes for Motors & Tech
    const attributes: any = {};
    if (category === 'Motors') {
      attributes.vehicleType = motorType;
      attributes.make = motorMake || 'Custom / Specialty';
      attributes.model = motorModel || title;
      attributes.year = motorYear || '2024';
      if (motorType === 'Boat') {
        attributes.engineHours = motorMileageOrHours || '40 Hours';
        attributes.hullId = motorVinOrHull || 'YAM-ZA-HULL-1';
      } else {
        attributes.mileage = motorMileageOrHours || '25,000 km';
        attributes.vin = motorVinOrHull || 'ZA-VIN-90142';
      }
      attributes.transmission = motorTransmission;
      attributes.fuelType = motorFuelType;
      attributes.condition = motorCondition;
    } else if (category === 'Tech') {
      attributes.techType = techType;
      attributes.brand = techBrand || 'Pro Gear';
      attributes.model = techModel || title;
      attributes.storageSize = techStorageSize || '512GB';
      attributes.batteryHealth = `${techBatteryHealth}%`;
      attributes.connectivity = techConnectivity;
      attributes.condition = techCondition;
    }

    const isSellOnly = listingType === 'sell-only';
    let computedScheduledAt: string | undefined = undefined;
    if (!isSellOnly && goLiveTiming === 'scheduled' && scheduledDate && scheduledTime) {
      const dt = new Date(`${scheduledDate}T${scheduledTime}`);
      if (!Number.isNaN(dt.getTime())) {
        computedScheduledAt = dt.toISOString();
      }
    }

    const newItem: InventoryItem = {
      id: `inv-${Date.now()}`,
      title: title.trim(),
      price: numPrice,
      listingType,
      startingBidZAR: !isSellOnly ? Number(startingBid) || numPrice : undefined,
      category,
      subcategory,
      macroCategory:
        category === 'Motors'
          ? 'motors'
          : category === 'Tech'
          ? 'tech'
          : category === 'The Market'
          ? 'market_live'
          : category === 'Clearout'
          ? 'clearout'
          : category === 'Creatives'
          ? 'spark'
          : 'vault',
      type,
      imageUrl,
      stockCount: Math.max(1, parseInt(stockCount, 10) || 1),
      description:
        description.trim() ||
        `${isSellOnly ? 'Sell Only (Fixed Price)' : 'Live Auction Lot'} verified on Blaka.`,
      isSold: false,
      isTimedAuction: false,
      goLiveTiming: isSellOnly ? 'instant' : goLiveTiming,
      scheduledDate: !isSellOnly && goLiveTiming === 'scheduled' ? scheduledDate : undefined,
      scheduledTime: !isSellOnly && goLiveTiming === 'scheduled' ? scheduledTime : undefined,
      scheduledAt: computedScheduledAt,
      auctionDurationSeconds: !isSellOnly ? auctionDuration : undefined,
      collections,
      attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
    };

    try {
      localStorage.removeItem(SELLER_ADD_ITEM_DRAFT_KEY);
    } catch {}
    onAddItem(newItem);
    showToast(
      isSellOnly
        ? `"${newItem.title}" is now LIVE for Buy Now at R ${numPrice.toLocaleString()}!`
        : `"${newItem.title}" saved — finish scheduling your Live Show!`,
      'check_circle'
    );
  };

  return (
    <div className="bg-[#fbfbfc] text-[#0d0f14] min-h-full flex flex-col p-4 sm:p-6 pb-28 antialiased selection:bg-black selection:text-white">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <button
              onClick={onCancel}
              className="w-9 h-9 rounded-full bg-white border border-neutral-200 hover:bg-neutral-100 flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
            >
              <ArrowLeft className="w-5 h-5 text-neutral-800" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-neutral-950 tracking-tight">
                  List Item on Blaka
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-black text-white text-[9px] font-black uppercase tracking-wider">
                  Verified Lot
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                List highly rare &amp; sought-after collectibles for live auctions and drops in Rands (R).
              </p>
            </div>
          </div>
        </div>

        {/* Scanned Badge Banner if coming from Scanner */}
        {initialData?.estimatedValue && (
          <div className="bg-neutral-950 text-white p-4 rounded-3xl border border-neutral-800 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-white shrink-0">
                <Sparkles className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider">
                  Blaka AI Valuation Pre-filled
                </span>
                <h3 className="text-sm font-black">{initialData.title}</h3>
                <p className="text-xs text-neutral-300">
                  Estimated Value: <strong className="text-white font-mono">{initialData.estimatedValue}</strong>
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex px-3 py-1 bg-white text-black text-xs font-black rounded-full">
              Ready to Publish
            </span>
          </div>
        )}

        {/* Listing Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-xs space-y-5">
          {/* Item Preview Image File Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-black uppercase tracking-wider text-neutral-700">
                Item Photograph / Media Preview
              </label>
              {imageFileName && (
                <span className="text-[11px] font-mono text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{imageFileName}</span>
                </span>
              )}
            </div>

            {/* Hidden native file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              {/* Image Preview Box */}
              <div className="w-32 h-32 rounded-2xl overflow-hidden bg-neutral-100 border-2 border-dashed border-neutral-300 shrink-0 relative group flex items-center justify-center self-center sm:self-auto">
                {imageUrl ? (
                  <>
                    <img
                      src={imageUrl}
                      alt="Item preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-1.5 bg-white/90 hover:bg-white text-black rounded-full cursor-pointer shadow-sm"
                        title="Change photo"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl('');
                          setImageFileName('');
                        }}
                        className="p-1.5 bg-red-600 text-white rounded-full cursor-pointer shadow-sm"
                        title="Remove photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-full flex flex-col items-center justify-center text-neutral-400 hover:text-black cursor-pointer p-2 text-center transition-colors"
                  >
                    <Upload className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-bold">No Image</span>
                  </div>
                )}
              </div>

              {/* Upload Dropzone & Action Box */}
              <div className="flex-1 w-full space-y-2.5">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                    isDragging
                      ? 'border-black bg-neutral-100 scale-[0.99]'
                      : 'border-neutral-300 hover:border-black bg-neutral-50/70 hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center">
                      <Upload className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-black text-neutral-900">
                      Upload Photograph from Device
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Click to browse your photos, take a camera snap, or drag &amp; drop file here
                  </p>
                  <span className="text-[10px] font-mono text-neutral-400 mt-1">
                    Supports JPG, PNG, WEBP, HEIC
                  </span>
                </div>

                {/* Quick Sample Presets for Testing Convenience */}
                <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
                  <span className="text-[10px] font-black uppercase text-neutral-400 shrink-0">
                    Or quick demo:
                  </span>
                  {[
                    { label: 'ðŸ‘Ÿ Sneaker', url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=500&auto=format&fit=crop&q=80' },
                    { label: 'âŒš Luxury Watch', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80' },
                    { label: 'ðŸƒ Collector Card', url: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=500&auto=format&fit=crop&q=80' },
                    { label: 'ðŸ—¿ Art Sculpture', url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=500&auto=format&fit=crop&q=80' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setImageFileName(preset.label);
                        showToast(`Selected demo photo: ${preset.label}`, 'image');
                      }}
                      className="px-2.5 py-1 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-neutral-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Images are certified for authenticity before the live auction room opens.</span>
                </p>
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
              Collectible Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 1999 Shadowless Holo Charizard #4 / 1st Ed"
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm font-bold text-neutral-900 focus:outline-none focus:border-black focus:ring-1 focus:ring-black"
            />
          </div>

          {/* Listing Mode Selection: Sell Only vs Auction (User rule: No bidding for items sold. We only bid in auctions.) */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1.5">
              Selling Format *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setListingType('sell-only')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  listingType === 'sell-only'
                    ? 'border-neutral-900 bg-neutral-950 text-white shadow-md'
                    : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  listingType === 'sell-only' ? 'bg-white/15 text-white' : 'bg-neutral-100 text-neutral-700'
                }`}>
                  <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black">Sell Only</span>
                    <span className={`px-2 py-0.2 rounded-full text-[9px] font-black uppercase ${
                      listingType === 'sell-only' ? 'bg-emerald-500 text-black' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      Fixed Price
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 leading-snug ${
                    listingType === 'sell-only' ? 'text-neutral-300' : 'text-neutral-500'
                  }`}>
                    Direct Buy Now checkout. <strong>No bidding allowed</strong> on this item.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setListingType('auction')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  listingType === 'auction'
                    ? 'border-[#8941FF] bg-[#8941FF] text-white shadow-md'
                    : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  listingType === 'auction' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-700'
                }`}>
                  <span className="material-symbols-outlined text-[20px]">gavel</span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black">Live Auction</span>
                    <span className={`px-2 py-0.2 rounded-full text-[9px] font-black uppercase ${
                      listingType === 'auction' ? 'bg-white text-[#8941FF]' : 'bg-red-100 text-red-700'
                    }`}>
                      Bids Allowed
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 leading-snug ${
                    listingType === 'auction' ? 'text-white/90' : 'text-neutral-500'
                  }`}>
                    Timed countdown and real-time live bidding in stream rooms.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Live Stream Schedule & Auction Duration Timer â€” ONLY shown for Live Auction (Sell Only goes live instantly) */}
          {listingType === 'auction' && (
            <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[#8941FF]">videocam</span>
                  <span className="text-xs font-black uppercase text-neutral-900 tracking-wider">
                    Live Stream Scheduling &amp; Timing *
                  </span>
                </div>
                <span className="text-[10px] bg-red-100 text-[#8941FF] font-black uppercase px-2 py-0.5 rounded-full">
                  Followers Alerted
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setGoLiveTiming('instant')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    goLiveTiming === 'instant'
                      ? 'bg-neutral-950 text-white border-neutral-950 font-black shadow-xs'
                      : 'bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs">Go Live Instantly</span>
                  </div>
                  <p className={`text-[10px] mt-1 ${goLiveTiming === 'instant' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Followers are alerted immediately: "@you is LIVE NOW!"
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setGoLiveTiming('scheduled')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    goLiveTiming === 'scheduled'
                      ? 'bg-neutral-950 text-white border-neutral-950 font-black shadow-xs'
                      : 'bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">event</span>
                    <span className="text-xs">Schedule Day &amp; Time</span>
                  </div>
                  <p className={`text-[10px] mt-1 ${goLiveTiming === 'scheduled' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Set scheduled drop so buyers see a live countdown timer.
                  </p>
                </button>
              </div>

              {goLiveTiming === 'scheduled' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[10px] font-black uppercase text-neutral-600 block mb-1">
                      Scheduled Day
                    </label>
                    <input
                      type="date"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-neutral-600 block mb-1">
                      Scheduled Time
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-neutral-200">
                <label className="text-xs font-black uppercase text-neutral-700 block mb-1.5">
                  Auction Duration Timer *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: '30s Flash', sec: 30 },
                    { label: '1 Minute', sec: 60 },
                    { label: '2 Minutes', sec: 120 },
                    { label: '5 Minutes', sec: 300 },
                  ].map((dur) => (
                    <button
                      key={dur.sec}
                      type="button"
                      onClick={() => setAuctionDuration(dur.sec)}
                      className={`py-2 px-1 text-center rounded-xl text-xs font-black cursor-pointer transition-all border ${
                        auctionDuration === dur.sec
                          ? 'bg-[#8941FF] text-white border-[#8941FF] shadow-xs'
                          : 'bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {dur.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Pricing in South African Rands (R) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                {listingType === 'sell-only' ? 'Fixed Price (Rands - R)' : 'Starting Bid (Rands - R)'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-sm font-black text-neutral-500 font-mono">
                  R
                </span>
                <input
                  type="number"
                  min="1"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="350"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-neutral-300 text-sm font-mono font-black text-neutral-900 focus:outline-none focus:border-black"
                />
              </div>
              <span className="text-[10px] text-neutral-500 mt-1 block">
                {listingType === 'sell-only'
                  ? 'âš¡ Buy Now price. Shoppers purchase immediately without bidding.'
                  : 'ðŸ”¨ Live auction floor opening bid amount.'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                {listingType === 'sell-only' ? 'Available Stock (Units)' : 'Item Classification'}
              </label>
              {listingType === 'sell-only' ? (
                <div>
                  <input
                    type="number"
                    min="1"
                    value={stockCount}
                    onChange={(e) => setStockCount(e.target.value)}
                    placeholder="1"
                    className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm font-mono font-black text-neutral-900 focus:outline-none focus:border-black"
                  />
                  <span className="text-[10px] text-neutral-400 mt-1 block">
                    Quantity ready for immediate fulfillment.
                  </span>
                </div>
              ) : (
                <div className="flex bg-neutral-100 p-1 rounded-xl border border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setType('Physical')}
                    className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      type === 'Physical' ? 'bg-black text-white shadow-xs' : 'text-neutral-600'
                    }`}
                  >
                    Physical Collectible
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('Digital')}
                    className={`flex-1 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      type === 'Digital' ? 'bg-black text-white shadow-xs' : 'text-neutral-600'
                    }`}
                  >
                    Digital STL / Asset
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Category & Subcategory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                Primary Category *
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
              >
                {MARKETPLACE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                Sub-Category *
              </label>
              <select
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
              >
                {selectedCatObj.subcategories.map((sub) => (
                  <optgroup key={sub.name} label={sub.name}>
                    <option value={sub.name}>All {sub.name}</option>
                    {sub.items?.map((item) => (
                      <option key={item} value={`${sub.name}: ${item}`}>
                        {sub.name}: {item}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* DYNAMIC FIELDS: MOTORS */}
          {category === 'Motors' && (
            <div className="bg-neutral-50 rounded-2xl p-4 sm:p-5 border border-neutral-300 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-black">directions_car</span>
                  <span className="text-xs font-black uppercase tracking-wider text-black">
                    Motors Technical Specifications
                  </span>
                </div>
                <span className="text-[10px] font-mono uppercase bg-black text-white px-2 py-0.5 rounded-full font-bold">
                  {motorType} Spec
                </span>
              </div>

              {/* Type Dropdown: Car, Boat, Motorcycle, Parts */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                  Motors Vehicle Type *
                </label>
                <select
                  value={motorType}
                  onChange={(e) => setMotorType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                >
                  <option value="Car">Car</option>
                  <option value="Boat">Boat</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Parts">Parts</option>
                </select>
              </div>

              {/* Make, Model, Year */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Make *
                  </label>
                  <input
                    type="text"
                    value={motorMake}
                    onChange={(e) => setMotorMake(e.target.value)}
                    placeholder={motorType === 'Boat' ? 'Yamaha' : 'Ford'}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Model *
                  </label>
                  <input
                    type="text"
                    value={motorModel}
                    onChange={(e) => setMotorModel(e.target.value)}
                    placeholder={motorType === 'Boat' ? '242X E-Series' : 'Mustang Fastback 390'}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Year *
                  </label>
                  <input
                    type="text"
                    value={motorYear}
                    onChange={(e) => setMotorYear(e.target.value)}
                    placeholder="1969"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Dynamic Mileage / Engine Hours & VIN / Hull ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    {motorType === 'Boat' ? 'Engine Hours *' : 'Mileage (km / mi) *'}
                  </label>
                  <input
                    type="text"
                    value={motorMileageOrHours}
                    onChange={(e) => setMotorMileageOrHours(e.target.value)}
                    placeholder={motorType === 'Boat' ? '68 Hours' : '42,500 mi'}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    {motorType === 'Boat' ? 'Hull ID *' : 'VIN (Vehicle Identification Number) *'}
                  </label>
                  <input
                    type="text"
                    value={motorVinOrHull}
                    onChange={(e) => setMotorVinOrHull(e.target.value)}
                    placeholder={motorType === 'Boat' ? 'YAM242XE21ZA' : '9F02S148201'}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold font-mono text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Transmission, Fuel Type, Condition */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Transmission *
                  </label>
                  <select
                    value={motorTransmission}
                    onChange={(e) => setMotorTransmission(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                  >
                    <option value="Manual">Manual</option>
                    <option value="Automatic">Automatic</option>
                    <option value="Dual-Clutch (PDK/DCT)">Dual-Clutch</option>
                    <option value="Direct Drive Jet">Direct Drive Jet</option>
                    <option value="N/A (Parts)">N/A (Parts)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Fuel Type *
                  </label>
                  <select
                    value={motorFuelType}
                    onChange={(e) => setMotorFuelType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Condition *
                  </label>
                  <select
                    value={motorCondition}
                    onChange={(e) => setMotorCondition(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                  >
                    <option value="Concours Restored">Concours Restored</option>
                    <option value="Excellent / Collector Grade">Excellent / Collector Grade</option>
                    <option value="Good Running Order">Good Running Order</option>
                    <option value="Barn Find / Project">Barn Find / Project</option>
                    <option value="Salvage / For Parts">Salvage / For Parts</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* DYNAMIC FIELDS: TECH */}
          {category === 'Tech' && (
            <div className="bg-neutral-50 rounded-2xl p-4 sm:p-5 border border-neutral-300 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-black">devices</span>
                  <span className="text-xs font-black uppercase tracking-wider text-black">
                    Tech Hardware Specifications
                  </span>
                </div>
                <span className="text-[10px] font-mono uppercase bg-black text-white px-2 py-0.5 rounded-full font-bold">
                  {techType} Device
                </span>
              </div>

              {/* Type Dropdown: Phone, Laptop, Camera, Audio, Gaming */}
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
                  Tech Category Type *
                </label>
                <select
                  value={techType}
                  onChange={(e) => setTechType(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                >
                  <option value="Phone">Phone</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Camera">Camera</option>
                  <option value="Audio">Audio</option>
                  <option value="Gaming">Gaming</option>
                </select>
              </div>

              {/* Brand & Model */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    value={techBrand}
                    onChange={(e) => setTechBrand(e.target.value)}
                    placeholder="Apple, Sony, Canon, DJI"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Model *
                  </label>
                  <input
                    type="text"
                    value={techModel}
                    onChange={(e) => setTechModel(e.target.value)}
                    placeholder="MacBook Pro 16 M3 Max, Alpha 7 IV"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Storage / Size & Battery Health (%) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Storage / Memory Size *
                  </label>
                  <input
                    type="text"
                    value={techStorageSize}
                    onChange={(e) => setTechStorageSize(e.target.value)}
                    placeholder="1TB NVMe SSD â€¢ 48GB RAM"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Battery Health (%) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={techBatteryHealth}
                    onChange={(e) => setTechBatteryHealth(e.target.value)}
                    placeholder="100"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Connectivity & Condition */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Connectivity *
                  </label>
                  <input
                    type="text"
                    value={techConnectivity}
                    onChange={(e) => setTechConnectivity(e.target.value)}
                    placeholder="Wi-Fi 6E, 5G Cellular, Bluetooth 5.3"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-900 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-700 mb-1">
                    Hardware Condition *
                  </label>
                  <select
                    value={techCondition}
                    onChange={(e) => setTechCondition(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold text-neutral-800 focus:outline-none focus:border-black bg-white"
                  >
                    <option value="Brand New Factory Sealed">Brand New Factory Sealed</option>
                    <option value="Open Box Like New">Open Box Like New</option>
                    <option value="Grade A Pristine">Grade A Pristine</option>
                    <option value="Grade B Minor Wear">Grade B Minor Wear</option>
                    <option value="Fair / Functional">Fair / Functional</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
              Collector Provenance &amp; Details
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State condition, edition numbers, grading (PSA/BGS/CGC), materials, and rarity factors..."
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-xs text-neutral-800 focus:outline-none focus:border-black resize-none"
            />
          </div>

          {/* Storefront Sections Tagging */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-700 mb-1">
              Storefront Sections
            </label>
            <p className="text-[11px] text-neutral-500 mb-2">
              Select which curated sections on your custom storefront should feature this item.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STOREFRONT_COLLECTION_OPTIONS.map((opt) => {
                const isSelected = collections.includes(opt.tag);
                return (
                  <label
                    key={opt.tag}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#16161C] border-[#8941FF] text-[#8941FF]'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {
                        setCollections((prev) =>
                          prev.includes(opt.tag)
                            ? prev.filter((c) => c !== opt.tag)
                            : [...prev, opt.tag]
                        );
                      }}
                      className="accent-[#8941FF]"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Escrow & Trust Guarantee Note */}
          <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-neutral-600 leading-relaxed">
              <strong className="text-neutral-900 block mb-0.5">
                Blaka Protected Escrow Listing
              </strong>
              When your item sells in a live auction or flash drop, winning funds are deposited immediately into the smart escrow vault. Payout is released to your South African bank account upon delivery scan confirmation.
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-3 rounded-full text-xs font-bold text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-8 py-3.5 bg-black hover:bg-neutral-900 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-full shadow-lg transition-all cursor-pointer flex items-center gap-2"
            >
              <Tag className="w-4 h-4" />
              <span>
                {listingType === 'sell-only'
                  ? 'Publish Live Now (Buy Now)'
                  : 'Save Lot & Schedule Live Show'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
