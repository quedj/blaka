import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  onClick: () => void;
  label?: string;
}

export default function BackButton({
  onClick,
  label = 'Back to Home Feed',
}: BackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 min-h-[44px] px-3 -ml-3 rounded-lg text-sm font-semibold text-black hover:bg-neutral-100 active:bg-neutral-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black whitespace-nowrap shrink-0"
      aria-label={label}
    >
      <ArrowLeft className="w-4 h-4 stroke-[2.25] shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
