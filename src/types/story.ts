export type Language = 'en' | 'ne';

export type PageId =
  | 'home'
  | 'our-story'
  | 'our-journey'
  | 'our-memories'
  | 'special-moments'
  | 'our-letters'
  | 'my-feelings'
  | 'my-journey'
  | 'christmas-2027';

export type MemoryCategory =
  | 'First Meeting'
  | 'Romantic Moments'
  | 'Travel and Adventures'
  | 'Birthdays'
  | 'Festivals'
  | 'Special Gifts'
  | 'Letters'
  | 'Family Memories'
  | "Valentine's Day"
  | 'Airport and Long Distance'
  | 'Important Conversations'
  | 'New Year Memories'
  | 'Other Memories'
  | string;

export interface StoryInventoryItem {
  id: string;
  eventTitle: string;
  eventTitleNe?: string;
  dateDisplay: string;
  isApproximateDate: boolean;
  location: string;
  sourceReference: string;
  importantDetails: string;
  importantDetailsNe?: string;
  relatedMediaIds: string[];
  proposedChapterNumber: number;
  category: MemoryCategory;
}

export interface BookChapter {
  number: number;
  slug: string;
  title: string;
  titleNe: string;
  era: string;
  dateDisplay?: string;
  location?: string;
  nepaliExpression?: string;
  paragraphs: string[];
  paragraphsNe?: string[];
  isVerifiedFromSource: boolean;
  sourceReference?: string;
}

export interface MediaAsset {
  id: string;
  driveFileId?: string;
  type: 'photo' | 'video';
  mimeType?: string;
  displayUrl: string;
  originalUrl: string;
  displayStoragePath?: string;
  originalStoragePath?: string;
  caption?: string;
  captionNe?: string;
  width?: number;
  height?: number;
  fileName: string;
}

export interface MemoryRecord {
  id: string;
  ownerId?: string;
  title: string;
  titleNe?: string;
  eventDate: string;
  eventTime?: string;
  location: string;
  category: MemoryCategory;
  description: string;
  descriptionNe?: string;
  photos: MediaAsset[];
  videos: MediaAsset[];
  tags: string[];
  status: 'draft' | 'published';
  chapterNumber?: number;
  createdAt: string;
  updatedAt: string;
}

export interface HopeNote {
  id: string;
  author: 'Sushil' | 'Sanju';
  message: string;
  createdAt: string;
}

export interface ViewerMemoryNote {
  id: string;
  memoryId: string;
  assetKey: string;
  driveFileId?: string;
  authorName?: string;
  location: string;
  feeling: string;
  note: string;
  status: 'pending' | 'approved';
  createdAt: string;
  updatedAt: string;
  showLocally?: boolean;
}

export type HeartGiftKind =
  | 'love-letter'
  | 'memory-box'
  | 'rose'
  | 'promise'
  | 'christmas'
  | 'future'
  | 'custom';

export type HeartGiftTheme =
  | 'crimson'
  | 'emerald'
  | 'gold'
  | 'burgundy'
  | 'rose'
  | 'ivory';

export interface GiftExtraMedia {
  id: string;
  type: 'photo' | 'video';
  url: string;
  caption?: string;
  fileName?: string;
}

export interface HeartGift {
  id: string;
  title: string;
  titleNe?: string;
  subtitle?: string;
  subtitleNe?: string;
  message?: string;
  messageNe?: string;
  kind: HeartGiftKind;
  theme: HeartGiftTheme;
  imageUrl?: string;
  imageStoragePath?: string;
  linkedMemoryIds: string[];
  extraMedia: GiftExtraMedia[];
  sortOrder: number;
  status: 'draft' | 'published';
  ownerId?: string;
  createdAt?: string;
  updatedAt?: string;
  /** True when rendered from built-in curated defaults before saving to Firestore */
  isDefaultSeed?: boolean;
}
