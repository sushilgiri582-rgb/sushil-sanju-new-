import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { DEFAULT_HEART_GIFTS } from '../data/defaultGifts';
import {
  OperationType,
  db,
  handleFirestoreError,
  storage,
} from '../lib/firebase';
import {
  GiftExtraMedia,
  HeartGift,
  HeartGiftKind,
  HeartGiftTheme,
} from '../types/story';
import { processImageForArchive } from '../utils/mediaOptimizer';

const VALID_KINDS: HeartGiftKind[] = [
  'love-letter',
  'memory-box',
  'rose',
  'promise',
  'christmas',
  'future',
  'custom',
];

const VALID_THEMES: HeartGiftTheme[] = [
  'crimson',
  'emerald',
  'gold',
  'burgundy',
  'rose',
  'ivory',
];

function sanitizeIdSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return cleaned || `gift_${Date.now()}`;
}

function sanitizeHttpsUrl(url?: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://')) {
    return trimmed.slice(0, 1000);
  }
  return '';
}

function sanitizeExtraMedia(items: unknown): GiftExtraMedia[] {
  if (!Array.isArray(items)) return [];
  const result: GiftExtraMedia[] = [];
  for (let idx = 0; idx < Math.min(items.length, 15); idx++) {
    const entry = items[idx];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const url = sanitizeHttpsUrl(typeof obj.url === 'string' ? obj.url : '');
    if (!url) continue;
    const item: GiftExtraMedia = {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 80)
          : `gmedia_${idx}_${Date.now()}`,
      type: obj.type === 'video' ? 'video' : 'photo',
      url,
      caption:
        typeof obj.caption === 'string' ? obj.caption.trim().slice(0, 180) : '',
    };
    if (typeof obj.fileName === 'string' && obj.fileName.trim()) {
      item.fileName = obj.fileName.trim().slice(0, 160);
    }
    result.push(item);
  }
  return result;
}

function mapDocToGift(id: string, data: Record<string, unknown>): HeartGift {
  const rawKind = typeof data.kind === 'string' ? data.kind : 'custom';
  const rawTheme = typeof data.theme === 'string' ? data.theme : 'gold';
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Gift',
    titleNe: typeof data.titleNe === 'string' ? data.titleNe : undefined,
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
    subtitleNe: typeof data.subtitleNe === 'string' ? data.subtitleNe : undefined,
    message: typeof data.message === 'string' ? data.message : '',
    messageNe: typeof data.messageNe === 'string' ? data.messageNe : '',
    kind: (VALID_KINDS.includes(rawKind as HeartGiftKind)
      ? rawKind
      : 'custom') as HeartGiftKind,
    theme: (VALID_THEMES.includes(rawTheme as HeartGiftTheme)
      ? rawTheme
      : 'gold') as HeartGiftTheme,
    imageUrl: sanitizeHttpsUrl(
      typeof data.imageUrl === 'string' ? data.imageUrl : ''
    ),
    imageStoragePath:
      typeof data.imageStoragePath === 'string'
        ? data.imageStoragePath
        : undefined,
    linkedMemoryIds: Array.isArray(data.linkedMemoryIds)
      ? data.linkedMemoryIds
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 25)
      : [],
    extraMedia: sanitizeExtraMedia(data.extraMedia),
    sortOrder:
      typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
        ? Math.max(0, Math.min(1000, Math.floor(data.sortOrder)))
        : 0,
    status: data.status === 'draft' ? 'draft' : 'published',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    createdAt:
      data.createdAt &&
      typeof (data.createdAt as { toDate?: () => Date }).toDate === 'function'
        ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
        : undefined,
    updatedAt:
      data.updatedAt &&
      typeof (data.updatedAt as { toDate?: () => Date }).toDate === 'function'
        ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
        : undefined,
    isDefaultSeed: false,
  };
}

export async function fetchPublishedGifts(): Promise<HeartGift[]> {
  const path = 'gifts';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(40)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_HEART_GIFTS;
    }
    return snap.docs
      .map((d) => mapDocToGift(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.warn('Gifts fetch fallback to curated defaults:', error);
    return DEFAULT_HEART_GIFTS;
  }
}

