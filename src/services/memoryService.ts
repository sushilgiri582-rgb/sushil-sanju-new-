import {
  GoogleAuthProvider,
  User,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  OWNER_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  storage,
} from '../lib/firebase';
import { HopeNote, MediaAsset, MemoryRecord, ViewerMemoryNote } from '../types/story';

export const DRIVE_READONLY_SCOPE =
  'https://www.googleapis.com/auth/drive.readonly';

// Strictly in-memory only (never persisted to localStorage or sessionStorage)
let inMemoryDriveAccessToken: string | null = null;

export function getDriveAccessToken(): string | null {
  return inMemoryDriveAccessToken;
}

export function clearDriveAccessToken(): void {
  inMemoryDriveAccessToken = null;
}

export function isAuthorizedOwner(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email === OWNER_EMAIL);
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'media';
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function timestampToReadableDate(value: unknown): string {
  const date =
    value instanceof Timestamp
      ? value.toDate()
      : typeof value === 'string'
      ? new Date(value)
      : new Date();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function mapDocToMemory(id: string, data: Record<string, unknown>): MemoryRecord {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    title: typeof data.title === 'string' ? data.title : '',
    titleNe: typeof data.titleNe === 'string' ? data.titleNe : undefined,
    eventDate: typeof data.eventDate === 'string' ? data.eventDate : '',
    eventTime: typeof data.eventTime === 'string' ? data.eventTime : undefined,
    location: typeof data.location === 'string' ? data.location : '',
    category: typeof data.category === 'string' ? data.category : 'Other Memories',
    description: typeof data.description === 'string' ? data.description : '',
    descriptionNe:
      typeof data.descriptionNe === 'string' ? data.descriptionNe : undefined,
    photos: Array.isArray(data.photos) ? (data.photos as MediaAsset[]) : [],
    videos: Array.isArray(data.videos) ? (data.videos as MediaAsset[]) : [],
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    status: data.status === 'published' ? 'published' : 'draft',
    chapterNumber:
      typeof data.chapterNumber === 'number' ? data.chapterNumber : undefined,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function ensureOwnerProfile(user: User): Promise<void> {
  if (!isAuthorizedOwner(user)) {
    throw new Error('Unauthorized account.');
  }
  const path = `admins/${user.uid}`;
  try {
    const adminRef = doc(db, 'admins', user.uid);
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      await setDoc(adminRef, {
        email: user.email,
        role: 'owner',
        displayName: (user.displayName || 'Sushil Giri').slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function signInOwnerWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_READONLY_SCOPE);
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  if (!isAuthorizedOwner(cred.user)) {
    inMemoryDriveAccessToken = null;
    await signOut(auth);
    throw new Error(
      'Unauthorized account. Only the verified owner account may enter My Memories.'
    );
  }
  const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
  inMemoryDriveAccessToken = oauthCred?.accessToken ?? null;
  await ensureOwnerProfile(cred.user);
  return cred.user;
}

export async function connectGoogleDriveWithPopup(): Promise<string> {
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_READONLY_SCOPE);
  provider.setCustomParameters({
    prompt: 'consent',
    login_hint: OWNER_EMAIL,
  });

  const currentUser = auth.currentUser;
  const result = currentUser
    ? await reauthenticateWithPopup(currentUser, provider)
    : await signInWithPopup(auth, provider);

  if (!isAuthorizedOwner(result.user)) {
    inMemoryDriveAccessToken = null;
    await signOut(auth);
    throw new Error(
      'Unauthorized Google account. Only Sushil may connect Google Drive.'
    );
  }

  const oauthCred = GoogleAuthProvider.credentialFromResult(result);
  const token = oauthCred?.accessToken ?? null;
  if (!token) {
    throw new Error(
      'Google Drive read permission was not granted. Please allow Google Drive access when prompted.'
    );
  }
  inMemoryDriveAccessToken = token;
  return token;
}

export async function signOutOwner(): Promise<void> {
  inMemoryDriveAccessToken = null;
  await signOut(auth);
}

export async function fetchPublishedMemories(): Promise<MemoryRecord[]> {
  const path = 'memories';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToMemory(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerMemories(uid: string): Promise<MemoryRecord[]> {
  const path = 'memories';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToMemory(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCategories(): Promise<string[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data().name)
      .filter((name): name is string => typeof name === 'string' && name.length > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCustomCategory(
  name: string,
  uid: string
): Promise<string> {
  const trimmed = name.trim().slice(0, 60);
  const safeId = `cat_${Date.now()}_${trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')}`.slice(0, 80);
  const path = `categories/${safeId}`;
  try {
    await setDoc(doc(db, 'categories', safeId), {
      name: trimmed,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    return trimmed;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchHopes(): Promise<HopeNote[]> {
  const path = 'hopes';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          author: (data.author === 'Sanju' ? 'Sanju' : 'Sushil') as 'Sushil' | 'Sanju',
          message: typeof data.message === 'string' ? data.message : '',
          createdAt: timestampToReadableDate(data.createdAt),
          sortKey: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .map(({ sortKey: _omit, ...note }) => note);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHopeNote(
  author: 'Sushil' | 'Sanju',
  message: string
): Promise<HopeNote> {
  const cleanMsg = message.trim().slice(0, 1000);
  const id = `hope_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `hopes/${id}`;
  try {
    await setDoc(doc(db, 'hopes', id), {
      author,
      message: cleanMsg,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      author,
      message: cleanMsg,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function uploadBlobWithProgress(
  storagePath: string,
  blob: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  const storageRef = ref(storage, storagePath);
  const task = uploadBytesResumable(storageRef, blob, { contentType });

  return new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(
            Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          );
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

async function safeDeleteStorageObject(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';
    if (code !== 'storage/object-not-found') {
      console.warn('Storage cleanup warning for', storagePath, err);
    }
  }
}

export interface StagedPhotoUpload {
  id: string;
  caption: string;
  fileName: string;
  width: number;
  height: number;
  originalFile?: File;
  displayBlob?: Blob;
  existingAsset?: MediaAsset;
}

export interface StagedVideoUpload {
  id: string;
  fileName: string;
  originalFile?: File;
  existingAsset?: MediaAsset;
}

export async function uploadMemoryMediaBundle(params: {
  uid: string;
  memoryId: string;
  status: 'draft' | 'published';
  photos: StagedPhotoUpload[];
  videos: StagedVideoUpload[];
  onProgress?: (percent: number, label: string) => void;
}): Promise<{ photos: MediaAsset[]; videos: MediaAsset[] }> {
  const { uid, memoryId, status, photos, videos, onProgress } = params;
  const totalUploads =
    photos.filter((p) => p.originalFile && p.displayBlob).length * 2 +
    videos.filter((v) => v.originalFile).length * 2;
  let completedSteps = 0;

  const advance = (subPct: number, label: string) => {
    if (!onProgress || totalUploads === 0) return;
    const overall = Math.min(
      99,
      Math.round(((completedSteps + subPct / 100) / totalUploads) * 100)
    );
    onProgress(overall, label);
  };

  const uploadedPhotos: MediaAsset[] = [];
  for (const photo of photos) {
    if (photo.originalFile && photo.displayBlob) {
      const safeOriginalName = sanitizeFileName(photo.fileName);
      const displayName = `${photo.id}_display.webp`;
      const originalPath = `memories/originals/${uid}/${memoryId}/${photo.id}_${safeOriginalName}`;
      const displayPath =
        status === 'published'
          ? `memories/published/${memoryId}/${displayName}`
          : `memories/drafts/${uid}/${memoryId}/${displayName}`;

      const originalUrl = await uploadBlobWithProgress(
        originalPath,
        photo.originalFile,
        photo.originalFile.type || 'image/jpeg',
        (pct) => advance(pct, `Uploading original ${photo.fileName}...`)
      );
      completedSteps += 1;

      const displayUrl = await uploadBlobWithProgress(
        displayPath,
        photo.displayBlob,
        photo.displayBlob.type || 'image/webp',
        (pct) => advance(pct, `Uploading display version of ${photo.fileName}...`)
      );
      completedSteps += 1;

      uploadedPhotos.push({
        id: photo.id,
        type: 'photo',
        displayUrl,
        originalUrl,
        displayStoragePath: displayPath,
        originalStoragePath: originalPath,
        caption: photo.caption.trim(),
        width: photo.width,
        height: photo.height,
        fileName: photo.fileName,
      });
    } else if (photo.existingAsset) {
      uploadedPhotos.push({
        ...photo.existingAsset,
        caption: photo.caption.trim(),
      });
    }
  }

  const uploadedVideos: MediaAsset[] = [];
  for (const video of videos) {
    if (video.originalFile) {
      const safeName = sanitizeFileName(video.fileName);
      const mime = video.originalFile.type || 'video/mp4';
      const originalPath = `memories/originals/${uid}/${memoryId}/${video.id}_${safeName}`;
      const displayPath =
        status === 'published'
          ? `memories/published/${memoryId}/${video.id}_${safeName}`
          : `memories/drafts/${uid}/${memoryId}/${video.id}_${safeName}`;

      const originalUrl = await uploadBlobWithProgress(
        originalPath,
        video.originalFile,
        mime,
        (pct) => advance(pct, `Uploading original video ${video.fileName}...`)
      );
      completedSteps += 1;

      const displayUrl = await uploadBlobWithProgress(
        displayPath,
        video.originalFile,
        mime,
        (pct) => advance(pct, `Uploading streamable video ${video.fileName}...`)
      );
      completedSteps += 1;

      uploadedVideos.push({
        id: video.id,
        type: 'video',
        displayUrl,
        originalUrl,
        displayStoragePath: displayPath,
        originalStoragePath: originalPath,
        fileName: video.fileName,
      });
    } else if (video.existingAsset) {
      uploadedVideos.push(video.existingAsset);
    }
  }

  return { photos: uploadedPhotos, videos: uploadedVideos };
}

async function moveDisplayMediaForVisibility(
  uid: string,
  memoryId: string,
  assets: MediaAsset[],
  targetStatus: 'draft' | 'published'
): Promise<MediaAsset[]> {
  const updated: MediaAsset[] = [];
  for (const asset of assets) {
    const currentPath = asset.displayStoragePath;
    if (!currentPath) {
      updated.push(asset);
      continue;
    }

    const isCurrentlyPublished = currentPath.startsWith('memories/published/');
    const needsPublishMove = targetStatus === 'published' && !isCurrentlyPublished;
    const needsDraftMove = targetStatus === 'draft' && isCurrentlyPublished;

    if (!needsPublishMove && !needsDraftMove) {
      updated.push(asset);
      continue;
    }

    const baseName =
      currentPath.split('/').pop() || `${asset.id}_${sanitizeFileName(asset.fileName)}`;
    const nextPath =
      targetStatus === 'published'
        ? `memories/published/${memoryId}/${baseName}`
        : `memories/drafts/${uid}/${memoryId}/${baseName}`;

    const response = await fetch(asset.displayUrl);
    if (!response.ok) {
      throw new Error(`Could not migrate media visibility for ${asset.fileName}`);
    }
    const blob = await response.blob();
    const nextUrl = await uploadBlobWithProgress(
      nextPath,
      blob,
      blob.type || (asset.type === 'photo' ? 'image/webp' : 'video/mp4')
    );
    await safeDeleteStorageObject(currentPath);

    updated.push({
      ...asset,
      displayUrl: nextUrl,
      displayStoragePath: nextPath,
    });
  }
  return updated;
}

export async function saveMemoryToFirestore(params: {
  uid: string;
  memoryId: string;
  isEdit: boolean;
  title: string;
  titleNe?: string;
  eventDate: string;
  eventTime?: string;
  location: string;
  category: string;
  description: string;
  descriptionNe?: string;
  photos: MediaAsset[];
  videos: MediaAsset[];
  tags: string[];
  status: 'draft' | 'published';
  chapterNumber?: number;
  existingCreatedAt?: string;
}): Promise<MemoryRecord> {
  const {
    uid,
    memoryId,
    isEdit,
    title,
    titleNe,
    eventDate,
    eventTime,
    location,
    category,
    description,
    descriptionNe,
    photos,
    videos,
    tags,
    status,
    chapterNumber,
    existingCreatedAt,
  } = params;

  const docPath = `memories/${memoryId}`;
  const docRef = doc(db, 'memories', memoryId);

  const sanitizedPhotos = photos.slice(0, 25).map((p) => {
    const clean: Record<string, unknown> = {
      id: p.id,
      type: 'photo',
      displayUrl: p.displayUrl,
      originalUrl: p.originalUrl,
      fileName: p.fileName,
    };
    if (p.driveFileId) clean.driveFileId = p.driveFileId;
    if (p.mimeType) clean.mimeType = p.mimeType;
    if (p.displayStoragePath) clean.displayStoragePath = p.displayStoragePath;
    if (p.originalStoragePath) clean.originalStoragePath = p.originalStoragePath;
    if (p.caption) clean.caption = p.caption;
    if (typeof p.width === 'number' && p.width > 0) clean.width = p.width;
    if (typeof p.height === 'number' && p.height > 0) clean.height = p.height;
    return clean;
  });

  const sanitizedVideos = videos.slice(0, 10).map((v) => {
    const clean: Record<string, unknown> = {
      id: v.id,
      type: 'video',
      displayUrl: v.displayUrl,
      originalUrl: v.originalUrl,
      fileName: v.fileName,
    };
    if (v.driveFileId) clean.driveFileId = v.driveFileId;
    if (v.mimeType) clean.mimeType = v.mimeType;
    if (v.displayStoragePath) clean.displayStoragePath = v.displayStoragePath;
    if (v.originalStoragePath) clean.originalStoragePath = v.originalStoragePath;
    return clean;
  });

  try {
    if (!isEdit) {
      const payload: Record<string, unknown> = {
        title: title.trim().slice(0, 160),
        eventDate,
        category: category.trim().slice(0, 60),
        status,
        ownerId: uid,
        photos: sanitizedPhotos,
        videos: sanitizedVideos,
        tags: tags.slice(0, 15),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (titleNe?.trim()) payload.titleNe = titleNe.trim().slice(0, 200);
      if (eventTime?.trim()) payload.eventTime = eventTime.trim().slice(0, 10);
      if (location.trim()) payload.location = location.trim().slice(0, 140);
      if (description.trim()) payload.description = description.trim().slice(0, 8000);
      if (descriptionNe?.trim())
        payload.descriptionNe = descriptionNe.trim().slice(0, 8000);
      if (
        typeof chapterNumber === 'number' &&
        Number.isInteger(chapterNumber) &&
        chapterNumber >= 1 &&
        chapterNumber <= 23
      ) {
        payload.chapterNumber = chapterNumber;
      }

      await setDoc(docRef, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        title: title.trim().slice(0, 160),
        eventDate,
        category: category.trim().slice(0, 60),
        status,
        photos: sanitizedPhotos,
        videos: sanitizedVideos,
        tags: tags.slice(0, 15),
        updatedAt: serverTimestamp(),
        titleNe: titleNe?.trim() ? titleNe.trim().slice(0, 200) : deleteField(),
        eventTime: eventTime?.trim() ? eventTime.trim().slice(0, 10) : deleteField(),
        location: location.trim() ? location.trim().slice(0, 140) : deleteField(),
        description: description.trim()
          ? description.trim().slice(0, 8000)
          : deleteField(),
        descriptionNe: descriptionNe?.trim()
          ? descriptionNe.trim().slice(0, 8000)
          : deleteField(),
        chapterNumber:
          typeof chapterNumber === 'number' &&
          Number.isInteger(chapterNumber) &&
          chapterNumber >= 1 &&
          chapterNumber <= 23
            ? chapterNumber
            : deleteField(),
      };
      await updateDoc(docRef, updatePayload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isEdit ? OperationType.UPDATE : OperationType.CREATE,
      docPath
    );
  }

  const nowIso = new Date().toISOString();
  return {
    id: memoryId,
    ownerId: uid,
    title: title.trim().slice(0, 160),
    titleNe: titleNe?.trim() || undefined,
    eventDate,
    eventTime: eventTime?.trim() || undefined,
    location: location.trim(),
    category: category.trim().slice(0, 60),
    description: description.trim(),
    descriptionNe: descriptionNe?.trim() || undefined,
    photos,
    videos,
    tags: tags.slice(0, 15),
    status,
    chapterNumber,
    createdAt: existingCreatedAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export async function toggleMemoryPublishStatus(
  uid: string,
  memory: MemoryRecord
): Promise<MemoryRecord> {
  const nextStatus: 'draft' | 'published' =
    memory.status === 'published' ? 'draft' : 'published';

  const updatedPhotos = await moveDisplayMediaForVisibility(
    uid,
    memory.id,
    memory.photos,
    nextStatus
  );
  const updatedVideos = await moveDisplayMediaForVisibility(
    uid,
    memory.id,
    memory.videos,
    nextStatus
  );

  const path = `memories/${memory.id}`;
  try {
    await updateDoc(doc(db, 'memories', memory.id), {
      status: nextStatus,
      photos: updatedPhotos,
      videos: updatedVideos,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...memory,
    status: nextStatus,
    photos: updatedPhotos,
    videos: updatedVideos,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteMemoryAndMedia(memory: MemoryRecord): Promise<void> {
  for (const photo of memory.photos) {
    await safeDeleteStorageObject(photo.displayStoragePath);
    await safeDeleteStorageObject(photo.originalStoragePath);
  }
  for (const video of memory.videos) {
    await safeDeleteStorageObject(video.displayStoragePath);
    await safeDeleteStorageObject(video.originalStoragePath);
  }

  const path = `memories/${memory.id}`;
  try {
    await deleteDoc(doc(db, 'memories', memory.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapDocToViewerNote(
  id: string,
  data: Record<string, unknown>
): ViewerMemoryNote {
  return {
    id,
    memoryId: typeof data.memoryId === 'string' ? data.memoryId : '',
    assetKey: typeof data.assetKey === 'string' ? data.assetKey : '',
    driveFileId: typeof data.driveFileId === 'string' ? data.driveFileId : undefined,
    authorName: typeof data.authorName === 'string' ? data.authorName : undefined,
    location: typeof data.location === 'string' ? data.location : '',
    feeling: typeof data.feeling === 'string' ? data.feeling : '',
    note: typeof data.note === 'string' ? data.note : '',
    status: data.status === 'approved' ? 'approved' : 'pending',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function fetchApprovedMemoryNotes(): Promise<ViewerMemoryNote[]> {
  const path = 'memoryNotes';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToViewerNote(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllMemoryNotesOwner(): Promise<ViewerMemoryNote[]> {
  const path = 'memoryNotes';
  try {
    const q = query(collection(db, path), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToViewerNote(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createViewerMemoryNote(params: {
  memoryId: string;
  assetKey: string;
  driveFileId?: string;
  authorName?: string;
  location: string;
  feeling: string;
  note: string;
}): Promise<ViewerMemoryNote> {
  const cleanLocation = params.location.trim().slice(0, 140);
  const cleanFeeling = params.feeling.trim().slice(0, 80);
  const cleanNote = params.note.trim().slice(0, 800);

  if (!cleanLocation && !cleanFeeling && !cleanNote) {
    throw new Error('Please add a place, feeling, or short note before submitting.');
  }

  const noteId = `mn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `memoryNotes/${noteId}`;

  const payload: Record<string, unknown> = {
    memoryId: params.memoryId,
    assetKey: params.assetKey.slice(0, 160),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.driveFileId?.trim()) {
    payload.driveFileId = params.driveFileId.trim().slice(0, 128);
  }
  if (params.authorName?.trim()) {
    payload.authorName = params.authorName.trim().slice(0, 60);
  }
  if (cleanLocation) payload.location = cleanLocation;
  if (cleanFeeling) payload.feeling = cleanFeeling;
  if (cleanNote) payload.note = cleanNote;

  try {
    await setDoc(doc(db, 'memoryNotes', noteId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const nowIso = new Date().toISOString();
  return {
    id: noteId,
    memoryId: params.memoryId,
    assetKey: params.assetKey.slice(0, 160),
    driveFileId: params.driveFileId?.trim() || undefined,
    authorName: params.authorName?.trim() || undefined,
    location: cleanLocation,
    feeling: cleanFeeling,
    note: cleanNote,
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updateViewerMemoryNoteFields(
  noteId: string,
  patch: { location: string; feeling: string; note: string }
): Promise<void> {
  const cleanLocation = patch.location.trim().slice(0, 140);
  const cleanFeeling = patch.feeling.trim().slice(0, 80);
  const cleanNote = patch.note.trim().slice(0, 800);

  if (!cleanLocation && !cleanFeeling && !cleanNote) {
    throw new Error('At least one of place, feeling, or note must remain filled.');
  }

  const path = `memoryNotes/${noteId}`;
  try {
    await updateDoc(doc(db, 'memoryNotes', noteId), {
      location: cleanLocation ? cleanLocation : deleteField(),
      feeling: cleanFeeling ? cleanFeeling : deleteField(),
      note: cleanNote ? cleanNote : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveViewerMemoryNote(
  note: ViewerMemoryNote,
  overrides?: { location?: string; feeling?: string; note?: string }
): Promise<ViewerMemoryNote> {
  const cleanLocation = (overrides?.location ?? note.location).trim().slice(0, 140);
  const cleanFeeling = (overrides?.feeling ?? note.feeling).trim().slice(0, 80);
  const cleanNote = (overrides?.note ?? note.note).trim().slice(0, 800);

  if (!cleanLocation && !cleanFeeling && !cleanNote) {
    throw new Error('Cannot approve an empty note.');
  }

  const path = `memoryNotes/${note.id}`;
  try {
    await updateDoc(doc(db, 'memoryNotes', note.id), {
      status: 'approved',
      location: cleanLocation ? cleanLocation : deleteField(),
      feeling: cleanFeeling ? cleanFeeling : deleteField(),
      note: cleanNote ? cleanNote : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...note,
    location: cleanLocation,
    feeling: cleanFeeling,
    note: cleanNote,
    status: 'approved',
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteViewerMemoryNote(noteId: string): Promise<void> {
  const path = `memoryNotes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'memoryNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function extractFeelingFromTags(tags: string[]): string {
  const tag = tags.find((t) => t.toLowerCase().startsWith('feeling:'));
  return tag ? tag.slice(8).trim() : '';
}

export function mergeFeelingIntoTags(tags: string[], feeling: string): string[] {
  const cleaned = tags.filter((t) => !t.toLowerCase().startsWith('feeling:'));
  const nextFeeling = feeling.trim().slice(0, 48);
  if (nextFeeling) {
    cleaned.push(`feeling:${nextFeeling}`);
  }
  return Array.from(new Set(cleaned)).slice(0, 15);
}

export async function quickUpdateMemoryFields(
  memory: MemoryRecord,
  patch: { title?: string; location?: string; feeling?: string }
): Promise<MemoryRecord> {
  const nextTitle =
    patch.title !== undefined
      ? patch.title.trim().slice(0, 160) || `Memory · ${memory.eventDate}`
      : memory.title;
  const nextLocation =
    patch.location !== undefined ? patch.location.trim().slice(0, 140) : memory.location;
  const nextTags =
    patch.feeling !== undefined
      ? mergeFeelingIntoTags(memory.tags, patch.feeling)
      : memory.tags;

  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  let changed = false;
  if (patch.title !== undefined && nextTitle !== memory.title) {
    updatePayload.title = nextTitle;
    changed = true;
  }
  if (patch.location !== undefined && nextLocation !== (memory.location || '')) {
    updatePayload.location = nextLocation ? nextLocation : deleteField();
    changed = true;
  }
  if (patch.feeling !== undefined) {
    const prevFeeling = extractFeelingFromTags(memory.tags);
    if (patch.feeling.trim() !== prevFeeling) {
      updatePayload.tags = nextTags;
      changed = true;
    }
  }

  if (!changed) {
    return memory;
  }

  const path = `memories/${memory.id}`;
  try {
    await updateDoc(doc(db, 'memories', memory.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...memory,
    title: nextTitle,
    location: nextLocation,
    tags: nextTags,
    updatedAt: new Date().toISOString(),
  };
}

