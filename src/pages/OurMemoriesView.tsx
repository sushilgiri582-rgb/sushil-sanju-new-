import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Film,
  Heart,
  LayoutGrid,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import {
  DirectMediaLightbox,
  DirectPhotoImage,
  DirectVideoPoster,
  GalleryMediaEntry,
  HoverExpandHint,
  getArchiveMediaStats,
  getPublicMemoryDisplayMeta,
  normalizeMemoryAssets,
  translateCategory,
} from '../components/MediaGalleryPrimitives';
import { BOOK_CHAPTERS, DEFAULT_MEMORY_CATEGORIES } from '../data/chapters';
import { COPY } from '../data/i18n';
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import { BookChapter, Language, MemoryRecord, PageId } from '../types/story';

interface OurMemoriesViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  customCategories: string[];
  onNavigate: (page: PageId) => void;
  onSelectChapter?: (chapterNumber: number) => void;
  onCelebrate: () => void;
}

interface ChapterGroup {
  chapter: BookChapter | null;
  chapterNumber: number;
  items: GalleryMediaEntry[];
  photoCount: number;
  videoCount: number;
}

const MONTHS = [
  { value: '01', en: 'January', ne: 'जनवरी' },
  { value: '02', en: 'February', ne: 'फेब्रुअरी' },
  { value: '03', en: 'March', ne: 'मार्च' },
  { value: '04', en: 'April', ne: 'अप्रिल' },
  { value: '05', en: 'May', ne: 'मे' },
  { value: '06', en: 'June', ne: 'जुन' },
  { value: '07', en: 'July', ne: 'जुलाई' },
  { value: '08', en: 'August', ne: 'अगस्ट' },
  { value: '09', en: 'September', ne: 'सेप्टेम्बर' },
  { value: '10', en: 'October', ne: 'अक्टोबर' },
  { value: '11', en: 'November', ne: 'नोभेम्बर' },
  { value: '12', en: 'December', ne: 'डिसेम्बर' },
];

