import React, { useState, useRef } from 'react';
import { 
  ArrowLeft, 
  Upload, 
  Loader2, 
  RotateCcw, 
  Sparkles, 
  Globe, 
  ExternalLink, 
  CheckCircle2, 
  Search, 
  Link2,
  FileText
} from 'lucide-react';
import { ScanResultData } from '../types';
import { getAuthHeaders, resolveApiUrl } from '../services/apiClient';

export type ScannerMode = 'Collectibles' | 'Clearout';
export type InputTab = 'image' | 'scraper';

interface ScannerViewProps {
  onBack: () => void;
  onScanComplete: (result: ScanResultData) => void;
  showToast?: (message: string, icon?: string) => void;
}

export async function analyzeImage(
  image: string,
  description: string,
  mode: ScannerMode
): Promise<ScanResultData> {
  const authHeaders = await getAuthHeaders();
  const response = await fetch(resolveApiUrl('/api/scanner/analyze'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      image,
      description: description.trim(),
      mode,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.ok || !payload?.result) {
    throw new Error(
      payload?.error || `Appraisal service returned an error (${response.status}). Please retry.`
    );
  }

  return {
    ...payload.result,
    imagePreview: image,
  } as ScanResultData;
}

export default function ScannerView({
  onBack,
  onScanComplete,
  showToast,
}: ScannerViewProps) {
  const [mode, setMode] = useState<ScannerMode>('Collectibles');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [description, setDescription] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleBoxClick = () => {
    if (!selectedImage && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Url = event.target?.result as string;
        setSelectedImage(base64Url);
        if (showToast) {
          showToast('Photo uploaded successfully! Ready to auto-scrape comps.', 'check_circle');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRetake = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Run photo scan with AI appraisal & auto web scraper
  const handleScanItem = async () => {
    if (!selectedImage || isAnalyzing) return;
    setIsAnalyzing(true);
    if (showToast) {
      showToast('Analyzing photo & auto-scraping live comps in ZAR...', 'search');
    }
    try {
      const result = await analyzeImage(selectedImage, description, mode);
      if (!result || (!(result as any).item_name && !(result as any).item_type)) {
        throw new Error('No item data could be recognized from this photo.');
      }
      setIsAnalyzing(false);
      onScanComplete(result);
    } catch (err: any) {
      setIsAnalyzing(false);
      if (showToast) {
        showToast(
          err?.message || 'Appraisal could not identify the item. Please enter a brief description or use a clearer photo.',
          'error'
        );
      }
    }
  };

  return (
    <div className="min-h-full bg-white text-black flex flex-col items-center justify-between p-4 sm:p-6 pb-28 antialiased selection:bg-black selection:text-white">
      {/* Top Header */}
      <div className="w-full max-w-md space-y-4">
        {/* Title bar with Back arrow */}
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-full hover:bg-neutral-100 text-black transition-colors cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black tracking-tight uppercase text-black">
              Appraise Item
            </h1>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
              Instant Market Valuation &amp; Sold Comps (ZAR)
            </p>
          </div>
          <div className="w-6" /> {/* Balance spacer */}
        </div>

        {/* Mode Toggle Switch: Collectibles vs Clearout */}
        <div className="bg-neutral-100 p-1 rounded-full flex items-center border border-neutral-200">
          <button
            type="button"
            onClick={() => setMode('Collectibles')}
            className={`flex-1 py-1.5 px-3 rounded-full text-xs font-black transition-all cursor-pointer ${
              mode === 'Collectibles'
                ? 'bg-black text-white shadow-xs'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            Collectibles
          </button>
          <button
            type="button"
            onClick={() => setMode('Clearout')}
            className={`flex-1 py-1.5 px-3 rounded-full text-xs font-black transition-all cursor-pointer ${
              mode === 'Clearout'
                ? 'bg-black text-white shadow-xs'
                : 'text-neutral-600 hover:text-black'
            }`}
          >
            Clearout
          </button>
        </div>

        {/* Integrated Appraisal Status Badge (Sources hidden) */}
        <div className="px-3 py-2 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-center flex items-center justify-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <p className="text-[11px] text-emerald-950 font-bold">
            Appraisal Engine Active: Snap or upload an item to retrieve real-time market sold comps in ZAR.
          </p>
        </div>
      </div>

      {/* Main Content Area: Photo Snap */}
      <div className="w-full max-w-md my-4 space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Large Dashed Box */}
        <div
          onClick={handleBoxClick}
          className={`w-full aspect-square rounded-3xl border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all select-none ${
            selectedImage
              ? 'border-neutral-300 bg-neutral-900 shadow-md'
              : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100/80 hover:border-black cursor-pointer'
          }`}
        >
          {selectedImage ? (
            <>
              <img
                src={selectedImage}
                alt="Item to scan"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={handleRetake}
                className="absolute top-4 right-4 bg-white/95 hover:bg-white text-black px-4 py-2 rounded-full text-xs font-black flex items-center gap-1.5 shadow-lg border border-neutral-200 cursor-pointer transition-transform active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5 text-black" />
                <span>Retake</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <div className="w-16 h-16 rounded-full bg-neutral-200/70 flex items-center justify-center mb-4 text-black transition-transform group-hover:scale-110">
                <Upload className="w-8 h-8" />
              </div>
              <p className="text-sm font-black text-black">
                Tap to snap or upload photos
              </p>
              <p className="text-xs text-neutral-400 mt-1">
                Auto-scrapes real-time secondary market comps in ZAR
              </p>
            </div>
          )}
        </div>

        {/* Input Field: Description / Optional details */}
        <div className="space-y-1">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional details (e.g., 1974 Rolex 5513, Charizard PSA 9, condition)"
            className="w-full px-4 py-3 bg-neutral-100 border border-neutral-200 rounded-full text-xs text-black placeholder-neutral-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-black focus:border-black transition-all font-medium"
          />
        </div>
      </div>

      {/* Action Button */}
      <div className="w-full max-w-md pt-2 space-y-2">
        <button
          type="button"
          disabled={!selectedImage || isAnalyzing}
          onClick={handleScanItem}
          className={`w-full py-4 px-6 rounded-full text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
            !selectedImage || isAnalyzing
              ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed shadow-none'
              : 'bg-black hover:bg-neutral-900 active:scale-[0.99] text-white shadow-black/15'
          }`}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Appraising &amp; Fetching Sold Comps...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Appraise Item (ZAR)</span>
            </>
          )}
        </button>
        <p className="text-[10px] text-neutral-400 text-center font-medium">
          Verified secondary market valuations &amp; sold comps in South African Rands
        </p>
      </div>
    </div>
  );
}
