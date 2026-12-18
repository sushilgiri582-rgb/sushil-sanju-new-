import { BOOK_CHAPTERS } from '../data/chapters';
import { DRIVE_MEDIA_FILE_IDS } from '../data/driveMediaReferences';
import { STORY_INVENTORY } from '../data/storyInventory';
import { MemoryCategory, MemoryRecord } from '../types/story';

export const DEFAULT_DRIVE_FOLDER_ID = '11om9XURKYFqTq7k_9MBgo5wNbyFWIkaL';
export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/11om9XURKYFqTq7k_9MBgo5wNbyFWIkaL?usp=sharing';

export const SHARED_DRIVE_FOLDER_PRESETS = [
  {
    id: '11om9XURKYFqTq7k_9MBgo5wNbyFWIkaL',
    label: 'Primary Story Folder (11om9X...IkaL)',
    url: 'https://drive.google.com/drive/folders/11om9XURKYFqTq7k_9MBgo5wNbyFWIkaL?usp=sharing',
  },
  {
    id: '1SUU_-Jrq6Bhy2KFAB1m2aW2BnaAelRnh',
    label: 'Archive Folder (1SUU_-J...Rnh)',
    url: 'https://drive.google.com/drive/folders/1SUU_-Jrq6Bhy2KFAB1m2aW2BnaAelRnh?usp=sharing',
  },
] as const;

export const MAX_IMAGE_IMPORT_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_IMPORT_BYTES = 250 * 1024 * 1024;
export const MAX_PHOTOS_PER_MEMORY = 12;
export const MAX_VIDEOS_PER_MEMORY = 10;
export const MAX_FILES_PER_DRIVE_BATCH = 12;

export class DriveAuthExpiredError extends Error {
  constructor(
    message = 'Google Drive session expired or lacks permission. Please sign in to Google Drive to continue.'
  ) {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  kind: 'photo' | 'video' | 'folder' | 'other';
  sizeBytes: number;
  createdTime?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  width?: number;
  height?: number;
  captureTimeRaw?: string;
  durationMillis?: number;
  folderId?: string;
  folderName?: string;
  folderPath?: string;
}

export interface DriveMatchSuggestion {
  suggestedDate: string; // Empty string if capture date cannot be verified
  suggestedTime?: string;
  suggestedChapter: number | null;
  suggestedTitle: string;
  suggestedLocation: string;
  suggestedCategory: MemoryCategory;
  matchReason: string;
  needsReview: boolean;
  isInManuscript: boolean;
  alreadyImported: boolean;
}

export interface MatchedDriveMediaItem {
  file: DriveFileItem;
  match: DriveMatchSuggestion;
  selected: boolean;
  overrideChapter: number | '';
  overrideDate: string;
  overrideTitle: string;
  overrideCategory: MemoryCategory;
}

export interface DriveFolderScanResult {
  folderId: string;
  folderName: string;
  photos: DriveFileItem[];
  videos: DriveFileItem[];
  subfolders: DriveFileItem[];
  skippedCount: number;
  duplicateCount: number;
}

export interface DriveTreeScanResult {
  rootFolderId: string;
  rootFolderName: string;
  foldersScanned: number;
  folderPaths: string[];
  photos: DriveFileItem[];
  videos: DriveFileItem[];
  skippedNonMediaCount: number;
  duplicateCount: number;
}

export interface ChronologicalImportBatch {
  batchKey: string;
  title: string;
  eventDate: string;
  eventTime?: string;
  location: string;
  category: MemoryCategory;
  chapterNumber?: number;
  items: MatchedDriveMediaItem[];
}

const MANUSCRIPT_ID_SET = new Set(DRIVE_MEDIA_FILE_IDS);

export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const folderPathMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderPathMatch?.[1]) return folderPathMatch[1];

  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryIdMatch?.[1]) return queryIdMatch[1];

  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2020 || year > 2028 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function extractDateFromText(text: string): string {
  const regex =
    /(?:^|[^0-9])(202[0-8])[-_./ ]?(0[1-9]|1[0-2])[-_./ ]?(0[1-9]|[12]\d|3[01])(?:$|[^0-9])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  return '';
}