export async function fetchOwnerGifts(uid: string): Promise<HeartGift[]> {
  const path = 'gifts';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToGift(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGiftToFirestore(params: {
  uid: string;
  gift: Omit<HeartGift, 'ownerId' | 'createdAt' | 'updatedAt' | 'isDefaultSeed'>;
  isEdit: boolean;
}): Promise<HeartGift> {
  const giftId = sanitizeIdSegment(params.gift.id);
  const path = `gifts/${giftId}`;
  const docRef = doc(db, 'gifts', giftId);

  const basePayload = {
    title: params.gift.title.trim().slice(0, 140) || 'Gift',
    titleNe: (params.gift.titleNe ?? '').trim().slice(0, 160),
    subtitle: (params.gift.subtitle ?? '').trim().slice(0, 180),
    subtitleNe: (params.gift.subtitleNe ?? '').trim().slice(0, 200),
    message: (params.gift.message ?? '').trim().slice(0, 6000),
    messageNe: (params.gift.messageNe ?? '').trim().slice(0, 6000),
    kind: VALID_KINDS.includes(params.gift.kind) ? params.gift.kind : 'custom',
    theme: VALID_THEMES.includes(params.gift.theme) ? params.gift.theme : 'gold',
    imageUrl: sanitizeHttpsUrl(params.gift.imageUrl),
    imageStoragePath: (params.gift.imageStoragePath ?? '').trim().slice(0, 300),
    linkedMemoryIds: (params.gift.linkedMemoryIds ?? [])
      .filter((x) => typeof x === 'string' && x.trim().length > 0)
      .slice(0, 25),
    extraMedia: sanitizeExtraMedia(params.gift.extraMedia),
    sortOrder: Math.max(0, Math.min(1000, Math.floor(params.gift.sortOrder || 0))),
    status: params.gift.status === 'draft' ? 'draft' : 'published',
  };

  try {
    if (params.isEdit) {
      await updateDoc(docRef, {
        ...basePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...basePayload,
        ownerId: params.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...basePayload,
      id: giftId,
      ownerId: params.uid,
      status: basePayload.status as 'draft' | 'published',
      isDefaultSeed: false,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      params.isEdit ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function seedDefaultGiftsToFirestore(
  uid: string
): Promise<HeartGift[]> {
  const path = 'gifts';
  try {
    const batch = writeBatch(db);
    const saved: HeartGift[] = [];
    for (const gift of DEFAULT_HEART_GIFTS) {
      const safeId = sanitizeIdSegment(gift.id);
      const refDoc = doc(db, 'gifts', safeId);
      const payload = {
        title: gift.title.slice(0, 140),
        titleNe: (gift.titleNe ?? '').slice(0, 160),
        subtitle: (gift.subtitle ?? '').slice(0, 180),
        subtitleNe: (gift.subtitleNe ?? '').slice(0, 200),
        message: (gift.message ?? '').slice(0, 6000),
        messageNe: (gift.messageNe ?? '').slice(0, 6000),
        kind: gift.kind,
        theme: gift.theme,
        imageUrl: '',
        imageStoragePath: '',
        linkedMemoryIds: [],
        extraMedia: [],
        sortOrder: gift.sortOrder,
        status: 'published' as const,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(refDoc, payload);
      saved.push({
        ...gift,
        id: safeId,
        ownerId: uid,
        isDefaultSeed: false,
      });
    }
    await batch.commit();
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGiftFromFirestore(gift: HeartGift): Promise<void> {
  const path = `gifts/${gift.id}`;
  try {
    await deleteDoc(doc(db, 'gifts', gift.id));
    if (gift.imageStoragePath) {
      await deleteObject(ref(storage, gift.imageStoragePath)).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function swapGiftOrdersInFirestore(
  a: HeartGift,
  b: HeartGift
): Promise<void> {
  const path = 'gifts';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'gifts', a.id), {
      sortOrder: b.sortOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'gifts', b.id), {
      sortOrder: a.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadGiftImage(
  giftId: string,
  file: File,
  previousStoragePath?: string | null,
  onProgress?: (percent: number) => void
): Promise<{ imageUrl: string; imageStoragePath: string }> {
  const processed = await processImageForArchive(file, 1400, 0.9);
  const safeId = sanitizeIdSegment(giftId);
  const safeName =
    file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48) || 'gift';
  const storagePath = `memories/published/gifts/${safeId}_${Date.now()}_${safeName}.webp`;

  let uploadedUrl = '';
  try {
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, processed.displayBlob, {
      contentType: 'image/webp',
    });

    uploadedUrl = await new Promise<string>((resolve, reject) => {
      task.on(
        'state_changed',
        (snap) => {
          if (onProgress && snap.totalBytes > 0) {
            onProgress(
              Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
            );
          }
        },
        reject,
        async () => {
          try {
            resolve(await getDownloadURL(task.snapshot.ref));
          } catch (err) {
            reject(err);
          }
        }
      );
    });
  } finally {
    URL.revokeObjectURL(processed.previewUrl);
  }

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await deleteObject(ref(storage, previousStoragePath)).catch(() => {});
  }

  return {
    imageUrl: uploadedUrl,
    imageStoragePath: storagePath,
  };
}
