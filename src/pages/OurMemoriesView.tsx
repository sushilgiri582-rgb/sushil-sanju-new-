import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import { DEFAULT_MEMORY_CATEGORIES } from '../data/chapters';
import { COPY } from '../data/i18n';
import { Language, MediaAsset, MemoryRecord, PageId } from '../types/story';

interface OurMemoriesViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  customCategories: string[];
  onNavigate: (page: PageId) => void;
  onCelebrate: () => void;
}

interface FlattenedGalleryItem {
  asset: MediaAsset;
  memory: MemoryRecord;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  onCelebrate,
}: OurMemoriesViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();

  const [mediaFilter, setMediaFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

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

  const galleryItems = useMemo<FlattenedGalleryItem[]>(() => {
    const list: FlattenedGalleryItem[] = [];
    const seenUrls = new Set<string>();
    const seenAssetIds = new Set<string>();
    const q = searchQuery.trim().toLowerCase();

    const pushUnique = (asset: MediaAsset, memory: MemoryRecord) => {
      const urlKey = asset.displayUrl?.trim();
      if (!urlKey) return;
      if (seenUrls.has(urlKey) || seenAssetIds.has(asset.id)) return;
      seenUrls.add(urlKey);
      seenAssetIds.add(asset.id);
      list.push({ asset, memory });
    };

    publishedMemories.forEach((memory) => {
      if (categoryFilter !== 'all' && memory.category !== categoryFilter) return;
      if (yearFilter !== 'all' && !memory.eventDate.startsWith(yearFilter)) return;
      if (monthFilter !== 'all' && memory.eventDate.slice(5, 7) !== monthFilter) return;
      if (
        q &&
        !memory.title.toLowerCase().includes(q) &&
        !memory.location.toLowerCase().includes(q) &&
        !memory.description.toLowerCase().includes(q) &&
        !memory.tags.some((tag) => tag.toLowerCase().includes(q))
      ) {
        return;
      }

      if (mediaFilter === 'all' || mediaFilter === 'photo') {
        memory.photos.forEach((asset) => pushUnique(asset, memory));
      }
      if (mediaFilter === 'all' || mediaFilter === 'video') {
        memory.videos.forEach((asset) => pushUnique(asset, memory));
      }
    });

    return list;
  }, [publishedMemories, mediaFilter, categoryFilter, yearFilter, monthFilter, searchQuery]);

  const activeLightbox =
    lightboxIndex !== null && galleryItems[lightboxIndex]
      ? galleryItems[lightboxIndex]
      : null;

  useEffect(() => {
    if (lightboxIndex === null || galleryItems.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryItems.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryItems.length) % galleryItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, galleryItems.length]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || lightboxIndex === null || galleryItems.length <= 1) {
      return;
    }
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 42) return;
    if (deltaX < 0) {
      setLightboxIndex((lightboxIndex + 1) % galleryItems.length);
    } else {
      setLightboxIndex((lightboxIndex - 1 + galleryItems.length) % galleryItems.length);
    }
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

          {/* Filter & Search Toolbar */}
          <div className="mt-9 grid gap-4 lg:grid-cols-12">
            <div className="flex flex-wrap items-center gap-2 lg:col-span-4">
              <div className="inline-flex border border-[#D9B668]/30 bg-[#0B090A]/85 p-1">
                {(['all', 'photo', 'video'] as const).map((mode) => {
                  const active = mediaFilter === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setMediaFilter(mode)}
                      className={`relative min-h-[38px] px-3.5 text-xs font-medium transition-colors ${
                        active ? 'text-[#0B090A]' : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="memories-media-tab"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 360, damping: 32 }
                          }
                          className="absolute inset-0 bg-[#D9B668]"
                        />
                      )}
                      <span className="relative z-10">
                        {mode === 'all'
                          ? language === 'ne'
                            ? 'सबै'
                            : 'All Media'
                          : mode === 'photo'
                          ? language === 'ne'
                            ? 'तस्बिर'
                            : 'Photographs'
                          : language === 'ne'
                          ? 'भिडियो'
                          : 'Videos'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-4">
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
                    {cat}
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
        </div>
      </section>

      {/* Gallery Masonry Grid or Archival Vault Empty State */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16 sm:px-8">
        {galleryItems.length > 0 ? (
          <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
            {galleryItems.map((item, idx) => (
              <ArchivalMediaFrame
                key={`${item.memory.id}-${item.asset.id}`}
                delay={Math.min((idx % 6) * 0.05, 0.25)}
                className="break-inside-avoid"
              >
                <figure className="group border border-[#D9B668]/20 bg-[#140C0E] p-3.5 transition-colors duration-300 hover:border-[#D9B668]/55">
                  {item.asset.type === 'photo' ? (
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="relative block w-full overflow-hidden bg-[#0B090A] focus-visible:outline-2 focus-visible:outline-[#D9B668]"
                    >
                      <img
                        src={item.asset.displayUrl}
                        alt={item.asset.caption || item.memory.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-auto w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center bg-[#0B090A]/75 text-[#E6CB8E] opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ) : (
                    <div className="relative bg-black">
                      <video
                        src={item.asset.displayUrl}
                        controls
                        preload="metadata"
                        playsInline
                        className="max-h-[440px] w-full bg-black"
                      />
                      <div className="flex items-center justify-between border-t border-[#D9B668]/15 bg-[#0B090A] px-3 py-2 text-[11px] text-[#A8998C]">
                        <span className="inline-flex items-center gap-1.5 text-[#D9B668]">
                          <Film className="h-3 w-3" aria-hidden="true" />
                          <span>{language === 'ne' ? 'भिडियो रील' : 'Video Reel'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          className="inline-flex items-center gap-1 text-[#DFD5C3] transition-colors hover:text-[#E6CB8E]"
                        >
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>{language === 'ne' ? 'फुलस्क्रिन' : 'Cinema View'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <figcaption className="mt-3.5 px-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A8998C]">
                      <span className="tabular-nums text-[#D9B668]/85">{item.memory.eventDate}</span>
                      <span>{item.memory.category}</span>
                    </div>
                    <p className="font-display mt-1 text-xl text-[#F6F1E7]">
                      {item.memory.title}
                    </p>
                    {item.asset.caption && (
                      <p className="mt-1 text-xs leading-relaxed text-[#DFD5C3]/85">
                        {item.asset.caption}
                      </p>
                    )}
                  </figcaption>
                </figure>
              </ArchivalMediaFrame>
            ))}
          </div>
        ) : (
          <CinemaReveal className="grid gap-8 lg:grid-cols-12">
            <div className="relative overflow-hidden border border-[#D9B668]/25 bg-[#140C0E] p-8 sm:p-10 lg:col-span-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[#3B0D18]/45 blur-3xl"
              />
              <div className="relative z-10">
                <div className="flex items-center gap-3 text-[#D9B668]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs tracking-[0.2em] uppercase">
                    {language === 'ne' ? 'मौलिक ग्यालरी संग्रह' : 'Original Media Archive'}
                  </span>
                </div>
                <h2 className="font-display mt-4 text-3xl text-[#F6F1E7] sm:text-4xl">
                  {language === 'ne'
                    ? 'केवल वास्तविक तस्बिर र भिडियोका लागि सुरक्षित'
                    : 'Reserved Exclusively for Real Photographs & Videos'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
                  {language === 'ne'
                    ? 'छानिएको खोज वा मितिमा हाल कुनै प्रकाशित तस्बिर भेटिएन। कुनै पनि नक्कली वा स्टक तस्बिर प्रयोग नगरिएको हुनाले, प्रकाशित वास्तविक तस्बिर र भिडियोहरू मूल अनुपात सहित यहाँ क्रमबद्ध रूपमा देखिनेछन्।'
                    : 'No published photographs or videos match the active filter yet. Fictional or stock imagery is strictly excluded—published memories appear here automatically in chronological order with original proportions preserved.'}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFilter('all');
                      setCategoryFilter('all');
                      setYearFilter('all');
                      setMonthFilter('all');
                      setSearchQuery('');
                      onNavigate('our-story');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-5 py-2.5 text-xs font-medium text-[#0B090A] transition-colors hover:bg-[#E6CB8E]"
                  >
                    <span>{t.beginChronicle}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('our-journey')}
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/40 px-5 py-2.5 text-xs font-medium text-[#F6F1E7] transition-colors hover:border-[#D9B668]"
                  >
                    <span>{language === 'ne' ? 'हाम्रो यात्रा समयरेखा' : 'View Master Timeline'}</span>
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

      {/* Fullscreen Cinematic Lightbox with Smooth Crossfade, Swipe & Keyboard Nav */}
      <AnimatePresence>
        {activeLightbox && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070506]/96 p-4 backdrop-blur-xl sm:p-8"
          >
            <div className="flex items-center justify-between">
              <div className="text-xs text-[#DFD5C3]">
                <span className="tabular-nums text-[#D9B668]">
                  {lightboxIndex + 1} / {galleryItems.length}
                </span>
                <span className="mx-2">·</span>
                <span className="font-display text-sm text-[#F6F1E7]">
                  {activeLightbox.memory.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label={t.close}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/70 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden py-4">
              {galleryItems.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous media"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + galleryItems.length) % galleryItems.length
                    )
                  }
                  className="absolute left-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#F6F1E7] backdrop-blur-md transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLightbox.asset.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                  transition={{ duration: 0.28, ease: CINEMA_EASE }}
                  className="flex max-h-[75vh] w-full items-center justify-center px-12"
                >
                  {activeLightbox.asset.type === 'photo' ? (
                    <img
                      src={activeLightbox.asset.displayUrl}
                      alt={activeLightbox.asset.caption || activeLightbox.memory.title}
                      referrerPolicy="no-referrer"
                      className="max-h-[75vh] max-w-full object-contain shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
                    />
                  ) : (
                    <video
                      src={activeLightbox.asset.displayUrl}
                      controls
                      autoPlay
                      playsInline
                      className="max-h-[75vh] max-w-full shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {galleryItems.length > 1 && (
                <button
                  type="button"
                  aria-label="Next media"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % galleryItems.length)
                  }
                  className="absolute right-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#F6F1E7] backdrop-blur-md transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs text-[#A8998C]">
                {activeLightbox.memory.eventDate}
                {activeLightbox.memory.location ? ` · ${activeLightbox.memory.location}` : ''}
              </p>
              {activeLightbox.asset.caption && (
                <p className="font-display mt-1 text-base italic text-[#F6F1E7]">
                  {activeLightbox.asset.caption}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