function parseVerifiedCaptureDate(file: DriveFileItem): {
  dateStr: string;
  timeStr?: string;
  source: 'exif' | 'filename' | 'folder' | 'uncertain';
} {
  // 1. Verified EXIF capture timestamp from imageMediaMetadata (e.g., "2025:04:12 14:22:05")
  if (file.captureTimeRaw) {
    const m = file.captureTimeRaw.match(
      /^(\d{4})[:-](\d{2})[:-](\d{2})(?:\s+(\d{2}:\d{2}))?/
    );
    if (m) {
      const year = Number(m[1]);
      const month = Number(m[2]);
      const day = Number(m[3]);
      if (isValidCalendarDate(year, month, day)) {
        return {
          dateStr: `${m[1]}-${m[2]}-${m[3]}`,
          timeStr: m[4] || undefined,
          source: 'exif',
        };
      }
    }
  }

  // 2. Capture date encoded in camera / WhatsApp / screenshot filename (IMG_20250308_..., VID-20250412-WA..., etc.)
  const fileDate = extractDateFromText(file.name);
  if (fileDate) {
    const timeMatch = file.name.match(
      /(?:^|[_-])([01]\d|2[0-3])([0-5]\d)(?:[0-5]\d)(?:$|[_.-])/
    );
    return {
      dateStr: fileDate,
      timeStr: timeMatch ? `${timeMatch[1]}:${timeMatch[2]}` : undefined,
      source: 'filename',
    };
  }

  // 3. Explicit calendar date encoded in subfolder hierarchy (e.g., "2025-03-08 Thimi")
  if (file.folderPath || file.folderName) {
    const folderDate = extractDateFromText(file.folderPath || file.folderName || '');
    if (folderDate) {
      return {
        dateStr: folderDate,
        source: 'folder',
      };
    }
  }

  // Strict honesty rule: NEVER fabricate or guess an event date from Drive upload createdTime
  return { dateStr: '', source: 'uncertain' };
}

