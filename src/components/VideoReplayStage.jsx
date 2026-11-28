import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  Pause,
  Pencil,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];
const DEFAULT_MUSIC_URL = '/farewell-music.mp3';

function loadImageForCanvas(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

// Fast O(N) Color-Dodge Pencil Sketch Art converter
function createPencilSketchCanvas(img) {
  const maxW = 1280;
  const scale = img.width > maxW ? maxW / img.width : 1;
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const len = w * h;

  const gray = new Uint8ClampedArray(len);
  const inv = new Uint8ClampedArray(len);
  for (let i = 0; i < len; i++) {
    const p = i * 4;
    const g = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
    gray[i] = g;
    inv[i] = 255 - g;
  }

  const radius = 6;
  const tmp = new Uint8ClampedArray(len);
  const blur = new Uint8ClampedArray(len);

  for (let y = 0; y < h; y++) {
    const rowOffset = y * w;
    let sum = 0;
    let count = 0;
    for (let x = 0; x <= Math.min(w - 1, radius); x++) {
      sum += inv[rowOffset + x];
      count++;
    }
    for (let x = 0; x < w; x++) {
      tmp[rowOffset + x] = Math.round(sum / count);
      const addIdx = x + radius + 1;
      const remIdx = x - radius;
      if (addIdx < w) {
        sum += inv[rowOffset + addIdx];
        count++;
      }
      if (remIdx >= 0) {
        sum -= inv[rowOffset + remIdx];
        count--;
      }
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    let count = 0;
    for (let y = 0; y <= Math.min(h - 1, radius); y++) {
      sum += tmp[y * w + x];
      count++;
    }
    for (let y = 0; y < h; y++) {
      blur[y * w + x] = Math.round(sum / count);
      const addIdx = y + radius + 1;
      const remIdx = y - radius;
      if (addIdx < h) {
        sum += tmp[addIdx * w + x];
        count++;
      }
      if (remIdx >= 0) {
        sum -= tmp[remIdx * w + x];
        count--;
      }
    }
  }

  for (let i = 0; i < len; i++) {
    const g = gray[i];
    const b = blur[i];
    let val = b >= 255 ? 255 : Math.min(255, Math.round((g * 256) / (255 - b)));
    val = val < 242 ? Math.max(18, Math.round(val * 0.9)) : 255;

    const p = i * 4;
    data[p] = val;
    data[p + 1] = Math.round(val * 0.985);
    data[p + 2] = Math.round(val * 0.95);
    data[p + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

function drawCoverImage(ctx, source, width, height, zoom = 1) {
  const imgRatio = source.width / source.height;
  const canvasRatio = width / height;
  let drawW = width;
  let drawH = height;

  if (imgRatio > canvasRatio) {
    drawH = height * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = width * zoom;
    drawH = drawW / imgRatio;
  }

  const x = (width - drawW) / 2;
  const y = (height - drawH) / 2;
  ctx.drawImage(source, x, y, drawW, drawH);
}

// Draws a crisp framed photo over an ambient blurred copy (collage style, never crops faces)
function drawCollageSlide(ctx, source, width, height, zoom = 1) {
  ctx.save();
  ctx.filter = 'blur(24px) brightness(0.45)';
  drawCoverImage(ctx, source, width, height, 1.12);
  ctx.restore();

  const padX = 80;
  const padTop = 36;
  const padBottom = 128;
  const maxW = width - padX * 2;
  const maxH = height - padTop - padBottom;

  const scale = Math.min(maxW / source.width, maxH / source.height) * zoom;
  const drawW = source.width * scale;
  const drawH = source.height * scale;
  const x = (width - drawW) / 2;
  const y = padTop + (maxH - drawH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(x - 10, y - 10, drawW + 20, drawH + 20);
  ctx.restore();

  ctx.drawImage(source, x, y, drawW, drawH);
}

async function prepareMusicTrackForExport(musicUrl) {
  const res = await fetch(musicUrl);
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || contentType.includes('text/html')) {
    return null;
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const arrayBuffer = await res.arrayBuffer();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

  const dest = audioCtx.createMediaStreamDestination();
  const gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0.65, audioCtx.currentTime);

  const sourceNode = audioCtx.createBufferSource();
  sourceNode.buffer = audioBuffer;
  sourceNode.loop = true;
  sourceNode.connect(gainNode);
  gainNode.connect(dest);

  return {
    stream: dest.stream,
    start: () => sourceNode.start(0),
    fadeOutAndStop: () => {
      try {
        gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 1.2);
      } catch {}
      setTimeout(() => {
        try {
          sourceNode.stop();
        } catch {}
        audioCtx.close().catch(() => {});
      }, 1300);
    },
    cleanupImmediate: () => {
      try {
        sourceNode.stop();
      } catch {}
      audioCtx.close().catch(() => {});
    },
  };
}

export default function VideoReplayStage({
  memories,
  config,
  playerMode,
  setPlayerMode,
  activeIndex,
  setActiveIndex,
  isPlaying,
  setIsPlaying,
}) {
  const [speedIndex, setSpeedIndex] = useState(1);
  const [sketchMode, setSketchMode] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicMissing, setMusicMissing] = useState(false);
  const [sketchLoading, setSketchLoading] = useState(false);
  const [exportState, setExportState] = useState({ active: false, progress: '', error: '' });
  const [imgFailed, setImgFailed] = useState(false);

  const timerRef = useRef(null);
  const videoRef = useRef(null);
  const liveAudioRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const sketchCacheRef = useRef(new Map());

  const videoItems = memories.filter((m) => m.mediaType === 'video');
  const photoItems = memories.filter((m) => m.mediaType === 'image');
  const activeItems = playerMode === 'videos' ? videoItems : photoItems;

  const speed = SPEED_OPTIONS[speedIndex];
  const safeIndex = activeItems.length > 0 ? Math.min(activeIndex, activeItems.length - 1) : 0;
  const currentItem = activeItems[safeIndex] || null;

  useEffect(() => {
    setImgFailed(false);
  }, [safeIndex, playerMode, currentItem?.url]);

  // Play / pause background MP3 during live Photos-as-Video slideshow
  useEffect(() => {
    const audioEl = liveAudioRef.current;
    if (!audioEl) return;

    if (isPlaying && playerMode === 'photos' && musicEnabled && !musicMissing) {
      audioEl.volume = 0.5;
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  }, [isPlaying, playerMode, musicEnabled, musicMissing]);

  // Render live Pencil Sketch Art preview when sketchMode is enabled
  useEffect(() => {
    if (playerMode !== 'photos' || !sketchMode || !currentItem) return;

    let cancelled = false;
    const renderSketch = async () => {
      try {
        let sketchCanvas = sketchCacheRef.current.get(currentItem.url);
        if (!sketchCanvas) {
          setSketchLoading(true);
          const img = await loadImageForCanvas(currentItem.url);
          if (cancelled) return;
          sketchCanvas = createPencilSketchCanvas(img);
          sketchCacheRef.current.set(currentItem.url, sketchCanvas);
        }

        const target = previewCanvasRef.current;
        if (!target || cancelled) return;
        target.width = sketchCanvas.width;
        target.height = sketchCanvas.height;
        const ctx = target.getContext('2d');
        if (ctx) {
          ctx.drawImage(sketchCanvas, 0, 0);
        }
      } catch {
        if (!cancelled) setImgFailed(true);
      } finally {
        if (!cancelled) setSketchLoading(false);
      }
    };

    renderSketch();
    return () => {
      cancelled = true;
    };
  }, [playerMode, sketchMode, currentItem?.url]);

  // Sync play/pause for Videos mode
  useEffect(() => {
    if (playerMode !== 'videos' || !videoRef.current) return;
    if (isPlaying) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, playerMode, safeIndex]);

  // Sync playback speed for Videos mode
  useEffect(() => {
    if (playerMode === 'videos' && videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, playerMode, safeIndex]);

  // Auto-advance timer for Photos-as-Video slideshow mode
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!isPlaying || playerMode !== 'photos' || photoItems.length === 0) {
      return;
    }

    const durationMs = Math.round(3200 / speed);
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % photoItems.length);
    }, durationMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, playerMode, speed, photoItems.length, setActiveIndex]);

  const handleModeSwitch = (nextMode) => {
    setPlayerMode(nextMode);
    setActiveIndex(0);
    setIsPlaying(false);
  };

  const handleToggleSketch = () => {
    setPlayerMode('photos');
    setSketchMode((prev) => !prev);
  };

  const handlePrev = () => {
    if (activeItems.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + activeItems.length) % activeItems.length);
  };

  const handleNext = () => {
    if (activeItems.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % activeItems.length);
  };

  const handleCycleSpeed = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEED_OPTIONS.length);
  };

  // Convert ONLY photo memories into a downloadable collage .webm video with optional public MP3 music
  const handleExportVideo = async () => {
    if (photoItems.length === 0) {
      setExportState({
        active: false,
        progress: '',
        error: 'No photo memories available to compile into a collage video.',
      });
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setExportState({
        active: false,
        progress: '',
        error: 'Video export requires a modern Chromium/Firefox browser with MediaRecorder support.',
      });
      return;
    }

    setIsPlaying(false);
    setExportState({ active: true, progress: 'Preparing collage...', error: '' });

    let musicTrack = null;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');

      const loadedSlides = [];
      for (let i = 0; i < photoItems.length; i++) {
        setExportState({
          active: true,
          progress: sketchMode
            ? `Sketching photo ${i + 1} / ${photoItems.length}...`
            : `Loading photo ${i + 1} / ${photoItems.length}...`,
          error: '',
        });
        try {
          const srcUrl = photoItems[i].thumbnailUrl || photoItems[i].url;
          const img = await loadImageForCanvas(srcUrl);
          const drawable = sketchMode ? createPencilSketchCanvas(img) : img;
          loadedSlides.push({ item: photoItems[i], drawable });
        } catch {
          // Skip unrenderable frame gracefully
        }
      }

      if (loadedSlides.length === 0) {
        throw new Error('Photos could not be loaded onto the video canvas.');
      }

      if (musicEnabled) {
        setExportState({ active: true, progress: 'Loading music...', error: '' });
        try {
          musicTrack = await prepareMusicTrackForExport(DEFAULT_MUSIC_URL);
          if (!musicTrack) setMusicMissing(true);
        } catch {
          musicTrack = null;
        }
      }

      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (musicTrack) {
        tracks.push(...musicTrack.stream.getAudioTracks());
      }
      const combinedStream = new MediaStream(tracks);

      const mimeCandidates = musicTrack
        ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/webm;codecs=vp9', 'video/webm'];
      const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
      });

      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start();
      if (musicTrack) {
        musicTrack.start();
      }

      const waitFrame = () => new Promise((r) => setTimeout(r, 33));
      const fps = 30;

      // 1. Opening Title Card
      const introFrames = Math.round(1.8 * fps);
      for (let f = 0; f < introFrames; f++) {
        const alpha = Math.min(1, f / 18);
        ctx.fillStyle = '#181411';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#F59E0B';
        ctx.font = '600 24px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${config.headlineKicker}  ·  ${config.yearsRange}`, canvas.width / 2, 290);

        ctx.fillStyle = '#FAF8F4';
        ctx.font = 'bold 54px Georgia, serif';
        ctx.fillText(config.headlineTitle, canvas.width / 2, 365);

        ctx.fillStyle = '#D6D3D1';
        ctx.font = '400 22px system-ui, sans-serif';
        ctx.fillText(
          sketchMode ? `${config.teamName} · Pencil Sketch Collage` : config.teamName,
          canvas.width / 2,
          425
        );
        ctx.globalAlpha = 1;
        await waitFrame();
      }

      // 2. Render each photo in framed collage style
      const slideFrames = Math.round((2.6 / speed) * fps);
      for (let s = 0; s < loadedSlides.length; s++) {
        setExportState({
          active: true,
          progress: `Rendering slide ${s + 1} / ${loadedSlides.length}...`,
          error: '',
        });
        const { item, drawable } = loadedSlides[s];

        for (let f = 0; f < slideFrames; f++) {
          const progress = f / slideFrames;
          const fadeIn = Math.min(1, f / 12);
          const zoom = 1 + progress * 0.04;

          ctx.fillStyle = '#14110F';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.globalAlpha = fadeIn;
          drawCollageSlide(ctx, drawable, canvas.width, canvas.height, zoom);
          ctx.globalAlpha = 1;

          const grad = ctx.createLinearGradient(0, canvas.height - 170, 0, canvas.height);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, 'rgba(0,0,0,0.86)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, canvas.height - 170, canvas.width, 170);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FCD34D';
          ctx.font = '600 20px monospace';
          ctx.fillText(`${item.year}  ·  ${item.dateLabel}`, 56, canvas.height - 84);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 34px Georgia, serif';
          ctx.fillText(item.caption, 56, canvas.height - 40);

          await waitFrame();
        }
      }

      // 3. Closing Card + gentle audio fade-out
      if (musicTrack) {
        musicTrack.fadeOutAndStop();
      }
      const outroFrames = Math.round(1.8 * fps);
      for (let f = 0; f < outroFrames; f++) {
        ctx.fillStyle = '#181411';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FAF8F4';
        ctx.font = 'bold 46px Georgia, serif';
        ctx.fillText(`Wishing you the very best, ${config.honoreeName}`, canvas.width / 2, 340);
        ctx.fillStyle = '#F59E0B';
        ctx.font = '500 24px system-ui, sans-serif';
        ctx.fillText(`With gratitude from ${config.teamName}`, canvas.width / 2, 400);
        await waitFrame();
      }

      recorder.stop();
      const blob = await recordingDone;
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (config.honoreeName || 'farewell').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.href = downloadUrl;
      a.download = sketchMode ? `${safeName}-pencil-sketch.webm` : `${safeName}-farewell-collage.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);

      setExportState({ active: false, progress: '', error: '' });
    } catch (err) {
      if (musicTrack) musicTrack.cleanupImmediate();
      setExportState({
        active: false,
        progress: '',
        error: err instanceof Error ? err.message : 'Unable to export collage video.',
      });
    }
  };

  return (
    <section id="video" className="py-10 sm:py-14 lg:py-16 bg-[#FAF8F4] border-t border-stone-200/80">
      {/* Hidden background MP3 player for live slideshow */}
      <audio
        ref={liveAudioRef}
        src={DEFAULT_MUSIC_URL}
        loop
        onError={() => setMusicMissing(true)}
        className="hidden"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-amber-800 mb-1.5">
              Tribute Slideshow &amp; Collage Video Export
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-stone-900">
              Replay Your Timeline Memories
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 self-start sm:self-auto">
            {/* Videos vs Photos as Video */}
            <div className="inline-flex items-center p-1 bg-stone-200/80 rounded-lg">
              <button
                type="button"
                onClick={() => handleModeSwitch('videos')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  playerMode === 'videos'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Videos ({videoItems.length})
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('photos')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  playerMode === 'photos'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Photos as Video ({photoItems.length})
              </button>
            </div>

            {/* Pencil Sketch Art Toggle */}
            <button
              type="button"
              onClick={handleToggleSketch}
              disabled={photoItems.length === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                sketchMode && playerMode === 'photos'
                  ? 'bg-stone-900 text-amber-300 border-stone-900'
                  : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              {sketchMode && playerMode === 'photos' ? 'Pencil Sketch: ON' : 'Pencil Sketch Art'}
            </button>

            {/* Default MP3 Background Music Toggle */}
            <button
              type="button"
              onClick={() => setMusicEnabled((m) => !m)}
              title={
                musicMissing
                  ? 'Add public/farewell-music.mp3 to enable default song'
                  : 'Toggle default MP3 music in slideshow & video export'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                musicEnabled && !musicMissing
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white text-stone-600 border-stone-300 hover:bg-stone-50'
              }`}
            >
              {musicEnabled && !musicMissing ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-700" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              {musicMissing ? 'No MP3 in public/' : musicEnabled ? 'Music: ON' : 'Music: OFF'}
            </button>

            <button
              type="button"
              onClick={handleExportVideo}
              disabled={exportState.active || photoItems.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-stone-900 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {exportState.active
                ? exportState.progress
                : sketchMode
                  ? 'Export Sketch Collage (.webm)'
                  : 'Download Collage Video (.webm)'}
            </button>
          </div>
        </div>

        {exportState.error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {exportState.error}
          </div>
        )}

        {/* Dark Cinema Frame */}
        <div className="bg-[#161514] rounded-2xl p-3 sm:p-6 border border-stone-800 shadow-lg">
          <div className="aspect-[16/9] max-h-[540px] w-full rounded-xl bg-[#0C0C0B] overflow-hidden relative flex items-center justify-center border border-stone-800/80">
            {activeItems.length === 0 || !currentItem ? (
              <div className="text-center px-6">
                <p className="font-display text-xl sm:text-2xl font-semibold text-stone-100">
                  {playerMode === 'videos' ? 'No videos in this folder yet' : 'No photos in this folder yet'}
                </p>
                <p className="text-sm text-stone-400 mt-2">
                  {playerMode === 'videos'
                    ? 'Upload an MP4/WebM video above or switch to "Photos as Video".'
                    : 'Upload photos above or connect a public Google Drive folder.'}
                </p>
              </div>
            ) : playerMode === 'videos' ? (
              <video
                ref={videoRef}
                key={currentItem.id}
                src={currentItem.url}
                controls
                autoPlay={isPlaying}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  if (videoItems.length > 1) {
                    setActiveIndex((prev) => (prev + 1) % videoItems.length);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying(false);
                  }
                }}
                className="w-full h-full object-contain"
              />
            ) : !imgFailed ? (
              <>
                {sketchMode ? (
                  <>
                    <canvas
                      ref={previewCanvasRef}
                      className={`max-w-full max-h-full w-auto h-auto object-contain ${isPlaying ? 'ken-burns-active' : ''}`}
                    />
                    {sketchLoading && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-stone-900/85 text-amber-300 text-xs font-mono">
                        Sketching...
                      </div>
                    )}
                  </>
                ) : (
                  <img
                    key={currentItem.id}
                    src={currentItem.url}
                    alt={currentItem.caption}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className={`w-full h-full object-contain transition-opacity duration-500 ${isPlaying ? 'ken-burns-active' : ''}`}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 sm:px-6 pt-12 pb-4 sm:pb-5 pointer-events-none">
                  <p className="font-mono text-[11px] sm:text-xs text-amber-300 tabular-nums">
                    {currentItem.year}
                    <span aria-hidden="true" className="mx-2 text-stone-400">·</span>
                    {currentItem.dateLabel}
                    {sketchMode && (
                      <>
                        <span aria-hidden="true" className="mx-2 text-stone-400">·</span>
                        <span>Pencil Sketch Art</span>
                      </>
                    )}
                  </p>
                  <p className="font-display text-lg sm:text-2xl font-semibold text-white mt-0.5 truncate">
                    {currentItem.caption}
                  </p>
                </div>
              </>
            ) : (
              <div className="text-center text-stone-400 p-8">
                <ImageIcon className="w-8 h-8 mx-auto mb-2 text-amber-400/70" />
                <p className="font-display text-lg text-stone-200">{currentItem.caption}</p>
              </div>
            )}
          </div>

          {/* Mobile-Friendly Playback Controls Bar */}
          <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                disabled={activeItems.length === 0}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-stone-200 bg-stone-800 hover:bg-stone-700 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <SkipBack className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={activeItems.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#E06D3B] hover:bg-[#cf5e2e] disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={activeItems.length === 0}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-stone-200 bg-stone-800 hover:bg-stone-700 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="hidden sm:inline">Next</span>
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="font-mono text-xs text-stone-300 tabular-nums px-1.5 shrink-0">
              {activeItems.length === 0 ? '0 / 0' : `${safeIndex + 1} / ${activeItems.length}`}
            </span>

            <input
              type="range"
              min={0}
              max={Math.max(0, activeItems.length - 1)}
              value={safeIndex}
              onChange={(e) => setActiveIndex(Number(e.target.value))}
              disabled={activeItems.length <= 1}
              aria-label="Timeline playback position"
              className="timeline-scrubber order-last sm:order-none w-full sm:w-auto sm:flex-1"
            />

            <button
              type="button"
              onClick={handleCycleSpeed}
              className="px-3 py-2 text-xs font-mono font-medium text-stone-200 bg-stone-800 hover:bg-stone-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
            >
              {speed}x
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}