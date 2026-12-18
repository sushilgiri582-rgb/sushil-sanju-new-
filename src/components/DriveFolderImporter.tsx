import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  Film,
  FolderOpen,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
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
  eventDate: string;
  category: string;
  chapterNumber: string;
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
            next[item.fileId] = {
              title:
                item.suggestedTitle ||
                item.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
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
    if (!edit || !/^\d{4}-\d{2}-\d{2}$/.test(edit.eventDate)) {
      setStatusNotice({
        type: 'error',
        text: `Select the real event date (YYYY-MM-DD) for "${item.fileName}" before publishing.`,
      });
      return;
    }

    setPublishingReviewId(item.fileId);
    setStatusNotice(null);
    try {
      await resolveAndPublishDriveReviewItem({
        uid: ownerUser.uid,
        item: {
          fileId: item.fileId,
          fileName: item.fileName,
          kind: item.kind,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          folderPath: item.folderPath,
          title: edit.title,
          eventDate: edit.eventDate,
          category: edit.category,
          chapterNumber: edit.chapterNumber ? Number(edit.chapterNumber) : undefined,
          location: item.suggestedLocation,
        },
        onSaveMemory,
      });

      const nextReview = reviewItems.filter((r) => r.fileId !== item.fileId);
      setReviewItems(nextReview);
      setMatchedItems((prev) =>
        prev.map((m) =>
          m.file.id === item.fileId
            ? {
                ...m,
                overrideDate: edit.eventDate,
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
            report.totalPhotosImported + (item.kind === 'photo' ? 1 : 0),
          totalVideosImported:
            report.totalVideosImported + (item.kind === 'video' ? 1 : 0),
          totalImported: report.totalImported + 1,
          newlyImportedPhotos:
            report.newlyImportedPhotos + (item.kind === 'photo' ? 1 : 0),
          newlyImportedVideos:
            report.newlyImportedVideos + (item.kind === 'video' ? 1 : 0),
          memoriesCreated: report.memoriesCreated + 1,
          needsReviewCount: nextReview.length,
        });
        setReport(updatedReport);
      }

      setStatusNotice({
        type: 'success',
        text: `Verified & published "${item.fileName}" (${edit.eventDate}) to the gallery and timeline.`,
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

  const handleDismissReviewItem = async (fileId: string) => {
    try {
      await removeDriveReviewItem(fileId);
      const nextReview = reviewItems.filter((r) => r.fileId !== fileId);
      setReviewItems(nextReview);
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
                  These files had missing capture dates in EXIF, filename, or subfolder names (or encountered a file error), so they were safely held out of the public timeline instead of guessing dates. Confirm a date below to publish one directly, or dismiss it.
                </p>

                <div className="grid max-h-[580px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {reviewItems.map((item) => {
                    const edit = reviewEdits[item.fileId] || {
                      title: item.suggestedTitle || item.fileName,
                      eventDate: '',
                      category: item.suggestedCategory || 'Other Memories',
                      chapterNumber: item.suggestedChapter
                        ? String(item.suggestedChapter)
                        : '',
                    };
                    const isPublishing = publishingReviewId === item.fileId;

                    return (
                      <div
                        key={item.fileId}
                        className="flex flex-col border border-amber-400/40 bg-[#0B090A] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2 pb-2">
                          <span className="line-clamp-1 break-all text-xs font-medium text-[#F6F1E7]">
                            {item.fileName}
                          </span>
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

                        <div className="relative flex h-36 w-full items-center justify-center overflow-hidden border border-[#D9B668]/15 bg-[#140C0E]">
                          {item.thumbnailLink || item.fileId ? (
                            <img
                              src={
                                item.thumbnailLink ||
                                `https://drive.google.com/thumbnail?id=${item.fileId}&sz=w1200`
                              }
                              alt={item.fileName}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          ) : item.kind === 'video' ? (
                            <Film className="h-7 w-7 text-[#D9B668]" aria-hidden="true" />
                          ) : (
                            <Camera className="h-7 w-7 text-[#D9B668]" aria-hidden="true" />
                          )}
                          <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 border border-amber-400/50 bg-[#0B090A]/90 px-2 py-0.5 text-[10px] text-amber-200">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            {item.status === 'failed' ? 'Import Failed' : 'Needs Date'}
                          </span>
                          {typeof item.sizeBytes === 'number' && item.sizeBytes > 0 && (
                            <span className="tabular-nums absolute bottom-1.5 left-1.5 bg-[#0B090A]/85 px-1.5 py-0.5 text-[10px] text-[#DFD5C3]">
                              {formatFileSize(item.sizeBytes)}
                            </span>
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
                          <input
                            type="text"
                            value={edit.title}
                            onChange={(e) =>
                              setReviewEdits((prev) => ({
                                ...prev,
                                [item.fileId]: { ...edit, title: e.target.value },
                              }))
                            }
                            aria-label={`Title for ${item.fileName}`}
                            className="min-h-[32px] w-full border border-[#D9B668]/20 bg-[#140C0E] px-2 text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
                          />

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
                              className="tabular-nums min-h-[32px] border border-amber-400/50 bg-[#140C0E] px-2 text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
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

                          <select
                            value={edit.chapterNumber}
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
                            disabled={isPublishing || !edit.eventDate}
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
                            disabled={isPublishing}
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
