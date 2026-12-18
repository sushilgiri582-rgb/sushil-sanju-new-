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
import { processImageForArchive } from '../utils/mediaOptimizer';
import {
  downloadDriveMediaAsFile,
  DriveAuthExpiredError,
  DriveFileItem,
  groupMatchedDriveItemsChronologically,
  matchDriveItemToStory,
  MatchedDriveMediaItem,
  scanDriveFolderTree,
} from './driveService';
import {
  fetchOwnerMemories,
  StagedPhotoUpload,
  StagedVideoUpload,
  uploadMemoryMediaBundle,
} from './memoryService';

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

async function verifyAssetUrlReachable(url: string): Promise<boolean> {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (head.ok) return true;
    const rangeRes = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-32' },
    });
    return rangeRes.ok || rangeRes.status === 206;
  } catch {
    return false;
  }
}

async function verifyPublishedMemoryInFirebase(
  memoryId: string,
  assets: MediaAsset[]
): Promise<boolean> {
  const snap = await getDoc(doc(db, 'memories', memoryId));
  if (!snap.exists()) return false;
  if (assets.length === 0) return false;
  const sampleChecks = await Promise.all(
    assets.map((asset) => verifyAssetUrlReachable(asset.displayUrl))
  );
  return sampleChecks.every(Boolean);
}

/**
 * Fully autonomous Google Drive -> Firebase Storage & Firestore sync pipeline:
 * 1. Recursively scans root folder and all subfolders.
 * 2. Globally deduplicates & checks existing Firebase memories.
 * 3. Quarantines uncertain-date / unverified items in Needs Review (never guesses dates).
 * 4. Chronologically groups confident matches, optimizes images, uploads to Storage,
 *    publishes to Firestore, and verifies Storage URLs + Firestore documents.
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
        percent: Math.min(28, 6 + foldersDone * 3),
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
    percent: 34,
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

    const stagedPhotos: StagedPhotoUpload[] = [];
    const stagedVideos: StagedVideoUpload[] = [];
    const batchTags: string[] = ['google-drive'];

    for (let iIdx = 0; iIdx < batch.items.length; iIdx++) {
      const entry = batch.items[iIdx];
      const basePct =
        35 + Math.round(((bIdx + iIdx / Math.max(1, batch.items.length)) / Math.max(1, batches.length)) * 55);

      try {
        onProgress?.({
          phase: 'importing',
          percent: Math.min(92, basePct),
          label: `Downloading & optimizing ${entry.file.name} (${bIdx + 1}/${batches.length})...`,
          foldersScanned: tree.foldersScanned,
          photosFound: tree.photos.length,
          videosFound: tree.videos.length,
          importedSoFar:
            alreadyImportedItems.length + newlyImportedPhotos + newlyImportedVideos,
          needsReviewSoFar: reviewCandidates.length + failedItems.length,
        });

        const fileObj = await downloadDriveMediaAsFile(accessToken, entry.file);
        const deterministicId = `drv_${entry.file.id}`;

        if (entry.file.kind === 'photo') {
          const processed = await processImageForArchive(fileObj);
          stagedPhotos.push({
            id: deterministicId,
            caption: entry.file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
            fileName: entry.file.name,
            width: processed.width,
            height: processed.height,
            originalFile: processed.originalFile,
            displayBlob: processed.displayBlob,
          });
        } else if (entry.file.kind === 'video') {
          stagedVideos.push({
            id: deterministicId,
            fileName: entry.file.name,
            originalFile: fileObj,
          });
        }

        batchTags.push(`drive:${entry.file.id}`);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          throw err;
        }
        const reason =
          err instanceof Error ? err.message : 'Unable to process Drive media file.';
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

    if (stagedPhotos.length === 0 && stagedVideos.length === 0) {
      continue;
    }

    try {
      const uploaded = await uploadMemoryMediaBundle({
        uid,
        memoryId,
        status: 'published',
        photos: stagedPhotos,
        videos: stagedVideos,
        onProgress: (subPct, subLabel) => {
          const pct = Math.min(
            95,
            35 +
              Math.round(
                ((bIdx + subPct / 100) / Math.max(1, batches.length)) * 55
              )
          );
          onProgress?.({
            phase: 'importing',
            percent: pct,
            label: subLabel,
            foldersScanned: tree.foldersScanned,
            photosFound: tree.photos.length,
            videosFound: tree.videos.length,
            importedSoFar:
              alreadyImportedItems.length + newlyImportedPhotos + newlyImportedVideos,
            needsReviewSoFar: reviewCandidates.length + failedItems.length,
          });
        },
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
        photos: uploaded.photos,
        videos: uploaded.videos,
        tags: Array.from(new Set(batchTags)),
        status: 'published',
        chapterNumber: batch.chapterNumber,
      });

      onProgress?.({
        phase: 'verifying',
        percent: 96,
        label: `Verifying Firebase Storage & Firestore record for "${batch.title}"...`,
        foldersScanned: tree.foldersScanned,
        photosFound: tree.photos.length,
        videosFound: tree.videos.length,
        importedSoFar:
          alreadyImportedItems.length + newlyImportedPhotos + newlyImportedVideos,
        needsReviewSoFar: reviewCandidates.length + failedItems.length,
      });

      const verified = await verifyPublishedMemoryInFirebase(memoryId, [
        ...uploaded.photos,
        ...uploaded.videos,
      ]);

      if (!verified) {
        throw new Error(
          `Uploaded memory "${batch.title}" failed public Storage/Firestore verification.`
        );
      }

      newlyImportedPhotos += uploaded.photos.length;
      newlyImportedVideos += uploaded.videos.length;
      memoriesCreated += 1;

      for (const p of uploaded.photos) {
        const fid = p.id.startsWith('drv_') ? p.id.slice(4) : '';
        if (fid) {
          newlyVerifiedIds.add(fid);
          await removeDriveReviewItem(fid).catch(() => undefined);
        }
      }
      for (const v of uploaded.videos) {
        const fid = v.id.startsWith('drv_') ? v.id.slice(4) : '';
        if (fid) {
          newlyVerifiedIds.add(fid);
          await removeDriveReviewItem(fid).catch(() => undefined);
        }
      }
    } catch (batchErr) {
      const reason =
        batchErr instanceof Error
          ? batchErr.message
          : 'Firebase upload or verification failed.';
      for (const entry of batch.items) {
        if (
          stagedPhotos.some((p) => p.id === `drv_${entry.file.id}`) ||
          stagedVideos.some((v) => v.id === `drv_${entry.file.id}`)
        ) {
          failedItems.push({
            fileId: entry.file.id,
            fileName: entry.file.name,
            folderPath: entry.file.folderPath || entry.file.folderName || '',
            reason,
          });
        }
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
    label: `Verification complete: ${newlyImportedPhotos + newlyImportedVideos} new file(s) imported, ${duplicatesSkipped} duplicate(s) skipped, ${reviewItems.length} item(s) in Needs Review.`,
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
 * Resolves and publishes a single quarantined Needs Review item once Sushil confirms a real event date.
 */
