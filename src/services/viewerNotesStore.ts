import { useEffect, useState } from 'react';
import {
  approveViewerMemoryNote,
  createViewerMemoryNote,
  deleteViewerMemoryNote,
  fetchAllMemoryNotesOwner,
  fetchApprovedMemoryNotes,
  updateViewerMemoryNoteFields,
} from './memoryService';
import { MediaAsset, MemoryRecord, ViewerMemoryNote } from '../types/story';

const LOCAL_PENDING_NOTES_KEY = 'sushil_sanju_local_viewer_notes_v1';

type Listener = () => void;

const listeners = new Set<Listener>();
let approvedNotesCache: ViewerMemoryNote[] = [];
let ownerNotesCache: ViewerMemoryNote[] = [];
let localSessionNotesCache: ViewerMemoryNote[] = loadLocalSessionNotes();
let ownerModeActive = false;

function loadLocalSessionNotes(): ViewerMemoryNote[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PENDING_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is ViewerMemoryNote =>
        Boolean(n && typeof n.id === 'string' && typeof n.memoryId === 'string')
    );
  } catch {
    return [];
  }
}

function persistLocalSessionNotes(notes: ViewerMemoryNote[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PENDING_NOTES_KEY, JSON.stringify(notes.slice(0, 100)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function emitChange(): void {
  listeners.forEach((fn) => fn());
}

export function getCanonicalAssetKey(
  asset: MediaAsset,
  memory?: MemoryRecord
): string {
  if (asset.driveFileId?.trim()) return asset.driveFileId.trim();
  if (asset.id?.startsWith('drv_') && asset.id.length > 8) {
    return asset.id.slice(4);
  }
  if (asset.id?.trim()) return asset.id.trim();
  if (asset.fileName?.trim()) return asset.fileName.trim();
  return memory?.id || 'memory-asset';
}

export function getMergedPublicNotes(): ViewerMemoryNote[] {
  const byId = new Map<string, ViewerMemoryNote>();
  const sourceNotes = ownerModeActive ? ownerNotesCache : approvedNotesCache;
  for (const n of sourceNotes) {
    if (n.status === 'approved') {
      byId.set(n.id, n);
    }
  }
  for (const local of localSessionNotesCache) {
    if (local.showLocally && !byId.has(local.id)) {
      byId.set(local.id, local);
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export function getOwnerAllNotes(): ViewerMemoryNote[] {
  return ownerNotesCache;
}

export async function refreshPublicViewerNotes(): Promise<void> {
  try {
    const approved = await fetchApprovedMemoryNotes();
    approvedNotesCache = approved;
    // Remove local cache items once they are approved or deleted on server if approved matches
    const approvedIds = new Set(approved.map((n) => n.id));
    const filteredLocal = localSessionNotesCache.filter((n) => !approvedIds.has(n.id));
    if (filteredLocal.length !== localSessionNotesCache.length) {
      localSessionNotesCache = filteredLocal;
      persistLocalSessionNotes(localSessionNotesCache);
    }
    emitChange();
  } catch (err) {
    console.warn('Viewer notes load warning:', err);
  }
}

export async function refreshOwnerViewerNotes(): Promise<void> {
  ownerModeActive = true;
  try {
    const all = await fetchAllMemoryNotesOwner();
    ownerNotesCache = all;
    const serverIds = new Set(all.map((n) => n.id));
    const remainingLocal = localSessionNotesCache.filter(
      (n) => !serverIds.has(n.id)
    );
    if (remainingLocal.length !== localSessionNotesCache.length) {
      localSessionNotesCache = remainingLocal;
      persistLocalSessionNotes(localSessionNotesCache);
    }
    emitChange();
  } catch (err) {
    console.warn('Owner viewer notes load warning:', err);
  }
}

export function clearOwnerViewerNotesMode(): void {
  ownerModeActive = false;
  ownerNotesCache = [];
  emitChange();
}

export async function submitViewerNoteAndSync(params: {
  memoryId: string;
  assetKey: string;
  driveFileId?: string;
  authorName?: string;
  location: string;
  feeling: string;
  note: string;
  showLocally: boolean;
}): Promise<ViewerMemoryNote> {
  const created = await createViewerMemoryNote({
    memoryId: params.memoryId,
    assetKey: params.assetKey,
    driveFileId: params.driveFileId,
    authorName: params.authorName,
    location: params.location,
    feeling: params.feeling,
    note: params.note,
  });

  const withPref: ViewerMemoryNote = {
    ...created,
    showLocally: params.showLocally,
  };

  if (params.showLocally) {
    localSessionNotesCache = [
      withPref,
      ...localSessionNotesCache.filter((n) => n.id !== withPref.id),
    ];
    persistLocalSessionNotes(localSessionNotesCache);
  }

  if (ownerModeActive) {
    ownerNotesCache = [
      withPref,
      ...ownerNotesCache.filter((n) => n.id !== withPref.id),
    ];
  }

  emitChange();
  return withPref;
}

export async function approveOwnerViewerNoteAndSync(
  note: ViewerMemoryNote,
  overrides?: { location?: string; feeling?: string; note?: string }
): Promise<ViewerMemoryNote> {
  const updated = await approveViewerMemoryNote(note, overrides);
  ownerNotesCache = ownerNotesCache.map((item) =>
    item.id === updated.id ? updated : item
  );
  approvedNotesCache = [
    updated,
    ...approvedNotesCache.filter((item) => item.id !== updated.id),
  ];
  localSessionNotesCache = localSessionNotesCache.filter(
    (item) => item.id !== updated.id
  );
  persistLocalSessionNotes(localSessionNotesCache);
  emitChange();
  return updated;
}

export async function editOwnerViewerNoteFieldsAndSync(
  noteId: string,
  patch: { location: string; feeling: string; note: string }
): Promise<void> {
  await updateViewerMemoryNoteFields(noteId, patch);
  ownerNotesCache = ownerNotesCache.map((item) =>
    item.id === noteId
      ? {
          ...item,
          location: patch.location.trim(),
          feeling: patch.feeling.trim(),
          note: patch.note.trim(),
          updatedAt: new Date().toISOString(),
        }
      : item
  );
  approvedNotesCache = approvedNotesCache.map((item) =>
    item.id === noteId
      ? {
          ...item,
          location: patch.location.trim(),
          feeling: patch.feeling.trim(),
          note: patch.note.trim(),
          updatedAt: new Date().toISOString(),
        }
      : item
  );
  emitChange();
}

export async function deleteOwnerViewerNoteAndSync(noteId: string): Promise<void> {
  await deleteViewerMemoryNote(noteId);
  ownerNotesCache = ownerNotesCache.filter((item) => item.id !== noteId);
  approvedNotesCache = approvedNotesCache.filter((item) => item.id !== noteId);
  localSessionNotesCache = localSessionNotesCache.filter(
    (item) => item.id !== noteId
  );
  persistLocalSessionNotes(localSessionNotesCache);
  emitChange();
}

export function useViewerMemoryNotes(): {
  publicNotes: ViewerMemoryNote[];
  ownerNotes: ViewerMemoryNote[];
  pendingOwnerNotes: ViewerMemoryNote[];
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const publicNotes = getMergedPublicNotes();
  const ownerNotes = getOwnerAllNotes();
  const pendingOwnerNotes = ownerNotes.filter((n) => n.status === 'pending');

  return {
    publicNotes,
    ownerNotes,
    pendingOwnerNotes,
  };
}

export function findMatchingViewerNotesForAsset(
  notes: ViewerMemoryNote[],
  memory: MemoryRecord,
  asset?: MediaAsset
): ViewerMemoryNote[] {
  if (notes.length === 0) return [];
  const assetKey = asset ? getCanonicalAssetKey(asset, memory) : '';
  const driveId = asset?.driveFileId?.trim() || '';

  return notes.filter((n) => {
    if (n.memoryId !== memory.id) return false;
    if (!asset) return true;
    if (driveId && (n.driveFileId === driveId || n.assetKey === driveId)) {
      return true;
    }
    return n.assetKey === assetKey || n.assetKey === asset.id;
  });
}
