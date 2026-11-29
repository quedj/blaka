import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Gavel,
  Wallet,
  Package,
  SlidersHorizontal,
} from 'lucide-react';
import BackButton from './BackButton';
import { fetchHelpFaqs } from '../services/apiClient';

interface HelpCenterProps {
  onBack: () => void;
  onNavigateContact?: () => void;
}

interface HelpCategory {
  id: string;
  title: string;
  description: string;
  articleCount: string;
  icon: React.ComponentType<{ className?: string }>;
  guidance: string[];
}

interface FaqItem {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
}

const CATEGORIES: HelpCategory[] = [
  {
    id: 'buying',
    title: 'Buying & Bidding',
    description: 'Live auction rules, sudden-death timers, and max bids.',
    articleCount: '12 guides',
    icon: Gavel,
    guidance: [
      'Every live bid placed during a drop is binding once confirmed.',
      'Bids placed in the final 5 seconds trigger sudden-death extension.',
      'Verified buyers unlock instant one-tap live bidding and timed auction offers.',
    ],
  },
  {
    id: 'selling',
    title: 'Selling & Payouts',
    description: 'Seller verification, studio onboarding, and ZAR payouts.',
    articleCount: '9 guides',
    icon: Wallet,
    guidance: [
      'Apply in-app with your store details, SA ID or passport, and banking info.',
      'Once approved by Admin, complete Seller Onboarding to host live rooms.',
      'Payouts release to your nominated South African bank account after delivery confirmation.',
    ],
  },
  {
    id: 'shipping',
    title: 'Shipping & Escrow',
    description: 'PUDO lockers, The Courier Guy tracking, and Escrow holds.',
    articleCount: '8 guides',
    icon: Package,
    guidance: [
      'Buyer payments stay locked in Blaka ZAR Escrow until parcel delivery.',
      'Sellers dispatch within 48 business hours via PUDO or The Courier Guy.',
      'Inspect your parcel on arrival and confirm delivery or open a dispute within 48 hours.',
    ],
  },
  {
    id: 'account',
    title: 'Account Settings',
    description: 'Email verification, security, addresses, and deletion.',
    articleCount: '7 guides',
    icon: SlidersHorizontal,
    guidance: [
      'Verify your email once via the signup link to upgrade from Guest to Buyer access.',
      'Update shipping addresses, payment cards, and courier preferences anytime in Settings.',
      'Account deletion permanently removes your profile, auth record, and marketing list entry.',
    ],
  },
];

const DEFAULT_TRENDING_FAQS: FaqItem[] = [
  {
    id: 'escrow-work',
    categoryId: 'shipping',
    question: 'How does Escrow work?',
    answer:
      'When you win an auction or complete a Buy Now checkout, Blaka holds your ZAR payment securely in Escrow rather than sending it straight to the seller. Funds are only released once courier tracking confirms delivery and the inspection window closes without an open dispute.',
  },
  {
    id: 'cancel-bid',
    categoryId: 'buying',
    question: 'How do I cancel a bid?',
    answer:
      'Live and timed auction bids on Blaka are binding commitments to keep bidding fair for all collectors. If you placed an accidental bid due to a verified technical error, contact Support immediately before the auction closes so our moderation team can review the request.',
  },
  {
    id: 'get-paid',
    categoryId: 'selling',
    question: 'When do I get paid?',
    answer:
      'Seller payouts are initiated as soon as the buyer confirms delivery or the 48-hour post-delivery verification period elapses with no dispute. Net ZAR proceeds settle directly into your verified South African bank account within 1–2 business days.',
  },
];

export default function HelpCenter({ onBack, onNavigateContact }: HelpCenterProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_TRENDING_FAQS);
  const [openFaqId, setOpenFaqId] = useState<string | null>('escrow-work');

  useEffect(() => {
    let mounted = true;
    fetchHelpFaqs().then((res) => {
      if (!mounted) return;
      if (res.tableReady && res.faqs.length > 0) {
        const mapped = res.faqs.map((f) => ({
          id: f.id,
          categoryId: f.category_id || 'buying',
          question: f.question,
          answer: f.answer,
        }));
        setFaqs(mapped);
        setOpenFaqId(mapped[0]?.id || null);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const query = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!query) return CATEGORIES;
    return CATEGORIES.filter(
      (cat) =>
        cat.title.toLowerCase().includes(query) ||
        cat.description.toLowerCase().includes(query) ||
        cat.guidance.some((g) => g.toLowerCase().includes(query))
    );
  }, [query]);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchesCategory = !selectedCategoryId || faq.categoryId === selectedCategoryId;
      const matchesQuery =
        !query ||
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [faqs, query, selectedCategoryId]);

  const activeCategory = selectedCategoryId
    ? CATEGORIES.find((c) => c.id === selectedCategoryId) || null
    : null;

  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Help Center
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Hero + Large Search Bar */}
        <section className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
              Help Center
            </h1>
            <p className="text-base text-neutral-600 leading-relaxed">
              Find clear answers on live auctions, escrow protection, shipping, and account management.
            </p>
          </div>

          <div className="relative">
            <Search
              className="w-5 h-5 text-neutral-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="How can we help?"
              aria-label="How can we help?"
              className="w-full h-14 pl-12 pr-4 rounded-xl bg-neutral-100 border border-neutral-200 text-base text-black placeholder:text-neutral-500 focus:bg-white focus:border-black focus:outline-none transition-colors"
            />
          </div>
        </section>

        {/* 4 Category Cards Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-black tracking-tight">Browse Topics</h2>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="text-xs font-semibold text-neutral-600 hover:text-black underline underline-offset-4 cursor-pointer"
              >
                Show all topics
              </button>
            )}
          </div>

          {filteredCategories.length === 0 ? (
            <div className="p-6 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-600">
              No help topics matched "{searchQuery}". Try another keyword or contact our support team.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredCategories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                    }
                    className={`text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-3 ${
                      isSelected
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-neutral-200 hover:border-black hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-black'}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-xs ${
                          isSelected ? 'text-neutral-300' : 'text-neutral-500'
                        }`}
                      >
                        {cat.articleCount}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold">{cat.title}</h3>
                      <p
                        className={`text-sm leading-relaxed ${
                          isSelected ? 'text-neutral-300' : 'text-neutral-600'
                        }`}
                      >
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Category Quick Summary */}
          {activeCategory && (
            <div className="p-5 rounded-xl bg-neutral-100 border border-neutral-200 space-y-3">
              <h3 className="text-sm font-bold text-black">{activeCategory.title} — Key Essentials</h3>
              <ul className="space-y-2 text-sm text-neutral-700 list-disc pl-5">
                {activeCategory.guidance.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Trending FAQs */}
        <section className="space-y-4 pt-2 border-t border-neutral-200">
          <h2 className="text-lg font-bold text-black tracking-tight">Trending FAQs</h2>

          {filteredFaqs.length === 0 ? (
            <p className="text-sm text-neutral-600">
              No trending FAQs match this filter. Clear your filter to see all common questions.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 border-y border-neutral-200">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      aria-expanded={isOpen}
                    >
                      <span className="text-base font-semibold text-black group-hover:underline underline-offset-4">
                        {faq.question}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-black shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-neutral-500 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="pb-5 pr-8 text-sm sm:text-base text-neutral-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quiet Footer CTA */}
        {onNavigateContact && (
          <section className="p-6 rounded-xl bg-neutral-100 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-black">Still need assistance?</h3>
              <p className="text-sm text-neutral-600">
                Reach our South African support team directly.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateContact}
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-black hover:bg-neutral-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Contact Us
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
