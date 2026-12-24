import React, { useState, useEffect } from 'react';
import { Star, X } from 'lucide-react';
import { CurrentUser, PlatformReview } from '../types';
import { submitPlatformReview } from '../services/apiClient';

interface PlatformReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: CurrentUser | null;
  onReviewSubmitted: (review: PlatformReview) => void;
  showToast?: (msg: string, icon?: string) => void;
}

export default function PlatformReviewsModal({
  isOpen,
  onClose,
  currentUser,
  onReviewSubmitted,
  showToast,
}: PlatformReviewsModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState<string>(currentUser?.name || '');
  const [authorRole, setAuthorRole] = useState<'Buyer' | 'Seller' | 'Collector'>(
    currentUser?.isSeller || currentUser?.role === 'seller' ? 'Seller' : 'Buyer'
  );
  const [headline, setHeadline] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      if (currentUser?.name && !authorName) {
        setAuthorName(currentUser.name);
      }
      if (currentUser?.isSeller || currentUser?.role === 'seller') {
        setAuthorRole('Seller');
      }
    }
  }, [isOpen, currentUser?.name, currentUser?.isSeller, currentUser?.role]);

  if (!isOpen) return null;

  const activeStar = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!authorName.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (comment.trim().length < 4) {
      setErrorMsg('Please share a few words about your experience on Blaka.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitPlatformReview({
        authorName: authorName.trim(),
        authorHandle: currentUser?.handle || undefined,
        authorRole,
        rating,
        headline: headline.trim() || undefined,
        comment: comment.trim(),
      });
      if (!res.ok || !res.review) {
        setErrorMsg(res.error || 'Could not submit your rating right now.');
        return;
      }
      onReviewSubmitted(res.review);
      setHeadline('');
      setComment('');
      showToast?.('Thank you! Your honest Blaka review is now live.', 'star');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white text-[#0A0A0A] rounded-3xl border border-neutral-200 shadow-2xl p-6 sm:p-7 space-y-5 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8941FF] block">
              Rate Blaka
            </span>
            <h3 className="text-xl font-black text-[#0A0A0A] tracking-tight mt-0.5">
              Share your honest review
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Every rating is published transparently on Blakaâ€”good or critical.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 cursor-pointer shrink-0"
            aria-label="Close rating modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Interactive 1-5 Star Selector */}
          <div className="p-4 rounded-2xl bg-[#000000] border border-[#8941FF]/15 text-center space-y-2">
            <span className="text-xs font-bold text-[#8941FF] block">
              Tap a star to rate the Blaka app
            </span>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                  aria-label={`Rate ${star} out of 5 stars`}
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= activeStar
                        ? 'fill-[#0A0A0A] text-[#0A0A0A]'
                        : 'text-neutral-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-xs font-mono font-bold text-[#0A0A0A] block">
              {activeStar}.0 / 5.0 Â·{' '}
              {activeStar === 5
                ? 'Outstanding'
                : activeStar === 4
                ? 'Very Good'
                : activeStar === 3
                ? 'Solid'
                : activeStar === 2
                ? 'Needs Work'
                : 'Poor Experience'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Your Name
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Thabo M."
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                I use Blaka as a
              </label>
              <select
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value as 'Buyer' | 'Seller' | 'Collector')}
                className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-bold outline-none focus:border-[#0A0A0A]"
              >
                <option value="Buyer">Buyer</option>
                <option value="Seller">Seller</option>
                <option value="Collector">Collector</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Short Summary (Optional)
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Smooth live bidding and fast PUDO delivery"
              className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Your Review
            </label>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others what stood outâ€”or what we should improve..."
              className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs outline-none focus:border-[#0A0A0A]"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-red-600">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-[#8941FF] disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Publishing...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
