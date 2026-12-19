import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CheckSquare,
  CloudDownload,
  ExternalLink,
  Film,
  FolderOpen,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOOK_CHAPTERS } from '../data/chapters';
import {
  AutoSyncProgress,
  DriveSyncReport,
  fetchDriveReviewItems,
  fetchLatestDriveSyncReport,
  PersistedDriveReviewItem,
  removeDriveReviewItem,
  resolveAndPublishDriveReviewItem,
  runAutonomousDriveSync,
  saveDriveSyncReport,
} from '../services/driveAutoSync';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_DRIVE_FOLDER_URL,
  DriveAuthExpiredError,
  extractDriveFolderId,
  MatchedDriveMediaItem,
  SHARED_DRIVE_FOLDER_PRESETS,
} from '../services/driveService';
import {
  clearDriveAccessToken,
  connectGoogleDriveWithPopup,
  getDriveAccessToken,
} from '../services/memoryService';
import { Language, MemoryCategory, MemoryRecord } from '../types/story';
import { formatFileSize } from '../utils/mediaOptimizer';
import { isSuppressedAutoLabel } from './MediaGalleryPrimitives';

export interface StagedFromDrivePayload {
  title: string;
  eventDate: string;
  location: string;
  category: MemoryCategory;
  chapterNumber?: number;
  tags: string[];
  photos: Array<{
    id: string;
    previewUrl: string;
    caption: string;
    fileName: string;
    width: number;
    height: number;
    sizeLabel: string;
    originalFile: File;
    displayBlob: Blob;
  }>;
  videos: Array<{
    id: string;
    previewUrl: string;
    fileName: string;
    sizeLabel: string;
    originalFile: File;
  }>;
}

