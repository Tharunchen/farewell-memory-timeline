import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, FolderOpen, Heart, Film, Image as ImageIcon, Play, Upload } from 'lucide-react';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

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
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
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
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    setFolderInput(folderId || '');
  }, [folderId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSyncFolder(folderInput);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('Files up to 20 MB can be uploaded from here. For larger videos, drop them straight into the Google Drive folder.');
      return;
    }

    setUploading(true);
    setUploadError('');
    try {
      await onUploadMedia(file);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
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
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'timeline'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Timeline View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Gallery Grid
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex-1 sm:flex-initial"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Photo / Video'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 min-w-0 sm:w-64">
                <FolderOpen className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  placeholder="Paste Drive Folder ID or URL"
                  aria-label="Public Google Drive Folder ID or URL"
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
                />
              </div>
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
              Click &ldquo;Upload Photo / Video&rdquo; above or add files to your Google Drive folder and click Refresh.
            </p>
          </div>
        )}

        {!loading && memories.length > 0 && viewMode === 'timeline' && (
          <div className="mt-8 sm:mt-10">
            <div className="overflow-x-auto pb-4 snap-x snap-mandatory [-webkit-overflow-scrolling:touch]">
              <div className="min-w-max flex items-stretch gap-4 sm:gap-5 relative">
                {memories.map((item, index) => (
                  <div key={item.id} className="w-60 sm:w-64 shrink-0 flex flex-col snap-start">
                    <div className="bg-white rounded-xl p-3 sm:p-3.5 border border-stone-200 shadow-xs hover:shadow-md transition-shadow flex-1 flex flex-col">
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
                      <div className="w-3 h-3 rounded-full bg-white border-2 border-amber-600 mx-1 shrink-0" />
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

        {!loading && memories.length > 0 && viewMode === 'grid' && (
          <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {memories.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-xl p-3.5 sm:p-4 border border-stone-200 shadow-xs hover:shadow-md transition-shadow flex flex-col"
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
      </div>
    </section>
  );
}