export async function resolveAndPublishDriveReviewItem(params: {
  uid: string;
  accessToken: string;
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
  };
  onSaveMemory: SaveMemoryCallback;
}): Promise<void> {
  const { uid, accessToken, item, onSaveMemory } = params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.eventDate)) {
    throw new Error('Please choose a valid calendar date (YYYY-MM-DD).');
  }

  const fileMeta: DriveFileItem = {
    id: item.fileId,
    name: item.fileName,
    mimeType: item.mimeType,
    kind: item.kind,
    sizeBytes: item.sizeBytes ?? 0,
    folderPath: item.folderPath,
  };

  const fileObj = await downloadDriveMediaAsFile(accessToken, fileMeta);
  const memoryId = `mem_drv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const deterministicId = `drv_${item.fileId}`;

  const stagedPhotos: StagedPhotoUpload[] = [];
  const stagedVideos: StagedVideoUpload[] = [];

  if (item.kind === 'photo') {
    const processed = await processImageForArchive(fileObj);
    stagedPhotos.push({
      id: deterministicId,
      caption: item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
      fileName: item.fileName,
      width: processed.width,
      height: processed.height,
      originalFile: processed.originalFile,
      displayBlob: processed.displayBlob,
    });
  } else {
    stagedVideos.push({
      id: deterministicId,
      fileName: item.fileName,
      originalFile: fileObj,
    });
  }

  const uploaded = await uploadMemoryMediaBundle({
    uid,
    memoryId,
    status: 'published',
    photos: stagedPhotos,
    videos: stagedVideos,
  });

  await onSaveMemory({
    memoryId,
    isEdit: false,
    title: item.title.trim() || 'Reviewed Memory',
    eventDate: item.eventDate,
    location: item.location?.trim() || '',
    category: item.category || 'Other Memories',
    description: '',
    photos: uploaded.photos,
    videos: uploaded.videos,
    tags: ['google-drive', `drive:${item.fileId}`],
    status: 'published',
    chapterNumber: item.chapterNumber,
  });

  const verified = await verifyPublishedMemoryInFirebase(memoryId, [
    ...uploaded.photos,
    ...uploaded.videos,
  ]);
  if (!verified) {
    throw new Error(`Storage/Firestore verification failed for ${item.fileName}.`);
  }

  await removeDriveReviewItem(item.fileId);
}
