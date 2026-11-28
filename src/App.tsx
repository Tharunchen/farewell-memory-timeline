import { useCallback, useEffect, useState } from 'react';
import TopBar from './components/TopBar.jsx';
import HeroCollage from './components/HeroCollage.jsx';
import MemoryTimeline from './components/MemoryTimeline.jsx';
import NotesCorkboard from './components/NotesCorkboard.jsx';
import VideoReplayStage from './components/VideoReplayStage.jsx';
import LightboxModal from './components/LightboxModal.jsx';
import WishModal from './components/WishModal.jsx';
import SetupDeployModal from './components/SetupDeployModal.jsx';

export interface FarewellConfig {
  teamName: string;
  honoreeName: string;
  headlineKicker: string;
  headlineTitle: string;
  subtitle: string;
  yearsRange: string;
  folderId: string;
}

export interface MemoryItem {
  id: string;
  title: string;
  caption: string;
  year: string;
  dateLabel: string;
  mediaType: 'image' | 'video';
  url: string;
  thumbnailUrl: string;
  likes: number;
  source: 'sample' | 'google-drive';
  driveUrl?: string;
}

export interface FarewellNote {
  id: string;
  author: string;
  message: string;
  color: 'amber' | 'rose' | 'emerald' | 'sky';
  createdAt: string;
  editCount?: number;
}

const DEFAULT_DRIVE_FOLDER_ID = '1hn3_c_wgBn7XlRGAkSUIW-Dp71dbsAqH';

const INITIAL_CONFIG: FarewellConfig = {
  teamName: 'Team Innovate',
  honoreeName: 'Subash',
  headlineKicker: 'Farewell, Captain!',
  headlineTitle: "Celebrating Subash's Journey",
  subtitle:
    "Leader, Mentor, Friend — Thank you for guiding us, inspiring us, and making every day an adventure. We'll miss you!",
  yearsRange: '2018 – 2026',
  folderId: DEFAULT_DRIVE_FOLDER_ID,
};

