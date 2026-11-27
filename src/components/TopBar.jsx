import React from 'react';

export default function TopBar({ teamName, onOpenWishModal }) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Picture + Brand Wordmark */}
        <a
          href="#home"
          className="inline-flex items-center gap-3 font-display text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-600 rounded"
        >
          <img
            src="/favicon.png"
            alt={teamName}
            className="w-10 h-8 rounded-full object-cover border border-stone-350 shadow-xs shrink-0"
          />
          <span>{teamName}</span>
        </a>

        {/* Zone 2: Clean single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          <a
            href="#home"
            className="hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <a
            href="#memories"
            className="hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Our Memories
          </a>
          <a
            href="#timeline"
            className="hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Timeline
          </a>
          <a
            href="#notes"
            className="hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Leave a Note
          </a>
          <a
            href="#video"
            className="hover:text-stone-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Watch Video
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenWishModal}
            className="px-4 py-2 text-sm font-medium text-white bg-stone-900 hover:bg-stone-800 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            Send Well Wishes
          </button>
        </div>
      </div>
    </header>
  );
}