function stripExtension(name: string): string {
  return name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

export function isDriveFileAlreadyImported(
  file: DriveFileItem,
  existingMemories: MemoryRecord[]
): boolean {
  const driveTag = `drive:${file.id}`;
  const deterministicId = `drv_${file.id}`;
  return existingMemories.some(
    (mem) =>
      mem.tags.includes(driveTag) ||
      mem.photos.some(
        (p) =>
          p.driveFileId === file.id ||
          p.id === deterministicId ||
          p.id.includes(file.id) ||
          p.displayUrl?.includes(file.id)
      ) ||
      mem.videos.some(
        (v) =>
          v.driveFileId === file.id ||
          v.id === deterministicId ||
          v.id.includes(file.id) ||
          v.displayUrl?.includes(file.id)
      )
  );
}

export function matchDriveItemToStory(
  file: DriveFileItem,
  existingMemories: MemoryRecord[],
  parentFolderLabel = ''
): DriveMatchSuggestion {
  const isInManuscript = MANUSCRIPT_ID_SET.has(file.id);
  const alreadyImported = isDriveFileAlreadyImported(file, existingMemories);

  const { dateStr, timeStr, source } = parseVerifiedCaptureDate(file);
  const folderContext = file.folderPath || file.folderName || parentFolderLabel || '';
  const searchable = `${folderContext} ${file.name}`.toLowerCase();

  // Exact verified manuscript dates & key events first
  if (dateStr === '2025-02-27') {
    return {
      suggestedDate: dateStr,
      suggestedTime: timeStr,
      suggestedChapter: 1,
      suggestedTitle: 'Finding Sanju on Facebook',
      suggestedLocation: 'Facebook · Kathmandu',
      suggestedCategory: 'First Meeting',
      matchReason: `Verified capture date 2025-02-27 (${source})`,
      needsReview: false,
      isInManuscript,
      alreadyImported,
    };
  }
  if (dateStr === '2025-03-08' || /thimi|momo|everest/.test(searchable)) {
    return {
      suggestedDate: dateStr,
      suggestedTime: timeStr,
      suggestedChapter: 2,
      suggestedTitle: 'First Meeting in Thimi & Everest MOMO',
      suggestedLocation: 'Thimi (Everest MOMO)',
      suggestedCategory: 'First Meeting',
      matchReason: dateStr
        ? `Exact date ${dateStr} (${source}) · Ch. 2`
        : 'Matched Thimi / Everest MOMO folder or filename — confirm date in Needs Review',
      needsReview: !dateStr,
      isInManuscript,
      alreadyImported,
    };
  }
  if (dateStr === '2025-04-12' || /surya|binayak|hanuman/.test(searchable)) {
    return {
      suggestedDate: dateStr,
      suggestedTime: timeStr,
      suggestedChapter: 3,
      suggestedTitle: 'Suryabinayak Hanuman Ji Mandir Visit',
      suggestedLocation: 'Suryabinayak, Bhaktapur',
      suggestedCategory: 'Romantic Moments',
      matchReason: dateStr
        ? `Exact date ${dateStr} (${source}) · Ch. 3`
        : 'Matched Suryabinayak folder or filename — confirm date in Needs Review',
      needsReview: !dateStr,
      isInManuscript,
      alreadyImported,
    };
  }

  // Keyword rules against subfolder path & filenames
  const keywordRules: Array<{
    test: RegExp;
    chapter: number;
    title: string;
    location: string;
    category: MemoryCategory;
    reason: string;
  }> = [
    {
      test: /holi|koteshwor|rang|color/,
      chapter: 6,
      title: 'Holi Meet at Koteshwor',
      location: 'Koteshwor, Kathmandu',
      category: 'Festivals',
      reason: 'Matched Holi / Koteshwor (Ch. 6)',
    },
    {
      test: /village|gaun|purnima|fullmoon|tiger/,
      chapter: 7,
      title: 'Full Moon Night & Village Memories',
      location: "Sushil's Village",
      category: 'Travel and Adventures',
      reason: 'Matched Village Trip (Ch. 7)',
    },
    {
      test: /nagarkot|gundu|balaju|banepa|changu|pokhari|hetauda|birgunj|lily|ride|trip/,
      chapter: 8,
      title: 'Our Adventures Together',
      location: 'Nagarkot / Hetauda / Valley Rides',
      category: 'Travel and Adventures',
      reason: 'Matched Travel & Night Rides (Ch. 8)',
    },
    {
      test: /bday|birthday|monk|resort|cake/,
      chapter: 9,
      title: 'Birthday Surprise at Monk Temple Resort',
      location: 'Monk Temple Resort',
      category: 'Birthdays',
      reason: 'Matched Birthday Celebration (Ch. 9)',
    },
    {
      test: /gift|parcel|chalisa|bottle|thermos|letter/,
      chapter: 10,
      title: 'Gifts, Letters and Little Promises',
      location: 'Nepal & USA',
      category: 'Special Gifts',
      reason: 'Matched Keepsake / Letter (Ch. 10)',
    },
    {
      test: /visa|embassy|pashupati|aarti|cooperative/,
      chapter: 12,
      title: 'USA Visa Approval & Pashupatinath Aarti',
      location: 'US Embassy & Pashupatinath Temple',
      category: 'Romantic Moments',
      reason: 'Matched USA Visa & Pashupatinath (Ch. 12)',
    },
    {
      test: /airport|tribhuvan|flight|goodbye|dakshinkali|guhyeshwari/,
      chapter: 13,
      title: 'The Day We Said Goodbye',
      location: 'Tribhuvan International Airport',
      category: 'Airport and Long Distance',
      reason: 'Matched Airport Departure (Ch. 13)',
    },
    {
      test: /valentine|rose|propose|teddy|chocolate|hug|kiss|feb.?14/,
      chapter: 15,
      title: "Seven Days of Valentine's Love",
      location: 'Nepal — USA',
      category: "Valentine's Day",
      reason: "Matched Valentine's Week (Ch. 15)",
    },
    {
      test: /christmas|new.?year|2027|xmas/,
      chapter: 23,
      title: 'Merry Christmas & New Year 2027',
      location: 'Nepal — USA',
      category: 'New Year Memories',
      reason: 'Matched Christmas & New Year 2027 (Ch. 23)',
    },
  ];

  for (const rule of keywordRules) {
    if (rule.test.test(searchable)) {
      return {
        suggestedDate: dateStr,
        suggestedTime: timeStr,
        suggestedChapter: rule.chapter,
        suggestedTitle: rule.title,
        suggestedLocation: rule.location,
        suggestedCategory: rule.category,
        matchReason: dateStr
          ? `${rule.reason} · Verified ${source} date ${dateStr}`
          : `${rule.reason} · Date unverified — held in Needs Review`,
        needsReview: !dateStr,
        isInManuscript,
        alreadyImported,
      };
    }
  }

  // Verified EXIF/filename/folder capture date -> chronological chapter matching
  if (dateStr) {
    let suggestedChapter = 4;
    let suggestedCategory: MemoryCategory = 'Romantic Moments';
    let suggestedLocation = 'Nepal';

    if (dateStr >= '2025-02-01' && dateStr <= '2025-03-25') {
      suggestedChapter = 6;
      suggestedCategory = 'Festivals';
      suggestedLocation = 'Thimi / Koteshwor';
    } else if (dateStr >= '2025-03-26' && dateStr <= '2025-05-31') {
      suggestedChapter = 5;
      suggestedCategory = 'Romantic Moments';
      suggestedLocation = 'Kathmandu Valley';
    } else if (dateStr >= '2025-06-01' && dateStr <= '2025-08-31') {
      suggestedChapter = 8;
      suggestedCategory = 'Travel and Adventures';
    } else if (dateStr >= '2025-09-01' && dateStr <= '2025-12-31') {
      suggestedChapter = 14;
      suggestedCategory = 'Airport and Long Distance';
      suggestedLocation = 'Nepal — USA';
    } else if (dateStr >= '2026-02-07' && dateStr <= '2026-02-16') {
      suggestedChapter = 15;
      suggestedCategory = "Valentine's Day";
      suggestedLocation = 'Nepal — USA';
    } else if (dateStr >= '2026-01-01') {
      suggestedChapter = 16;
      suggestedCategory = 'Important Conversations';
      suggestedLocation = 'Nepal — USA';
    }

    const chapterObj = BOOK_CHAPTERS.find((c) => c.number === suggestedChapter);
    const matchingInv = STORY_INVENTORY.find(
      (inv) => inv.proposedChapterNumber === suggestedChapter
    );
    const cleanName = stripExtension(file.name);

    return {
      suggestedDate: dateStr,
      suggestedTime: timeStr,
      suggestedChapter,
      suggestedTitle:
        matchingInv?.eventTitle ||
        chapterObj?.title ||
        cleanName ||
        'Captured Memory',
      suggestedLocation: matchingInv?.location || suggestedLocation,
      suggestedCategory,
      matchReason: `Verified ${source} date ${dateStr} → Ch. ${suggestedChapter}`,
      needsReview: false,
      isInManuscript,
      alreadyImported,
    };
  }

  // Missing capture date -> always quarantine in Needs Review without inventing a date
  const cleanName = stripExtension(file.name);
  return {
    suggestedDate: '',
    suggestedChapter: null,
    suggestedTitle: cleanName || 'Untitled Drive Memory',
    suggestedLocation: '',
    suggestedCategory: 'Other Memories',
    matchReason:
      'No verified capture timestamp in EXIF, filename, or folder name — held in Needs Review',
    needsReview: true,
    isInManuscript,
    alreadyImported,
  };
}

function classifyKind(mimeType: string): DriveFileItem['kind'] {
  if (mimeType === 'application/vnd.google-apps.folder') return 'folder';
  if (mimeType.startsWith('image/')) return 'photo';
  if (mimeType.startsWith('video/')) return 'video';
  return 'other';
}

function normalizeDriveRawItem(
  item: Record<string, unknown>,
  folderId: string,
  folderName: string,
  folderPath: string
): DriveFileItem | null {
  const rawId = typeof item.id === 'string' ? item.id : '';
  const name = typeof item.name === 'string' ? item.name : 'untitled';
  let mimeType =
    typeof item.mimeType === 'string' ? item.mimeType : 'application/octet-stream';
  let resolvedId = rawId;

  // Unwrap Google Drive shortcut targets seamlessly
  if (
    mimeType === 'application/vnd.google-apps.shortcut' &&
    typeof item.shortcutDetails === 'object' &&
    item.shortcutDetails !== null
  ) {
    const shortcut = item.shortcutDetails as Record<string, unknown>;
    if (typeof shortcut.targetId === 'string' && shortcut.targetId) {
      resolvedId = shortcut.targetId;
    }
    if (typeof shortcut.targetMimeType === 'string' && shortcut.targetMimeType) {
      mimeType = shortcut.targetMimeType;
    }
  }

  if (!resolvedId) return null;

  const kind = classifyKind(mimeType);
  const sizeBytes = Number(item.size ?? 0) || 0;

  const imgMeta =
    typeof item.imageMediaMetadata === 'object' && item.imageMediaMetadata !== null
      ? (item.imageMediaMetadata as Record<string, unknown>)
      : undefined;
  const vidMeta =
    typeof item.videoMediaMetadata === 'object' && item.videoMediaMetadata !== null
      ? (item.videoMediaMetadata as Record<string, unknown>)
      : undefined;

  return {
    id: resolvedId,
    name,
    mimeType,
    kind,
    sizeBytes,
    createdTime: typeof item.createdTime === 'string' ? item.createdTime : undefined,
    modifiedTime: typeof item.modifiedTime === 'string' ? item.modifiedTime : undefined,
    thumbnailLink:
      typeof item.thumbnailLink === 'string' ? item.thumbnailLink : undefined,
    webViewLink: typeof item.webViewLink === 'string' ? item.webViewLink : undefined,
    width:
      typeof imgMeta?.width === 'number'
        ? imgMeta.width
        : typeof vidMeta?.width === 'number'
        ? vidMeta.width
        : undefined,
    height:
      typeof imgMeta?.height === 'number'
        ? imgMeta.height
        : typeof vidMeta?.height === 'number'
        ? vidMeta.height
        : undefined,
    captureTimeRaw: typeof imgMeta?.time === 'string' ? imgMeta.time : undefined,
    durationMillis:
      typeof vidMeta?.durationMillis === 'string' ||
      typeof vidMeta?.durationMillis === 'number'
        ? Number(vidMeta.durationMillis)
        : undefined,
    folderId,
    folderName,
    folderPath,
  };
}

async function fetchFolderRawChildren(
  accessToken: string,
  folderId: string
): Promise<Array<Record<string, unknown>>> {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const rawFiles: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      pageSize: '200',
      orderBy: 'createdTime asc',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
      fields:
        'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,thumbnailLink,webViewLink,shortcutDetails(targetId,targetMimeType),imageMediaMetadata(time,width,height),videoMediaMetadata(width,height,durationMillis))',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const listRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { headers }
    );

    if (listRes.status === 401 || listRes.status === 403) {
      throw new DriveAuthExpiredError();
    }
    if (!listRes.ok) {
      const body = await listRes.text().catch(() => '');
      throw new Error(`Unable to list Drive files (${listRes.status}): ${body}`);
    }

    const data = (await listRes.json()) as {
      nextPageToken?: string;
      files?: Array<Record<string, unknown>>;
    };

    if (Array.isArray(data.files)) {
      rawFiles.push(...data.files);
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return rawFiles;
}

async function fetchDriveFolderMetadata(
  accessToken: string,
  folderId: string
): Promise<{ id: string; name: string }> {
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      folderId
    )}?fields=id,name,mimeType&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (metaRes.status === 401 || metaRes.status === 403) {
    throw new DriveAuthExpiredError(
      'Google Drive authorization expired or lacks permission for this folder. Please reconnect Google Drive.'
    );
  }
  if (metaRes.status === 404) {
    throw new Error(
      'Google Drive folder not found. Confirm the folder link is valid and shared with Sushil.'
    );
  }
  if (!metaRes.ok) {
    const body = await metaRes.text().catch(() => '');
    throw new Error(`Google Drive folder check failed (${metaRes.status}): ${body}`);
  }

  const folderMeta = (await metaRes.json()) as {
    id?: string;
    name?: string;
  };
  return {
    id: folderMeta.id || folderId,
    name: folderMeta.name || 'Google Drive Folder',
  };
}

