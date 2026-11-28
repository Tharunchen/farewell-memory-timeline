import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  FolderOpen,
  Heart,
  Image as ImageIcon,
  Info,
  Play,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB per file for Apps Script

function TimelineThumbnail({ item, onSelect }) {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group block w-full aspect-[4/3] rounded-lg overflow-hidden bg-stone-100 border border-stone-200 relative cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600"
    >
      {!failed ? (
        <img
          src={item.thumbnailUrl || item.url}
          alt={item.caption}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-stone-100 text-stone-500 p-3">
          <ImageIcon className="w-5 h-5 mb-1 text-amber-700/60" />
          <span className="text-xs text-stone-700 truncate max-w-full">{item.caption}</span>
        </div>
      )}
      {item.mediaType === 'video' && (
        <span className="absolute bottom-2 right-2 bg-stone-950/80 text-white px-2 py-0.5 rounded text-xs font-medium inline-flex items-center gap-1">
          <Film className="w-3 h-3" /> Video
        </span>
      )}
    </button>
  );
}

function Showcase3DView({ memories, onSelectMemory, onLikeMemory, onJumpToItem }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const touchStartX = useRef(null);

  useEffect(() => {
    if (activeIdx >= memories.length) {
      setActiveIdx(0);
    }
  }, [memories.length, activeIdx]);

  if (memories.length === 0) return null;

  const prevIdx = (activeIdx - 1 + memories.length) % memories.length;
  const nextIdx = (activeIdx + 1) % memories.length;
  const current = memories[activeIdx];
  const prevItem = memories.length > 1 ? memories[prevIdx] : null;
  const nextItem = memories.length > 2 ? memories[nextIdx] : memories.length === 2 ? memories[prevIdx] : null;

  const goPrev = () => setActiveIdx((i) => (i - 1 + memories.length) % memories.length);
  const goNext = () => setActiveIdx((i) => (i + 1) % memories.length);

  return (
    <div
      className="mt-8 sm:mt-10 rounded-2xl bg-gradient-to-br from-stone-900 via-[#241B14] to-stone-900 border border-stone-800 p-5 sm:p-10 overflow-hidden relative"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || memories.length <= 1) return;
        const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (delta > 40) goPrev();
        if (delta < -40) goNext();
      }}
    >
      {/* Warm ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[480px] h-[260px] rounded-full bg-amber-500/15 blur-3xl"
      />

      <div className="showcase-stage relative flex items-center justify-center min-h-[340px] sm:min-h-[430px] gap-4">
        {/* Left angled preview (desktop/tablet) */}
        {prevItem && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous memory"
            className="hidden md:block w-56 lg:w-64 shrink-0 bg-white/95 p-2.5 pb-4 rounded-md shadow-xl opacity-60 hover:opacity-90 transition-all duration-500 cursor-pointer"
            style={{ transform: 'rotateY(24deg) scale(0.84) translateX(12px)' }}
          >
            <div className="aspect-[4/3] overflow-hidden rounded-sm bg-stone-200">
              <img
                src={prevItem.thumbnailUrl || prevItem.url}
                alt={prevItem.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="mt-2 font-display italic text-xs text-stone-700 truncate">{prevItem.caption}</p>
          </button>
        )}

        {/* Center active 3D Polaroid */}
        <div className="showcase-card-center relative z-20 w-full max-w-[330px] sm:max-w-[400px] bg-white p-3 sm:p-4 pb-5 rounded-md border border-stone-200">
          <button
            type="button"
            onClick={() => onSelectMemory(current)}
            className="block w-full aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 relative cursor-pointer group"
          >
            <img
              key={current.id}
              src={current.thumbnailUrl || current.url}
              alt={current.caption}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover ken-burns-active"
            />
            {current.mediaType === 'video' && (
              <span className="absolute bottom-2 right-2 bg-stone-950/85 text-white px-2.5 py-1 rounded text-xs font-medium inline-flex items-center gap-1">
                <Film className="w-3.5 h-3.5" /> Video
              </span>
            )}
          </button>

          <div className="mt-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs text-amber-800 tabular-nums">
                {current.year} · {current.dateLabel}
              </p>
              <h3 className="font-display text-lg font-bold text-stone-900 truncate mt-0.5">
                {current.caption}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onLikeMemory(current.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-xs font-mono text-rose-700 tabular-nums shrink-0 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              {current.likes}
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => onJumpToItem(current)}
              className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Play in Stage
            </button>
            <span className="font-mono text-stone-400 tabular-nums">
              {activeIdx + 1} / {memories.length}
            </span>
          </div>
        </div>

        {/* Right angled preview (desktop/tablet) */}
        {nextItem && memories.length > 2 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next memory"
            className="hidden md:block w-56 lg:w-64 shrink-0 bg-white/95 p-2.5 pb-4 rounded-md shadow-xl opacity-60 hover:opacity-90 transition-all duration-500 cursor-pointer"
            style={{ transform: 'rotateY(-24deg) scale(0.84) translateX(-12px)' }}
          >
            <div className="aspect-[4/3] overflow-hidden rounded-sm bg-stone-200">
              <img
                src={nextItem.thumbnailUrl || nextItem.url}
                alt={nextItem.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="mt-2 font-display italic text-xs text-stone-700 truncate">{nextItem.caption}</p>
          </button>
        )}
      </div>

      {/* Navigation arrows & dots */}
      {memories.length > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3 relative z-20">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous 3D card"
            className="p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-white border border-stone-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-xs">
            {memories.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Jump to memory ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIdx ? 'w-6 bg-amber-400' : 'w-2 bg-stone-600 hover:bg-stone-400'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next 3D card"
            className="p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-white border border-stone-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function MemoryTimeline({
  honoreeName,
  yearsRange,
  memories,
  folderId,
  source,
  loading,
  error,
  onSyncFolder,
  onRefresh,
  onUploadMedia,
  onSelectMemory,
  onLikeMemory,
  onJumpToItem,
}) {
  const [viewMode, setViewMode] = useState('timeline');
  const [folderInput, setFolderInput] = useState(folderId || '');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const fileInputRef = useRef(null);
  const infoWrapperRef = useRef(null);

  useEffect(() => {
    setFolderInput(folderId || '');
  }, [folderId]);

  useEffect(() => {
    if (!infoOpen) return;
    const handleOutside = (e) => {
      if (infoWrapperRef.current && !infoWrapperRef.current.contains(e.target)) {
        setInfoOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [infoOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSyncFolder(folderInput);
  };

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const validFiles = [];
    const oversizedNames = [];

    for (const file of selectedFiles) {
      if (file.size > MAX_UPLOAD_BYTES) {
        oversizedNames.push(file.name);
      } else {
        validFiles.push(file);
      }
    }

    setUploadError('');
    setUploadSuccess('');

    if (validFiles.length === 0) {
      setUploadError(
        `Skipped (${oversizedNames.join(', ')}): files up to 20 MB can be uploaded here. Drop larger videos directly into Google Drive.`
      );
      return;
    }

    setUploading(true);
    setUploadProgress(`Uploading 1 / ${validFiles.length}...`);

    try {
      const result = await onUploadMedia(validFiles, (current, total) => {
        setUploadProgress(`Uploading ${current} / ${total}...`);
      });

      const uploadedCount = result?.uploadedCount ?? validFiles.length;
      const failedList = result?.failed ?? [];

      if (uploadedCount > 0) {
        setUploadSuccess(
          `Uploaded ${uploadedCount} ${uploadedCount === 1 ? 'file' : 'files'} to Google Drive!`
        );
      }

      const warnings = [];
      if (oversizedNames.length > 0) {
        warnings.push(`Over 20 MB limit (skipped): ${oversizedNames.join(', ')}`);
      }
      if (failedList.length > 0) {
        warnings.push(`Failed: ${failedList.join(', ')}`);
      }
      if (warnings.length > 0) {
        setUploadError(warnings.join(' | '));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  return (
    <section id="timeline" className="py-10 sm:py-14 lg:py-16 bg-[#FAF8F4]">
      <div id="memories" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 sm:pb-8 border-b border-stone-200">
          <div>
            <p className="text-xs font-medium text-amber-800 mb-1.5">
              Chronological Journey
              <span aria-hidden="true" className="mx-2 text-stone-400">·</span>
              <span className="font-mono tabular-nums text-stone-500">{yearsRange}</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-stone-900">
              The {honoreeName} Era: {yearsRange}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'timeline'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Timeline
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('showcase')}
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'showcase'
                      ? 'bg-stone-900 text-amber-300 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  3D Showcase
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Upload Button + (i) Info Popover */}
              <div ref={infoWrapperRef} className="relative flex items-center gap-1.5 flex-1 sm:flex-initial">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex-1 sm:flex-initial"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? uploadProgress || 'Uploading...' : 'Upload Photos / Videos'}
                </button>

                <button
                  type="button"
                  onClick={() => setInfoOpen((o) => !o)}
                  aria-label="Upload limits and supported formats"
                  aria-expanded={infoOpen}
                  title="Upload limits"
                  className="p-2 rounded-lg border border-stone-300 bg-white text-stone-600 hover:text-amber-700 hover:border-amber-400 transition-colors cursor-pointer shrink-0"
                >
                  <Info className="w-4 h-4" />
                </button>

                {infoOpen && (
                  <div
                    role="dialog"
                    aria-label="Upload limitations"
                    className="absolute right-0 top-full mt-2 z-40 w-72 sm:w-80 rounded-xl bg-stone-900 text-stone-100 p-4 shadow-2xl border border-stone-700 text-xs leading-relaxed"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-semibold text-amber-300">Upload Limits &amp; Tips</span>
                      <button
                        type="button"
                        onClick={() => setInfoOpen(false)}
                        aria-label="Close upload info"
                        className="p-0.5 text-stone-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-stone-300 list-disc list-inside">
                      <li><strong>Max file size:</strong> 20 MB per photo or video.</li>
                      <li><strong>Multiple files:</strong> Select several at once; files upload sequentially in order.</li>
                      <li><strong>Formats:</strong> JPG, PNG, WebP, GIF, MP4, WebM, MOV.</li>
                      <li><strong>Large videos (&gt;20 MB):</strong> Drop directly into the Google Drive folder and click Refresh.</li>
                      <li>Keep this tab open until uploading finishes.</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full sm:w-auto">
              {/* <div className="relative flex-1 min-w-0 sm:w-64">
                <FolderOpen className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  placeholder="Paste Drive Folder ID or URL"
                  aria-label="Public Google Drive Folder ID or URL"
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
                />
              </div> */}
              <button
                type="submit"
                disabled={loading}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loading ? 'Loading...' : 'Load'}
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                title="Refresh photos from Google Drive"
                aria-label="Refresh photos from Google Drive"
                className="p-2 text-stone-600 hover:text-stone-900 bg-white border border-stone-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </form>
          </div>
        </div>

        {uploadSuccess && (
          <div role="status" className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
            {uploadSuccess}
          </div>
        )}

        {uploadError && (
          <div role="alert" className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm">
            {uploadError}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <span className="font-semibold">Could not load Google Drive folder: </span>
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFolderInput('');
                onSyncFolder('');
              }}
              className="text-xs font-semibold underline text-rose-800 hover:text-rose-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Use Sample Photos
            </button>
          </div>
        )}

        {!error && source === 'google-drive' && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span className="break-all">
              Streaming from Google Drive folder{' '}
              <code className="font-mono text-stone-700 bg-stone-200/60 px-1.5 py-0.5 rounded">
                {folderId}
              </code>
            </span>
            <span>Ordered automatically by Google Drive modified date.</span>
          </div>
        )}

        {loading && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-xl p-4 border border-stone-200 animate-pulse">
                <div className="aspect-[4/3] bg-stone-200 rounded-lg" />
                <div className="h-4 bg-stone-200 rounded w-1/3 mt-3" />
                <div className="h-4 bg-stone-200 rounded w-3/4 mt-2" />
              </div>
            ))}
          </div>
        )}

        {!loading && memories.length === 0 && !error && (
          <div className="mt-8 p-8 sm:p-12 text-center bg-white rounded-2xl border border-stone-200">
            <ImageIcon className="w-8 h-8 text-stone-400 mx-auto mb-3" />
            <h3 className="font-display text-xl font-semibold text-stone-900">
              This folder has no images or videos yet
            </h3>
            <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
              Click &ldquo;Upload Photos / Videos&rdquo; above or add files to your Google Drive folder and click Refresh.
            </p>
          </div>
        )}

        {/* View 1: Animated Horizontal Timeline */}
        {!loading && memories.length > 0 && viewMode === 'timeline' && (
          <div className="mt-8 sm:mt-10">
            <div className="overflow-x-auto pt-3 pb-4 snap-x snap-mandatory [-webkit-overflow-scrolling:touch]">
              <div className="min-w-max flex items-stretch gap-4 sm:gap-5 relative">
                {memories.map((item, index) => (
                  <div key={item.id} className="w-60 sm:w-64 shrink-0 flex flex-col snap-start">
                    <div
                      style={{ animationDelay: `${Math.min(index * 70, 500)}ms` }}
                      className="memory-card-3d bg-white rounded-xl p-3 sm:p-3.5 border border-stone-200 shadow-xs flex-1 flex flex-col"
                    >
                      <TimelineThumbnail item={item} onSelect={onSelectMemory} />

                      <div className="mt-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-stone-500">
                            <span className="font-mono font-medium text-amber-800 tabular-nums">
                              {item.year}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.dateLabel}</span>
                          </div>
                          <h3 className="mt-1 font-display text-base font-semibold text-stone-900 line-clamp-2">
                            {item.caption}
                          </h3>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => onJumpToItem(item)}
                            className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-amber-700 transition-colors cursor-pointer py-1"
                          >
                            <Play className="w-3 h-3" /> Play from here
                          </button>
                          <button
                            type="button"
                            onClick={() => onLikeMemory(item.id)}
                            className="inline-flex items-center gap-1 font-mono tabular-nums text-stone-500 hover:text-rose-600 transition-colors cursor-pointer py-1 px-1"
                          >
                            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                            {item.likes}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center">
                      <div className="flex-1 h-px bg-stone-300" />
                      <div className="timeline-node-pulse w-3 h-3 rounded-full bg-white border-2 border-amber-600 mx-1 shrink-0" />
                      <div className="flex-1 h-px bg-stone-300" />
                    </div>
                    <p className="mt-1.5 text-center font-mono text-xs text-stone-500 tabular-nums">
                      #{String(index + 1).padStart(2, '0')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* View 2: Animated Photography Grid */}
        {!loading && memories.length > 0 && viewMode === 'grid' && (
          <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {memories.map((item, index) => (
              <article
                key={item.id}
                style={{ animationDelay: `${Math.min(index * 65, 500)}ms` }}
                className="memory-card-3d bg-white rounded-xl p-3.5 sm:p-4 border border-stone-200 shadow-xs flex flex-col"
              >
                <TimelineThumbnail item={item} onSelect={onSelectMemory} />
                <div className="mt-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span className="font-mono font-medium text-amber-800 tabular-nums">
                        {item.year}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.dateLabel}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base sm:text-lg font-semibold text-stone-900">
                      {item.caption}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onJumpToItem(item)}
                      title="Play from this item"
                      className="p-2 text-stone-500 hover:text-amber-700 rounded-md hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLikeMemory(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-stone-600 hover:text-rose-600 px-2 py-1.5 rounded-md hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                      {item.likes}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* View 3: 3D Interactive Showcase */}
        {!loading && memories.length > 0 && viewMode === 'showcase' && (
          <Showcase3DView
            memories={memories}
            onSelectMemory={onSelectMemory}
            onLikeMemory={onLikeMemory}
            onJumpToItem={onJumpToItem}
          />
        )}
      </div>
    </section>
  );
}