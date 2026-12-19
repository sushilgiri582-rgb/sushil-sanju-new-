import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquarePlus,
  Play,
  Send,
  X,
} from 'lucide-react';
import { FormEvent, TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { extractFeelingFromTags } from '../services/memoryService';
import {
  findMatchingViewerNotesForAsset,
  getCanonicalAssetKey,
  submitViewerNoteAndSync,
  useViewerMemoryNotes,
} from '../services/viewerNotesStore';
import { Language, MediaAsset, MemoryRecord, ViewerMemoryNote } from '../types/story';

const VIDEO_EXT_REGEX = /\.(mov|mp4|m4v|webm|mkv|avi|3gp)(?:$|[?#])/i;
const DRIVE_RAW_URL_REGEX = /https?:\/\/(?:drive|docs)\.google\.com\/[^\s]+/gi;

export interface GalleryMediaEntry {
  asset: MediaAsset;
  memory: MemoryRecord;
  mediaKind: 'photo' | 'video';
  driveFileId: string | null;
}

/**
 * Detects legacy auto-generated captions & default locations that must never
 * appear automatically on public memory cards, highlights, or lightboxes.
 */
export function isSuppressedAutoLabel(text?: string): boolean {
  if (!text) return false;
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return (
    normalized === 'lost wallet in kathmandu found via tiktok' ||
    normalized.startsWith('lost wallet in kathmandu found via tiktok') ||
    normalized === 'kathmandu & jadibuti'
  );
}

export function getMemoryFeeling(memory: MemoryRecord): string {
  return extractFeelingFromTags(memory.tags || []);
}

export function getVisibleMemoryTags(memory: MemoryRecord): string[] {
  return (memory.tags || []).filter((tag) => {
    const low = tag.trim().toLowerCase();
    return (
      Boolean(low) &&
      low !== 'google-drive' &&
      !low.startsWith('drive:') &&
      !low.startsWith('feeling:')
    );
  });
}

const CATEGORY_NE_MAP: Record<string, string> = {
  'First Meeting': 'पहिलो भेट',
  'Romantic Moments': 'रोमान्टिक पलहरू',
  'Travel and Adventures': 'यात्रा र घुमघाम',
  Birthdays: 'जन्मदिनहरू',
  Festivals: 'चाडपर्वहरू',
  'Special Gifts': 'विशेष उपहारहरू',
  Letters: 'पत्र र सन्देशहरू',
  'Family Memories': 'पारिवारिक सम्झना',
  "Valentine's Day": 'भ्यालेन्टाइन सप्ताह',
  'Airport and Long Distance': 'विमानस्थल र दूरी',
  'Important Conversations': 'महत्वपूर्ण संवादहरू',
  'New Year Memories': 'नयाँ वर्षका सम्झना',
  'Other Memories': 'अन्य सम्झनाहरू',
};

export function translateCategory(category: string, language: Language): string {
  if (language !== 'ne') return category;
  return CATEGORY_NE_MAP[category] || category;
}

export interface ArchiveMediaStats {
  memoryCount: number;
  photoCount: number;
  videoCount: number;
  totalMediaCount: number;
  populatedChapterCount: number;
  storageMediaCount: number;
}

export function getArchiveMediaStats(memories: MemoryRecord[]): ArchiveMediaStats {
  const seenKeys = new Set<string>();
  const populatedChapters = new Set<number>();
  let photoCount = 0;
  let videoCount = 0;
  let storageMediaCount = 0;

  for (const mem of memories) {
    const normalized = normalizeMemoryAssets(mem);
    let hasMediaForMemory = false;

    for (const entry of normalized.all) {
      const key =
        entry.driveFileId ||
        entry.asset.id ||
        entry.asset.displayUrl ||
        `${mem.id}-${entry.asset.fileName}`;
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      hasMediaForMemory = true;

      if (entry.mediaKind === 'video') videoCount += 1;
      else photoCount += 1;

      if (entry.asset.displayStoragePath || entry.asset.originalStoragePath) {
        storageMediaCount += 1;
      }
    }

    if (
      hasMediaForMemory &&
      typeof mem.chapterNumber === 'number' &&
      mem.chapterNumber >= 1 &&
      mem.chapterNumber <= 23
    ) {
      populatedChapters.add(mem.chapterNumber);
    }
  }

  return {
    memoryCount: memories.length,
    photoCount,
    videoCount,
    totalMediaCount: photoCount + videoCount,
    populatedChapterCount: populatedChapters.size,
    storageMediaCount,
  };
}

export interface PublicMemoryDisplayMeta {
  title: string;
  location: string;
  feeling: string;
  note: string;
  caption: string;
  matchingNotes: ViewerMemoryNote[];
}

export function getPublicMemoryDisplayMeta(
  memory: MemoryRecord,
  language: Language,
  asset?: MediaAsset,
  viewerNotes: ViewerMemoryNote[] = []
): PublicMemoryDisplayMeta {
  const matchingNotes = findMatchingViewerNotesForAsset(viewerNotes, memory, asset);

  const rawCaption = sanitizePublicMediaText(asset?.caption);
  const safeCaption = isSuppressedAutoLabel(rawCaption) ? '' : rawCaption;

  const localizedTitle =
    language === 'ne' && memory.titleNe ? memory.titleNe : memory.title;
  const cleanTitle = sanitizePublicMediaText(localizedTitle);
  const hasCustomTitle = Boolean(cleanTitle) && !isSuppressedAutoLabel(cleanTitle);

  const neutralFallback = memory.eventDate
    ? language === 'ne'
      ? `सम्झना · ${memory.eventDate}`
      : `Memory · ${memory.eventDate}`
    : language === 'ne'
    ? 'साझा सम्झना'
    : 'Shared Memory';

  const resolvedTitle = hasCustomTitle
    ? cleanTitle
    : safeCaption || neutralFallback;

  const cleanMemoryLocation = sanitizePublicMediaText(memory.location);
  const customLocation =
    cleanMemoryLocation && !isSuppressedAutoLabel(cleanMemoryLocation)
      ? cleanMemoryLocation
      : '';
  const noteLocation = matchingNotes.find((n) => Boolean(n.location?.trim()))?.location?.trim() || '';
  const resolvedLocation = customLocation || noteLocation;

  const customFeeling = getMemoryFeeling(memory);
  const noteFeeling = matchingNotes.find((n) => Boolean(n.feeling?.trim()))?.feeling?.trim() || '';
  const resolvedFeeling = customFeeling || noteFeeling;

  const noteText = matchingNotes.find((n) => Boolean(n.note?.trim()))?.note?.trim() || '';

  return {
    title: resolvedTitle,
    location: resolvedLocation,
    feeling: resolvedFeeling,
    note: noteText,
    caption: safeCaption,
    matchingNotes,
  };
}

/**
 * Extracts a Google Drive File ID from a MediaAsset (deterministic `drv_` id,
 * Drive URL in displayUrl/originalUrl, or single-asset `drive:` tag).
 */
export function extractDriveFileId(
  asset: MediaAsset,
  memory?: MemoryRecord
): string | null {
  if (asset.driveFileId && /^[a-zA-Z0-9_-]{10,}$/.test(asset.driveFileId.trim())) {
    return asset.driveFileId.trim();
  }

  if (asset.id && asset.id.startsWith('drv_')) {
    const candidate = asset.id.slice(4).trim();
    if (/^[a-zA-Z0-9_-]{10,}$/.test(candidate)) {
      return candidate;
    }
  }

  const urlsToInspect = [asset.displayUrl, asset.originalUrl].filter(
    (u): u is string => typeof u === 'string' && u.length > 0
  );
  for (const raw of urlsToInspect) {
    const filePathMatch = raw.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (filePathMatch?.[1]) return filePathMatch[1];

    const lh3Match = raw.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);
    if (lh3Match?.[1]) return lh3Match[1];

    const queryIdMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (queryIdMatch?.[1]) return queryIdMatch[1];
  }

  if (memory) {
    const totalAssets = memory.photos.length + memory.videos.length;
    if (totalAssets === 1) {
      const driveTag = memory.tags.find((t) => t.startsWith('drive:'));
      if (driveTag) {
        const taggedId = driveTag.slice(6).trim();
        if (/^[a-zA-Z0-9_-]{10,}$/.test(taggedId)) {
          return taggedId;
        }
      }
    }
  }

  return null;
}

/**
 * Accurately detects video assets (.MOV, .mp4, .m4v, .webm, video/* MIME, or type === 'video').
 */
export function isVideoMediaAsset(asset: MediaAsset): boolean {
  if (asset.type === 'video') return true;
  const mimeType = (asset as MediaAsset & { mimeType?: string }).mimeType ?? '';
  if (/^video\//i.test(mimeType)) return true;
  if (VIDEO_EXT_REGEX.test(asset.fileName || '')) return true;
  if (VIDEO_EXT_REGEX.test(asset.displayUrl || '')) return true;
  if (VIDEO_EXT_REGEX.test(asset.originalUrl || '')) return true;
  return false;
}

/**
 * Never leak raw Google Drive URLs into visible public captions/titles.
 */
export function sanitizePublicMediaText(text?: string): string {
  if (!text) return '';
  return text.replace(DRIVE_RAW_URL_REGEX, '').replace(/\s{2,}/g, ' ').trim();
}

function isDriveWebPageUrl(url: string): boolean {
  return (
    /https?:\/\/(?:drive|docs)\.google\.com\/(?:file|open|uc|folderview)/i.test(url) ||
    /\/drive\/folders\//i.test(url)
  );
}

export function getPhotoCandidateUrls(
  asset: MediaAsset,
  driveFileId: string | null
): string[] {
  const candidates: string[] = [];

  if (driveFileId) {
    candidates.push(`https://lh3.googleusercontent.com/d/${driveFileId}`);
    candidates.push(`https://drive.google.com/thumbnail?id=${driveFileId}&sz=w1200`);
  }

  if (asset.displayUrl && !isDriveWebPageUrl(asset.displayUrl)) {
    candidates.push(asset.displayUrl);
  }
  if (asset.originalUrl && !isDriveWebPageUrl(asset.originalUrl)) {
    candidates.push(asset.originalUrl);
  }

  return Array.from(new Set(candidates.filter(Boolean)));
}

export function getVideoPosterCandidateUrls(
  driveFileId: string | null
): string[] {
  if (!driveFileId) return [];
  return [
    `https://drive.google.com/thumbnail?id=${driveFileId}&sz=w1200`,
    `https://lh3.googleusercontent.com/d/${driveFileId}`,
  ];
}

export function getVideoPlayerSource(
  asset: MediaAsset,
  driveFileId: string | null
): { kind: 'iframe'; src: string } | { kind: 'video'; src: string } | null {
  if (driveFileId) {
    return {
      kind: 'iframe',
      src: `https://drive.google.com/file/d/${driveFileId}/preview`,
    };
  }
  const direct = [asset.displayUrl, asset.originalUrl].find(
    (u) => Boolean(u) && !isDriveWebPageUrl(u)
  );
  if (direct) {
    return { kind: 'video', src: direct };
  }
  return null;
}

export function normalizeMemoryAssets(memory: MemoryRecord): {
  photos: GalleryMediaEntry[];
  videos: GalleryMediaEntry[];
  all: GalleryMediaEntry[];
} {
  const photos: GalleryMediaEntry[] = [];
  const videos: GalleryMediaEntry[] = [];
  const seenKeys = new Set<string>();

  const ingest = (asset: MediaAsset) => {
    const fileId = extractDriveFileId(asset, memory);
    const dedupKey = fileId || asset.id || asset.displayUrl || asset.fileName;
    if (!dedupKey || seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    const mediaKind = isVideoMediaAsset(asset) ? 'video' : 'photo';
    const entry: GalleryMediaEntry = {
      asset,
      memory,
      mediaKind,
      driveFileId: fileId,
    };

    if (mediaKind === 'video') {
      videos.push(entry);
    } else {
      photos.push(entry);
    }
  };

  memory.photos.forEach(ingest);
  memory.videos.forEach(ingest);

  return {
    photos,
    videos,
    all: [...photos, ...videos],
  };
}

interface DirectPhotoImageProps {
  asset: MediaAsset;
  memory?: MemoryRecord;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
  compact?: boolean;
}

export function DirectPhotoImage({
  asset,
  memory,
  alt,
  className = 'h-full w-full object-cover',
  fallbackClassName = 'flex h-full w-full flex-col items-center justify-center bg-[#140C0E] p-3 text-center',
  loading = 'lazy',
  compact = false,
}: DirectPhotoImageProps) {
  const fileId = useMemo(() => extractDriveFileId(asset, memory), [asset, memory]);
  const candidateUrls = useMemo(
    () => getPhotoCandidateUrls(asset, fileId),
    [asset, fileId]
  );
  const [urlIndex, setUrlIndex] = useState(0);

  useEffect(() => {
    setUrlIndex(0);
  }, [asset.id, asset.displayUrl]);

  const activeUrl = candidateUrls[urlIndex];
  const safeAlt = isSuppressedAutoLabel(alt) ? 'Shared memory photograph' : sanitizePublicMediaText(alt);

  if (!activeUrl) {
    return (
      <div className={fallbackClassName}>
        <Camera
          className={compact ? 'h-4 w-4 text-[#D9B668]/60' : 'h-6 w-6 text-[#D9B668]/65'}
          aria-hidden="true"
        />
        {!compact && (
          <span className="mt-2 line-clamp-2 max-w-[14rem] text-[11px] text-[#A8998C]">
            {safeAlt || 'Photograph'}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeUrl}
      alt={safeAlt || 'Shared memory photograph'}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        setUrlIndex((idx) => idx + 1);
      }}
      className={className}
    />
  );
}

interface DirectVideoPosterProps {
  asset: MediaAsset;
  memory?: MemoryRecord;
  title: string;
  language: Language;
  className?: string;
  compact?: boolean;
}

export function DirectVideoPoster({
  asset,
  memory,
  title,
  language,
  className = 'relative h-full w-full overflow-hidden bg-[#0E090B]',
  compact = false,
}: DirectVideoPosterProps) {
  const fileId = useMemo(() => extractDriveFileId(asset, memory), [asset, memory]);
  const posterUrls = useMemo(() => getVideoPosterCandidateUrls(fileId), [fileId]);
  const [posterIdx, setPosterIdx] = useState(0);

  useEffect(() => {
    setPosterIdx(0);
  }, [asset.id, fileId]);

  const activePoster = posterUrls[posterIdx];
  const extMatch = asset.fileName?.match(/\.([a-z0-9]{2,4})$/i);
  const extLabel = extMatch?.[1]?.toUpperCase() || 'VIDEO';
  const safeAlt = isSuppressedAutoLabel(title) ? 'Video preview' : sanitizePublicMediaText(title);

  return (
    <div className={className}>
      {activePoster ? (
        <img
          src={activePoster}
          alt={safeAlt || 'Video preview'}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setPosterIdx((i) => i + 1)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#230911] via-[#120A0C] to-[#0B090A]">
          <Film
            className={compact ? 'h-4 w-4 text-[#D9B668]/45' : 'h-7 w-7 text-[#D9B668]/40'}
            aria-hidden="true"
          />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B090A]/80 via-[#0B090A]/20 to-transparent"
      />

      {/* Play Icon Overlay */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span
          className={`inline-flex items-center justify-center rounded-full border border-[#D9B668]/80 bg-[#0B090A]/80 text-[#E6CB8E] shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:border-[#D9B668] group-hover:bg-[#521322]/90 ${
            compact ? 'h-7 w-7' : 'h-14 w-14'
          }`}
        >
          <Play
            className={compact ? 'ml-0.5 h-3 w-3 fill-current' : 'ml-0.5 h-5 w-5 fill-current'}
            aria-hidden="true"
          />
        </span>
      </div>

      {!compact && (
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[11px] text-[#E6CB8E]">
          <span className="inline-flex items-center gap-1.5 font-medium tracking-wider uppercase">
            <Film className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
            <span>{language === 'ne' ? 'भिडियो प्ले गर्नुहोस्' : 'Play Video'}</span>
          </span>
          <span className="tabular-nums text-[10px] tracking-widest text-[#DFD5C3]/80 uppercase">
            {extLabel}
          </span>
        </div>
      )}
    </div>
  );
}

interface DirectMediaLightboxProps {
  items: GalleryMediaEntry[];
  activeIndex: number | null;
  language: Language;
  onChangeIndex: (nextIndex: number | null) => void;
}

const LIGHTBOX_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const QUICK_FEELING_OPTIONS = [
  'Warm & Happy',
  'Grateful',
  'Missing You',
  'Peaceful',
  'Bittersweet',
  'Unforgettable',
];

export function DirectMediaLightbox({
  items,
  activeIndex,
  language,
  onChangeIndex,
}: DirectMediaLightboxProps) {
  const prefersReducedMotion = useReducedMotion();
  const touchStartX = useRef<number | null>(null);
  const { publicNotes } = useViewerMemoryNotes();

  const [noteDrawerOpen, setNoteDrawerOpen] = useState(false);
  const [placeInput, setPlaceInput] = useState('');
  const [feelingInput, setFeelingInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [authorLabel, setAuthorLabel] = useState<'Sanju' | 'Sushil' | 'Visitor'>('Sanju');
  const [showLiveOnCard, setShowLiveOnCard] = useState(true);
  const [submittingNote, setSubmittingNote] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const activeItem =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  useEffect(() => {
    setSubmitSuccess(null);
    setSubmitError(null);
    setPlaceInput('');
    setFeelingInput('');
    setNoteInput('');
  }, [activeItem?.memory.id, activeItem?.asset.id]);

  useEffect(() => {
    if (activeIndex === null) {
      setNoteDrawerOpen(false);
    }
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null || items.length === 0) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onChangeIndex(null);
        return;
      }
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length, onChangeIndex]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (
      noteDrawerOpen ||
      touchStartX.current === null ||
      activeIndex === null ||
      items.length <= 1
    ) {
      return;
    }
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 42) return;
    if (deltaX < 0) {
      onChangeIndex((activeIndex + 1) % items.length);
    } else {
      onChangeIndex((activeIndex - 1 + items.length) % items.length);
    }
  };

  const videoSource = activeItem
    ? getVideoPlayerSource(activeItem.asset, activeItem.driveFileId)
    : null;

  const displayMeta = useMemo(() => {
    if (!activeItem) return null;
    return getPublicMemoryDisplayMeta(
      activeItem.memory,
      language,
      activeItem.asset,
      publicNotes
    );
  }, [activeItem, language, publicNotes]);

  const handleSubmitViewerNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeItem || submittingNote) return;

    const cleanLocation = placeInput.trim();
    const cleanFeeling = feelingInput.trim();
    const cleanNote = noteInput.trim();

    if (!cleanLocation && !cleanFeeling && !cleanNote) {
      setSubmitError(
        language === 'ne'
          ? 'कृपया स्थान, अनुभूति वा छोटो नोट मध्ये कम्तीमा एक लेख्नुहोस्।'
          : 'Please enter a place, feeling, or short note before submitting.'
      );
      return;
    }

    setSubmittingNote(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const assetKey = getCanonicalAssetKey(activeItem.asset, activeItem.memory);
      await submitViewerNoteAndSync({
        memoryId: activeItem.memory.id,
        assetKey,
        driveFileId: activeItem.driveFileId || undefined,
        authorName: authorLabel,
        location: cleanLocation,
        feeling: cleanFeeling,
        note: cleanNote,
        showLocally: showLiveOnCard,
      });

      setPlaceInput('');
      setFeelingInput('');
      setNoteInput('');
      setSubmitSuccess(
        showLiveOnCard
          ? language === 'ne'
            ? 'Firestore मा सुरक्षित भयो र तपाईंको कार्डमा तुरुन्तै देखाइयो।'
            : 'Saved to Cloud Firestore and shown live on this memory.'
          : language === 'ne'
          ? 'Firestore मा सुरक्षित भयो — स्वीकृतिको लागि /admin मा पठाइयो।'
          : 'Saved to Cloud Firestore and queued for one-click approval in /admin.'
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : language === 'ne'
          ? 'नोट सुरक्षित गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।'
          : 'Unable to save note to Cloud Firestore right now.'
      );
    } finally {
      setSubmittingNote(false);
    }
  };

  return (
    <AnimatePresence>
      {activeItem && activeIndex !== null && displayMeta && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={displayMeta.title || 'Media viewer'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#070506]/96 p-4 backdrop-blur-xl sm:p-6"
        >
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 text-xs text-[#DFD5C3]">
              <span className="tabular-nums text-[#D9B668]">
                {activeIndex + 1} / {items.length}
              </span>
              {displayMeta.title && (
                <>
                  <span className="mx-2 text-[#D9B668]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-display truncate text-sm text-[#F6F1E7] sm:text-base">
                    {displayMeta.title}
                  </span>
                </>
              )}
              {displayMeta.feeling && (
                <>
                  <span className="mx-2 text-[#D9B668]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#E6CB8E]">
                    <Heart className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                    <span>{displayMeta.feeling}</span>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNoteDrawerOpen((open) => !open)}
                className={`inline-flex min-h-[40px] items-center gap-2 border px-3.5 text-xs font-medium transition-colors ${
                  noteDrawerOpen
                    ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                    : 'border-[#D9B668]/45 bg-[#240911]/85 text-[#E6CB8E] hover:border-[#D9B668] hover:text-[#F6F1E7]'
                }`}
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'यो ठाउँ र नोट थप्नुहोस्'
                    : 'Remember This Place & Note'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangeIndex(null)}
                aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close viewer'}
                className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border border-[#D9B668]/35 bg-[#0B090A]/80 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Center Media Viewport */}
          <div className="relative my-2 flex flex-1 items-center justify-center overflow-hidden py-2">
            {items.length > 1 && (
              <button
                type="button"
                aria-label={language === 'ne' ? 'अघिल्लो मिडिया' : 'Previous media'}
                onClick={() =>
                  onChangeIndex((activeIndex - 1 + items.length) % items.length)
                }
                className="absolute left-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/85 text-[#F6F1E7] backdrop-blur-md transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeItem.memory.id}-${activeItem.asset.id}`}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }
                }
                transition={{ duration: 0.25, ease: LIGHTBOX_EASE }}
                className={`flex w-full items-center justify-center px-12 sm:px-16 ${
                  noteDrawerOpen ? 'max-h-[48vh]' : 'max-h-[70vh]'
                }`}
              >
                {activeItem.mediaKind === 'photo' ? (
                  <DirectPhotoImage
                    asset={activeItem.asset}
                    memory={activeItem.memory}
                    alt={displayMeta.caption || displayMeta.title || 'Memory photograph'}
                    loading="eager"
                    className={`max-w-full object-contain shadow-[0_24px_70px_rgba(0,0,0,0.85)] ${
                      noteDrawerOpen ? 'max-h-[46vh]' : 'max-h-[68vh]'
                    }`}
                    fallbackClassName="flex aspect-[4/3] w-full max-w-xl flex-col items-center justify-center border border-[#D9B668]/25 bg-[#140C0E] p-8 text-center"
                  />
                ) : videoSource?.kind === 'iframe' ? (
                  <div className="aspect-video w-full max-w-4xl overflow-hidden border border-[#D9B668]/30 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
                    <iframe
                      src={videoSource.src}
                      title={displayMeta.title || activeItem.asset.fileName || 'Video player'}
                      allow="autoplay; fullscreen; encrypted-media"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                ) : videoSource?.kind === 'video' ? (
                  <video
                    src={videoSource.src}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[66vh] max-w-full bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
                  />
                ) : (
                  <div className="flex aspect-video w-full max-w-xl flex-col items-center justify-center border border-[#D9B668]/25 bg-[#140C0E] p-8 text-center">
                    <Film className="h-8 w-8 text-[#D9B668]/60" aria-hidden="true" />
                    <p className="mt-3 text-sm text-[#DFD5C3]">
                      {language === 'ne'
                        ? 'यो भिडियो प्लेयरको लागि अझै तयार हुँदैछ।'
                        : 'Video preview is preparing for playback.'}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {items.length > 1 && (
              <button
                type="button"
                aria-label={language === 'ne' ? 'अर्को मिडिया' : 'Next media'}
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                className="absolute right-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/85 text-[#F6F1E7] backdrop-blur-md transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Footer Metadata + Saved Viewer Notes + Compact "Remember This Place & Note" Form */}
          <div className="mx-auto w-full max-w-3xl space-y-3">
            <div className="text-center">
              <p className="tabular-nums flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#A8998C]">
                <span>{activeItem.memory.eventDate}</span>
                {displayMeta.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#DFD5C3]">
                      <MapPin className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                      {displayMeta.location}
                    </span>
                  </>
                )}
                {displayMeta.feeling && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E6CB8E]">{displayMeta.feeling}</span>
                  </>
                )}
                {activeItem.memory.chapterNumber && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {language === 'ne'
                        ? `अध्याय ${String(activeItem.memory.chapterNumber).padStart(2, '0')}`
                        : `Chapter ${String(activeItem.memory.chapterNumber).padStart(2, '0')}`}
                    </span>
                  </>
                )}
              </p>

              {displayMeta.caption && displayMeta.caption !== displayMeta.title && (
                <p className="font-display mt-1 text-sm italic text-[#DFD5C3]">
                  {displayMeta.caption}
                </p>
              )}

              {displayMeta.matchingNotes.length > 0 && (
                <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                  {displayMeta.matchingNotes.slice(0, 3).map((vn) => (
                    <div
                      key={vn.id}
                      className="max-w-md border border-[#D9B668]/30 bg-[#140C0E]/90 px-3 py-1.5 text-left text-xs text-[#DFD5C3]"
                    >
                      <p className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#D9B668]">
                        {vn.authorName && <span className="font-semibold">{vn.authorName}</span>}
                        {vn.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                            {vn.location}
                          </span>
                        )}
                        {vn.feeling && <span>· {vn.feeling}</span>}
                        {vn.status === 'pending' && (
                          <span className="text-amber-300/85">
                            · {language === 'ne' ? 'समीक्षा प्रतीक्षा' : 'Pending approval'}
                          </span>
                        )}
                      </p>
                      {vn.note && <p className="mt-0.5 text-xs text-[#F6F1E7]">{vn.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {noteDrawerOpen && (
              <form
                onSubmit={handleSubmitViewerNote}
                className="border border-[#D9B668]/35 bg-[#120A0D]/95 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9B668]/15 pb-2.5">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.18em] text-[#D9B668] uppercase">
                      {language === 'ne'
                        ? 'यो ठाउँ र सम्झना नोट लेख्नुहोस्'
                        : 'Remember This Place & Note'}
                    </p>
                    <p className="text-[11px] text-[#A8998C]">
                      {language === 'ne'
                        ? 'यो तस्बिर वा भिडियो कहाँ खिचिएको थियो र कस्तो अनुभव भयो सिधै सुरक्षित गर्नुहोस्।'
                        : 'Record where this moment happened and how it felt directly into the archive.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-[11px]">
                    {(['Sanju', 'Sushil', 'Visitor'] as const).map((roleName) => (
                      <button
                        key={roleName}
                        type="button"
                        onClick={() => setAuthorLabel(roleName)}
                        className={`min-h-[28px] border px-2.5 transition-colors ${
                          authorLabel === roleName
                            ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                            : 'border-[#D9B668]/25 text-[#DFD5C3] hover:border-[#D9B668]/60'
                        }`}
                      >
                        {roleName === 'Visitor' && language === 'ne' ? 'आगन्तुक' : roleName}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] text-[#DFD5C3]">
                      {language === 'ne' ? 'स्थान / ठाउँ' : 'Place / Location'}
                    </label>
                    <input
                      type="text"
                      value={placeInput}
                      onChange={(e) => setPlaceInput(e.target.value)}
                      maxLength={140}
                      placeholder={
                        language === 'ne'
                          ? 'उदा. ठिमी, सूर्यविनायक, नगरकोट...'
                          : 'e.g., Thimi, Suryabinayak, Nagarkot...'
                      }
                      className="mt-1 min-h-[38px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#DFD5C3]">
                      {language === 'ne' ? 'अनुभूति / मुड' : 'Feeling / Mood'}
                    </label>
                    <input
                      type="text"
                      value={feelingInput}
                      onChange={(e) => setFeelingInput(e.target.value)}
                      maxLength={80}
                      placeholder={
                        language === 'ne'
                          ? 'उदा. न्यानो, खुसी, भावुक...'
                          : 'e.g., Warm & Happy, Grateful...'
                      }
                      className="mt-1 min-h-[38px] w-full border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_FEELING_OPTIONS.map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setFeelingInput(mood)}
                      className={`border px-2 py-0.5 text-[10px] transition-colors ${
                        feelingInput === mood
                          ? 'border-[#D9B668] bg-[#D9B668]/20 text-[#E6CB8E]'
                          : 'border-[#D9B668]/20 bg-[#0B090A] text-[#A8998C] hover:border-[#D9B668]/50 hover:text-[#DFD5C3]'
                      }`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5">
                  <label className="block text-[11px] text-[#DFD5C3]">
                    {language === 'ne' ? 'छोटो सम्झना नोट' : 'Short Note'}
                  </label>
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    maxLength={800}
                    placeholder={
                      language === 'ne'
                        ? 'त्यो पलमा के भइरहेको थियो वा मनमा कस्तो लाग्यो लेख्नुहोस्...'
                        : 'What made this moment special or what were you feeling?'
                    }
                    className="mt-1 w-full border border-[#D9B668]/25 bg-[#0B090A] p-2.5 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                  />
                </div>

                {submitError && (
                  <p className="mt-2 text-xs text-red-300">{submitError}</p>
                )}

                {submitSuccess && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#E6CB8E]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#D9B668]" />
                    <span>{submitSuccess}</span>
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-[#DFD5C3]">
                    <input
                      type="checkbox"
                      checked={showLiveOnCard}
                      onChange={(e) => setShowLiveOnCard(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#D9B668]"
                    />
                    <span>
                      {language === 'ne'
                        ? 'कार्ड र लाइटबक्समा तुरुन्तै देखाउनुहोस्'
                        : 'Show live on card & lightbox right away'}
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submittingNote}
                    className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#D9B668] px-4 text-xs font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-55"
                  >
                    {submittingNote ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {submittingNote
                        ? language === 'ne'
                          ? 'पठाउँदै...'
                          : 'Submitting...'
                        : language === 'ne'
                        ? 'नोट पठाउनुहोस्'
                        : 'Submit Note'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function HoverExpandHint() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center bg-[#0B090A]/75 text-[#E6CB8E] opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100"
    >
      <Maximize2 className="h-3.5 w-3.5" />
    </span>
  );
}