export async function listDriveFolderContents(
  accessToken: string,
  folderId: string
): Promise<DriveFolderScanResult> {
  const meta = await fetchDriveFolderMetadata(accessToken, folderId);
  const rawFiles = await fetchFolderRawChildren(accessToken, meta.id);

  const photos: DriveFileItem[] = [];
  const videos: DriveFileItem[] = [];
  const subfolders: DriveFileItem[] = [];
  const seenIds = new Set<string>();
  const seenFingerprints = new Set<string>();
  let skippedCount = 0;
  let duplicateCount = 0;

  for (const raw of rawFiles) {
    const normalized = normalizeDriveRawItem(raw, meta.id, meta.name, meta.name);
    if (!normalized) continue;
    if (seenIds.has(normalized.id)) continue;
    seenIds.add(normalized.id);

    if (normalized.kind === 'photo' || normalized.kind === 'video') {
      const fp = `${normalized.name.toLowerCase()}::${normalized.sizeBytes}`;
      if (normalized.sizeBytes > 0 && seenFingerprints.has(fp)) {
        duplicateCount += 1;
        continue;
      }
      seenFingerprints.add(fp);
    }

    if (normalized.kind === 'photo') photos.push(normalized);
    else if (normalized.kind === 'video') videos.push(normalized);
    else if (normalized.kind === 'folder') subfolders.push(normalized);
    else skippedCount += 1;
  }

  return {
    folderId: meta.id,
    folderName: meta.name,
    photos,
    videos,
    subfolders,
    skippedCount,
    duplicateCount,
  };
}

