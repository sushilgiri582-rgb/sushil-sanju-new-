import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { MediaAsset, MemoryCategory, MemoryRecord } from '../types/story';
import {
  DriveFileItem,
  groupMatchedDriveItemsChronologically,
  matchDriveItemToStory,
  MatchedDriveMediaItem,
  scanDriveFolderTree,
} from './driveService';
import { fetchOwnerMemories } from './memoryService';

export interface FailedDriveItem {
  fileId: string;
  fileName: string;
  folderPath: string;
  reason: string;
}

export interface PersistedDriveReviewItem {
  fileId: string;
  fileName: string;
  kind: 'photo' | 'video';
  mimeType: string;
  folderPath: string;
  sizeBytes?: number;
  suggestedTitle?: string;
  suggestedChapter?: number;
  suggestedCategory?: MemoryCategory;
  suggestedLocation?: string;
  reason: string;
  thumbnailLink?: string;
  webViewLink?: string;
  status: 'needs_review' | 'failed';
  ownerId: string;
  updatedAt: string;
}

export interface DriveSyncReport {
  folderId: string;
  folderName: string;
  foldersScanned: number;
  totalPhotosFound: number;
  totalVideosFound: number;
  totalPhotosImported: number;
  totalVideosImported: number;
  totalImported: number;
  newlyImportedPhotos: number;
  newlyImportedVideos: number;
  memoriesCreated: number;
  duplicatesSkipped: number;
  needsReviewCount: number;
  failedItems: FailedDriveItem[];
  verifiedAt: string;
}

export interface AutoSyncProgress {
  phase: 'scanning' | 'matching' | 'importing' | 'verifying' | 'done';
  percent: number;
  label: string;
  foldersScanned: number;
  photosFound: number;
  videosFound: number;
  importedSoFar: number;
  needsReviewSoFar: number;
}

export type SaveMemoryCallback = (payload: {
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
  photos: MemoryRecord['photos'];
  videos: MemoryRecord['videos'];
  tags: string[];
  status: 'draft' | 'published';
  chapterNumber?: number;
  existingCreatedAt?: string;
}) => Promise<void>;

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function buildDrivePhotoAsset(params: {
  fileId: string;
  fileName: string;
  mimeType?: string;
  width?: number;
  height?: number;
}): MediaAsset {
  const asset: MediaAsset = {
    id: `drv_${params.fileId}`,
    driveFileId: params.fileId,
    type: 'photo',
    mimeType: params.mimeType || 'image/jpeg',
    displayUrl: `https://lh3.googleusercontent.com/d/${params.fileId}`,
    originalUrl: `https://drive.google.com/thumbnail?id=${params.fileId}&sz=w1200`,
    caption: params.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim(),
    fileName: params.fileName,
  };
  if (typeof params.width === 'number' && params.width > 0) {
    asset.width = params.width;
  }
  if (typeof params.height === 'number' && params.height > 0) {
    asset.height = params.height;
  }
  return asset;
}

function buildDriveVideoAsset(params: {
  fileId: string;
  fileName: string;
  mimeType?: string;
}): MediaAsset {
  return {
    id: `drv_${params.fileId}`,
    driveFileId: params.fileId,
    type: 'video',
    mimeType: params.mimeType || 'video/mp4',
    displayUrl: `https://drive.google.com/file/d/${params.fileId}/preview`,
    originalUrl: `https://drive.google.com/thumbnail?id=${params.fileId}&sz=w1200`,
    fileName: params.fileName,
  };
}

