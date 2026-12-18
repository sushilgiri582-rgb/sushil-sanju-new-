import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Camera, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BOOK_CHAPTERS } from '../data/chapters';
import { COPY, SITE_PAGES } from '../data/i18n';
import { Language, MemoryRecord, PageId } from '../types/story';
import { ChapterStoryArtIllustration } from './ChapterStoryArt';
import {
  ChapterFilterId,
  ChapterMediaSummary,
  getChapterMediaSummary,
  matchesChapterFilter,
  matchesChapterSearch,
} from './ChronicleChaptersSection';
import { DirectPhotoImage, DirectVideoPoster } from './MediaGalleryPrimitives';

interface ChapterDrawerProps {
  open: boolean;
  activePage: PageId;
  activeChapterNumber: number;
  language: Language;
  publishedMemories: MemoryRecord[];
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onSelectChapter: (chapterNumber: number) => void;
  onToggleLanguage: (lang: Language) => void;
}

const DRAWER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ChapterDrawer({
  open,
  activePage,
  activeChapterNumber,
  language,
  publishedMemories,
  onClose,
  onNavigate,
  onSelectChapter,
  onToggleLanguage,
}: ChapterDrawerProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const [filterId, setFilterId] = useState<ChapterFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const summariesByChapter = useMemo(() => {
    const map = new Map<number, ChapterMediaSummary>();
    for (const ch of BOOK_CHAPTERS) {
      map.set(ch.number, getChapterMediaSummary(ch.number, publishedMemories));
    }
    return map;
  }, [publishedMemories]);

  const filteredChapters = useMemo(
    () =>
      BOOK_CHAPTERS.filter((ch) => {
        const s = summariesByChapter.get(ch.number)!;
        return (
          matchesChapterFilter(ch, filterId, s) && matchesChapterSearch(ch, searchQuery)
        );
      }),
    [summariesByChapter, filterId, searchQuery]
  );

  const activeChapter =
    BOOK_CHAPTERS.find((c) => c.number === activeChapterNumber) ?? BOOK_CHAPTERS[0];
  const progressPercent = Math.round((activeChapter.number / BOOK_CHAPTERS.length) * 100);

  const filterTabs: Array<{ id: ChapterFilterId; en: string; ne: string }> = [
    { id: 'all', en: 'All 23', ne: 'सबै २३' },
    { id: 'has-media', en: 'Has Media', ne: 'मिडिया' },
    { id: 'needs-review', en: 'Needs Review', ne: 'प्रतीक्षा' },
    { id: 'early-bond', en: 'Early Bond', ne: 'सुरुवात' },
    { id: 'distance', en: 'Distance', ne: 'दूरी' },
    { id: '2027', en: '2027', ne: '२०२७' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.15 : 0.28, ease: DRAWER_EASE }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0B090A]/97 backdrop-blur-xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(59,13,24,0.35),transparent_55%)]"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.34, ease: DRAWER_EASE }}
            className="relative z-10 mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-10"
          >
            {/* Drawer Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9B668]/20 pb-5">
              <div>
                <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
                  {t.chaptersIndex}
                </p>
                <h2 className="font-display mt-1 text-2xl font-medium text-[#F6F1E7] sm:text-3xl">
                  {t.brand}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                {/* Language Switcher */}
                <div
                  role="group"
                  aria-label={t.languageLabel}
                  className="flex border border-[#D9B668]/30 bg-[#161012] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('en')}
                    className={`min-h-[36px] px-3 text-xs font-medium transition-colors ${
                      language === 'en'
                        ? 'bg-[#D9B668] text-[#0B090A]'
                        : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLanguage('ne')}
                    className={`font-nepali min-h-[36px] px-3 text-xs font-medium transition-colors ${
                      language === 'ne'
                        ? 'bg-[#D9B668] text-[#0B090A]'
                        : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                    }`}
                  >
                    नेपाली
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.close}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Two-column Index: 9 Public Website Sections + Upgraded 23 Book Chapters */}
            <div className="mt-8 grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="mb-4 text-xs tracking-[0.2em] text-[#A8998C] uppercase">
                  {language === 'ne' ? 'नौ मुख्य खण्डहरू' : 'Nine Website Sections'}
                </p>
                <div className="divide-y divide-[#D9B668]/15 border-t border-b border-[#D9B668]/15">
                  {SITE_PAGES.map((item, idx) => {
                    const isCurrent = activePage === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: Math.min(idx * 0.025, 0.2) }}
                        onClick={() => {
                          onNavigate(item.id);
                          onClose();
                        }}
                        className="group flex w-full items-baseline justify-between gap-4 py-3 text-left transition-colors hover:bg-[#3B0D18]/25"
                      >
                        <div className="flex items-baseline gap-3.5 px-2">
                          <span className="tabular-nums text-xs text-[#D9B668]">
                            {item.roman}.
                          </span>
                          <div>
                            <span
                              className={`font-display block text-lg transition-colors ${
                                isCurrent
                                  ? 'text-[#D9B668]'
                                  : 'text-[#F6F1E7] group-hover:text-[#D9B668]'
                              }`}
                            >
                              {language === 'ne' ? item.labelNe : item.labelEn}
                            </span>
                            <p className="mt-0.5 text-[11px] text-[#A8998C]">
                              {language === 'ne' ? item.subtitleNe : item.subtitleEn}
                            </p>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs tracking-[0.2em] text-[#A8998C] uppercase">
                    {language === 'ne'
                      ? 'पुस्तकका २३ अध्यायहरू'
                      : 'Digital Book — Twenty-Three Chapters'}
                  </p>
                  <span className="tabular-nums text-xs text-[#D9B668]">
                    {language === 'ne'
                      ? `सक्रिय ${String(activeChapter.number).padStart(2, '0')} / २३`
                      : `Active Ch. ${String(activeChapter.number).padStart(2, '0')} / 23`}
                  </span>
                </div>

                {/* Drawer Chapter Progress Bar */}
                <div className="mt-2.5 h-1 w-full overflow-hidden bg-[#181012]">
                  <div
                    className="h-full bg-gradient-to-r from-[#8B6B2E] via-[#D9B668] to-[#F2D99B] transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {/* Drawer Compact Search & Filter Bar */}
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1">
                    {filterTabs.map((tab) => {
                      const active = filterId === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilterId(tab.id)}
                          className={`min-h-[34px] shrink-0 whitespace-nowrap border px-2.5 text-[11px] transition-colors ${
                            active
                              ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                              : 'border-[#D9B668]/20 bg-[#140C0E] text-[#DFD5C3] hover:border-[#D9B668]/50'
                          }`}
                        >
                          {language === 'ne' ? tab.ne : tab.en}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-48">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A8998C]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={language === 'ne' ? 'खोज्नुहोस्...' : 'Jump or search...'}
                      aria-label={language === 'ne' ? 'अध्याय खोज्नुहोस्' : 'Filter chapters'}
                      className="min-h-[34px] w-full border border-[#D9B668]/25 bg-[#140C0E] pr-2.5 pl-8 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Numbered Editorial Chapter Grid */}
                {filteredChapters.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {filteredChapters.map((chapter) => {
                      const selected =
                        activePage === 'our-story' && activeChapterNumber === chapter.number;
                      const summary = summariesByChapter.get(chapter.number)!;
                      const firstPhoto = summary.photos[0];

                      return (
                        <button
                          key={chapter.number}
                          type="button"
                          onClick={() => {
                            onSelectChapter(chapter.number);
                            onClose();
                          }}
                          className={`group flex flex-col justify-between border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                            selected
                              ? 'border-[#D9B668] bg-[#240911]/90'
                              : 'border-[#D9B668]/18 bg-[#140C0E]/90 hover:border-[#D9B668]/55'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="tabular-nums font-semibold text-[#D9B668]">
                                  {String(chapter.number).padStart(2, '0')}
                                </span>
                                <span className="text-[#D9B668]/40" aria-hidden="true">
                                  ·
                                </span>
                                <span className="truncate text-[#A8998C]">
                                  {selected
                                    ? language === 'ne'
                                      ? 'पढ्दै गरेको'
                                      : 'Active'
                                    : chapter.dateDisplay || chapter.era}
                                </span>
                              </div>
                              <p className="font-display mt-1.5 line-clamp-2 text-base leading-snug text-[#F6F1E7] group-hover:text-[#E6CB8E]">
                                {language === 'ne' ? chapter.titleNe : chapter.title}
                              </p>
                            </div>

                            {firstPhoto ? (
                              <div className="h-12 w-12 shrink-0 overflow-hidden border border-[#D9B668]/25">
                                <DirectPhotoImage
                                  asset={firstPhoto}
                                  alt={firstPhoto.caption || chapter.title}
                                  compact
                                />
                              </div>
                            ) : summary.videos.length > 0 ? (
                              <div className="h-12 w-12 shrink-0 overflow-hidden border border-[#D9B668]/25">
                                <DirectVideoPoster
                                  asset={summary.videos[0]}
                                  title={summary.videos[0].caption || chapter.title}
                                  language={language}
                                  compact
                                />
                              </div>
                            ) : (
                              <div className="h-12 w-12 shrink-0 overflow-hidden border border-[#D9B668]/25">
                                <ChapterStoryArtIllustration
                                  chapter={chapter}
                                  plateIndex={0}
                                />
                              </div>
                            )}
                          </div>

                          <div className="mt-2.5 flex items-center justify-between border-t border-[#D9B668]/12 pt-2 text-[11px]">
                            <span className="tabular-nums inline-flex items-center gap-1.5 text-[#A8998C]">
                              <Camera className="h-3 w-3 text-[#D9B668]/70" aria-hidden="true" />
                              {summary.totalMediaCount > 0 ? (
                                <span className="text-[#DFD5C3]">
                                  {summary.totalMediaCount}{' '}
                                  {language === 'ne' ? 'मिडिया' : 'verified media'}
                                </span>
                              ) : (
                                <span>
                                  {language === 'ne' ? '० मिडिया' : '0 verified media'}
                                </span>
                              )}
                            </span>

                            {summary.totalMediaCount < 3 && (
                              <span className="text-[#E6CB8E]/90">
                                {3 - summary.totalMediaCount} Story Art
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 border border-[#D9B668]/20 bg-[#140C0E] p-6 text-center text-xs text-[#A8998C]">
                    <p>
                      {language === 'ne'
                        ? 'यो फिल्टरमा कुनै अध्याय भेटिएन।'
                        : 'No chapters match the current filter.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterId('all');
                        setSearchQuery('');
                      }}
                      className="mt-3 border border-[#D9B668]/40 px-3 py-1.5 text-[#E6CB8E] hover:border-[#D9B668]"
                    >
                      {language === 'ne' ? 'सबै २३ देखाउनुहोस्' : 'Show All 23'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