/**
 * Recursively crawls the root Google Drive folder and ALL nested subfolders,
 * paginating each folder, resolving media shortcuts, and deduplicating globally.
 */
export async function scanDriveFolderTree(
  accessToken: string,
  rootFolderId: string,
  onProgress?: (label: string, foldersDone: number, discoveredMedia: number) => void
): Promise<DriveTreeScanResult> {
  const rootMeta = await fetchDriveFolderMetadata(accessToken, rootFolderId);

  const queue: Array<{ id: string; name: string; path: string }> = [
    { id: rootMeta.id, name: rootMeta.name, path: rootMeta.name },
  ];
  const visitedFolderIds = new Set<string>();
  const seenFileIds = new Set<string>();
  const seenFingerprints = new Set<string>();

  const photos: DriveFileItem[] = [];
  const videos: DriveFileItem[] = [];
  const folderPaths: string[] = [];
  let foldersScanned = 0;
  let skippedNonMediaCount = 0;
  let duplicateCount = 0;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visitedFolderIds.has(current.id)) continue;
    visitedFolderIds.add(current.id);
    folderPaths.push(current.path);

    onProgress?.(
      `Scanning Drive folder: ${current.path}`,
      foldersScanned,
      photos.length + videos.length
    );

    const rawChildren = await fetchFolderRawChildren(accessToken, current.id);
    foldersScanned += 1;

    for (const raw of rawChildren) {
      const item = normalizeDriveRawItem(raw, current.id, current.name, current.path);
      if (!item) continue;

      if (item.kind === 'folder') {
        if (!visitedFolderIds.has(item.id)) {
          queue.push({
            id: item.id,
            name: item.name,
            path: `${current.path} / ${item.name}`,
          });
        }
        continue;
      }

      if (seenFileIds.has(item.id)) {
        duplicateCount += 1;
        continue;
      }
      seenFileIds.add(item.id);

      if (item.kind === 'photo' || item.kind === 'video') {
        const fp = `${item.name.toLowerCase()}::${item.sizeBytes}`;
        if (item.sizeBytes > 0 && seenFingerprints.has(fp)) {
          duplicateCount += 1;
          continue;
        }
        seenFingerprints.add(fp);

        if (item.kind === 'photo') photos.push(item);
        else videos.push(item);
      } else {
        skippedNonMediaCount += 1;
      }
    }

    onProgress?.(
      `Scanned ${current.path} (${photos.length} photos, ${videos.length} videos)`,
      foldersScanned,
      photos.length + videos.length
    );
  }

  return {
    rootFolderId: rootMeta.id,
    rootFolderName: rootMeta.name,
    foldersScanned,
    folderPaths,
    photos,
    videos,
    skippedNonMediaCount,
    duplicateCount,
  };
}