interface DriveFolderImporterProps {
  language: Language;
  ownerUser: User;
  memories: MemoryRecord[];
  allCategories: string[];
  driveSessionNonce: number;
  onSaveMemory: (payload: {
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
}

interface ReviewEditState {
  title: string;
  location: string;
  eventDate: string;
  category: string;
  chapterNumber: string;
  feelingPreset?: string;
}

interface FeelingChapterPreset {
  id: string;
  label: string;
  chapterNumber: number;
  category: MemoryCategory;
  titleSuggestion: string;
}

const FEELING_CHAPTER_PRESETS: FeelingChapterPreset[] = [
  {
    id: 'first-spark',
    label: 'First Spark',
    chapterNumber: 1,
    category: 'First Meeting',
    titleSuggestion: 'First Spark · Early Memory',
  },
  {
    id: 'warm-moments',
    label: 'Warm Moments',
    chapterNumber: 4,
    category: 'Romantic Moments',
    titleSuggestion: 'Warm Moments Together',
  },
  {
    id: 'missing-you',
    label: 'Missing You',
    chapterNumber: 14,
    category: 'Airport and Long Distance',
    titleSuggestion: 'Missing You Across Distance',
  },
  {
    id: 'bittersweet',
    label: 'Bittersweet',
    chapterNumber: 16,
    category: 'Important Conversations',
    titleSuggestion: 'Bittersweet Moments & Reflection',
  },
  {
    id: 'farewell',
    label: 'Farewell',
    chapterNumber: 13,
    category: 'Airport and Long Distance',
    titleSuggestion: 'Goodbye & Airport Keepsakes',
  },
  {
    id: 'celebration',
    label: 'Celebration',
    chapterNumber: 9,
    category: 'Birthdays',
    titleSuggestion: 'Celebration & Special Milestone',
  },
  {
    id: 'festivals',
    label: 'Festivals & Colors',
    chapterNumber: 6,
    category: 'Festivals',
    titleSuggestion: 'Holi & Festive Colors',
  },
  {
    id: 'christmas-2027',
    label: 'Christmas & 2027',
    chapterNumber: 23,
    category: 'New Year Memories',
    titleSuggestion: 'Christmas & New Year 2027 Hope',
  },
];

const VIDEO_FILENAME_REGEX = /\.(mov|mp4|m4v|webm|mkv|avi|3gp)$/i;

function isReviewVideoItem(item: PersistedDriveReviewItem): boolean {
  return (
    item.kind === 'video' ||
    /^video\//i.test(item.mimeType || '') ||
    VIDEO_FILENAME_REGEX.test(item.fileName || '')
  );
}

function isRawCameraFilenameTitle(title: string, fileName: string): boolean {
  const cleanTitle = title.trim().toLowerCase();
  const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim().toLowerCase();
  if (!cleanTitle || cleanTitle === baseName) return true;
  return /^(img|vid|dsc|pxl|screenshot|mvimg|whatsapp|mov|mp4|photo|video)[ _-]?\d*/i.test(cleanTitle);
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value?: string): boolean {
  return Boolean(value && ISO_DATE_REGEX.test(value.trim()));
}

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDurationMs(ms?: number): string | null {
  if (!ms || ms <= 0) return null;
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function DriveFolderImporter({
  language,
  ownerUser,
  memories,
  allCategories,
  driveSessionNonce,
  onSaveMemory,
}: DriveFolderImporterProps) {
  const [folderInput, setFolderInput] = useState(DEFAULT_DRIVE_FOLDER_URL);
  const [hasDriveToken, setHasDriveToken] = useState(() =>
    Boolean(getDriveAccessToken())
  );
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authInterrupted, setAuthInterrupted] = useState(false);

  const [syncProgress, setSyncProgress] = useState<AutoSyncProgress | null>(null);
  const [report, setReport] = useState<DriveSyncReport | null>(null);
  const [matchedItems, setMatchedItems] = useState<MatchedDriveMediaItem[]>([]);
  const [reviewItems, setReviewItems] = useState<PersistedDriveReviewItem[]>([]);
  const [reviewEdits, setReviewEdits] = useState<Record<string, ReviewEditState>>({});
  const [selectedReviewIds, setSelectedReviewIds] = useState<Set<string>>(() => new Set());
  const [reviewKindFilter, setReviewKindFilter] = useState<'all' | 'video' | 'photo'>('all');
  const [bulkChapterNumber, setBulkChapterNumber] = useState<string>('');
  const [bulkLocationInput, setBulkLocationInput] = useState<string>('');
  const [bulkTitleInput, setBulkTitleInput] = useState<string>('');
  const [defaultDateFallback, setDefaultDateFallback] = useState<string>(() => getTodayIsoDate());
  const [bulkPresetId, setBulkPresetId] = useState<string>('');
  const [bulkPublishing, setBulkPublishing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const [publishingReviewId, setPublishingReviewId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'review' | 'all' | 'photos' | 'videos' | 'imported'
  >('review');
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const latestMemoriesRef = useRef(memories);
  latestMemoriesRef.current = memories;
  const isRunningRef = useRef(false);
  const lastAutoNonceRef = useRef<number>(0);

  const hydrateReviewEdits = useCallback(
    (list: PersistedDriveReviewItem[]) => {
      setReviewEdits((prev) => {
        const next: Record<string, ReviewEditState> = { ...prev };
        for (const item of list) {
          if (!next[item.fileId]) {
            const rawTitle =
              item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
                ? item.suggestedTitle
                : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
            const rawLocation =
              item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
                ? item.suggestedLocation
                : '';
            next[item.fileId] = {
              title: rawTitle,
              location: rawLocation,
              eventDate: '',
              category: item.suggestedCategory || allCategories[0] || 'Other Memories',
              chapterNumber: item.suggestedChapter ? String(item.suggestedChapter) : '',
            };
          }
        }
        return next;
      });
    },
    [allCategories]
  );

  // Load persisted Needs Review queue & last audit report from Firestore on mount
  useEffect(() => {
    let mounted = true;
    const loadPersistedState = async () => {
      try {
        const [savedReport, savedReview] = await Promise.all([
          fetchLatestDriveSyncReport(ownerUser.uid),
          fetchDriveReviewItems(ownerUser.uid),
        ]);
        if (!mounted) return;
        if (savedReport) setReport(savedReport);
        setReviewItems(savedReview);
        hydrateReviewEdits(savedReview);
      } catch (err) {
        console.warn('Drive sync state load note:', err);
      }
    };
    void loadPersistedState();
    return () => {
      mounted = false;
    };
  }, [ownerUser.uid, hydrateReviewEdits]);

  const executeFullAutoSync = useCallback(
    async (targetFolderId: string, tokenOverride?: string) => {
      if (isRunningRef.current) return;
      const token = tokenOverride ?? getDriveAccessToken();
      if (!token) {
        setHasDriveToken(false);
        return;
      }

      isRunningRef.current = true;
      setSyncing(true);
      setAuthInterrupted(false);
      setStatusNotice(null);

      try {
        const result = await runAutonomousDriveSync({
          uid: ownerUser.uid,
          accessToken: token,
          folderId: targetFolderId,
          existingMemories: latestMemoriesRef.current,
          onSaveMemory,
          onProgress: (prog) => setSyncProgress(prog),
        });

        setReport(result.report);
        setMatchedItems(result.matchedItems);
        setReviewItems(result.reviewItems);
        hydrateReviewEdits(result.reviewItems);
        setSyncProgress(null);

        const newlyImportedTotal =
          result.report.newlyImportedPhotos + result.report.newlyImportedVideos;

        if (newlyImportedTotal > 0) {
          setStatusNotice({
            type: 'success',
            text: `Auto-Sync verified ${newlyImportedTotal} new file(s) (${result.report.newlyImportedPhotos} photos, ${result.report.newlyImportedVideos} videos) across ${result.report.foldersScanned} folder(s) and saved them chronologically to Cloud Firestore. ${result.report.duplicatesSkipped} duplicate(s) skipped; ${result.report.needsReviewCount} item(s) isolated in Needs Review.`,
          });
        } else {
          setStatusNotice({
            type: 'success',
            text: `Full scan complete across ${result.report.foldersScanned} folder(s): ${result.report.totalPhotosFound} photos and ${result.report.totalVideosFound} videos found, ${result.report.duplicatesSkipped} duplicate(s) skipped, ${result.report.needsReviewCount} item(s) awaiting date confirmation in Needs Review.`,
          });
        }

        setActiveTab(result.reviewItems.length > 0 ? 'review' : 'imported');
      } catch (err) {
        setSyncProgress(null);
        if (err instanceof DriveAuthExpiredError) {
          clearDriveAccessToken();
          setHasDriveToken(false);
          setAuthInterrupted(true);
        }
        setStatusNotice({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Autonomous Google Drive sync stopped before completion.',
        });
      } finally {
        setSyncing(false);
        isRunningRef.current = false;
      }
    },
    [ownerUser.uid, onSaveMemory, hydrateReviewEdits]
  );

  // Automatically start full Drive scan & import as soon as interactive sign-in grants a Drive token
  useEffect(() => {
    const token = getDriveAccessToken();
    setHasDriveToken(Boolean(token));
    if (
      token &&
      driveSessionNonce > 0 &&
      driveSessionNonce !== lastAutoNonceRef.current
    ) {
      lastAutoNonceRef.current = driveSessionNonce;
      const folderId = extractDriveFolderId(folderInput) || DEFAULT_DRIVE_FOLDER_ID;
      void executeFullAutoSync(folderId, token);
    }
  }, [driveSessionNonce, folderInput, executeFullAutoSync]);

  const handleConnectAndAutoSync = async () => {
    const folderId = extractDriveFolderId(folderInput);
    if (!folderId) {
      setStatusNotice({
        type: 'error',
        text: 'Please provide a valid Google Drive folder URL or folder ID.',
      });
      return;
    }

    setConnecting(true);
    setStatusNotice(null);
    try {
      const existingToken = getDriveAccessToken();
      const token = existingToken || (await connectGoogleDriveWithPopup());
      setHasDriveToken(true);
      setAuthInterrupted(false);
      await executeFullAutoSync(folderId, token);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Google Drive permission request was cancelled or denied.',
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleReconnectDrive = async () => {
    setConnecting(true);
    setStatusNotice(null);
    try {
      const token = await connectGoogleDriveWithPopup();
      setHasDriveToken(true);
      setAuthInterrupted(false);
      const folderId = extractDriveFolderId(folderInput) || DEFAULT_DRIVE_FOLDER_ID;
      await executeFullAutoSync(folderId, token);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Unable to reconnect Google Drive.',
      });
    } finally {
      setConnecting(false);
    }
  };

  const handlePublishReviewItem = async (item: PersistedDriveReviewItem) => {
    const edit = reviewEdits[item.fileId];
    const resolvedDate =
      edit && isValidIsoDate(edit.eventDate)
        ? edit.eventDate.trim()
        : isValidIsoDate(defaultDateFallback)
        ? defaultDateFallback.trim()
        : '';
    if (!edit || !resolvedDate) {
      setStatusNotice({
        type: 'error',
        text: `Select a real event date or set a Default Date Fallback (YYYY-MM-DD) for "${item.fileName}" before publishing.`,
      });
      return;
    }

    const isVideo = isReviewVideoItem(item);
    const resolvedChapterStr = edit.chapterNumber || bulkChapterNumber;
    const resolvedChapter = resolvedChapterStr ? Number(resolvedChapterStr) : undefined;

    setPublishingReviewId(item.fileId);
    setStatusNotice(null);
    try {
      await resolveAndPublishDriveReviewItem({
        uid: ownerUser.uid,
        item: {
          fileId: item.fileId,
          fileName: item.fileName,
          kind: isVideo ? 'video' : 'photo',
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          folderPath: item.folderPath,
          title: edit.title,
          eventDate: resolvedDate,
          category: edit.category,
          chapterNumber: resolvedChapter,
          location: edit.location.trim(),
          feelingTag: edit.feelingPreset,
        },
        onSaveMemory,
      });

      const nextReview = reviewItems.filter((r) => r.fileId !== item.fileId);
      setReviewItems(nextReview);
      setSelectedReviewIds((prev) => {
        if (!prev.has(item.fileId)) return prev;
        const next = new Set(prev);
        next.delete(item.fileId);
        return next;
      });
      setMatchedItems((prev) =>
        prev.map((m) =>
          m.file.id === item.fileId
            ? {
                ...m,
                overrideDate: resolvedDate,
                overrideTitle: edit.title,
                match: { ...m.match, alreadyImported: true, needsReview: false },
              }
            : m
        )
      );

      if (report) {
        const updatedReport = await saveDriveSyncReport(ownerUser.uid, {
          ...report,
          totalPhotosImported:
            report.totalPhotosImported + (isVideo ? 0 : 1),
          totalVideosImported:
            report.totalVideosImported + (isVideo ? 1 : 0),
          totalImported: report.totalImported + 1,
          newlyImportedPhotos:
            report.newlyImportedPhotos + (isVideo ? 0 : 1),
          newlyImportedVideos:
            report.newlyImportedVideos + (isVideo ? 1 : 0),
          memoriesCreated: report.memoriesCreated + 1,
          needsReviewCount: nextReview.length,
        });
        setReport(updatedReport);
      }

      setStatusNotice({
        type: 'success',
        text: `Verified & published "${item.fileName}" (${resolvedDate}${
          resolvedChapter ? ` · Ch. ${String(resolvedChapter).padStart(2, '0')}` : ''
        }) directly to Cloud Firestore.`,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        clearDriveAccessToken();
        setHasDriveToken(false);
        setAuthInterrupted(true);
      }
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : `Unable to publish "${item.fileName}".`,
      });
    } finally {
      setPublishingReviewId(null);
    }
  };

  const applyFeelingPresetToItems = (fileIds: string[], presetId: string) => {
    if (fileIds.length === 0) return;
    if (!presetId) {
      setReviewEdits((prev) => {
        const next = { ...prev };
        for (const fileId of fileIds) {
          if (next[fileId]) {
            next[fileId] = { ...next[fileId], feelingPreset: undefined };
          }
        }
        return next;
      });
      return;
    }

    const preset = FEELING_CHAPTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setReviewEdits((prev) => {
      const next = { ...prev };
      for (const fileId of fileIds) {
        const item = reviewItems.find((r) => r.fileId === fileId);
        if (!item) continue;
        const current = next[fileId] || {
          title:
            item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
              ? item.suggestedTitle
              : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          location:
            item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
              ? item.suggestedLocation
              : '',
          eventDate: '',
          category: item.suggestedCategory || allCategories[0] || 'Other Memories',
          chapterNumber: item.suggestedChapter ? String(item.suggestedChapter) : '',
        };
        const shouldUseSuggestedTitle = isRawCameraFilenameTitle(
          current.title,
          item.fileName
        );
        next[fileId] = {
          ...current,
          feelingPreset: preset.id,
          category: preset.category,
          chapterNumber: String(preset.chapterNumber),
          title: shouldUseSuggestedTitle ? preset.titleSuggestion : current.title,
        };
      }
      return next;
    });
  };

  const applyBulkTitleAndLocation = (
    fileIds: string[],
    nextTitle: string,
    nextLocation: string
  ) => {
    const cleanTitle = nextTitle.trim();
    const cleanLocation = nextLocation.trim();
    if (fileIds.length === 0 || (!cleanTitle && !cleanLocation)) return;
    setReviewEdits((prev) => {
      const next = { ...prev };
      for (const fileId of fileIds) {
        const item = reviewItems.find((r) => r.fileId === fileId);
        if (!item) continue;
        const current = next[fileId] || {
          title:
            item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
              ? item.suggestedTitle
              : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          location:
            item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
              ? item.suggestedLocation
              : '',
          eventDate: '',
          category: item.suggestedCategory || allCategories[0] || 'Other Memories',
          chapterNumber: item.suggestedChapter ? String(item.suggestedChapter) : '',
        };
        next[fileId] = {
          ...current,
          ...(cleanTitle ? { title: cleanTitle } : {}),
          ...(cleanLocation ? { location: cleanLocation } : {}),
        };
      }
      return next;
    });
  };

  const applyChapterToItems = (fileIds: string[], chapterValue: string) => {
    if (fileIds.length === 0) return;
    setReviewEdits((prev) => {
      const next = { ...prev };
      for (const fileId of fileIds) {
        const item = reviewItems.find((r) => r.fileId === fileId);
        if (!item) continue;
        const current = next[fileId] || {
          title:
            item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
              ? item.suggestedTitle
              : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          location:
            item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
              ? item.suggestedLocation
              : '',
          eventDate: '',
          category: item.suggestedCategory || allCategories[0] || 'Other Memories',
          chapterNumber: '',
        };
        next[fileId] = {
          ...current,
          chapterNumber: chapterValue,
        };
      }
      return next;
    });
  };

  const applyDefaultDateToItems = (fileIds: string[], dateValue: string) => {
    if (fileIds.length === 0 || !isValidIsoDate(dateValue)) return;
    setReviewEdits((prev) => {
      const next = { ...prev };
      for (const fileId of fileIds) {
        const item = reviewItems.find((r) => r.fileId === fileId);
        if (!item) continue;
        const current = next[fileId] || {
          title:
            item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
              ? item.suggestedTitle
              : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          location:
            item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
              ? item.suggestedLocation
              : '',
          eventDate: '',
          category: item.suggestedCategory || allCategories[0] || 'Other Memories',
          chapterNumber: item.suggestedChapter ? String(item.suggestedChapter) : '',
        };
        if (!isValidIsoDate(current.eventDate)) {
          next[fileId] = {
            ...current,
            eventDate: dateValue.trim(),
          };
        }
      }
      return next;
    });
  };

  const toggleReviewSelection = (fileId: string) => {
    setSelectedReviewIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const videoReviewItems = useMemo(
    () => reviewItems.filter((item) => isReviewVideoItem(item)),
    [reviewItems]
  );

  const photoReviewItems = useMemo(
    () => reviewItems.filter((item) => !isReviewVideoItem(item)),
    [reviewItems]
  );

  const filteredReviewItems = useMemo(() => {
    if (reviewKindFilter === 'video') return videoReviewItems;
    if (reviewKindFilter === 'photo') return photoReviewItems;
    return reviewItems;
  }, [reviewItems, videoReviewItems, photoReviewItems, reviewKindFilter]);

  const readyReviewItems = useMemo(
    () =>
      reviewItems.filter((item) =>
        isValidIsoDate(reviewEdits[item.fileId]?.eventDate)
      ),
    [reviewItems, reviewEdits]
  );

  const fallbackDateValid = isValidIsoDate(defaultDateFallback);

  const selectedVideoCount = useMemo(
    () =>
      reviewItems.filter(
        (item) => selectedReviewIds.has(item.fileId) && isReviewVideoItem(item)
      ).length,
    [reviewItems, selectedReviewIds]
  );

  const selectedReadyCount = useMemo(
    () =>
      reviewItems.filter((item) => {
        if (!selectedReviewIds.has(item.fileId)) return false;
        const itemDate = reviewEdits[item.fileId]?.eventDate;
        return isValidIsoDate(itemDate) || fallbackDateValid;
      }).length,
    [reviewItems, reviewEdits, selectedReviewIds, fallbackDateValid]
  );

  const allVideosSelected =
    videoReviewItems.length > 0 &&
    videoReviewItems.every((item) => selectedReviewIds.has(item.fileId));

  const toggleSelectAllVideos = () => {
    if (videoReviewItems.length === 0) return;
    setSelectedReviewIds((prev) => {
      const next = new Set(prev);
      if (allVideosSelected) {
        for (const v of videoReviewItems) next.delete(v.fileId);
      } else {
        for (const v of videoReviewItems) next.add(v.fileId);
      }
      return next;
    });
  };

  const handlePublishSelectedToChapters = async () => {
    const selectedItems = reviewItems.filter((item) =>
      selectedReviewIds.has(item.fileId)
    );
    if (selectedItems.length === 0) return;

    const readyToPublish = selectedItems.filter((item) => {
      const itemDate = reviewEdits[item.fileId]?.eventDate;
      return isValidIsoDate(itemDate) || fallbackDateValid;
    });
    const missingDateCount = selectedItems.length - readyToPublish.length;

    if (readyToPublish.length === 0) {
      setStatusNotice({
        type: 'error',
        text: 'Set a valid Default Date Fallback (YYYY-MM-DD) or an event date on at least one checked item before running Publish Selected to Chapters.',
      });
      return;
    }

    setBulkPublishing(true);
    setBulkProgress({ current: 0, total: readyToPublish.length });
    setStatusNotice(null);

    const publishedIds = new Set<string>();
    const publishedDetails = new Map<string, { eventDate: string; title: string }>();
    let publishedPhotos = 0;
    let publishedVideos = 0;
    const failedMessages: string[] = [];

    try {
      for (let idx = 0; idx < readyToPublish.length; idx++) {
        const item = readyToPublish[idx];
        const edit = reviewEdits[item.fileId] || {
          title:
            item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
              ? item.suggestedTitle
              : item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          location:
            item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
              ? item.suggestedLocation
              : '',
          eventDate: '',
          category: item.suggestedCategory || allCategories[0] || 'Other Memories',
          chapterNumber: item.suggestedChapter ? String(item.suggestedChapter) : '',
        };
        const resolvedDate = isValidIsoDate(edit.eventDate)
          ? edit.eventDate.trim()
          : defaultDateFallback.trim();
        const resolvedChapterStr = edit.chapterNumber || bulkChapterNumber;
        const resolvedChapter = resolvedChapterStr
          ? Number(resolvedChapterStr)
          : undefined;

        setBulkProgress({ current: idx + 1, total: readyToPublish.length });

        const kind = isReviewVideoItem(item) ? 'video' : 'photo';
        try {
          await resolveAndPublishDriveReviewItem({
            uid: ownerUser.uid,
            item: {
              fileId: item.fileId,
              fileName: item.fileName,
              kind,
              mimeType: item.mimeType,
              sizeBytes: item.sizeBytes,
              folderPath: item.folderPath,
              title: edit.title,
              eventDate: resolvedDate,
              category: edit.category,
              chapterNumber: resolvedChapter,
              location: edit.location.trim(),
              feelingTag: edit.feelingPreset,
            },
            onSaveMemory,
          });
          publishedIds.add(item.fileId);
          publishedDetails.set(item.fileId, {
            eventDate: resolvedDate,
            title: edit.title,
          });
          if (kind === 'video') publishedVideos += 1;
          else publishedPhotos += 1;
        } catch (err) {
          failedMessages.push(
            `${item.fileName}: ${err instanceof Error ? err.message : 'publish failed'}`
          );
        }
      }

      if (publishedIds.size > 0) {
        const nextReview = reviewItems.filter((r) => !publishedIds.has(r.fileId));
        setReviewItems(nextReview);
        setSelectedReviewIds((prev) => {
          const next = new Set(prev);
          for (const id of publishedIds) next.delete(id);
          return next;
        });
        setMatchedItems((prev) =>
          prev.map((m) => {
            const info = publishedDetails.get(m.file.id);
            return info
              ? {
                  ...m,
                  overrideDate: info.eventDate,
                  overrideTitle: info.title,
                  match: { ...m.match, alreadyImported: true, needsReview: false },
                }
              : m;
          })
        );

        if (report) {
          const updatedReport = await saveDriveSyncReport(ownerUser.uid, {
            ...report,
            totalPhotosImported: report.totalPhotosImported + publishedPhotos,
            totalVideosImported: report.totalVideosImported + publishedVideos,
            totalImported: report.totalImported + publishedIds.size,
            newlyImportedPhotos: report.newlyImportedPhotos + publishedPhotos,
            newlyImportedVideos: report.newlyImportedVideos + publishedVideos,
            memoriesCreated: report.memoriesCreated + publishedIds.size,
            needsReviewCount: nextReview.length,
          });
          setReport(updatedReport);
        }
      }

      if (failedMessages.length > 0) {
        setStatusNotice({
          type: 'error',
          text: `Published ${publishedIds.size} item(s), but ${failedMessages.length} failed (${failedMessages[0]}).`,
        });
      } else {
        const remainderNote =
          missingDateCount > 0
            ? ` ${missingDateCount} checked item(s) still awaiting an event date were kept in Needs Review.`
            : '';
        setStatusNotice({
          type: 'success',
          text: `Published ${publishedIds.size} selected item(s) (${publishedPhotos} photos, ${publishedVideos} videos) to Cloud Firestore with Drive preview URLs — now live in the Videos tab and Chapter media strips.${remainderNote}`,
        });
      }
    } finally {
      setBulkPublishing(false);
      setBulkProgress(null);
    }
  };

  const handleDismissReviewItem = async (fileId: string) => {
    try {
      await removeDriveReviewItem(fileId);
      const nextReview = reviewItems.filter((r) => r.fileId !== fileId);
      setReviewItems(nextReview);
      setSelectedReviewIds((prev) => {
        if (!prev.has(fileId)) return prev;
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
      if (report) {
        const updatedReport = await saveDriveSyncReport(ownerUser.uid, {
          ...report,
          needsReviewCount: nextReview.length,
        });
        setReport(updatedReport);
      }
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove item from review queue.',
      });
    }
  };

  const visibleMatchedItems = useMemo(() => {
    if (activeTab === 'photos') {
      return matchedItems.filter((i) => i.file.kind === 'photo');
    }
    if (activeTab === 'videos') {
      return matchedItems.filter((i) => i.file.kind === 'video');
    }
    if (activeTab === 'imported') {
      return matchedItems.filter((i) => i.match.alreadyImported);
    }
    return matchedItems;
  }, [matchedItems, activeTab]);

  return (
    <div className="border border-[#D9B668]/30 bg-[#140C0E] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D9B668]/15 pb-5">
        <div>
          <p className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#D9B668] uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {language === 'ne'
                ? 'स्वचालित गुगल ड्राइभ सिङ्क'
                : 'Autonomous Google Drive Media Sync'}
            </span>
          </p>
          <h2 className="font-display mt-2 text-2xl text-[#F6F1E7] sm:text-3xl">
            {language === 'ne'
              ? 'फोल्डर र सब-फोल्डर स्वचालित आयात तथा प्रमाणीकरण'
              : 'Automatic Folder & Subfolder Media Importer'}
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#A8998C]">
            Automatically scans your shared Google Drive folder and every nested subfolder, deduplicates files, identifies verified capture dates and story chapters, saves file IDs and media metadata directly to Cloud Firestore for direct photo and video playback, and isolates uncertain dates in Needs Review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasDriveToken ? (
            <button
              type="button"
              onClick={handleReconnectDrive}
              disabled={connecting || syncing}
              className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/35 px-3.5 text-xs text-[#E6CB8E] transition-colors hover:border-[#D9B668] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-Authorize & Resync</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReconnectDrive}
              disabled={connecting || syncing}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#D9B668] px-4 text-xs font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {authInterrupted
                  ? 'Reconnect Google Drive to Resume'
                  : connecting
                  ? 'Connecting...'
                  : 'Connect Google Drive & Auto-Sync'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Folder URL & Single-Click Auto-Sync Control */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Link2
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A8998C]"
            aria-hidden="true"
          />
          <input
            type="url"
            value={folderInput}
            onChange={(e) => setFolderInput(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            aria-label="Google Drive Folder URL or ID"
            className="min-h-[44px] w-full border border-[#D9B668]/25 bg-[#0B090A] pr-3.5 pl-10 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleConnectAndAutoSync}
          disabled={connecting || syncing}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 bg-[#D9B668] px-5 text-xs font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-60"
        >
          {syncing || connecting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <CloudDownload className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {connecting
              ? 'Authorizing Drive...'
              : syncing
              ? 'Auto-Syncing Media...'
              : report || hasDriveToken
              ? 'Sync Folder & Check New Files'
              : 'Auto-Sync Entire Folder Tree'}
          </span>
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="text-[#A8998C]">Shared folders:</span>
        {SHARED_DRIVE_FOLDER_PRESETS.map((preset) => {
          const isActive = extractDriveFolderId(folderInput) === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={connecting || syncing}
              onClick={() => {
                setFolderInput(preset.url);
                if (getDriveAccessToken()) {
                  void executeFullAutoSync(preset.id);
                }
              }}
              className={`min-h-[30px] border px-2.5 py-1 transition-colors disabled:opacity-50 ${
                isActive
                  ? 'border-[#D9B668] bg-[#D9B668]/15 text-[#E6CB8E]'
                  : 'border-[#D9B668]/20 bg-[#0B090A] text-[#A8998C] hover:border-[#D9B668]/45 hover:text-[#DFD5C3]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {syncProgress && (
        <div className="mt-5 border border-[#D9B668]/25 bg-[#0B090A] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D9B668]">
            <span className="truncate pr-3 font-medium">{syncProgress.label}</span>
            <span className="tabular-nums shrink-0">{syncProgress.percent}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#140C0E]">
            <div
              className="h-full bg-[#D9B668] transition-all duration-300"
              style={{ width: `${syncProgress.percent}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-[#A8998C]">
            <span>Folders scanned: {syncProgress.foldersScanned}</span>
            <span>Discovered photos: {syncProgress.photosFound}</span>
            {syncProgress.videosFound > 0 && (
              <span>Videos: {syncProgress.videosFound}</span>
            )}
            <span>Imported: {syncProgress.importedSoFar}</span>
            <span>Needs Review: {syncProgress.needsReviewSoFar}</span>
          </div>
        </div>
      )}

      {statusNotice && (
        <div
          className={`mt-4 flex items-start gap-2.5 border p-3.5 text-xs leading-relaxed ${
            statusNotice.type === 'success'
              ? 'border-[#D9B668]/45 bg-[#D9B668]/10 text-[#E6CB8E]'
              : 'border-red-400/50 bg-red-950/50 text-red-200'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p>{statusNotice.text}</p>
            {authInterrupted && (
              <button
                type="button"
                onClick={handleReconnectDrive}
                disabled={connecting || syncing}
                className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 bg-[#D9B668] px-3.5 text-xs font-semibold text-[#0B090A] hover:bg-[#E6CB8E]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reconnect Google Drive to Resume</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Persistent Verification Ledger / Audit Summary */}
      {report && (
        <div className="mt-6 border border-[#D9B668]/25 bg-[#0B090A] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9B668]/15 pb-3">
            <div className="flex items-center gap-2 text-xs text-[#E6CB8E]">
              <FolderOpen className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
              <span className="font-medium">
                Verified Sync Report · {report.folderName}
              </span>
              <span className="text-[#A8998C]">
                ({report.foldersScanned} folder(s) scanned)
              </span>
            </div>
            <span className="tabular-nums text-[11px] text-[#A8998C]">
              Last verified: {new Date(report.verifiedAt).toLocaleString()}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-[#D9B668]/15 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#A8998C] uppercase">
                Folders Scanned
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#F6F1E7]">
                {report.foldersScanned}
              </p>
            </div>
            <div className="border border-[#D9B668]/15 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#A8998C] uppercase">
                Photos Found
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#F6F1E7]">
                {report.totalPhotosFound}
              </p>
            </div>
            <div className="border border-[#D9B668]/15 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#A8998C] uppercase">
                Videos Found
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#F6F1E7]">
                {report.totalVideosFound}
              </p>
            </div>
            <div className="border border-[#D9B668]/30 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#D9B668] uppercase">
                Photos Imported
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#E6CB8E]">
                {report.totalPhotosImported}
              </p>
              {report.newlyImportedPhotos > 0 && (
                <p className="tabular-nums mt-0.5 text-[10px] text-[#A8998C]">
                  +{report.newlyImportedPhotos} this sync
                </p>
              )}
            </div>
            <div className="border border-[#D9B668]/30 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#D9B668] uppercase">
                Videos Imported
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#E6CB8E]">
                {report.totalVideosImported}
              </p>
              {report.newlyImportedVideos > 0 && (
                <p className="tabular-nums mt-0.5 text-[10px] text-[#A8998C]">
                  +{report.newlyImportedVideos} this sync
                </p>
              )}
            </div>
            <div className="border border-[#D9B668]/15 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-[#A8998C] uppercase">
                Duplicates Skipped
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-[#DFD5C3]">
                {report.duplicatesSkipped}
              </p>
            </div>
            <div className="border border-amber-400/35 bg-[#140C0E] p-3">
              <p className="text-[10px] tracking-[0.16em] text-amber-300 uppercase">
                Needs Review
              </p>
              <p className="font-display tabular-nums mt-1 text-2xl text-amber-200">
                {reviewItems.length}
              </p>
            </div>
            <div
              className={`border p-3 bg-[#140C0E] ${
                report.failedItems.length > 0
                  ? 'border-red-400/45'
                  : 'border-[#D9B668]/15'
              }`}
            >
              <p
                className={`text-[10px] tracking-[0.16em] uppercase ${
                  report.failedItems.length > 0 ? 'text-red-300' : 'text-[#A8998C]'
                }`}
              >
                Failed Imports
              </p>
              <p
                className={`font-display tabular-nums mt-1 text-2xl ${
                  report.failedItems.length > 0 ? 'text-red-200' : 'text-[#DFD5C3]'
                }`}
              >
                {report.failedItems.length}
              </p>
            </div>
          </div>

          {report.failedItems.length > 0 && (
            <div className="mt-4 border border-red-400/35 bg-red-950/30 p-3.5 text-xs text-red-200">
              <p className="font-medium">
                {report.failedItems.length} file(s) could not be imported automatically:
              </p>
              <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto text-[11px] text-red-200/90">
                {report.failedItems.map((fail) => (
                  <li key={fail.fileId}>
                    <span className="font-medium">{fail.fileName}</span>
                    {fail.folderPath ? ` (${fail.folderPath})` : ''}: {fail.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Admin Tabs: Persistent Needs Review + Scanned Media Inspection */}
      {(reviewItems.length > 0 || matchedItems.length > 0) && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-2 border-b border-[#D9B668]/15 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className={`min-h-[36px] border px-3.5 text-xs transition-colors ${
                activeTab === 'review'
                  ? 'border-amber-400 bg-amber-400/20 font-medium text-amber-200'
                  : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/55'
              }`}
            >
              Needs Review ({reviewItems.length})
            </button>
            {matchedItems.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`min-h-[36px] border px-3.5 text-xs transition-colors ${
                    activeTab === 'all'
                      ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                      : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/55'
                  }`}
                >
                  All Scanned ({matchedItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('photos')}
                  className={`min-h-[36px] border px-3.5 text-xs transition-colors ${
                    activeTab === 'photos'
                      ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                      : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/55'
                  }`}
                >
                  Photos ({matchedItems.filter((i) => i.file.kind === 'photo').length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('videos')}
                  className={`min-h-[36px] border px-3.5 text-xs transition-colors ${
                    activeTab === 'videos'
                      ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                      : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/55'
                  }`}
                >
                  Videos ({matchedItems.filter((i) => i.file.kind === 'video').length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('imported')}
                  className={`min-h-[36px] border px-3.5 text-xs transition-colors ${
                    activeTab === 'imported'
                      ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                      : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/55'
                  }`}
                >
                  Verified Imported (
                  {matchedItems.filter((i) => i.match.alreadyImported).length})
                </button>
              </>
            )}
          </div>

          {activeTab === 'review' ? (
            reviewItems.length > 0 ? (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-amber-200/90">
                  These files had missing capture dates in EXIF, filename, or subfolder names (or encountered a sync note). Check multiple videos or photos, choose a bulk chapter (Ch. 01–Ch. 23) and Default Date Fallback if needed, and click Publish Selected to Chapters to make them live in the Videos tab and Chapter media strips.
                </p>

                {/* Bulk Selection, Chapter Assignment, Default Date Fallback & Publish Selected to Chapters */}
                <div className="space-y-3 border border-[#D9B668]/25 bg-[#0B090A] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9B668]/15 pb-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedReviewIds.size === reviewItems.length) {
                            setSelectedReviewIds(new Set());
                          } else {
                            setSelectedReviewIds(new Set(reviewItems.map((r) => r.fileId)));
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#D9B668]/30 px-3 text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7]"
                      >
                        {selectedReviewIds.size === reviewItems.length ? (
                          <CheckSquare className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                        ) : (
                          <Square className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                        )}
                        <span>
                          {selectedReviewIds.size === reviewItems.length
                            ? 'Unselect All'
                            : `Select All (${reviewItems.length})`}
                        </span>
                      </button>

                      {videoReviewItems.length > 0 && (
                        <button
                          type="button"
                          onClick={toggleSelectAllVideos}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3 transition-colors ${
                            allVideosSelected
                              ? 'border-[#D9B668] bg-[#D9B668]/15 text-[#E6CB8E]'
                              : 'border-[#D9B668]/35 text-[#E6CB8E] hover:border-[#D9B668]'
                          }`}
                        >
                          <Film className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                          <span>
                            {allVideosSelected
                              ? `Unselect Videos (${videoReviewItems.length})`
                              : `Select Videos (${videoReviewItems.length})`}
                          </span>
                        </button>
                      )}

                      {readyReviewItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedReviewIds(
                              new Set(readyReviewItems.map((r) => r.fileId))
                            )
                          }
                          className="inline-flex min-h-[34px] items-center border border-[#D9B668]/25 px-3 text-[#E6CB8E] transition-colors hover:border-[#D9B668]"
                        >
                          Select Dated ({readyReviewItems.length})
                        </button>
                      )}

                      {selectedReviewIds.size > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedReviewIds(new Set())}
                          className="min-h-[34px] px-2 text-[#A8998C] hover:text-[#F6F1E7]"
                        >
                          Clear
                        </button>
                      )}

                      <span className="tabular-nums text-[11px] text-[#A8998C]">
                        {selectedReviewIds.size} selected
                        {selectedReviewIds.size > 0
                          ? ` (${selectedVideoCount} video${selectedVideoCount === 1 ? '' : 's'} · ${selectedReadyCount} ready)`
                          : ''}
                      </span>
                    </div>

                    {/* Filter Needs Review queue by All / Videos / Photos */}
                    <div className="flex items-center gap-1 text-[11px]">
                      {(
                        [
                          { id: 'all', label: `All (${reviewItems.length})` },
                          { id: 'video', label: `Videos (${videoReviewItems.length})` },
                          { id: 'photo', label: `Photos (${photoReviewItems.length})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setReviewKindFilter(tab.id)}
                          className={`min-h-[30px] border px-2.5 transition-colors ${
                            reviewKindFilter === tab.id
                              ? 'border-[#D9B668] bg-[#D9B668]/20 font-medium text-[#E6CB8E]'
                              : 'border-[#D9B668]/20 text-[#A8998C] hover:border-[#D9B668]/45 hover:text-[#DFD5C3]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 xl:flex-row xl:flex-wrap xl:items-center xl:justify-between">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {/* Bulk Chapter Selector (Ch. 01–Ch. 23) */}
                      <select
                        value={bulkChapterNumber}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBulkChapterNumber(val);
                          if (val && selectedReviewIds.size > 0) {
                            applyChapterToItems(Array.from(selectedReviewIds), val);
                          }
                        }}
                        aria-label="Bulk Chapter selector Ch. 01 to Ch. 23"
                        className="min-h-[36px] max-w-[260px] border border-[#D9B668]/35 bg-[#140C0E] px-2.5 text-xs text-[#E6CB8E] focus:border-[#D9B668] focus:outline-none"
                      >
                        <option value="">Bulk Chapter (Ch. 01–Ch. 23)...</option>
                        {BOOK_CHAPTERS.map((ch) => (
                          <option key={ch.number} value={ch.number}>
                            Ch. {String(ch.number).padStart(2, '0')} · {ch.title}
                          </option>
                        ))}
                      </select>

                      {/* Default Date Fallback */}
                      <label className="inline-flex min-h-[36px] items-center gap-2 border border-[#D9B668]/25 bg-[#140C0E] px-2.5 text-[11px] text-[#DFD5C3]">
                        <span className="text-[#A8998C]">Default Date Fallback:</span>
                        <input
                          type="date"
                          value={defaultDateFallback}
                          onChange={(e) => setDefaultDateFallback(e.target.value)}
                          aria-label="Default Date Fallback"
                          className="tabular-nums bg-transparent text-xs text-[#F6F1E7] focus:outline-none"
                        />
                      </label>

                      {fallbackDateValid && selectedReviewIds.size > 0 && (
                        <button
                          type="button"
                          disabled={bulkPublishing}
                          onClick={() =>
                            applyDefaultDateToItems(
                              Array.from(selectedReviewIds),
                              defaultDateFallback
                            )
                          }
                          className="min-h-[36px] border border-[#D9B668]/25 px-2.5 text-[11px] text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7] disabled:opacity-40"
                        >
                          Fill Dates on Selected
                        </button>
                      )}

                      {/* Quick Fill Feeling & Chapter Preset */}
                      <div className="flex items-center gap-1.5">
                        <select
                          value={bulkPresetId}
                          onChange={(e) => setBulkPresetId(e.target.value)}
                          aria-label="Bulk Quick Fill Feeling and Chapter preset"
                          className="min-h-[36px] border border-[#D9B668]/25 bg-[#140C0E] px-2.5 text-xs text-[#DFD5C3] focus:border-[#D9B668] focus:outline-none"
                        >
                          <option value="">Quick Fill Feeling &amp; Chapter...</option>
                          {FEELING_CHAPTER_PRESETS.map((preset) => (
                            <option key={preset.id} value={preset.id}>
                              {preset.label} · Ch. {String(preset.chapterNumber).padStart(2, '0')}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!bulkPresetId || selectedReviewIds.size === 0 || bulkPublishing}
                          onClick={() =>
                            applyFeelingPresetToItems(
                              Array.from(selectedReviewIds),
                              bulkPresetId
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D9B668]/35 bg-[#3B0D18]/70 px-3 text-xs text-[#E6CB8E] transition-colors hover:border-[#D9B668] disabled:opacity-40"
                        >
                          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Apply</span>
                        </button>
                      </div>

                      {/* Bulk Title & Location (Place) */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={bulkTitleInput}
                          onChange={(e) => setBulkTitleInput(e.target.value)}
                          placeholder="Bulk Title..."
                          aria-label="Bulk Title for selected review items"
                          className="min-h-[36px] w-40 border border-[#D9B668]/25 bg-[#140C0E] px-2.5 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={bulkLocationInput}
                          onChange={(e) => setBulkLocationInput(e.target.value)}
                          placeholder="Bulk Location (place)..."
                          aria-label="Bulk Location for selected review items"
                          className="min-h-[36px] w-44 border border-[#D9B668]/25 bg-[#140C0E] px-2.5 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={
                            selectedReviewIds.size === 0 ||
                            (!bulkTitleInput.trim() && !bulkLocationInput.trim()) ||
                            bulkPublishing
                          }
                          onClick={() =>
                            applyBulkTitleAndLocation(
                              Array.from(selectedReviewIds),
                              bulkTitleInput,
                              bulkLocationInput
                            )
                          }
                          className="min-h-[36px] border border-[#D9B668]/35 bg-[#140C0E] px-3 text-xs text-[#E6CB8E] transition-colors hover:border-[#D9B668] disabled:opacity-40"
                        >
                          Update Location &amp; Title
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        bulkPublishing ||
                        publishingReviewId !== null ||
                        selectedReviewIds.size === 0 ||
                        selectedReadyCount === 0
                      }
                      onClick={() => void handlePublishSelectedToChapters()}
                      className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 bg-[#D9B668] px-4 text-xs font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-45"
                    >
                      {bulkPublishing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {bulkProgress
                          ? `Publishing ${bulkProgress.current}/${bulkProgress.total}...`
                          : `Publish Selected to Chapters${
                              selectedReviewIds.size > 0
                                ? ` (${selectedReadyCount})`
                                : ''
                            }`}
                      </span>
                    </button>
                  </div>
                </div>

                {filteredReviewItems.length > 0 ? (
                <div className="grid max-h-[680px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredReviewItems.map((item) => {
                    const isVideo = isReviewVideoItem(item);
                    const isSelected = selectedReviewIds.has(item.fileId);
                    const edit = reviewEdits[item.fileId] || {
                      title:
                        item.suggestedTitle && !isSuppressedAutoLabel(item.suggestedTitle)
                          ? item.suggestedTitle
                          : item.fileName,
                      location:
                        item.suggestedLocation && !isSuppressedAutoLabel(item.suggestedLocation)
                          ? item.suggestedLocation
                          : '',
                      eventDate: '',
                      category: item.suggestedCategory || 'Other Memories',
                      chapterNumber: item.suggestedChapter
                        ? String(item.suggestedChapter)
                        : '',
                    };
                    const isPublishing = publishingReviewId === item.fileId;
                    const effectiveChapterDisplay = edit.chapterNumber || bulkChapterNumber;
                    const canPublishSingle =
                      isValidIsoDate(edit.eventDate) || fallbackDateValid;

                    return (
                      <div
                        key={item.fileId}
                        className={`flex flex-col border bg-[#0B090A] p-3.5 transition-colors ${
                          isSelected
                            ? 'border-[#D9B668] shadow-[0_0_0_1px_rgba(217,182,104,0.3)]'
                            : 'border-amber-400/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 pb-2">
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={bulkPublishing || isPublishing}
                              onChange={() => toggleReviewSelection(item.fileId)}
                              aria-label={`Select ${item.fileName}`}
                              className="h-4 w-4 shrink-0 accent-[#D9B668]"
                            />
                            <span className="line-clamp-1 break-all text-xs font-medium text-[#F6F1E7]">
                              {item.fileName}
                            </span>
                          </label>
                          {item.webViewLink && (
                            <a
                              href={item.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Inspect ${item.fileName} in Drive`}
                              className="shrink-0 text-[#A8998C] hover:text-[#D9B668]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        {/* Metadata badges cleanly above the player/thumbnail so playback controls stay unobstructed */}
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                          <span className="inline-flex items-center gap-1 border border-[#D9B668]/25 bg-[#140C0E] px-1.5 py-0.5 tracking-wider text-[#D9B668] uppercase">
                            {isVideo ? (
                              <Film className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : (
                              <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                            )}
                            <span>{isVideo ? 'Video Preview' : 'Photo'}</span>
                          </span>

                          <div className="flex items-center gap-1.5">
                            {typeof item.sizeBytes === 'number' && item.sizeBytes > 0 && (
                              <span className="tabular-nums bg-[#140C0E] px-1.5 py-0.5 text-[#DFD5C3]">
                                {formatFileSize(item.sizeBytes)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 border border-amber-400/50 bg-[#140C0E] px-1.5 py-0.5 text-amber-200">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {item.status === 'failed' ? 'Import Failed' : 'Needs Date'}
                            </span>
                          </div>
                        </div>

                        {/* Embedded Drive preview player on video cards, direct photo thumbnail on image cards */}
                        <div className="relative flex h-44 w-full items-center justify-center overflow-hidden border border-[#D9B668]/15 bg-[#140C0E]">
                          {isVideo ? (
                            <iframe
                              src={`https://drive.google.com/file/d/${item.fileId}/preview`}
                              title={`Preview ${item.fileName}`}
                              allow="autoplay; fullscreen; encrypted-media"
                              allowFullScreen
                              loading="lazy"
                              className="h-full w-full border-0 bg-black"
                            />
                          ) : item.thumbnailLink || item.fileId ? (
                            <img
                              src={
                                item.thumbnailLink ||
                                `https://lh3.googleusercontent.com/d/${item.fileId}`
                              }
                              alt={item.fileName}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={(e) => {
                                const img = e.currentTarget;
                                const fallback = `https://drive.google.com/thumbnail?id=${item.fileId}&sz=w1200`;
                                if (img.src !== fallback) img.src = fallback;
                              }}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <Camera className="h-7 w-7 text-[#D9B668]" aria-hidden="true" />
                          )}
                        </div>

                        <p className="mt-2 line-clamp-2 text-[11px] text-amber-300/90">
                          {item.reason}
                        </p>
                        {item.folderPath && (
                          <p className="mt-0.5 truncate text-[10px] text-[#A8998C]">
                            Folder: {item.folderPath}
                          </p>
                        )}

                        <div className="mt-3 space-y-2 text-[11px]">
                          {/* Per-card Quick Fill Feeling & Chapter Preset Selector */}
                          <div className="flex items-center gap-1.5">
                            <Wand2 className="h-3.5 w-3.5 shrink-0 text-[#D9B668]" aria-hidden="true" />
                            <select
                              value={edit.feelingPreset || ''}
                              onChange={(e) =>
                                applyFeelingPresetToItems([item.fileId], e.target.value)
                              }
                              aria-label={`Quick Fill Feeling and Chapter for ${item.fileName}`}
                              className="min-h-[32px] w-full border border-[#D9B668]/35 bg-[#1B0C12] px-2 text-[#E6CB8E] focus:border-[#D9B668] focus:outline-none"
                            >
                              <option value="">Quick Fill Feeling &amp; Chapter...</option>
                              {FEELING_CHAPTER_PRESETS.map((preset) => (
                                <option key={preset.id} value={preset.id}>
                                  {preset.label} · Ch. {String(preset.chapterNumber).padStart(2, '0')}
                                </option>
                              ))}
                            </select>
                          </div>

                          <input
                            type="text"
                            value={edit.title}
                            placeholder="Title..."
                            onChange={(e) =>
                              setReviewEdits((prev) => ({
                                ...prev,
                                [item.fileId]: { ...edit, title: e.target.value },
                              }))
                            }
                            aria-label={`Title for ${item.fileName}`}
                            className="min-h-[32px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2 text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                          />

                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={edit.location}
                              placeholder="Place / Location..."
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [item.fileId]: { ...edit, location: e.target.value },
                                }))
                              }
                              aria-label={`Location for ${item.fileName}`}
                              className="min-h-[32px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2 text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={edit.feelingPreset || ''}
                              placeholder="Feeling / Mood..."
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [item.fileId]: { ...edit, feelingPreset: e.target.value },
                                }))
                              }
                              aria-label={`Feeling for ${item.fileName}`}
                              className="min-h-[32px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2 text-[#E6CB8E] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="date"
                              value={edit.eventDate}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [item.fileId]: { ...edit, eventDate: e.target.value },
                                }))
                              }
                              aria-label={`Confirmed date for ${item.fileName}`}
                              className={`tabular-nums min-h-[32px] border bg-[#140C0E] px-2 text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none ${
                                isValidIsoDate(edit.eventDate)
                                  ? 'border-[#D9B668]/45'
                                  : 'border-amber-400/50'
                              }`}
                            />
                            <select
                              value={edit.category}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [item.fileId]: { ...edit, category: e.target.value },
                                }))
                              }
                              aria-label={`Category for ${item.fileName}`}
                              className="min-h-[32px] border border-[#D9B668]/20 bg-[#140C0E] px-1.5 text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                            >
                              {allCategories.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>

                          {!isValidIsoDate(edit.eventDate) && fallbackDateValid && (
                            <p className="tabular-nums text-[10px] text-[#A8998C]">
                              Fallback date on publish: {defaultDateFallback}
                            </p>
                          )}

                          <select
                            value={effectiveChapterDisplay}
                            onChange={(e) =>
                              setReviewEdits((prev) => ({
                                ...prev,
                                [item.fileId]: {
                                  ...edit,
                                  chapterNumber: e.target.value,
                                },
                              }))
                            }
                            aria-label={`Chapter for ${item.fileName}`}
                            className="min-h-[32px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2 text-[#DFD5C3] focus:border-[#D9B668] focus:outline-none"
                          >
                            <option value="">General Memory</option>
                            {BOOK_CHAPTERS.map((ch) => (
                              <option key={ch.number} value={ch.number}>
                                Ch. {String(ch.number).padStart(2, '0')} · {ch.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            disabled={bulkPublishing || isPublishing || !canPublishSingle}
                            onClick={() => void handlePublishReviewItem(item)}
                            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 bg-[#D9B668] px-3 text-[11px] font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-45"
                          >
                            {isPublishing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            <span>{isPublishing ? 'Publishing...' : 'Publish'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={bulkPublishing || isPublishing}
                            onClick={() => void handleDismissReviewItem(item.fileId)}
                            aria-label={`Dismiss ${item.fileName} from review`}
                            className="inline-flex min-h-[34px] items-center justify-center border border-[#D9B668]/25 px-2.5 text-[#A8998C] hover:border-red-400/50 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                ) : (
                  <p className="border border-dashed border-[#D9B668]/20 p-6 text-center text-xs text-[#A8998C]">
                    No {reviewKindFilter === 'video' ? 'videos' : 'photos'} in Needs Review right now.
                  </p>
                )}
              </div>
            ) : (
              <p className="border border-dashed border-[#D9B668]/20 p-6 text-center text-xs text-[#A8998C]">
                No items currently waiting in Needs Review.
              </p>
            )
          ) : (
            <div className="grid max-h-[540px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {visibleMatchedItems.map((entry) => {
                const durationStr = formatDurationMs(entry.file.durationMillis);
                return (
                  <div
                    key={entry.file.id}
                    className="flex flex-col border border-[#D9B668]/20 bg-[#0B090A] p-3"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2">
                      <span className="line-clamp-1 break-all text-xs font-medium text-[#F6F1E7]">
                        {entry.file.name}
                      </span>
                      {entry.file.webViewLink && (
                        <a
                          href={entry.file.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${entry.file.name} in Google Drive`}
                          className="shrink-0 text-[#A8998C] hover:text-[#D9B668]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="relative flex h-36 w-full items-center justify-center overflow-hidden border border-[#D9B668]/15 bg-[#140C0E]">
                      {entry.file.thumbnailLink ? (
                        <img
                          src={entry.file.thumbnailLink}
                          alt={entry.file.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-full w-full object-contain"
                        />
                      ) : entry.file.kind === 'video' ? (
                        <Film className="h-7 w-7 text-[#D9B668]" aria-hidden="true" />
                      ) : (
                        <Camera className="h-7 w-7 text-[#D9B668]" aria-hidden="true" />
                      )}

                      <div className="absolute bottom-1.5 left-1.5 flex flex-wrap gap-1">
                        <span className="bg-[#0B090A]/85 px-1.5 py-0.5 text-[10px] tracking-wider text-[#D9B668] uppercase">
                          {entry.file.kind}
                        </span>
                        {durationStr && (
                          <span className="tabular-nums bg-[#0B090A]/85 px-1.5 py-0.5 text-[10px] text-[#F6F1E7]">
                            {durationStr}
                          </span>
                        )}
                        {entry.file.sizeBytes > 0 && (
                          <span className="tabular-nums bg-[#0B090A]/85 px-1.5 py-0.5 text-[10px] text-[#DFD5C3]">
                            {formatFileSize(entry.file.sizeBytes)}
                          </span>
                        )}
                      </div>

                      {entry.match.alreadyImported ? (
                        <span className="absolute top-1.5 right-1.5 border border-[#D9B668]/45 bg-[#0B090A]/90 px-2 py-0.5 text-[10px] text-[#E6CB8E]">
                          Verified Imported
                        </span>
                      ) : (
                        entry.match.needsReview && (
                          <span className="absolute top-1.5 right-1.5 border border-amber-400/50 bg-[#0B090A]/90 px-2 py-0.5 text-[10px] text-amber-200">
                            Needs Review
                          </span>
                        )
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-[#D9B668]">
                      {entry.match.matchReason}
                    </p>
                    {entry.file.folderPath && (
                      <p className="mt-0.5 truncate text-[10px] text-[#A8998C]">
                        Folder: {entry.file.folderPath}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
