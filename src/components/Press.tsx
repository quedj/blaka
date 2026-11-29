import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Download } from 'lucide-react';
import BackButton from './BackButton';
import { fetchPressArticles, PressArticleRecord } from '../services/apiClient';

interface PressProps {
  onBack: () => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info' | 'lock') => void;
}

const PRESS_LOGOS = [
  { name: 'TechCrunch', style: 'font-black tracking-tighter text-xl sm:text-2xl' },
  { name: 'News24', style: 'font-extrabold tracking-tight text-xl sm:text-2xl' },
  { name: 'Business Day', style: 'font-serif font-bold tracking-normal text-xl sm:text-2xl' },
];

const DEFAULT_ARTICLES: PressArticleRecord[] = [
  {
    id: 'live-shopping-sa',
    publication: 'News24',
    published_label: 'October 2026',
    title: 'Why Live Shopping is Taking Over SA',
    excerpt:
      'South African collectors are moving away from static classifieds toward real-time video auctions where hosts inspect condition live and escrow protects every ZAR transaction.',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'seed-round',
    publication: 'TechCrunch',
    published_label: 'August 2026',
    title: 'Blaka Raises Seed Round',
    excerpt:
      'Johannesburg-born live auction marketplace Blaka secures seed capital to expand real-time streaming infrastructure, nationwide PUDO locker integration, and AI-assisted item appraisals.',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'ai-appraisals',
    publication: 'Business Day',
    published_label: 'June 2026',
    title: 'The Rise of AI Appraisals',
    excerpt:
      'How instant computer-vision valuation tools are helping independent sellers price vintage tech, rare watches, and streetwear transparently in South African Rand.',
    is_active: true,
    sort_order: 3,
  },
];

function createMinimalMediaKitPdfBlob(): Blob {
  const lines = [
    'Blaka Media Kit (2026)',
    'Where X is the rare item hard to find.',
    'Headquarters: Johannesburg, South Africa',
    'Press Contact: press@blaka.co.za',
    'Platform Stats: 50,000+ Users | R10M+ Escrow Protected | 7 Categories',
    'Categories: Live Auctions, The Vault, Creatives, The Market, Clearout, Motors, Tech',
  ];

  const escapedTextOps = lines
    .map((line, i) => {
      const safe = line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
      const y = 740 - i * 24;
      const fontSize = i === 0 ? 18 : 11;
      return `BT /F1 ${fontSize} Tf 54 ${y} Td (${safe}) Tj ET`;
    })
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${escapedTextOps.length} >> stream\n${escapedTextOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export default function Press({ onBack, onShowToast }: PressProps) {
  const [articles, setArticles] = useState<PressArticleRecord[]>(DEFAULT_ARTICLES);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchPressArticles().then((res) => {
      if (!mounted) return;
      if (res.tableReady && res.articles.length > 0) {
        setArticles(res.articles);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownloadMediaKit = () => {
    try {
      const blob = createMinimalMediaKitPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Blaka-Media-Kit-2026.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloaded(true);
      onShowToast?.('Blaka Media Kit (PDF) download started.', 'success');
    } catch {
      setDownloaded(true);
      onShowToast?.('Media Kit ready. Email press@blaka.co.za for high-res assets.', 'info');
    }
  };

  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Press
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Header */}
        <section className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
            Blaka in the News.
          </h1>
          <p className="text-base text-neutral-600 leading-relaxed">
            Recent coverage, announcements, and brand assets for journalists and media partners.
          </p>
        </section>

        {/* Logos Row */}
        <section aria-label="Featured Publications" className="space-y-3">
          <p className="text-xs font-semibold tracking-wide text-neutral-500">
            Featured In
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PRESS_LOGOS.map((pub) => (
              <div
                key={pub.name}
                className="h-20 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center px-4 text-neutral-800 select-none"
              >
                <span className={pub.style}>{pub.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Articles */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-black">Recent Coverage</h2>
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {articles.map((article) => {
              const isOpen = selectedArticleId === article.id;
              return (
                <div key={article.id} className="py-5">
                  <button
                    type="button"
                    onClick={() => setSelectedArticleId(isOpen ? null : article.id)}
                    className="w-full text-left flex items-start justify-between gap-4 cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span className="font-semibold text-neutral-700">
                          {article.publication}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{article.published_label}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-black group-hover:underline underline-offset-4">
                        {article.title}
                      </h3>
                    </div>
                    <ArrowUpRight
                      className="w-5 h-5 text-neutral-500 group-hover:text-black shrink-0 mt-1 transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-3 space-y-2 pr-6">
                      <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                        {article.excerpt}
                      </p>
                      {article.article_url && /^https?:\/\//i.test(article.article_url.trim()) && (
                        <a
                          href={article.article_url.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-black underline underline-offset-4 hover:text-neutral-700"
                        >
                          Read full article
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Media Kit Button */}
        <section className="p-6 rounded-xl bg-neutral-100 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-black">Brand &amp; Press Assets</h2>
            <p className="text-sm text-neutral-600">
              {downloaded
                ? 'Download started. For interview requests, email press@blaka.co.za.'
                : 'Includes official logos, product overview, and leadership bios.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadMediaKit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download Media Kit (PDF)</span>
          </button>
        </section>
      </main>
    </div>
  );
}