export default function App() {
  const [config, setConfig] = useState<FarewellConfig>(INITIAL_CONFIG);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [source, setSource] = useState<'sample' | 'google-drive'>('google-drive');
  const [notes, setNotes] = useState<FarewellNote[]>([]);
  const [loadingMemories, setLoadingMemories] = useState(true);
  const [memoryError, setMemoryError] = useState('');

  const [selectedMemory, setSelectedMemory] = useState<MemoryItem | null>(null);
  const [wishOpen, setWishOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<FarewellNote | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  const [playerMode, setPlayerMode] = useState<'videos' | 'photos'>('photos');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const loadMemories = useCallback(async (folderId?: string) => {
    setLoadingMemories(true);
    setMemoryError('');
    try {
      const query = folderId !== undefined ? `?folderId=${encodeURIComponent(folderId)}` : '';
      const res = await fetch(`/api/memories${query}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load photos from Google Drive folder.');
      }
      const items: MemoryItem[] = Array.isArray(data.items) ? data.items : [];
      setMemories(items);
      setSource(data.source === 'google-drive' ? 'google-drive' : 'sample');
      setActiveSlideIndex(0);
    } catch (err) {
      setMemoryError(err instanceof Error ? err.message : 'Unable to load photos.');
    } finally {
      setLoadingMemories(false);
    }
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const [cfgRes, notesRes] = await Promise.all([fetch('/api/config'), fetch('/api/notes')]);
        if (cfgRes.ok) {
          const cfgData = (await cfgRes.json()) as FarewellConfig;
          setConfig(cfgData);
        }
        if (notesRes.ok) {
          const notesData = (await notesRes.json()) as FarewellNote[];
          setNotes(Array.isArray(notesData) ? notesData : []);
        }
      } catch {
        // Keep initial defaults if initial fetch fails
      }
      await loadMemories();
    }
    bootstrap();
  }, [loadMemories]);

  const handleSyncFolder = async (folderInput: string) => {
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderId: folderInput }),
    });
    if (res.ok) {
      const updated = (await res.json()) as FarewellConfig;
      setConfig(updated);
      await loadMemories(updated.folderId);
    }
  };

  const handleSaveConfig = async (nextConfig: FarewellConfig) => {
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextConfig),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save configuration.');
    }
    setConfig(data as FarewellConfig);
    await loadMemories((data as FarewellConfig).folderId);
  };

  const handleUploadMedia = async (
    files: File[],
    onProgress?: (current: number, total: number) => void
  ) => {
    let uploadedCount = 0;
    const failed: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      onProgress?.(i + 1, files.length);

      try {
        const res = await fetch('/api/memories/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name),
            'X-Mime-Type': file.type || 'application/octet-stream',
            'X-Folder-Id': config.folderId || DEFAULT_DRIVE_FOLDER_ID,
          },
          body: file,
        });
        const data = await res.json();
        if (!res.ok) {
          failed.push(`${file.name} (${data.error || 'upload error'})`);
        } else {
          uploadedCount++;
        }
      } catch {
        failed.push(file.name);
      }
    }

    if (uploadedCount > 0) {
      await loadMemories(config.folderId);
    }

    return { uploadedCount, failed };
  };

  const handleLikeMemory = async (id: string) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, likes: m.likes + 1 } : m)));
    setSelectedMemory((prev) => (prev && prev.id === id ? { ...prev, likes: prev.likes + 1 } : prev));
    try {
      const res = await fetch(`/api/memories/${encodeURIComponent(id)}/like`, { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { id: string; likes: number };
        setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, likes: data.likes } : m)));
        setSelectedMemory((prev) => (prev && prev.id === id ? { ...prev, likes: data.likes } : prev));
      }
    } catch {
      // Optimistic count remains
    }
  };

  const handleOpenNewWish = () => {
    setEditingNote(null);
    setWishOpen(true);
  };

  const handleOpenEditWish = (note: FarewellNote) => {
    setEditingNote(note);
    setWishOpen(true);
  };

  const handleCloseWish = () => {
    setWishOpen(false);
    setEditingNote(null);
  };

  const handleSubmitNote = async (payload: { author: string; message: string; color: FarewellNote['color'] }) => {
    if (editingNote) {
      const res = await fetch(`/api/notes/${encodeURIComponent(editingNote.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update note.');
      }
      setNotes((prev) => prev.map((n) => (n.id === editingNote.id ? (data as FarewellNote) : n)));
      return;
    }

    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not post note.');
    }
    setNotes((prev) => [...prev, data as FarewellNote]);
  };

  const handleDeleteNote = async (id: string) => {
    const previous = notes;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        setNotes(previous);
      }
    } catch {
      setNotes(previous);
    }
  };

  const jumpToPlayerItem = (item?: MemoryItem) => {
    if (item?.mediaType === 'video') {
      const videos = memories.filter((m) => m.mediaType === 'video');
      const idx = Math.max(0, videos.findIndex((v) => v.id === item.id));
      setPlayerMode('videos');
      setActiveSlideIndex(idx);
    } else if (item?.mediaType === 'image') {
      const photos = memories.filter((m) => m.mediaType === 'image');
      const idx = Math.max(0, photos.findIndex((p) => p.id === item.id));
      setPlayerMode('photos');
      setActiveSlideIndex(idx);
    } else {
      const hasPhotos = memories.some((m) => m.mediaType === 'image');
      setPlayerMode(hasPhotos ? 'photos' : 'videos');
      setActiveSlideIndex(0);
    }
    setIsPlaying(true);
    const el = document.getElementById('video');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1917] overflow-x-clip">
      <TopBar teamName={config.teamName} onOpenWishModal={handleOpenNewWish} />

      <main className="flex-1">
        <HeroCollage
          config={config}
          memories={memories}
          notesCount={notes.length}
          source={source}
          onSelectMemory={setSelectedMemory}
          onLikeMemory={handleLikeMemory}
          onOpenSetup={() => setSetupOpen(true)}
          onPlayVideo={() => jumpToPlayerItem()}
        />

        <MemoryTimeline
          honoreeName={config.honoreeName}
          yearsRange={config.yearsRange}
          memories={memories}
          folderId={config.folderId}
          source={source}
          loading={loadingMemories}
          error={memoryError}
          onSyncFolder={handleSyncFolder}
          onRefresh={() => loadMemories(config.folderId)}
          onUploadMedia={handleUploadMedia}
          onSelectMemory={setSelectedMemory}
          onLikeMemory={handleLikeMemory}
          onJumpToItem={jumpToPlayerItem}
        />

        <NotesCorkboard
          notes={notes}
          onOpenWishModal={handleOpenNewWish}
          onEditNote={handleOpenEditWish}
          onDeleteNote={handleDeleteNote}
        />

        <VideoReplayStage
          memories={memories}
          config={config}
          playerMode={playerMode}
          setPlayerMode={setPlayerMode}
          activeIndex={activeSlideIndex}
          setActiveIndex={setActiveSlideIndex}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
        />
      </main>

      <footer className="border-t border-stone-200 bg-[#F4EFE6] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 text-center sm:text-left">
          <p>
            {config.teamName}
            <span aria-hidden="true" className="mx-2">·</span>
            Farewell Tribute for {config.honoreeName} ({config.yearsRange})
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              className="hover:text-stone-900 underline underline-offset-4 cursor-pointer"
            >
              Google Drive  
              {/* Spring Boot Setup &amp; */}
            </button>
            <button
              type="button"
              onClick={handleOpenNewWish}
              className="hover:text-stone-900 underline underline-offset-4 cursor-pointer"
            >
              Leave a Note
            </button>
          </div>
        </div>
      </footer>

      <LightboxModal
        memories={memories}
        selectedItem={selectedMemory}
        onSelect={setSelectedMemory}
        onClose={() => setSelectedMemory(null)}
        onLike={handleLikeMemory}
      />

      <WishModal
        isOpen={wishOpen}
        honoreeName={config.honoreeName}
        editingNote={editingNote}
        onClose={handleCloseWish}
        onSubmit={handleSubmitNote}
      />

      <SetupDeployModal
        isOpen={setupOpen}
        config={config}
        onClose={() => setSetupOpen(false)}
        onSaveConfig={handleSaveConfig}
      />
    </div>
  );
}