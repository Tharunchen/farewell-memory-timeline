import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface FarewellConfig {
  teamName: string;
  honoreeName: string;
  headlineKicker: string;
  headlineTitle: string;
  subtitle: string;
  yearsRange: string;
  folderId: string;
}

interface MemoryItem {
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

interface FarewellNote {
  id: string;
  author: string;
  message: string;
  color: 'amber' | 'rose' | 'emerald' | 'sky';
  createdAt: string;
  editCount?: number;
}

interface PersistedStore {
  config: FarewellConfig;
  notes: FarewellNote[];
  likes: Record<string, number>;
}

const MAX_NOTE_EDITS = 3;
const APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbyfPZbELRdvLGfT3YKwUr3-I6BdyrT6hmrNloSk3LwB7STgMA-pqZSIa3oVp7mRRDp-/exec';

const DATA_FILE = path.resolve(process.cwd(), '.farewell-store.json');

const DEFAULT_CONFIG: FarewellConfig = {
  teamName: 'MFD Team Innovate',
  honoreeName: 'Subash',
  headlineKicker: 'Farewell, Captain!',
  headlineTitle: "Celebrating Subash's Journey",
  subtitle:
    "Leader, Mentor, Friend — Thank you for guiding us, inspiring us, and making every day an adventure. We'll miss you!",
  yearsRange: '2018 – 2026',
  folderId: process.env.DRIVE_FOLDER_ID || '1hn3_c_wgBn7XlRGAkSUIW-Dp71dbsAqH',
};

const DEFAULT_NOTES: FarewellNote[] = [];

const SAMPLE_MEMORIES: Omit<MemoryItem, 'likes'>[] = [
  {
    id: 'sample-2018',
    title: '2018 - Joining as VP.jpg',
    caption: 'Joining as VP',
    year: '2018',
    dateLabel: 'Spring 2018',
    mediaType: 'image',
    url: '/src/assets/images/farewell_joining_day_1795791276562.jpg',
    thumbnailUrl: '/src/assets/images/farewell_joining_day_1795791276562.jpg',
    source: 'sample',
  },
  {
    id: 'sample-2020',
    title: '2020 - Leading through the Pivot.jpg',
    caption: 'Leading through the Pivot',
    year: '2020',
    dateLabel: 'Autumn 2020',
    mediaType: 'image',
    url: '/src/assets/images/farewell_team_workshop_1795791276882.jpg',
    thumbnailUrl: '/src/assets/images/farewell_team_workshop_1795791276882.jpg',
    source: 'sample',
  },
  {
    id: 'sample-2022',
    title: "2022 - Summer Retreat '22.jpg",
    caption: "Summer Retreat '22",
    year: '2022',
    dateLabel: 'July 2022',
    mediaType: 'image',
    url: '/src/assets/images/farewell_summer_retreat_1795791276972.jpg',
    thumbnailUrl: '/src/assets/images/farewell_summer_retreat_1795791276972.jpg',
    source: 'sample',
  },
  {
    id: 'sample-2024',
    title: '2024 - Innovation Award.jpg',
    caption: 'Innovation Award',
    year: '2024',
    dateLabel: 'November 2024',
    mediaType: 'image',
    url: '/src/assets/images/farewell_award_night_1795791278199.jpg',
    thumbnailUrl: '/src/assets/images/farewell_award_night_1795791278199.jpg',
    source: 'sample',
  },
  {
    id: 'sample-2026',
    title: '2026 - The Next Chapter.jpg',
    caption: 'The Next Chapter',
    year: '2026',
    dateLabel: 'November 2026',
    mediaType: 'image',
    url: '/src/assets/images/farewell_cake_toast_1795791277704.jpg',
    thumbnailUrl: '/src/assets/images/farewell_cake_toast_1795791277704.jpg',
    source: 'sample',
  },
];

const DEFAULT_LIKES: Record<string, number> = {
  'sample-2018': 4,
  'sample-2020': 3,
  'sample-2022': 7,
  'sample-2024': 9,
  'sample-2026': 12,
};

function readStore(): PersistedStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedStore>;
      return {
        config: { ...DEFAULT_CONFIG, ...(parsed.config || {}) },
        notes: Array.isArray(parsed.notes) ? parsed.notes : DEFAULT_NOTES,
        likes: { ...DEFAULT_LIKES, ...(parsed.likes || {}) },
      };
    }
  } catch {
    // Fallback to defaults if store file is malformed
  }
  return {
    config: { ...DEFAULT_CONFIG },
    notes: [...DEFAULT_NOTES],
    likes: { ...DEFAULT_LIKES },
  };
}

