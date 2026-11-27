import React, { useState } from 'react';
import { Heart, Play, FolderOpen, Image as ImageIcon } from 'lucide-react';

const POLAROID_TILTS = [
  '-rotate-2',
  'rotate-2 translate-y-2',
  '-rotate-1',
  'rotate-3 -translate-y-1',
];

function PolaroidCard({ item, tiltClass, onSelect, onLike }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`group bg-white p-2.5 pb-4 rounded-sm shadow-[0_8px_24px_rgba(28,25,23,0.08)] border border-stone-200/80 transition-transform duration-200 hover:scale-[1.03] hover:z-20 ${tiltClass}`}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="block w-full aspect-[4/3] overflow-hidden bg-stone-100 relative cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600"
      >
        {!failed ? (
          <img
            src={item.thumbnailUrl || item.url}
            alt={item.caption}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100 text-stone-500 p-3 text-center">
            <ImageIcon className="w-6 h-6 mb-1.5 text-amber-700/60" />
            <span className="text-xs font-medium text-stone-700 line-clamp-2">{item.caption}</span>
          </div>
        )}
      </button>

      <div className="mt-2.5 px-1 flex items-center justify-between gap-2">
        <span className="font-display italic text-sm text-stone-800 truncate">
          {item.caption}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onLike(item.id);
          }}
          aria-label={`Send appreciation to ${item.caption}`}
          className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-stone-500 hover:text-rose-600 transition-colors shrink-0 cursor-pointer py-0.5 px-1 rounded"
        >
          <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
          <span>{item.likes}</span>
        </button>
      </div>
    </div>
  );
}

export default function HeroCollage({
  config,
  memories,
  notesCount,
  source,
  onSelectMemory,
  onLikeMemory,
  onOpenSetup,
  onPlayVideo,
}) {
  const featured = memories.slice(0, 4);

  return (
    <section id="home" className="border-b border-stone-200/80 bg-gradient-to-b from-[#FAF8F4] to-[#F4EFE6]">
      <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-sm font-medium text-amber-800 tracking-wide mb-3">
              {config.headlineKicker}
              <span aria-hidden="true" className="mx-2 text-stone-400">·</span>
              <span className="font-mono tabular-nums text-stone-600">{config.yearsRange}</span>
            </p>

            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-stone-900 leading-[1.1] text-balance mb-5">
              {config.headlineTitle}
            </h1>

            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mb-8">
              {config.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPlayVideo}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Tribute Reel
              </button>

              <button
                type="button"
                onClick={onOpenSetup}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 bg-white hover:bg-stone-50 border border-stone-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <FolderOpen className="w-4 h-4 text-amber-700" />
                {source === 'google-drive' ? 'Change Drive Folder' : 'Connect Google Drive'}
              </button>
            </div>
          </div>

          {/* Right Column: Polaroid Collage */}
          <div className="lg:col-span-7 flex items-center">
            {featured.length > 0 ? (
              <div className="w-full grid grid-cols-2 gap-4 sm:gap-6 p-2 sm:p-4">
                {featured.map((item, idx) => (
                  <PolaroidCard
                    key={item.id}
                    item={item}
                    tiltClass={POLAROID_TILTS[idx % POLAROID_TILTS.length]}
                    onSelect={onSelectMemory}
                    onLike={onLikeMemory}
                  />
                ))}
              </div>
            ) : (
              <div className="w-full min-h-[320px] rounded-xl border border-dashed border-stone-300 bg-white/60 flex flex-col items-center justify-center p-8 text-center">
                <ImageIcon className="w-8 h-8 text-stone-400 mb-3" />
                <p className="font-display text-lg font-semibold text-stone-800">
                  No photos found in this folder yet
                </p>
                <p className="text-sm text-stone-500 mt-1 max-w-sm">
                  Upload photos or videos to your public Google Drive folder and refresh to populate the Polaroid wall.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Key Summary Row Below Split */}
        <div className="mt-12 pt-8 border-t border-stone-200/90 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-stone-500">Captured Moments</p>
            <p className="mt-1 text-2xl font-display font-bold text-stone-900 tabular-nums">
              {memories.length} {memories.length === 1 ? 'Memory' : 'Memories'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Journey Span</p>
            <p className="mt-1 text-2xl font-display font-bold text-stone-900 tabular-nums">
              {config.yearsRange}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Team Farewell Notes</p>
            <p className="mt-1 text-2xl font-display font-bold text-stone-900 tabular-nums">
              {notesCount} {notesCount === 1 ? 'Note' : 'Notes'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-stone-500">Photo Stream Source</p>
            <p className="mt-1 text-base font-semibold text-stone-900 truncate">
              {source === 'google-drive' ? 'Public Google Drive' : 'Sample Tribute Roll'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
