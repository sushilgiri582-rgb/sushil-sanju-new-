import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, Film, Maximize2, Play, X } from 'lucide-react';
import { TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Language, MediaAsset, MemoryRecord } from '../types/story';

const VIDEO_EXT_REGEX = /\.(mov|mp4|m4v|webm|mkv|avi|3gp)(?:$|[?#])/i;
const DRIVE_RAW_URL_REGEX = /https?:\/\/(?:drive|docs)\.google\.com\/[^\s]+/gi;

export interface GalleryMediaEntry {
  asset: MediaAsset;
  memory: MemoryRecord;
  mediaKind: 'photo' | 'video';
  driveFileId: string | null;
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

  if (!activeUrl) {
    return (
      <div className={fallbackClassName}>
        <Camera
          className={compact ? 'h-4 w-4 text-[#D9B668]/60' : 'h-6 w-6 text-[#D9B668]/65'}
          aria-hidden="true"
        />
        {!compact && (
          <span className="mt-2 line-clamp-2 max-w-[14rem] text-[11px] text-[#A8998C]">
            {sanitizePublicMediaText(alt) || 'Photograph'}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeUrl}
      alt={sanitizePublicMediaText(alt) || 'Shared memory photograph'}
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

  return (
    <div className={className}>
      {activePoster ? (
        <img
          src={activePoster}
          alt={sanitizePublicMediaText(title) || 'Video preview'}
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

export function DirectMediaLightbox({
  items,
  activeIndex,
  language,
  onChangeIndex,
}: DirectMediaLightboxProps) {
  const prefersReducedMotion = useReducedMotion();
  const touchStartX = useRef<number | null>(null);

  const activeItem =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null || items.length === 0) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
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
    if (touchStartX.current === null || activeIndex === null || items.length <= 1) {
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

  const captionText = activeItem
    ? sanitizePublicMediaText(activeItem.asset.caption)
    : '';
  const titleText = activeItem
    ? sanitizePublicMediaText(
        language === 'ne' && activeItem.memory.titleNe
          ? activeItem.memory.titleNe
          : activeItem.memory.title
      )
    : '';

  return (
    <AnimatePresence>
      {activeItem && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={titleText || 'Media viewer'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070506]/96 p-4 backdrop-blur-xl sm:p-8"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 text-xs text-[#DFD5C3]">
              <span className="tabular-nums text-[#D9B668]">
                {activeIndex + 1} / {items.length}
              </span>
              {titleText && (
                <>
                  <span className="mx-2 text-[#D9B668]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-display truncate text-sm text-[#F6F1E7]">
                    {titleText}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onChangeIndex(null)}
              aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close viewer'}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[#D9B668]/35 bg-[#0B090A]/80 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Center Media Viewport */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden py-4">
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
                className="flex h-full max-h-[76vh] w-full items-center justify-center px-12 sm:px-16"
              >
                {activeItem.mediaKind === 'photo' ? (
                  <DirectPhotoImage
                    asset={activeItem.asset}
                    memory={activeItem.memory}
                    alt={captionText || titleText || 'Memory photograph'}
                    loading="eager"
                    className="max-h-[74vh] max-w-full object-contain shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
                    fallbackClassName="flex aspect-[4/3] w-full max-w-xl flex-col items-center justify-center border border-[#D9B668]/25 bg-[#140C0E] p-8 text-center"
                  />
                ) : videoSource?.kind === 'iframe' ? (
                  <div className="aspect-video w-full max-w-4xl overflow-hidden border border-[#D9B668]/30 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
                    <iframe
                      src={videoSource.src}
                      title={titleText || activeItem.asset.fileName || 'Video player'}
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
                    className="max-h-[74vh] max-w-full bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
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

          {/* Footer Caption */}
          <div className="mx-auto max-w-2xl text-center">
            <p className="tabular-nums text-xs text-[#A8998C]">
              {activeItem.memory.eventDate}
              {activeItem.memory.location ? ` · ${activeItem.memory.location}` : ''}
              {activeItem.memory.chapterNumber
                ? ` · ${
                    language === 'ne'
                      ? `अध्याय ${String(activeItem.memory.chapterNumber).padStart(2, '0')}`
                      : `Chapter ${String(activeItem.memory.chapterNumber).padStart(2, '0')}`
                  }`
                : ''}
            </p>
            {captionText && (
              <p className="font-display mt-1 text-base italic text-[#F6F1E7]">
                {captionText}
              </p>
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