function writeStore(store: PersistedStore): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only filesystems
  }
}

async function fetchNotesFromDrive(store: PersistedStore): Promise<FarewellNote[]> {
  if (!APPS_SCRIPT_URL) return store.notes;
  try {
    const res = await fetch(APPS_SCRIPT_URL, { redirect: 'follow' });
    if (!res.ok) throw new Error(`Apps Script returned ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data)) {
      const normalized: FarewellNote[] = data.map((n) => ({
        id: String(n.id),
        author: String(n.author || ''),
        message: String(n.message || ''),
        color: (['amber', 'rose', 'emerald', 'sky'].includes(n.color) ? n.color : 'amber') as FarewellNote['color'],
        createdAt: String(n.createdAt || new Date().toISOString()),
        editCount: typeof n.editCount === 'number' ? n.editCount : 0,
      }));
      store.notes = normalized;
      writeStore(store);
      return normalized;
    }
  } catch (err) {
    console.warn('Could not fetch notes from Google Drive Apps Script, using local fallback:', err);
  }
  return store.notes;
}

async function syncNoteToDrive(payload: {
  action: 'upsert' | 'delete';
  id: string;
  note?: FarewellNote;
}): Promise<void> {
  if (!APPS_SCRIPT_URL) return;
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Failed to sync note to Google Drive (status ${res.status}).`);
  }
}

export function extractFolderId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/);
  if (folderMatch) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{10,120}$/.test(trimmed)) return trimmed;
  return '';
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function parseModifiedTimestamp(modifiedDate: string, filename: string): number {
  const clean = (modifiedDate || '').trim();
  const now = new Date();

  if (clean) {
    if (/^yesterday$/i.test(clean)) return now.getTime() - 86_400_000;
    if (/^today$/i.test(clean) || /^\d{1,2}:\d{2}(\s*[AP]M)?$/i.test(clean)) return now.getTime();

    let parsed = Date.parse(clean);
    if (Number.isNaN(parsed)) {
      parsed = Date.parse(`${clean}, ${now.getFullYear()}`);
    }
    if (!Number.isNaN(parsed)) return parsed;
  }

  const yearInTitle = filename.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearInTitle) return new Date(Number(yearInTitle[1]), 0, 1).getTime();

  return now.getTime();
}

function parseFilenameMetadata(filename: string, modifiedDate: string): {
  caption: string;
  year: string;
  dateLabel: string;
  sortTimestamp: number;
} {
  const sortTimestamp = parseModifiedTimestamp(modifiedDate, filename);
  const year = String(new Date(sortTimestamp).getFullYear());

  const withoutExt = filename.replace(/\.[a-zA-Z0-9]{2,5}$/, '').trim();
  let cleaned = withoutExt
    .replace(/^(?:IMG|DSC|PXL|VID|PHOTO|MEMORY)[_-]?\d{4,8}[_-]?/i, '')
    .replace(/^(19\d{2}|20\d{2})\s*[-_–—:.]+\s*/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    cleaned = withoutExt.replace(/[_]+/g, ' ').trim() || 'Shared Memory';
  }

  return {
    caption: cleaned,
    year,
    dateLabel: modifiedDate || year,
    sortTimestamp,
  };
}

function detectMediaType(filename: string, rawBlock: string): 'image' | 'video' | 'other' {
  const lower = filename.toLowerCase().trim();
  if (/^note-\d+/.test(lower) || /\.(txt|json|md|csv|pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar)$/i.test(lower)) {
    return 'other';
  }
  if (/\.(mp4|webm|mov|m4v|avi|mkv)$/.test(lower)) return 'video';
  if (/\.(jpg|jpeg|png|webp|gif|bmp|avif|heic)$/.test(lower)) return 'image';
  if (/video|mp4/i.test(rawBlock)) return 'video';
  if (/image|photo|thumbnail/i.test(rawBlock)) return 'image';
  if (rawBlock.includes('flip-entry-thumb')) return 'image';
  return 'other';
}