/**
 * Sorts verified, non-duplicate, non-imported Drive matches chronologically and
 * groups them into rule-safe batches (<= 25 photos & <= 10 videos per Firestore MemoryRecord).
 */
export function groupMatchedDriveItemsChronologically(
  matchedItems: MatchedDriveMediaItem[]
): ChronologicalImportBatch[] {
  const ready = matchedItems
    .filter(
      (entry) =>
        !entry.match.alreadyImported &&
        !entry.match.needsReview &&
        Boolean(entry.overrideDate.trim())
    )
    .sort((a, b) => {
      const dateCmp = a.overrideDate.localeCompare(b.overrideDate);
      if (dateCmp !== 0) return dateCmp;
      const aTime = a.file.captureTimeRaw || a.file.createdTime || '';
      const bTime = b.file.captureTimeRaw || b.file.createdTime || '';
      const timeCmp = aTime.localeCompare(bTime);
      if (timeCmp !== 0) return timeCmp;
      return a.file.name.localeCompare(b.file.name);
    });

  const groupedByEvent = new Map<string, MatchedDriveMediaItem[]>();
  for (const item of ready) {
    const chapKey = item.overrideChapter || 'none';
    const key = `${item.overrideDate}::${chapKey}::${item.overrideCategory}::${item.overrideTitle.trim()}`;
    const list = groupedByEvent.get(key) ?? [];
    list.push(item);
    groupedByEvent.set(key, list);
  }

  const batches: ChronologicalImportBatch[] = [];

  for (const [baseKey, groupItems] of groupedByEvent.entries()) {
    let chunkPhotos: MatchedDriveMediaItem[] = [];
    let chunkVideos: MatchedDriveMediaItem[] = [];
    let chunkIdx = 0;

    const flushChunk = () => {
      if (chunkPhotos.length === 0 && chunkVideos.length === 0) return;
      chunkIdx += 1;
      const combined = [...chunkPhotos, ...chunkVideos];
      const lead = combined[0];
      const totalPartsNeeded =
        groupItems.length > MAX_FILES_PER_DRIVE_BATCH ||
        groupItems.filter((i) => i.file.kind === 'video').length > MAX_VIDEOS_PER_MEMORY;
      const titleSuffix = totalPartsNeeded && chunkIdx > 1 ? ` (Part ${chunkIdx})` : '';

      batches.push({
        batchKey: `${baseKey}::part${chunkIdx}`,
        title: `${lead.overrideTitle.trim() || 'Captured Memory'}${titleSuffix}`,
        eventDate: lead.overrideDate,
        eventTime: lead.match.suggestedTime,
        location: lead.match.suggestedLocation || '',
        category: lead.overrideCategory || 'Romantic Moments',
        chapterNumber:
          typeof lead.overrideChapter === 'number' ? lead.overrideChapter : undefined,
        items: combined,
      });
      chunkPhotos = [];
      chunkVideos = [];
    };

    for (const entry of groupItems) {
      if (chunkPhotos.length + chunkVideos.length >= MAX_FILES_PER_DRIVE_BATCH) {
        flushChunk();
      }
      if (entry.file.kind === 'photo') {
        if (chunkPhotos.length >= MAX_PHOTOS_PER_MEMORY) {
          flushChunk();
        }
        chunkPhotos.push(entry);
      } else if (entry.file.kind === 'video') {
        if (chunkVideos.length >= MAX_VIDEOS_PER_MEMORY) {
          flushChunk();
        }
        chunkVideos.push(entry);
      }
    }
    flushChunk();
  }

  return batches.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
}