export function OurMemoriesView({
  language,
  publishedMemories,
  customCategories,
  onNavigate,
  onSelectChapter,
  onCelebrate,
}: OurMemoriesViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const { publicNotes } = useViewerMemoryNotes();

  const [mediaFilter, setMediaFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [organizationMode, setOrganizationMode] = useState<'chapters' | 'grid'>(
    'chapters'
  );
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const archiveStats = useMemo(
    () => getArchiveMediaStats(publishedMemories),
    [publishedMemories]
  );

  const allCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_MEMORY_CATEGORIES, ...customCategories])),
    [customCategories]
  );

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    publishedMemories.forEach((m) => {
      if (m.eventDate?.length >= 4) years.add(m.eventDate.slice(0, 4));
    });
    return Array.from(years).sort();
  }, [publishedMemories]);

  // Base filtered memories (before photo vs video split) so tab counts stay accurate
  const baseEntries = useMemo<GalleryMediaEntry[]>(() => {
    const list: GalleryMediaEntry[] = [];
    const seenKeys = new Set<string>();
    const q = searchQuery.trim().toLowerCase();

    publishedMemories.forEach((memory) => {
      if (chapterFilter !== 'all') {
        if (chapterFilter === 'unassigned') {
          if (typeof memory.chapterNumber === 'number') return;
        } else if (memory.chapterNumber !== Number(chapterFilter)) {
          return;
        }
      }
      if (categoryFilter !== 'all' && memory.category !== categoryFilter) return;
      if (yearFilter !== 'all' && !memory.eventDate.startsWith(yearFilter)) return;
      if (monthFilter !== 'all' && memory.eventDate.slice(5, 7) !== monthFilter) return;
      const normalized = normalizeMemoryAssets(memory);
      for (const entry of normalized.all) {
        const key =
          entry.driveFileId ||
          entry.asset.id ||
          entry.asset.displayUrl ||
          `${memory.id}-${entry.asset.fileName}`;
        if (!key || seenKeys.has(key)) continue;

        if (q) {
          const meta = getPublicMemoryDisplayMeta(memory, language, entry.asset, publicNotes);
          const haystack = [
            meta.title,
            meta.location,
            meta.feeling,
            meta.note,
            meta.caption,
            entry.asset.fileName,
            memory.eventDate,
            memory.category,
            ...memory.tags,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) continue;
        }

        seenKeys.add(key);
        list.push(entry);
      }
    });

    return list;
  }, [
    publishedMemories,
    chapterFilter,
    categoryFilter,
    yearFilter,
    monthFilter,
    searchQuery,
    language,
    publicNotes,
  ]);

  const tabCounts = useMemo(() => {
    let photos = 0;
    let videos = 0;
    for (const entry of baseEntries) {
      if (entry.mediaKind === 'video') videos += 1;
      else photos += 1;
    }
    return {
      all: baseEntries.length,
      photo: photos,
      video: videos,
    };
  }, [baseEntries]);

  const galleryItems = useMemo<GalleryMediaEntry[]>(() => {
    if (mediaFilter === 'all') return baseEntries;
    return baseEntries.filter((entry) => entry.mediaKind === mediaFilter);
  }, [baseEntries, mediaFilter]);

  const chapterGroups = useMemo<ChapterGroup[]>(() => {
    const byChapter = new Map<number, GalleryMediaEntry[]>();
    for (const entry of galleryItems) {
      const chNum =
        typeof entry.memory.chapterNumber === 'number' &&
        entry.memory.chapterNumber >= 1 &&
        entry.memory.chapterNumber <= 23
          ? entry.memory.chapterNumber
          : 999;
      const bucket = byChapter.get(chNum);
      if (bucket) {
        bucket.push(entry);
      } else {
        byChapter.set(chNum, [entry]);
      }
    }

    return Array.from(byChapter.entries())
      .sort(([a], [b]) => a - b)
      .map(([chapterNumber, items]) => {
        const chapter =
          chapterNumber <= 23
            ? BOOK_CHAPTERS.find((c) => c.number === chapterNumber) ?? null
            : null;
        return {
          chapter,
          chapterNumber,
          items,
          photoCount: items.filter((i) => i.mediaKind === 'photo').length,
          videoCount: items.filter((i) => i.mediaKind === 'video').length,
        };
      });
  }, [galleryItems]);

  const lightboxIndexLookup = useMemo(() => {
    const map = new Map<GalleryMediaEntry, number>();
    galleryItems.forEach((item, idx) => map.set(item, idx));
    return map;
  }, [galleryItems]);

  const renderGalleryCard = (entry: GalleryMediaEntry, idx: number, masonry = false) => {
    const globalIdx = lightboxIndexLookup.get(entry) ?? idx;
    const meta = getPublicMemoryDisplayMeta(
      entry.memory,
      language,
      entry.asset,
      publicNotes
    );

    return (
      <ArchivalMediaFrame
        key={`${entry.memory.id}-${entry.asset.id}`}
        delay={Math.min((idx % 6) * 0.04, 0.22)}
        className={masonry ? 'break-inside-avoid' : ''}
      >
        <figure className="group overflow-hidden border border-[#D9B668]/22 bg-[#140C0E] transition-all duration-300 hover:border-[#D9B668]/65 hover:shadow-[0_14px_36px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={() => setLightboxIndex(globalIdx)}
            aria-label={
              entry.mediaKind === 'video'
                ? `${language === 'ne' ? 'भिडियो प्ले गर्नुहोस्' : 'Play video'}: ${meta.title}`
                : `${language === 'ne' ? 'तस्बिर हेर्नुहोस्' : 'View photo'}: ${meta.title}`
            }
            className="relative block w-full overflow-hidden bg-[#0B090A] focus-visible:outline-2 focus-visible:outline-[#D9B668]"
          >
            {entry.mediaKind === 'photo' ? (
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <DirectPhotoImage
                  asset={entry.asset}
                  memory={entry.memory}
                  alt={meta.caption || meta.title}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                />
                <HoverExpandHint />
              </div>
            ) : (
              <div className="aspect-[4/3] w-full overflow-hidden">
                <DirectVideoPoster
                  asset={entry.asset}
                  memory={entry.memory}
                  title={meta.caption || meta.title || entry.asset.fileName}
                  language={language}
                />
              </div>
            )}
          </button>

          <figcaption className="border-t border-[#D9B668]/15 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#A8998C]">
              <span className="tabular-nums text-[#D9B668]/90">
                {entry.memory.eventDate}
              </span>
              <span className="truncate">
                {entry.memory.chapterNumber
                  ? language === 'ne'
                    ? `अध्याय ${String(entry.memory.chapterNumber).padStart(2, '0')}`
                    : `Chapter ${String(entry.memory.chapterNumber).padStart(2, '0')}`
                  : translateCategory(entry.memory.category, language)}
              </span>
            </div>
            <p className="font-display mt-1 truncate text-lg text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
              {meta.title}
            </p>
            {(meta.location || meta.feeling) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#DFD5C3]/85">
                {meta.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                    <span className="truncate">{meta.location}</span>
                  </span>
                )}
                {meta.feeling && (
                  <span className="inline-flex items-center gap-1 text-[#E6CB8E]">
                    <Heart className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                    <span className="truncate">{meta.feeling}</span>
                  </span>
                )}
              </div>
            )}
            {meta.note ? (
              <p className="mt-1.5 line-clamp-2 text-xs italic text-[#DFD5C3]/80">
                “{meta.note}”
              </p>
            ) : meta.caption && meta.caption !== meta.title ? (
              <p className="mt-1 line-clamp-1 text-xs text-[#DFD5C3]/70">
                {meta.caption}
              </p>
            ) : null}
          </figcaption>
        </figure>
      </ArchivalMediaFrame>
    );
  };

  return (
    <div className="min-h-screen text-[#F6F1E7]">
      {/* Header */}
      <section className="relative overflow-hidden border-b border-[#D9B668]/20 py-16 sm:py-22">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#120A0C]/78"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_15%,rgba(59,13,24,0.35),transparent_55%)]"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
                {language === 'ne' ? '०४ · तस्बिर र भिडियो अभिलेख' : '04 · Visual Archive'}
              </p>
              <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
                {language === 'ne' ? 'हाम्रा सम्झनाहरू' : 'Our Memories'}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#DFD5C3]">
                {t.noFakePhotosNotice}
              </p>
              <p className="tabular-nums mt-3 text-xs tracking-wider text-[#D9B668]/90">
                {language === 'ne'
                  ? `प्रमाणित अभिलेख: ${archiveStats.memoryCount} सम्झनाहरू · ${archiveStats.photoCount} तस्बिर · ${archiveStats.videoCount} भिडियो · ${archiveStats.populatedChapterCount}/२३ अध्याय`
                  : `Archive Summary: ${archiveStats.memoryCount} memories · ${archiveStats.photoCount} photos · ${archiveStats.videoCount} videos · ${archiveStats.populatedChapterCount}/23 chapters`}
              </p>
            </div>

            <button
              type="button"
              onClick={onCelebrate}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-[#D9B668]/45 bg-[#3B0D18]/75 px-5 py-2.5 text-xs font-medium tracking-wide text-[#E6CB8E] transition-colors hover:border-[#D9B668] hover:bg-[#4E1422] hover:text-[#F6F1E7]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'सम्झनाहरूको उत्सव मनाऔं'
                  : 'Celebrate Our Memories'}
              </span>
            </button>
          </div>

          {/* Primary Media Type Filter Pills (All / Photos / Videos) + Layout Toggle */}
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-b border-[#D9B668]/15 pb-5">
            <div
              role="tablist"
              aria-label={language === 'ne' ? 'मिडिया प्रकार फिल्टर' : 'Media type filter'}
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { id: 'all', labelEn: 'All', labelNe: 'सबै', count: tabCounts.all },
                  {
                    id: 'photo',
                    labelEn: 'Photos',
                    labelNe: 'तस्बिरहरू',
                    count: tabCounts.photo,
                  },
                  {
                    id: 'video',
                    labelEn: 'Videos',
                    labelNe: 'भिडियोहरू',
                    count: tabCounts.video,
                  },
                ] as const
              ).map((pill) => {
                const active = mediaFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMediaFilter(pill.id);
                      setLightboxIndex(null);
                    }}
                    className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4.5 py-2 text-xs font-medium transition-all duration-200 ${
                      active
                        ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A] shadow-[0_0_20px_rgba(217,182,104,0.22)]'
                        : 'border-[#D9B668]/30 bg-[#0B090A]/80 text-[#DFD5C3] hover:border-[#D9B668]/65 hover:text-[#F6F1E7]'
                    }`}
                  >
                    {pill.id === 'photo' && (
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {pill.id === 'video' && (
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{language === 'ne' ? pill.labelNe : pill.labelEn}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        active ? 'text-[#0B090A]/75' : 'text-[#A8998C]'
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Grouping Switch: By Chapter vs Masonry Grid */}
            <div className="inline-flex border border-[#D9B668]/25 bg-[#0B090A]/85 p-1">
              <button
                type="button"
                onClick={() => setOrganizationMode('chapters')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap px-3 text-xs transition-colors ${
                  organizationMode === 'chapters'
                    ? 'bg-[#3B0D18] font-medium text-[#E6CB8E]'
                    : 'text-[#A8998C] hover:text-[#F6F1E7]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'ne' ? 'अध्याय अनुसार' : 'By Chapter'}</span>
              </button>
              <button
                type="button"
                onClick={() => setOrganizationMode('grid')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap px-3 text-xs transition-colors ${
                  organizationMode === 'grid'
                    ? 'bg-[#3B0D18] font-medium text-[#E6CB8E]'
                    : 'text-[#A8998C] hover:text-[#F6F1E7]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'ne' ? 'मिस्रित ग्रिड' : 'Masonry Grid'}</span>
              </button>
            </div>
          </div>

          {/* Search & Secondary Archive Filters */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#A8998C]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Search memories...'}
                className="min-h-[42px] w-full border border-[#D9B668]/25 bg-[#0B090A] pr-3 pl-9 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by chapter"
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="min-h-[42px] border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
            >
              <option value="all">
                {language === 'ne' ? 'सबै २३ अध्याय' : 'All 23 Chapters'}
              </option>
              {BOOK_CHAPTERS.map((ch) => (
                <option key={ch.number} value={String(ch.number)}>
                  {String(ch.number).padStart(2, '0')} ·{' '}
                  {language === 'ne' ? ch.titleNe : ch.title}
                </option>
              ))}
              <option value="unassigned">
                {language === 'ne' ? 'अन्य साझा पलहरू' : 'Additional Shared Moments'}
              </option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[42px] border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
            >
              <option value="all">
                {language === 'ne' ? 'सबै श्रेणी' : 'All Categories'}
              </option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(cat, language)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by year"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="min-h-[42px] border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
            >
              <option value="all">{language === 'ne' ? 'सबै वर्ष' : 'All Years'}</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="min-h-[42px] border border-[#D9B668]/25 bg-[#0B090A] px-3 text-xs text-[#F6F1E7] focus:border-[#D9B668] focus:outline-none"
            >
              <option value="all">{language === 'ne' ? 'सबै महिना' : 'All Months'}</option>
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {language === 'ne' ? m.ne : m.en}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Gallery Canvas: Chapter-Grouped or Unified Masonry Grid */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16 sm:px-8">
        {galleryItems.length > 0 ? (
          organizationMode === 'chapters' ? (
            <div className="space-y-16">
              {chapterGroups.map((group) => (
                <motion.section
                  key={group.chapterNumber}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.45 }}
                  aria-label={
                    group.chapter ? group.chapter.title : 'Additional Shared Moments'
                  }
                >
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D9B668]/20 pb-4">
                    <div>
                      <p className="tabular-nums text-xs tracking-[0.2em] text-[#D9B668] uppercase">
                        {group.chapter
                          ? language === 'ne'
                            ? `अध्याय ${String(group.chapter.number).padStart(2, '0')} · ${
                                group.chapter.dateDisplay || group.chapter.era
                              }`
                            : `Chapter ${String(group.chapter.number).padStart(2, '0')} · ${
                                group.chapter.dateDisplay || group.chapter.era
                              }`
                          : language === 'ne'
                          ? 'अतिरिक्त अभिलेख'
                          : 'Shared Archive'}
                      </p>
                      <h2 className="font-display mt-1.5 text-2xl font-medium text-[#F6F1E7] sm:text-3xl">
                        {group.chapter
                          ? language === 'ne'
                            ? group.chapter.titleNe
                            : group.chapter.title
                          : language === 'ne'
                          ? 'अन्य साझा सम्झनाहरू'
                          : 'Additional Shared Moments'}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="tabular-nums text-[#A8998C]">
                        {language === 'ne'
                          ? `${group.photoCount} तस्बिर · ${group.videoCount} भिडियो`
                          : `${group.photoCount} ${
                              group.photoCount === 1 ? 'Photo' : 'Photos'
                            } · ${group.videoCount} ${
                              group.videoCount === 1 ? 'Video' : 'Videos'
                            }`}
                      </span>

                      {group.chapter && onSelectChapter && (
                        <button
                          type="button"
                          onClick={() => onSelectChapter(group.chapter!.number)}
                          className="group inline-flex items-center gap-1.5 font-medium text-[#D9B668] transition-colors hover:text-[#E6CB8E]"
                        >
                          <span>
                            {language === 'ne'
                              ? `अध्याय ${String(group.chapter.number).padStart(2, '0')} पढ्नुहोस्`
                              : `Read Chapter ${String(group.chapter.number).padStart(2, '0')}`}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((item, idx) => renderGalleryCard(item, idx, false))}
                  </div>
                </motion.section>
              ))}
            </div>
          ) : (
            <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
              {galleryItems.map((item, idx) => renderGalleryCard(item, idx, true))}
            </div>
          )
        ) : (
          <CinemaReveal className="grid gap-8 lg:grid-cols-12">
            <div className="relative overflow-hidden border border-[#D9B668]/25 bg-[#140C0E] p-8 sm:p-10 lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[#3B0D18]/45 blur-3xl"
              />
              <div className="relative z-10">
                <div className="flex items-center gap-3 text-[#D9B668]">
                  {mediaFilter === 'video' ? (
                    <Film className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span className="text-xs tracking-[0.2em] uppercase">
                    {mediaFilter === 'video'
                      ? language === 'ne'
                        ? 'भिडियो अभिलेख'
                        : 'Video Reel Archive'
                      : language === 'ne'
                      ? 'मौलिक ग्यालरी संग्रह'
                      : 'Original Media Archive'}
                  </span>
                </div>
                <h2 className="font-display mt-4 text-3xl text-[#F6F1E7] sm:text-4xl">
                  {mediaFilter === 'video'
                    ? language === 'ne'
                      ? 'छानिएको फिल्टरमा कुनै भिडियो भेटिएन'
                      : 'No Synced Videos Match Active Filter'
                    : language === 'ne'
                    ? 'केवल वास्तविक तस्बिर र भिडियोका लागि सुरक्षित'
                    : 'Reserved Exclusively for Real Photographs & Videos'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
                  {language === 'ne'
                    ? 'छानिएको खोज वा मितिमा हाल कुनै प्रकाशित मिडिया भेटिएन। कुनै पनि नक्कली वा स्टक तस्बिर प्रयोग नगरिएको हुनाले, गुगल ड्राइभबाट सिङ्क र प्रकाशित वास्तविक तस्बिर र भिडियोहरू स्वतः यहाँ देखिनेछन्।'
                    : 'No published Drive photos or videos match the active filter yet. Fictional or stock imagery is strictly excluded—synced Drive items appear here directly as full-bleed photos and playable videos.'}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFilter('all');
                      setChapterFilter('all');
                      setCategoryFilter('all');
                      setYearFilter('all');
                      setMonthFilter('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-5 py-2.5 text-xs font-medium text-[#0B090A] transition-colors hover:bg-[#E6CB8E]"
                  >
                    <span>
                      {language === 'ne' ? 'सबै फिल्टर रिसेट गर्नुहोस्' : 'Reset All Filters'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('our-story')}
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/40 px-5 py-2.5 text-xs font-medium text-[#F6F1E7] transition-colors hover:border-[#D9B668]"
                  >
                    <span>{t.beginChronicle}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="flex aspect-[3/4] flex-col items-center justify-center border border-dashed border-[#D9B668]/30 bg-[#0B090A]/80 p-4 text-center transition-colors hover:border-[#D9B668]/55">
                <Camera className="h-6 w-6 text-[#D9B668]/60" aria-hidden="true" />
                <span className="mt-3 text-xs text-[#A8998C]">
                  {language === 'ne' ? 'मौलिक पोर्ट्रेट फ्रेम' : 'Portrait Frame'}
                </span>
              </div>
              <div className="flex aspect-[3/4] flex-col items-center justify-center border border-dashed border-[#D9B668]/30 bg-[#0B090A]/80 p-4 text-center transition-colors hover:border-[#D9B668]/55">
                <Film className="h-6 w-6 text-[#D9B668]/60" aria-hidden="true" />
                <span className="mt-3 text-xs text-[#A8998C]">
                  {language === 'ne' ? 'मौलिक भिडियो फ्रेम' : 'Video Reel Frame'}
                </span>
              </div>
            </div>
          </CinemaReveal>
        )}
      </section>

      {/* Fullscreen Photo Lightbox & Embedded Drive Video Player */}
      <DirectMediaLightbox
        items={galleryItems}
        activeIndex={lightboxIndex}
        language={language}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