async function fetchPublicGoogleDriveFolder(
  rawFolderInput: string,
  likesMap: Record<string, number>
): Promise<{ folderId: string; items: MemoryItem[] }> {
  const folderId = extractFolderId(rawFolderInput);
  if (!folderId) {
    throw new Error('Please enter a valid Google Drive Folder ID or sharing URL.');
  }

  const embeddedUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const response = await fetch(embeddedUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    redirect: 'follow',
  });

  if (response.url.includes('accounts.google.com')) {
    throw new Error(
      'This Google Drive folder is private. Open Google Drive > Share > General access > set to "Anyone with the link (Viewer)".'
    );
  }

  if (!response.ok) {
    throw new Error(`Google Drive returned status ${response.status}. Verify the Folder ID is correct and public.`);
  }

  const html = await response.text();
  if (html.includes('ServiceLogin') || html.includes('Request access')) {
    throw new Error(
      'Access denied by Google Drive. Please set the folder sharing permission to "Anyone with the link".'
    );
  }

  const items: MemoryItem[] = [];
  const seenIds = new Set<string>();
  const sortTimestamps = new Map<string, number>();

  const entryRegex = /<div[^>]*class="flip-entry"[^>]*id="entry-([a-zA-Z0-9_-]+)"[^>]*>([\s\S]*?)(?=<div[^>]*class="flip-entry"|<\/body>|$)/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(html)) !== null) {
    const fileId = match[1];
    const block = match[2];
    if (!fileId || seenIds.has(fileId)) continue;
    if (block.includes('/drive/folders/')) continue;

    const titleMatch = block.match(/<div[^>]*class="flip-entry-title"[^>]*>([\s\S]*?)<\/div>/);
    const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '').trim()) : `Memory ${items.length + 1}`;

    const modifiedMatch = block.match(/<div[^>]*class="flip-entry-last-modified"[^>]*>([\s\S]*?)<\/div>/);
    const modifiedDate = modifiedMatch
      ? decodeHtmlEntities(modifiedMatch[1].replace(/<[^>]+>/g, '').trim())
      : '';

    const mediaType = detectMediaType(title, block);
    if (mediaType === 'other') continue;

    seenIds.add(fileId);
    const meta = parseFilenameMetadata(title, modifiedDate);
    sortTimestamps.set(fileId, meta.sortTimestamp);

    items.push({
      id: fileId,
      title,
      caption: meta.caption,
      year: meta.year,
      dateLabel: meta.dateLabel,
      mediaType,
      url: `/api/drive/media/${encodeURIComponent(fileId)}?type=${mediaType}`,
      thumbnailUrl: `/api/drive/media/${encodeURIComponent(fileId)}?type=image`,
      likes: likesMap[fileId] || 0,
      source: 'google-drive',
      driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
    });
  }

  if (items.length === 0) {
    const linkRegex = /href="https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
    while ((match = linkRegex.exec(html)) !== null) {
      const fileId = match[1];
      if (!fileId || seenIds.has(fileId)) continue;
      const rawText = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, '').trim());
      if (!rawText) continue;
      const mediaType = detectMediaType(rawText, rawText);
      if (mediaType === 'other') continue;
      seenIds.add(fileId);
      const meta = parseFilenameMetadata(rawText, '');
      sortTimestamps.set(fileId, meta.sortTimestamp);
      items.push({
        id: fileId,
        title: rawText,
        caption: meta.caption,
        year: meta.year,
        dateLabel: meta.dateLabel,
        mediaType,
        url: `/api/drive/media/${encodeURIComponent(fileId)}?type=${mediaType}`,
        thumbnailUrl: `/api/drive/media/${encodeURIComponent(fileId)}?type=image`,
        likes: likesMap[fileId] || 0,
        source: 'google-drive',
        driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
      });
    }
  }

  items.sort((a, b) => {
    const timeDiff = (sortTimestamps.get(a.id) ?? 0) - (sortTimestamps.get(b.id) ?? 0);
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title, undefined, { numeric: true });
  });

  return { folderId, items };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/config', (_req, res) => {
    const store = readStore();
    res.json(store.config);
  });

  app.post('/api/config', (req, res) => {
    const store = readStore();
    const body = req.body as Partial<FarewellConfig>;
    const nextFolderId =
      body.folderId !== undefined ? extractFolderId(body.folderId) : store.config.folderId;

    store.config = {
      teamName: (body.teamName ?? store.config.teamName).trim() || DEFAULT_CONFIG.teamName,
      honoreeName: (body.honoreeName ?? store.config.honoreeName).trim() || DEFAULT_CONFIG.honoreeName,
      headlineKicker: (body.headlineKicker ?? store.config.headlineKicker).trim() || DEFAULT_CONFIG.headlineKicker,
      headlineTitle: (body.headlineTitle ?? store.config.headlineTitle).trim() || DEFAULT_CONFIG.headlineTitle,
      subtitle: (body.subtitle ?? store.config.subtitle).trim() || DEFAULT_CONFIG.subtitle,
      yearsRange: (body.yearsRange ?? store.config.yearsRange).trim() || DEFAULT_CONFIG.yearsRange,
      folderId: nextFolderId,
    };

    writeStore(store);
    res.json(store.config);
  });

  app.get('/api/memories', async (req, res) => {
    const store = readStore();
    const requestedFolder = typeof req.query.folderId === 'string' ? req.query.folderId : store.config.folderId;
    const folderId = extractFolderId(requestedFolder);

    if (!folderId) {
      const sampleItems: MemoryItem[] = SAMPLE_MEMORIES.map((item) => ({
        ...item,
        likes: store.likes[item.id] ?? DEFAULT_LIKES[item.id] ?? 0,
      }));
      return res.json({
        source: 'sample',
        folderId: '',
        items: sampleItems,
      });
    }

    try {
      const result = await fetchPublicGoogleDriveFolder(folderId, store.likes);
      return res.json({
        source: 'google-drive',
        folderId: result.folderId,
        items: result.items,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to fetch Google Drive folder.';
      return res.status(400).json({ error: message });
    }
  });

  app.get('/api/drive/media/:fileId', async (req, res) => {
    const fileId = req.params.fileId;
    if (!/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
      return res.status(400).send('Invalid file ID');
    }

    const mediaType = req.query.type === 'video' ? 'video' : 'image';
    const candidateUrls =
      mediaType === 'video'
        ? [`https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`]
        : [
            `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
            `https://drive.google.com/uc?export=view&id=${encodeURIComponent(fileId)}`,
          ];

    for (const targetUrl of candidateUrls) {
      try {
        const upstream = await fetch(targetUrl, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          },
          redirect: 'follow',
        });

        if (!upstream.ok) continue;
        const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
        if (contentType.includes('text/html') && mediaType === 'image') {
          continue;
        }

        const buffer = Buffer.from(await upstream.arrayBuffer());
        res.setHeader('Content-Type', contentType);
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.send(buffer);
      } catch {
        // Try next candidate URL
      }
    }

    return res.status(404).send('Media could not be streamed from Google Drive');
  });

  app.post(
    '/api/memories/upload',
    express.raw({ type: '*/*', limit: '25mb' }),
    async (req, res) => {
      try {
        const rawBody = req.body as Buffer;
        if (!rawBody || !Buffer.isBuffer(rawBody) || rawBody.length === 0) {
          return res.status(400).json({ error: 'No file received.' });
        }
        const fileName = decodeURIComponent(String(req.headers['x-file-name'] || `memory-${Date.now()}`));
        const mimeType = String(req.headers['x-mime-type'] || 'application/octet-stream');
        const folderId = extractFolderId(String(req.headers['x-folder-id'] || '')) || DEFAULT_CONFIG.folderId;

        const upstream = await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'uploadMedia',
            folderId,
            fileName,
            mimeType,
            base64: rawBody.toString('base64'),
          }),
          redirect: 'follow',
        });

        if (!upstream.ok) {
          return res.status(502).json({ error: `Google Drive upload failed (${upstream.status}).` });
        }

        const result = await upstream.json();
        return res.status(201).json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to upload file to Google Drive.';
        return res.status(500).json({ error: msg });
      }
    }
  );

  app.post('/api/memories/:id/like', (req, res) => {
    const id = req.params.id;
    if (!id || id.length > 140) {
      return res.status(400).json({ error: 'Invalid memory ID' });
    }
    const store = readStore();
    const current = store.likes[id] ?? DEFAULT_LIKES[id] ?? 0;
    const next = current + 1;
    store.likes[id] = next;
    writeStore(store);
    res.json({ id, likes: next });
  });

  app.get('/api/notes', async (_req, res) => {
    const store = readStore();
    const notes = await fetchNotesFromDrive(store);
    res.json(notes);
  });

  app.post('/api/notes', async (req, res) => {
    const body = req.body as { author?: string; message?: string; color?: FarewellNote['color'] };
    const author = (body.author || '').trim();
    const message = (body.message || '').trim();
    const allowedColors: FarewellNote['color'][] = ['amber', 'rose', 'emerald', 'sky'];
    const color = allowedColors.includes(body.color as FarewellNote['color'])
      ? (body.color as FarewellNote['color'])
      : allowedColors[Math.floor(Math.random() * allowedColors.length)];

    if (!author || !message) {
      return res.status(400).json({ error: 'Please include both your name and a short farewell note.' });
    }

    const note: FarewellNote = {
      id: `note-${Date.now()}`,
      author: author.slice(0, 48),
      message: message.slice(0, 280),
      color,
      createdAt: new Date().toISOString(),
      editCount: 0,
    };

    try {
      await syncNoteToDrive({ action: 'upsert', id: note.id, note });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save note to Google Drive.';
      return res.status(502).json({ error: msg });
    }

    const store = readStore();
    store.notes = [...store.notes, note];
    writeStore(store);
    res.status(201).json(note);
  });

  app.put('/api/notes/:id', async (req, res) => {
    const id = req.params.id;
    const body = req.body as { author?: string; message?: string; color?: FarewellNote['color'] };
    const author = (body.author || '').trim();
    const message = (body.message || '').trim();
    const allowedColors: FarewellNote['color'][] = ['amber', 'rose', 'emerald', 'sky'];

    if (!author || !message) {
      return res.status(400).json({ error: 'Please include both your name and a short farewell note.' });
    }

    const store = readStore();
    const currentNotes = await fetchNotesFromDrive(store);
    const existing = currentNotes.find((n) => n.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    const editsUsed = existing.editCount ?? 0;
    if (editsUsed >= MAX_NOTE_EDITS) {
      return res.status(403).json({ error: 'This note has reached the maximum of 3 edits.' });
    }

    const color = allowedColors.includes(body.color as FarewellNote['color'])
      ? (body.color as FarewellNote['color'])
      : existing.color;

    const updated: FarewellNote = {
      ...existing,
      author: author.slice(0, 48),
      message: message.slice(0, 280),
      color,
      editCount: editsUsed + 1,
    };

    try {
      await syncNoteToDrive({ action: 'upsert', id: updated.id, note: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update note in Google Drive.';
      return res.status(502).json({ error: msg });
    }

    store.notes = currentNotes.map((n) => (n.id === id ? updated : n));
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/notes/:id', async (req, res) => {
    const id = req.params.id;
    const store = readStore();
    const currentNotes = await fetchNotesFromDrive(store);
    const exists = currentNotes.some((n) => n.id === id);
    if (!exists) {
      return res.status(404).json({ error: 'Note not found.' });
    }

    try {
      await syncNoteToDrive({ action: 'delete', id });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete note from Google Drive.';
      return res.status(502).json({ error: msg });
    }

    store.notes = currentNotes.filter((n) => n.id !== id);
    writeStore(store);
    res.json({ deleted: id });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Farewell Memory Timeline running on http://localhost:${port}/`);
  });
}

startServer();