export async function downloadDriveMediaAsFile(
  accessToken: string,
  driveFile: DriveFileItem
): Promise<File> {
  const maxAllowed =
    driveFile.kind === 'video' ? MAX_VIDEO_IMPORT_BYTES : MAX_IMAGE_IMPORT_BYTES;

  if (driveFile.sizeBytes > maxAllowed) {
    const mbLimit = Math.round(maxAllowed / (1024 * 1024));
    throw new Error(
      `${driveFile.name} (${Math.round(
        driveFile.sizeBytes / (1024 * 1024)
      )} MB) exceeds the ${mbLimit} MB Firebase Storage limit.`
    );
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      driveFile.id
    )}?alt=media&supportsAllDrives=true`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthExpiredError();
  }
  if (!res.ok) {
    throw new Error(`Download failed for ${driveFile.name} (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  if (blob.size === 0) {
    throw new Error(`${driveFile.name} downloaded empty (0 bytes).`);
  }
  if (blob.size > maxAllowed) {
    const mbLimit = Math.round(maxAllowed / (1024 * 1024));
    throw new Error(`${driveFile.name} exceeds the ${mbLimit} MB Storage limit.`);
  }

  const mimeType =
    blob.type && blob.type !== 'application/octet-stream'
      ? blob.type
      : driveFile.mimeType;

  return new File([blob], driveFile.name, {
    type: mimeType,
    lastModified: driveFile.modifiedTime
      ? new Date(driveFile.modifiedTime).getTime()
      : Date.now(),
  });
}