export async function fetchDriveReviewItems(
  uid: string
): Promise<PersistedDriveReviewItem[]> {
  const path = 'driveNeedsReview';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        fileId: typeof data.fileId === 'string' ? data.fileId : d.id,
        fileName: typeof data.fileName === 'string' ? data.fileName : 'Untitled',
        kind: data.kind === 'video' ? 'video' : 'photo',
        mimeType: typeof data.mimeType === 'string' ? data.mimeType : 'image/jpeg',
        folderPath: typeof data.folderPath === 'string' ? data.folderPath : '',
        sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : undefined,
        suggestedTitle:
          typeof data.suggestedTitle === 'string' ? data.suggestedTitle : undefined,
        suggestedChapter:
          typeof data.suggestedChapter === 'number'
            ? data.suggestedChapter
            : undefined,
        suggestedCategory:
          typeof data.suggestedCategory === 'string'
            ? data.suggestedCategory
            : undefined,
        suggestedLocation:
          typeof data.suggestedLocation === 'string'
            ? data.suggestedLocation
            : undefined,
        reason:
          typeof data.reason === 'string' ? data.reason : 'Requires manual date check',
        thumbnailLink:
          typeof data.thumbnailLink === 'string' ? data.thumbnailLink : undefined,
        webViewLink:
          typeof data.webViewLink === 'string' ? data.webViewLink : undefined,
        status: data.status === 'failed' ? 'failed' : 'needs_review',
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDriveReviewItem(params: {
  uid: string;
  file: DriveFileItem;
  reason: string;
  status: 'needs_review' | 'failed';
  suggestedTitle?: string;
  suggestedChapter?: number | null;
  suggestedCategory?: string;
  suggestedLocation?: string;
}): Promise<void> {
  const {
    uid,
    file,
    reason,
    status,
    suggestedTitle,
    suggestedChapter,
    suggestedCategory,
    suggestedLocation,
  } = params;
  if (file.kind !== 'photo' && file.kind !== 'video') return;

  const docPath = `driveNeedsReview/${file.id}`;
  try {
    const payload: Record<string, unknown> = {
      fileId: file.id,
      fileName: file.name.slice(0, 260) || 'untitled',
      kind: file.kind,
      mimeType: (file.mimeType || 'application/octet-stream').slice(0, 120),
      folderPath: (file.folderPath || file.folderName || 'Google Drive').slice(0, 500),
      reason: reason.slice(0, 300) || 'Uncertain date',
      status,
      ownerId: uid,
      updatedAt: serverTimestamp(),
    };
    if (typeof file.sizeBytes === 'number' && file.sizeBytes >= 0) {
      payload.sizeBytes = Math.trunc(file.sizeBytes);
    }
    if (suggestedTitle?.trim()) {
      payload.suggestedTitle = suggestedTitle.trim().slice(0, 200);
    }
    if (
      typeof suggestedChapter === 'number' &&
      Number.isInteger(suggestedChapter) &&
      suggestedChapter >= 1 &&
      suggestedChapter <= 23
    ) {
      payload.suggestedChapter = suggestedChapter;
    }
    if (suggestedCategory?.trim()) {
      payload.suggestedCategory = suggestedCategory.trim().slice(0, 60);
    }
    if (suggestedLocation?.trim()) {
      payload.suggestedLocation = suggestedLocation.trim().slice(0, 140);
    }
    if (file.thumbnailLink?.trim()) {
      payload.thumbnailLink = file.thumbnailLink.trim().slice(0, 1000);
    }
    if (file.webViewLink?.trim()) {
      payload.webViewLink = file.webViewLink.trim().slice(0, 1000);
    }

    await setDoc(doc(db, 'driveNeedsReview', file.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function removeDriveReviewItem(fileId: string): Promise<void> {
  const docPath = `driveNeedsReview/${fileId}`;
  try {
    await deleteDoc(doc(db, 'driveNeedsReview', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function fetchLatestDriveSyncReport(
  uid: string
): Promise<DriveSyncReport | null> {
  const docPath = `driveSyncReports/latest_${uid}`;
  try {
    const snap = await getDoc(doc(db, 'driveSyncReports', `latest_${uid}`));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    const newlyPhotos =
      typeof d.newlyImportedPhotos === 'number' ? d.newlyImportedPhotos : 0;
    const newlyVideos =
      typeof d.newlyImportedVideos === 'number' ? d.newlyImportedVideos : 0;
    return {
      folderId: typeof d.folderId === 'string' ? d.folderId : '',
      folderName: typeof d.folderName === 'string' ? d.folderName : '',
      foldersScanned: typeof d.foldersScanned === 'number' ? d.foldersScanned : 0,
      totalPhotosFound:
        typeof d.totalPhotosFound === 'number' ? d.totalPhotosFound : 0,
      totalVideosFound:
        typeof d.totalVideosFound === 'number' ? d.totalVideosFound : 0,
      totalPhotosImported:
        typeof d.totalPhotosImported === 'number'
          ? d.totalPhotosImported
          : newlyPhotos,
      totalVideosImported:
        typeof d.totalVideosImported === 'number'
          ? d.totalVideosImported
          : newlyVideos,
      totalImported: typeof d.totalImported === 'number' ? d.totalImported : 0,
      newlyImportedPhotos: newlyPhotos,
      newlyImportedVideos: newlyVideos,
      memoriesCreated:
        typeof d.memoriesCreated === 'number' ? d.memoriesCreated : 0,
      duplicatesSkipped:
        typeof d.duplicatesSkipped === 'number' ? d.duplicatesSkipped : 0,
      needsReviewCount:
        typeof d.needsReviewCount === 'number' ? d.needsReviewCount : 0,
      failedItems: Array.isArray(d.failedItems)
        ? (d.failedItems as FailedDriveItem[])
        : [],
      verifiedAt: timestampToIso(d.verifiedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveDriveSyncReport(
  uid: string,
  report: Omit<DriveSyncReport, 'verifiedAt'>
): Promise<DriveSyncReport> {
  const reportId = `latest_${uid}`;
  const docPath = `driveSyncReports/${reportId}`;
  try {
    await setDoc(doc(db, 'driveSyncReports', reportId), {
      folderId: report.folderId,
      folderName: report.folderName.slice(0, 200) || 'Google Drive Folder',
      foldersScanned: Math.max(0, Math.trunc(report.foldersScanned)),
      totalPhotosFound: Math.max(0, Math.trunc(report.totalPhotosFound)),
      totalVideosFound: Math.max(0, Math.trunc(report.totalVideosFound)),
      totalPhotosImported: Math.max(0, Math.trunc(report.totalPhotosImported)),
      totalVideosImported: Math.max(0, Math.trunc(report.totalVideosImported)),
      totalImported: Math.max(0, Math.trunc(report.totalImported)),
      newlyImportedPhotos: Math.max(0, Math.trunc(report.newlyImportedPhotos)),
      newlyImportedVideos: Math.max(0, Math.trunc(report.newlyImportedVideos)),
      memoriesCreated: Math.max(0, Math.trunc(report.memoriesCreated)),
      duplicatesSkipped: Math.max(0, Math.trunc(report.duplicatesSkipped)),
      needsReviewCount: Math.max(0, Math.trunc(report.needsReviewCount)),
      failedItems: report.failedItems.slice(0, 200).map((f) => ({
        fileId: f.fileId.slice(0, 128),
        fileName: f.fileName.slice(0, 200),
        folderPath: f.folderPath.slice(0, 300),
        reason: f.reason.slice(0, 240),
      })),
      ownerId: uid,
      verifiedAt: serverTimestamp(),
    });
    return {
      ...report,
      verifiedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

async function verifyPublishedMemoryInFirestore(
  memoryId: string,
  expectedPhotoIds: string[],
  expectedVideoIds: string[]
): Promise<boolean> {
  const docPath = `memories/${memoryId}`;
  try {
    const snap = await getDoc(doc(db, 'memories', memoryId));
    if (!snap.exists()) return false;
    const data = snap.data() as Record<string, unknown>;
    if (data.status !== 'published') return false;

    const savedPhotos = Array.isArray(data.photos)
      ? (data.photos as Array<Record<string, unknown>>)
      : [];
    const savedVideos = Array.isArray(data.videos)
      ? (data.videos as Array<Record<string, unknown>>)
      : [];

    const photoIds = new Set(savedPhotos.map((p) => String(p.id || '')));
    const videoIds = new Set(savedVideos.map((v) => String(v.id || '')));

    const allPhotosSaved = expectedPhotoIds.every((id) => photoIds.has(id));
    const allVideosSaved = expectedVideoIds.every((id) => videoIds.has(id));
    return allPhotosSaved && allVideosSaved && (savedPhotos.length > 0 || savedVideos.length > 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

/**
 * Autonomous Google Drive -> Cloud Firestore sync pipeline (Zero Firebase Storage):
 * 1. Recursively scans root folder and all subfolders via Google Drive API.
 * 2. Globally deduplicates & checks existing Cloud Firestore memories.
 * 3. Quarantines uncertain-date / unverified items in Needs Review (never guesses dates).
 * 4. Chronologically groups confident matches and saves scanned file IDs, names, dates,
 *    chapters, and media types directly into Cloud Firestore for direct Google Drive rendering.
 */
export async function runAutonomousDriveSync(params: {
  uid: string;
  accessToken: string;
  folderId: string;
  existingMemories: MemoryRecord[];
  onSaveMemory: SaveMemoryCallback;
  onProgress?: (progress: AutoSyncProgress) => void;
}): Promise<{
  report: DriveSyncReport;
  matchedItems: MatchedDriveMediaItem[];
  reviewItems: PersistedDriveReviewItem[];
}> {
  const { uid, accessToken, folderId, existingMemories, onSaveMemory, onProgress } =
    params;

  onProgress?.({
    phase: 'scanning',
    percent: 4,
    label: 'Connecting to Google Drive and scanning folder & all subfolders...',
    foldersScanned: 0,
    photosFound: 0,
    videosFound: 0,
    importedSoFar: 0,
    needsReviewSoFar: 0,
  });

  // Always read latest committed Firestore records so resumed runs never duplicate prior batches
  const liveOwnerMemories = await fetchOwnerMemories(uid).catch(
    () => existingMemories
  );

  const tree = await scanDriveFolderTree(
    accessToken,
    folderId,
    (label, foldersDone, discoveredMedia) => {
      onProgress?.({
        phase: 'scanning',
        percent: Math.min(35, 6 + foldersDone * 4),
        label,
        foldersScanned: foldersDone,
        photosFound: discoveredMedia,
        videosFound: 0,
        importedSoFar: 0,
        needsReviewSoFar: 0,
      });
    }
  );

  const allFiles = [...tree.photos, ...tree.videos];
  const matchedItems: MatchedDriveMediaItem[] = allFiles.map((file) => {
    const match = matchDriveItemToStory(
      file,
      liveOwnerMemories,
      file.folderPath || file.folderName
    );
    return {
      file,
      match,
      selected: !match.alreadyImported && !match.needsReview,
      overrideChapter: match.suggestedChapter ?? '',
      overrideDate: match.suggestedDate,
      overrideTitle: match.suggestedTitle,
      overrideCategory: match.suggestedCategory,
    };
  });

  const alreadyImportedItems = matchedItems.filter((i) => i.match.alreadyImported);
  const alreadyImportedPhotosCount = alreadyImportedItems.filter(
    (i) => i.file.kind === 'photo'
  ).length;
  const alreadyImportedVideosCount = alreadyImportedItems.filter(
    (i) => i.file.kind === 'video'
  ).length;
  const reviewCandidates = matchedItems.filter(
    (i) => !i.match.alreadyImported && (i.match.needsReview || !i.overrideDate.trim())
  );

  onProgress?.({
    phase: 'matching',
    percent: 42,
    label: `Matched ${allFiles.length} file(s) across ${tree.foldersScanned} folder(s). Organizing chronologically...`,
    foldersScanned: tree.foldersScanned,
    photosFound: tree.photos.length,
    videosFound: tree.videos.length,
    importedSoFar: alreadyImportedItems.length,
    needsReviewSoFar: reviewCandidates.length,
  });

  // Persist uncertain items to owner-only Needs Review queue (never guess dates)
  for (const rev of reviewCandidates) {
    await saveDriveReviewItem({
      uid,
      file: rev.file,
      reason: rev.match.matchReason,
      status: 'needs_review',
      suggestedTitle: rev.overrideTitle,
      suggestedChapter:
        typeof rev.overrideChapter === 'number' ? rev.overrideChapter : null,
      suggestedCategory: rev.overrideCategory,
      suggestedLocation: rev.match.suggestedLocation,
    });
  }

  // Clean up any stale review records for files already confirmed & imported
  for (const imp of alreadyImportedItems) {
    await removeDriveReviewItem(imp.file.id).catch(() => undefined);
  }

  const batches = groupMatchedDriveItemsChronologically(matchedItems);
  const failedItems: FailedDriveItem[] = [];
  let newlyImportedPhotos = 0;
  let newlyImportedVideos = 0;
  let memoriesCreated = 0;
  const newlyVerifiedIds = new Set<string>();

  for (let bIdx = 0; bIdx < batches.length; bIdx++) {
    const batch = batches[bIdx];
    const memoryId = `mem_drv_${Date.now()}_${bIdx}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    const firestorePhotos: MediaAsset[] = [];
    const firestoreVideos: MediaAsset[] = [];
    const batchTags: string[] = ['google-drive'];

    for (const entry of batch.items) {
      if (entry.file.kind === 'photo') {
        firestorePhotos.push(
          buildDrivePhotoAsset({
            fileId: entry.file.id,
            fileName: entry.file.name,
            mimeType: entry.file.mimeType,
            width: entry.file.width,
            height: entry.file.height,
          })
        );
      } else if (entry.file.kind === 'video') {
        firestoreVideos.push(
          buildDriveVideoAsset({
            fileId: entry.file.id,
            fileName: entry.file.name,
            mimeType: entry.file.mimeType,
          })
        );
      }
      if (batchTags.length < 15) {
        batchTags.push(`drive:${entry.file.id}`);
      }
    }

    if (firestorePhotos.length === 0 && firestoreVideos.length === 0) {
      continue;
    }

    const batchPct =
      45 + Math.round(((bIdx + 0.5) / Math.max(1, batches.length)) * 48);

    try {
      onProgress?.({
        phase: 'importing',
        percent: Math.min(93, batchPct),
        label: `Saving "${batch.title}" (${firestorePhotos.length} photo(s), ${firestoreVideos.length} video(s)) to Cloud Firestore...`,
        foldersScanned: tree.foldersScanned,
        photosFound: tree.photos.length,
        videosFound: tree.videos.length,
        importedSoFar:
          alreadyImportedItems.length + newlyImportedPhotos + newlyImportedVideos,
        needsReviewSoFar: reviewCandidates.length + failedItems.length,
      });

      await onSaveMemory({
        memoryId,
        isEdit: false,
        title: batch.title,
        eventDate: batch.eventDate,
        eventTime: batch.eventTime,
        location: batch.location,
        category: batch.category,
        description: '',
        photos: firestorePhotos,
        videos: firestoreVideos,
        tags: Array.from(new Set(batchTags)).slice(0, 15),
        status: 'published',
        chapterNumber: batch.chapterNumber,
      });

      onProgress?.({
        phase: 'verifying',
        percent: Math.min(96, batchPct + 2),
        label: `Verifying Cloud Firestore record for "${batch.title}"...`,
        foldersScanned: tree.foldersScanned,
        photosFound: tree.photos.length,
        videosFound: tree.videos.length,
        importedSoFar:
          alreadyImportedItems.length + newlyImportedPhotos + newlyImportedVideos,
        needsReviewSoFar: reviewCandidates.length + failedItems.length,
      });

      const verified = await verifyPublishedMemoryInFirestore(
        memoryId,
        firestorePhotos.map((p) => p.id),
        firestoreVideos.map((v) => v.id)
      );

      if (!verified) {
        throw new Error(
          `Saved memory "${batch.title}" failed Cloud Firestore verification.`
        );
      }

      newlyImportedPhotos += firestorePhotos.length;
      newlyImportedVideos += firestoreVideos.length;
      memoriesCreated += 1;

      for (const entry of batch.items) {
        newlyVerifiedIds.add(entry.file.id);
        await removeDriveReviewItem(entry.file.id).catch(() => undefined);
      }
    } catch (batchErr) {
      const reason =
        batchErr instanceof Error
          ? batchErr.message
          : 'Cloud Firestore save or verification failed.';
      for (const entry of batch.items) {
        failedItems.push({
          fileId: entry.file.id,
          fileName: entry.file.name,
          folderPath: entry.file.folderPath || entry.file.folderName || '',
          reason,
        });
        await saveDriveReviewItem({
          uid,
          file: entry.file,
          reason,
          status: 'failed',
          suggestedTitle: entry.overrideTitle,
          suggestedChapter:
            typeof entry.overrideChapter === 'number' ? entry.overrideChapter : null,
          suggestedCategory: entry.overrideCategory,
          suggestedLocation: entry.match.suggestedLocation,
        }).catch(() => undefined);
      }
    }
  }

  const updatedMatchedItems = matchedItems.map((item) =>
    newlyVerifiedIds.has(item.file.id)
      ? {
          ...item,
          selected: false,
          match: { ...item.match, alreadyImported: true, needsReview: false },
        }
      : item
  );

  const reviewItems = await fetchDriveReviewItems(uid);

  const totalPhotosImported = alreadyImportedPhotosCount + newlyImportedPhotos;
  const totalVideosImported = alreadyImportedVideosCount + newlyImportedVideos;
  const totalImported = totalPhotosImported + totalVideosImported;
  const duplicatesSkipped = tree.duplicateCount + alreadyImportedItems.length;

  const report = await saveDriveSyncReport(uid, {
    folderId: tree.rootFolderId,
    folderName: tree.rootFolderName,
    foldersScanned: tree.foldersScanned,
    totalPhotosFound: tree.photos.length,
    totalVideosFound: tree.videos.length,
    totalPhotosImported,
    totalVideosImported,
    totalImported,
    newlyImportedPhotos,
    newlyImportedVideos,
    memoriesCreated,
    duplicatesSkipped,
    needsReviewCount: reviewItems.length,
    failedItems,
  });

  onProgress?.({
    phase: 'done',
    percent: 100,
    label: `Verification complete: ${newlyImportedPhotos + newlyImportedVideos} new Drive item(s) synced to Firestore, ${duplicatesSkipped} duplicate(s) skipped, ${reviewItems.length} item(s) in Needs Review.`,
    foldersScanned: tree.foldersScanned,
    photosFound: tree.photos.length,
    videosFound: tree.videos.length,
    importedSoFar: totalImported,
    needsReviewSoFar: reviewItems.length,
  });

  return {
    report,
    matchedItems: updatedMatchedItems,
    reviewItems,
  };
}

/**
 * Resolves and publishes a single quarantined Needs Review item directly into Cloud Firestore
 * once Sushil confirms a real event date (zero Firebase Storage needed).
 */
export async function resolveAndPublishDriveReviewItem(params: {
  uid: string;
  item: {
    fileId: string;
    fileName: string;
    kind: 'photo' | 'video';
    mimeType: string;
    sizeBytes?: number;
    folderPath?: string;
    title: string;
    eventDate: string;
    category: MemoryCategory;
    chapterNumber?: number;
    location?: string;
    feelingTag?: string;
  };
  onSaveMemory: SaveMemoryCallback;
}): Promise<void> {
  const { item, onSaveMemory } = params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.eventDate)) {
    throw new Error('Please choose a valid calendar date (YYYY-MM-DD).');
  }

  const memoryId = `mem_drv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const photos: MediaAsset[] = [];
  const videos: MediaAsset[] = [];

  if (item.kind === 'photo') {
    photos.push(
      buildDrivePhotoAsset({
        fileId: item.fileId,
        fileName: item.fileName,
        mimeType: item.mimeType,
      })
    );
  } else {
    videos.push(
      buildDriveVideoAsset({
        fileId: item.fileId,
        fileName: item.fileName,
        mimeType: item.mimeType,
      })
    );
  }

  const tags = ['google-drive', `drive:${item.fileId}`];
  if (item.feelingTag?.trim()) {
    tags.push(`feeling:${item.feelingTag.trim().slice(0, 40)}`);
  }

  const normalizedChapter =
    typeof item.chapterNumber === 'number' &&
    Number.isInteger(item.chapterNumber) &&
    item.chapterNumber >= 1 &&
    item.chapterNumber <= 23
      ? item.chapterNumber
      : undefined;

  await onSaveMemory({
    memoryId,
    isEdit: false,
    title: item.title.trim() || 'Reviewed Memory',
    eventDate: item.eventDate,
    location: item.location?.trim() || '',
    category: item.category || 'Other Memories',
    description: '',
    photos,
    videos,
    tags,
    status: 'published',
    chapterNumber: normalizedChapter,
  });

  const verified = await verifyPublishedMemoryInFirestore(
    memoryId,
    photos.map((p) => p.id),
    videos.map((v) => v.id)
  );
  if (!verified) {
    throw new Error(`Cloud Firestore verification failed for ${item.fileName}.`);
  }

  await removeDriveReviewItem(item.fileId);
}
