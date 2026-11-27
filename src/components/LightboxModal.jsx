import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Heart, X, Image as ImageIcon } from 'lucide-react';

export default function LightboxModal({ memories, selectedItem, onSelect, onClose, onLike }) {
  const [failed, setFailed] = useState(false);
  const touchStartX = useRef(null);

  const currentIndex = selectedItem
    ? memories.findIndex((m) => m.id === selectedItem.id)
    : -1;

  useEffect(() => {
    setFailed(false);
  }, [selectedItem?.id]);

  useEffect(() => {
    if (!selectedItem) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && memories.length > 1) {
        const prevIdx = (currentIndex - 1 + memories.length) % memories.length;
        onSelect(memories[prevIdx]);
      }
      if (e.key === 'ArrowRight' && memories.length > 1) {
        const nextIdx = (currentIndex + 1) % memories.length;
        onSelect(memories[nextIdx]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedItem, currentIndex, memories, onClose, onSelect]);

  if (!selectedItem) return null;

  const goPrev = () => {
    const prevIdx = (currentIndex - 1 + memories.length) % memories.length;
    onSelect(memories[prevIdx]);
  };

  const goNext = () => {
    const nextIdx = (currentIndex + 1) % memories.length;
    onSelect(memories[nextIdx]);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || memories.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 45) goPrev();
    if (delta < -45) goNext();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={selectedItem.caption}
      className="fixed inset-0 z-50 bg-stone-950/92 backdrop-blur-xs flex items-center justify-center p-2 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl bg-stone-900 rounded-xl sm:rounded-2xl overflow-hidden border border-stone-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 border-b border-stone-800">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] sm:text-xs text-amber-400 tabular-nums truncate">
              {selectedItem.year}
              <span aria-hidden="true" className="mx-1.5 sm:mx-2 text-stone-600">·</span>
              <span className="text-stone-400">{selectedItem.dateLabel}</span>
            </p>
            <h3 className="font-display text-sm sm:text-lg font-semibold text-white truncate">
              {selectedItem.caption}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onLike(selectedItem.id)}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-mono text-stone-200 tabular-nums cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              {selectedItem.likes}
            </button>

            {selectedItem.driveUrl && (
              <a
                href={selectedItem.driveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Drive</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo viewer"
              className="p-1.5 sm:p-2 rounded-lg text-stone-300 hover:text-white hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative bg-black flex items-center justify-center min-h-[240px] sm:min-h-[340px] max-h-[75vh] sm:max-h-[72vh]"
        >
          {selectedItem.mediaType === 'video' ? (
            <video src={selectedItem.url} controls autoPlay className="max-h-[75vh] sm:max-h-[72vh] w-full object-contain" />
          ) : !failed ? (
            <img
              src={selectedItem.url}
              alt={selectedItem.caption}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className="max-h-[75vh] sm:max-h-[72vh] w-auto max-w-full object-contain"
            />
          ) : (
            <div className="p-8 sm:p-12 text-center text-stone-400">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 text-amber-400/70" />
              <p>{selectedItem.caption}</p>
            </div>
          )}

          {memories.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous memory"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-stone-900/80 hover:bg-stone-800 text-white border border-stone-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next memory"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-stone-900/80 hover:bg-stone-800 text-white border border-stone-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}