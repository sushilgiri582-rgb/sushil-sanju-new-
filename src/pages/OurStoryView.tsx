import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  Feather,
  FileText,
  Heart,
  Images,
  Loader2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import {
  buildChapterThreeSlots,
  StoryArtCard,
  StoryArtLightboxModal,
} from '../components/ChapterStoryArt';
import {
  getChapterMediaSummary,
  getChapterMoodLabel,
} from '../components/ChronicleChaptersSection';
import {
  DirectMediaLightbox,
  DirectPhotoImage,
  DirectVideoPoster,
  GalleryMediaEntry,
  HoverExpandHint,
  getPublicMemoryDisplayMeta,
  isSuppressedAutoLabel,
  normalizeMemoryAssets,
  sanitizePublicMediaText,
} from '../components/MediaGalleryPrimitives';
import { BOOK_CHAPTERS, STORY_INVENTORY } from '../data/chapters';
import { COPY } from '../data/i18n';
import { smoothScrollToTop } from '../hooks/useLenisScroll';
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import { Language, MemoryRecord, PageId } from '../types/story';

interface OurStoryViewProps {
  language: Language;
  activeChapterNumber: number;
  publishedMemories: MemoryRecord[];
  onSelectChapter: (chapterNumber: number) => void;
  onNavigate: (page: PageId) => void;
  onToggleLanguage: (lang: Language) => void;
}

const STORY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function OurStoryView({
  language,
  activeChapterNumber,
  publishedMemories,
  onSelectChapter,
  onNavigate,
  onToggleLanguage,
}: OurStoryViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const { publicNotes } = useViewerMemoryNotes();
  const chapter =
    BOOK_CHAPTERS.find((c) => c.number === activeChapterNumber) ?? BOOK_CHAPTERS[0];

  const prevChapter = BOOK_CHAPTERS.find((c) => c.number === chapter.number - 1);
  const nextChapter = BOOK_CHAPTERS.find((c) => c.number === chapter.number + 1);

  const chapterMedia = getChapterMediaSummary(chapter.number, publishedMemories);
  const chapterSlots = useMemo(
    () => buildChapterThreeSlots(chapter, publishedMemories),
    [chapter, publishedMemories]
  );
  const linkedMemories = chapterMedia.memories;
  const linkedInventory = STORY_INVENTORY.filter(
    (item) => item.proposedChapterNumber === chapter.number
  );

  const paragraphs =
    language === 'ne' && chapter.paragraphsNe?.length
      ? chapter.paragraphsNe
      : chapter.paragraphs;

  const progressPercent = Math.round((chapter.number / BOOK_CHAPTERS.length) * 100);
  const moodLabel = getChapterMoodLabel(chapter.number, language);

  const [poeticNote, setPoeticNote] = useState<{
    chapter: number;
    language: Language;
    text: string;
    mode: 'poetic' | 'remix';
  } | null>(null);
  const [poeticLoading, setPoeticLoading] = useState<'poetic' | 'remix' | null>(null);
  const [poeticError, setPoeticError] = useState<string | null>(null);
  const [chapterMediaFilter, setChapterMediaFilter] = useState<'all' | 'photo' | 'video'>(
    'all'
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [storyArtPlateIndex, setStoryArtPlateIndex] = useState<0 | 1 | 2 | null>(null);

  const chapterMediaEntries = chapterSlots.allVerified;

  const visibleLightboxEntries = useMemo(() => {
    if (chapterMediaFilter === 'all') return chapterMediaEntries;
    return chapterMediaEntries.filter((e) => e.mediaKind === chapterMediaFilter);
  }, [chapterMediaEntries, chapterMediaFilter]);

  const openLightboxForAsset = (assetId: string) => {
    const targetList =
      visibleLightboxEntries.length > 0 ? visibleLightboxEntries : chapterMediaEntries;
    const found = targetList.findIndex((e) => e.asset.id === assetId);
    if (found >= 0) {
      setLightboxIndex(found);
      return;
    }
    setChapterMediaFilter('all');
    const allIdx = chapterMediaEntries.findIndex((e) => e.asset.id === assetId);
    if (allIdx >= 0) {
      setLightboxIndex(allIdx);
    }
  };

  useEffect(() => {
    setPoeticError(null);
    setChapterMediaFilter('all');
    setLightboxIndex(null);
    setStoryArtPlateIndex(null);
  }, [chapter.number, language]);

  const handleGeneratePoetic = async (mode: 'poetic' | 'remix') => {
    setPoeticLoading(mode);
    setPoeticError(null);
    try {
      const res = await fetch('/api/chapters/poetic-line', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterNumber: chapter.number,
          title: chapter.title,
          titleNe: chapter.titleNe,
          era: chapter.era,
          nepaliExpression: chapter.nepaliExpression ?? '',
          language,
          mode,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          language === 'ne'
            ? 'यस होस्टिङ वातावरणमा काव्यात्मक सेवा उपलब्ध छैन।'
            : 'Poetic line endpoint is unavailable on this static host.'
        );
      }
      const data = (await res.json()) as { line?: string; error?: string };
      if (!res.ok || !data.line) {
        throw new Error(data.error || 'Unable to generate poetic reflection.');
      }
      setPoeticNote({
        chapter: chapter.number,
        language,
        text: data.line,
        mode,
      });
    } catch (err) {
      setPoeticError(
        err instanceof Error ? err.message : 'Unable to generate poetic reflection.'
      );
    } finally {
      setPoeticLoading(null);
    }
  };

  const jumpToChapterMedia = () => {
    if (linkedMemories.length > 0 && typeof document !== 'undefined') {
      const el = document.getElementById('chapter-linked-media');
      if (el) {
        el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }
    }
    onNavigate('our-memories');
  };

  return (
    <div className="relative text-[#1D1214]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#F5EFE4]"
      />

      {/* Warm Archival Book Header */}
      <section className="relative overflow-hidden border-b border-[#1D1214]/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#EBE1D0]/75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_85%_15%,rgba(82,19,34,0.08),transparent_55%)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          {/* Top Reader Utility Row: Chapter Counter + Bilingual Switcher + Quick Links */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1D1214]/12 pb-5">
            <p className="text-xs font-medium tracking-[0.26em] text-[#521322] uppercase">
              {language === 'ne' ? 'अध्याय' : 'Chapter'}{' '}
              <span className="tabular-nums">
                {String(chapter.number).padStart(2, '0')} / {BOOK_CHAPTERS.length}
              </span>{' '}
              · {chapter.era}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label={t.languageLabel}
                className="inline-flex border border-[#521322]/25 bg-[#FFFFFF]/80 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleLanguage('en')}
                  className={`min-h-[34px] px-3 text-xs font-medium transition-colors ${
                    language === 'en'
                      ? 'bg-[#521322] text-[#F6F1E7]'
                      : 'text-[#5B484B] hover:text-[#1D1214]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLanguage('ne')}
                  className={`font-nepali min-h-[34px] px-3 text-xs font-medium transition-colors ${
                    language === 'ne'
                      ? 'bg-[#521322] text-[#F6F1E7]'
                      : 'text-[#5B484B] hover:text-[#1D1214]'
                  }`}
                >
                  नेपाली
                </button>
              </div>

              <button
                type="button"
                onClick={jumpToChapterMedia}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#521322]/25 bg-[#FFFFFF]/70 px-3 text-xs font-medium text-[#521322] transition-colors hover:border-[#521322] hover:bg-[#FFFFFF]"
              >
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                  {chapterMedia.totalMediaCount > 0
                    ? language === 'ne'
                      ? `सम्बन्धित सम्झना (${chapterMedia.totalMediaCount})`
                      : `Related Memories (${chapterMedia.totalMediaCount})`
                    : language === 'ne'
                    ? 'ग्यालरी हेर्नुहोस्'
                    : 'Related Memories'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('our-journey')}
                className="text-xs font-medium tracking-wider text-[#521322] underline decoration-[#521322]/40 underline-offset-4 transition-colors hover:text-[#1D1214]"
              >
                {language === 'ne' ? 'समयरेखा' : 'Timeline'}
              </button>
            </div>
          </div>

          <motion.div
            key={`hdr-${chapter.number}-${language}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: STORY_EASE }}
          >
            <h1 className="font-display text-balance mt-6 max-w-4xl text-4xl leading-[1.1] font-medium text-[#1D1214] sm:text-5xl lg:text-6xl">
              {language === 'ne' ? chapter.titleNe : chapter.title}
            </h1>

            <p className="font-nepali mt-3 text-lg text-[#5B484B]">
              {language === 'ne' ? chapter.title : chapter.titleNe}
            </p>
          </motion.div>

          {/* Verified Metadata, Mood/Era & Media Count Row (Zero Pills) */}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#1D1214]/12 pt-5 text-xs text-[#5B484B]">
            <span className="font-medium text-[#521322]">
              {moodLabel}
            </span>
            {chapter.dateDisplay && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#521322]" aria-hidden="true" />
                <span>{chapter.dateDisplay}</span>
              </span>
            )}
            {chapter.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#521322]" aria-hidden="true" />
                <span>{chapter.location}</span>
              </span>
            )}
            {chapter.sourceReference && (
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#521322]" aria-hidden="true" />
                <span>{chapter.sourceReference}</span>
              </span>
            )}
            <span className="tabular-nums inline-flex items-center gap-1.5 text-[#521322]">
              {chapterSlots.verifiedCount > 0 ? (
                <>
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {language === 'ne'
                      ? `${chapterSlots.verifiedPhotoCount} तस्बिर · ${chapterSlots.verifiedVideoCount} भिडियो${
                          chapterSlots.storyArtCount > 0
                            ? ` · ${chapterSlots.storyArtCount} Story Art`
                            : ''
                        }`
                      : `${chapterSlots.verifiedPhotoCount} ${
                          chapterSlots.verifiedPhotoCount === 1 ? 'Photo' : 'Photos'
                        } · ${chapterSlots.verifiedVideoCount} ${
                          chapterSlots.verifiedVideoCount === 1 ? 'Video' : 'Videos'
                        }${
                          chapterSlots.storyArtCount > 0
                            ? ` · ${chapterSlots.storyArtCount} Story Art`
                            : ''
                        }`}
                  </span>
                </>
              ) : (
                <>
                  <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {language === 'ne'
                      ? '० प्रमाणित मिडिया · ३ Story Art'
                      : '0 Verified Media · 3 Story Art'}
                  </span>
                </>
              )}
            </span>
          </div>

          {/* Reader Toolbar: Previous / Chapter Jump Selector / Next + Progress Bar */}
          <div className="mt-6 flex flex-col gap-3 border border-[#1D1214]/15 bg-[#FFFFFF]/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => {
                  if (!prevChapter) return;
                  onSelectChapter(prevChapter.number);
                  smoothScrollToTop(prefersReducedMotion ?? false);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#1D1214]/15 bg-[#F5EFE4] px-3 text-xs font-medium text-[#1D1214] transition-colors hover:border-[#521322] disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'ne' ? 'अघिल्लो' : 'Previous'}</span>
              </button>

              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => {
                  if (!nextChapter) return;
                  onSelectChapter(nextChapter.number);
                  smoothScrollToTop(prefersReducedMotion ?? false);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#1D1214]/15 bg-[#F5EFE4] px-3 text-xs font-medium text-[#1D1214] transition-colors hover:border-[#521322] disabled:opacity-40"
              >
                <span>{language === 'ne' ? 'अर्को' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 items-center gap-2 sm:max-w-md">
              <label
                htmlFor="chapter-jump-select"
                className="shrink-0 text-[11px] font-medium tracking-wider text-[#5B484B] uppercase"
              >
                {language === 'ne' ? 'अध्याय छान्नुहोस्' : 'Jump to'}
              </label>
              <select
                id="chapter-jump-select"
                value={chapter.number}
                onChange={(e) => {
                  onSelectChapter(Number(e.target.value));
                  smoothScrollToTop(prefersReducedMotion ?? false);
                }}
                className="min-h-[38px] w-full border border-[#1D1214]/20 bg-[#FFFFFF] px-2.5 text-xs text-[#1D1214] focus:border-[#521322] focus:outline-none"
              >
                {BOOK_CHAPTERS.map((ch) => {
                  const summary = getChapterMediaSummary(ch.number, publishedMemories);
                  const suffix =
                    summary.totalMediaCount > 0 ? ` (${summary.totalMediaCount})` : '';
                  return (
                    <option key={ch.number} value={ch.number}>
                      {String(ch.number).padStart(2, '0')} ·{' '}
                      {language === 'ne' ? ch.titleNe : ch.title}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={chapter.number}
            aria-valuemin={1}
            aria-valuemax={BOOK_CHAPTERS.length}
            aria-label="Book chapter progress"
            className="mt-3 h-1 w-full overflow-hidden bg-[#1D1214]/12"
          >
            <div
              className="h-full bg-[#521322] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Asymmetric Reading Canvas (70% Manuscript / 30% Chapter Index Sidebar) */}
      <section className="relative z-10 mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            <motion.article
              key={`${chapter.number}-${language}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={{ duration: 0.38, ease: STORY_EASE }}
            >
              {chapter.nepaliExpression && (
                <motion.blockquote
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06, ease: STORY_EASE }}
                  className="mb-10 max-w-prose border-y border-[#521322]/25 py-6 text-center"
                >
                  <p className="font-nepali text-lg leading-relaxed italic text-[#521322]">
                    “{chapter.nepaliExpression}”
                  </p>
                </motion.blockquote>
              )}

              {paragraphs.length > 0 ? (
                <div className="max-w-prose space-y-6 text-base leading-[1.9] text-[#1D1214] sm:text-[17px]">
                  {paragraphs.map((para, idx) => (
                    <motion.p
                      key={`${chapter.number}-${language}-${idx}`}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.48,
                        delay: prefersReducedMotion ? 0 : 0.1 + idx * 0.08,
                        ease: STORY_EASE,
                      }}
                      className={
                        idx === 0
                          ? 'first-letter:font-display first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:text-5xl first-letter:leading-none first-letter:font-medium first-letter:text-[#521322]'
                          : ''
                      }
                    >
                      {para}
                    </motion.p>
                  ))}
                </div>
              ) : (
                <div className="max-w-prose border border-[#1D1214]/15 bg-[#FFFFFF]/65 p-8 sm:p-10">
                  <div className="flex items-center gap-3 text-[#521322]">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                    <span className="text-xs font-medium tracking-[0.2em] uppercase">
                      {t.awaitingManuscriptBadge}
                    </span>
                  </div>

                  <h2 className="font-display mt-4 text-2xl font-medium text-[#1D1214]">
                    {t.archivalIntegrityTitle}
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[#5B484B]">
                    {t.awaitingManuscriptNote}
                  </p>
                </div>
              )}

              {/* Optional Creative Keepsake: Generate Poetic Line / Remix Note */}
              <div className="mt-10 max-w-prose border border-[#521322]/20 bg-[#FFFFFF]/65 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-[#521322] uppercase">
                      <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {language === 'ne'
                          ? 'वैकल्पिक काव्यात्मक टिप्पणी'
                          : 'Optional Poetic Keepsake'}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#5B484B]">
                      {language === 'ne'
                        ? 'अध्यायको शीर्षक र भावमा आधारित कोमल क्याप्सन (कुनै मिति वा घटना थपिँदैन)।'
                        : 'Drafts a lyrical reflection from this chapter’s title & mood without altering real dates or facts.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={poeticLoading !== null}
                      onClick={() => void handleGeneratePoetic('poetic')}
                      className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#521322] px-3.5 text-xs font-medium text-[#F6F1E7] transition-colors hover:bg-[#3B0D18] disabled:opacity-55"
                    >
                      {poeticLoading === 'poetic' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Feather className="h-3.5 w-3.5 text-[#E6CB8E]" aria-hidden="true" />
                      )}
                      <span>
                        {language === 'ne' ? 'काव्यात्मक पङ्क्ति रच्नुहोस्' : 'Generate Poetic Line'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={poeticLoading !== null}
                      onClick={() => void handleGeneratePoetic('remix')}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#521322]/30 bg-[#F5EFE4] px-3.5 text-xs font-medium text-[#521322] transition-colors hover:border-[#521322] hover:bg-[#FFFFFF] disabled:opacity-55"
                    >
                      {poeticLoading === 'remix' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{language === 'ne' ? 'नयाँ भावमा रिमिक्स' : 'Remix Note'}</span>
                    </button>
                  </div>
                </div>

                {poeticNote &&
                  poeticNote.chapter === chapter.number &&
                  poeticNote.language === language && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 border-t border-[#521322]/15 pt-4"
                    >
                      <p
                        className={`text-base leading-relaxed italic text-[#1D1214] ${
                          language === 'ne' ? 'font-nepali' : 'font-display text-lg'
                        }`}
                      >
                        “{poeticNote.text}”
                      </p>
                    </motion.div>
                  )}

                {poeticError && (
                  <p className="mt-3 border-t border-[#521322]/15 pt-3 text-xs text-[#7B1E2E]">
                    {poeticError}
                  </p>
                )}
              </div>

              {/* 3-Slot Chapter Media Strip Preview (Verified Firestore Media + Story Art Fallback) */}
              <div className="mt-10 max-w-prose border border-[#1D1214]/15 bg-[#FFFFFF]/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium tracking-[0.16em] text-[#521322] uppercase">
                    {language === 'ne' ? 'तस्बिर र भिडियो स्ट्रिप' : 'Chapter Media Strip'}
                  </span>
                  <span className="tabular-nums text-[#5B484B]">
                    {chapterSlots.verifiedCount > 0
                      ? chapterSlots.storyArtCount > 0
                        ? language === 'ne'
                          ? `${chapterSlots.verifiedPhotoCount} तस्बिर · ${chapterSlots.verifiedVideoCount} भिडियो · ${chapterSlots.storyArtCount} कथा कला`
                          : `${chapterSlots.verifiedPhotoCount} Photos · ${chapterSlots.verifiedVideoCount} Videos · ${chapterSlots.storyArtCount} Story Art`
                        : language === 'ne'
                        ? `${chapterSlots.verifiedPhotoCount} तस्बिर · ${chapterSlots.verifiedVideoCount} भिडियो`
                        : `${chapterSlots.verifiedPhotoCount} Photos · ${chapterSlots.verifiedVideoCount} Videos`
                      : language === 'ne'
                      ? '३ कथा कला (Story Art)'
                      : '3 Story Art Plates'}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {chapterSlots.slots.map((slot) =>
                    slot.kind === 'verified' ? (
                      <button
                        key={slot.slotKey}
                        type="button"
                        onClick={() => openLightboxForAsset(slot.entry.asset.id)}
                        className="group relative aspect-[4/3] overflow-hidden border border-[#1D1214]/15 bg-[#0B090A]"
                      >
                        {slot.entry.mediaKind === 'photo' ? (
                          <DirectPhotoImage
                            asset={slot.entry.asset}
                            memory={slot.entry.memory}
                            alt={slot.entry.asset.caption || chapter.title}
                            compact
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <DirectVideoPoster
                            asset={slot.entry.asset}
                            memory={slot.entry.memory}
                            title={slot.entry.asset.caption || chapter.title}
                            language={language}
                            compact
                          />
                        )}
                      </button>
                    ) : (
                      <StoryArtCard
                        key={slot.slotKey}
                        chapter={slot.chapter}
                        plateIndex={slot.plateIndex}
                        language={language}
                        compact
                        onClick={() => setStoryArtPlateIndex(slot.plateIndex)}
                      />
                    )
                  )}
                </div>
              </div>

          {/* Linked Inventory Events */}
          {linkedInventory.length > 0 && (
            <div className="mt-12 border-t border-[#1D1214]/15 pt-10">
              <p className="text-xs font-medium tracking-[0.2em] text-[#521322] uppercase">
                {language === 'ne' ? 'प्रमाणित घटना सूची' : 'Verified Chapter Events'}
              </p>
              <div className="mt-5 space-y-4">
                {linkedInventory.map((ev, idx) => (
                  <CinemaReveal
                    key={ev.id}
                    delay={Math.min(idx * 0.05, 0.2)}
                    className="border border-[#1D1214]/12 bg-[#FFFFFF]/65 p-6 shadow-[0_2px_12px_rgba(29,18,20,0.03)]"
                  >
                    <p className="text-xs text-[#5B484B]">
                      {ev.dateDisplay} · {ev.location} · {ev.sourceReference}
                    </p>
                    <h3 className="font-display mt-1.5 text-xl font-medium text-[#1D1214]">
                      {language === 'ne' && ev.eventTitleNe ? ev.eventTitleNe : ev.eventTitle}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B484B]">
                      {language === 'ne' && ev.importantDetailsNe
                        ? ev.importantDetailsNe
                        : ev.importantDetails}
                    </p>
                  </CinemaReveal>
                ))}
              </div>
            </div>
          )}

          {/* Linked Published Memories (Photos & Videos) */}
          <div
            id="chapter-linked-media"
            className="mt-12 border-t border-[#1D1214]/15 pt-10"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-medium text-[#1D1214]">
                  {language === 'ne'
                    ? 'सम्बन्धित तस्बिर र भिडियोहरू'
                    : 'Linked Photographs & Videos'}
                </h3>
                <p className="tabular-nums mt-1 text-xs text-[#5B484B]">
                  {chapterSlots.verifiedCount > 0
                    ? chapterSlots.storyArtCount > 0
                      ? language === 'ne'
                        ? `${chapterSlots.verifiedPhotoCount} प्रमाणित तस्बिर · ${chapterSlots.verifiedVideoCount} भिडियो · ${chapterSlots.storyArtCount} Story Art`
                        : `${chapterSlots.verifiedPhotoCount} verified photo(s) · ${chapterSlots.verifiedVideoCount} video(s) · ${chapterSlots.storyArtCount} Story Art`
                      : language === 'ne'
                      ? `${chapterSlots.verifiedPhotoCount} प्रमाणित तस्बिर · ${chapterSlots.verifiedVideoCount} भिडियो`
                      : `${chapterSlots.verifiedPhotoCount} verified photo(s) · ${chapterSlots.verifiedVideoCount} video(s)`
                    : language === 'ne'
                    ? '० प्रमाणित मिडिया · ३ अध्याय कथा कला (Story Art)'
                    : '0 verified media · 3 Story Art visual plates'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {chapterMediaEntries.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Filter chapter media"
                    className="inline-flex items-center gap-1.5"
                  >
                    {(
                      [
                        {
                          id: 'all',
                          labelEn: 'All',
                          labelNe: 'सबै',
                          count: chapterMediaEntries.length,
                        },
                        {
                          id: 'photo',
                          labelEn: 'Photos',
                          labelNe: 'तस्बिर',
                          count: chapterMedia.photos.length,
                        },
                        {
                          id: 'video',
                          labelEn: 'Videos',
                          labelNe: 'भिडियो',
                          count: chapterMedia.videos.length,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = chapterMediaFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setChapterMediaFilter(tab.id);
                            setLightboxIndex(null);
                          }}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[#521322] bg-[#521322] text-[#F6F1E7]'
                              : 'border-[#521322]/25 bg-[#FFFFFF]/80 text-[#5B484B] hover:border-[#521322] hover:text-[#1D1214]'
                          }`}
                        >
                          <span>{language === 'ne' ? tab.labelNe : tab.labelEn}</span>
                          <span className="tabular-nums opacity-80">{tab.count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('our-memories')}
                  className="text-xs font-medium text-[#521322] underline underline-offset-4 hover:text-[#1D1214]"
                >
                  {language === 'ne' ? 'सम्झना ग्यालरी हेर्नुहोस्' : 'Open Visual Gallery'}
                </button>
              </div>
            </div>

            {linkedMemories.length > 0 && (
              <div className="mt-6 space-y-6">
                {linkedMemories.map((mem) => {
                  const normalized = normalizeMemoryAssets(mem);
                  const visiblePhotos =
                    chapterMediaFilter === 'video' ? [] : normalized.photos;
                  const visibleVideos =
                    chapterMediaFilter === 'photo' ? [] : normalized.videos;

                  if (visiblePhotos.length === 0 && visibleVideos.length === 0) {
                    return null;
                  }

                  const leadMeta = getPublicMemoryDisplayMeta(
                    mem,
                    language,
                    normalized.all[0]?.asset,
                    publicNotes
                  );
                  const cleanTitle = leadMeta.title;
                  const cleanDesc = sanitizePublicMediaText(
                    language === 'ne' && mem.descriptionNe
                      ? mem.descriptionNe
                      : mem.description
                  );

                  return (
                    <div
                      key={mem.id}
                      className="border border-[#1D1214]/15 bg-[#FFFFFF]/75 p-6"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5B484B]">
                        <span className="tabular-nums">{mem.eventDate}</span>
                        {leadMeta.location && (
                          <span className="inline-flex items-center gap-1">
                            <span aria-hidden="true">·</span>
                            <MapPin className="h-3 w-3 text-[#521322]" aria-hidden="true" />
                            <span>{leadMeta.location}</span>
                          </span>
                        )}
                        {leadMeta.feeling && (
                          <span className="inline-flex items-center gap-1 text-[#521322]">
                            <span aria-hidden="true">·</span>
                            <Heart className="h-3 w-3" aria-hidden="true" />
                            <span>{leadMeta.feeling}</span>
                          </span>
                        )}
                      </div>
                      <h4 className="font-display mt-1 text-xl text-[#1D1214]">
                        {cleanTitle}
                      </h4>
                      {leadMeta.note ? (
                        <p className="mt-1.5 text-sm leading-relaxed italic text-[#5B484B]">
                          “{leadMeta.note}”
                        </p>
                      ) : cleanDesc ? (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#5B484B]">
                          {cleanDesc}
                        </p>
                      ) : null}

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {visiblePhotos.map((entry, pIdx) => {
                          const rawCap = sanitizePublicMediaText(entry.asset.caption);
                          const caption = isSuppressedAutoLabel(rawCap) ? '' : rawCap;
                          return (
                            <ArchivalMediaFrame key={entry.asset.id} delay={pIdx * 0.05}>
                              <figure className="group overflow-hidden border border-[#1D1214]/12 bg-[#0B090A]">
                                <button
                                  type="button"
                                  onClick={() => openLightboxForAsset(entry.asset.id)}
                                  className="relative block aspect-[4/3] w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-[#521322]"
                                >
                                  <DirectPhotoImage
                                    asset={entry.asset}
                                    memory={mem}
                                    alt={caption || cleanTitle}
                                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                  />
                                  <HoverExpandHint />
                                </button>
                                {caption && (
                                  <figcaption className="font-display bg-[#FFFFFF] px-3 py-2 text-xs italic text-[#5B484B]">
                                    {caption}
                                  </figcaption>
                                )}
                              </figure>
                            </ArchivalMediaFrame>
                          );
                        })}
                        {visibleVideos.map((entry, vIdx) => {
                          const rawCap = sanitizePublicMediaText(entry.asset.caption);
                          const caption = isSuppressedAutoLabel(rawCap) ? '' : rawCap;
                          return (
                            <ArchivalMediaFrame key={entry.asset.id} delay={vIdx * 0.05}>
                              <figure className="group overflow-hidden border border-[#1D1214]/12 bg-[#0B090A]">
                                <button
                                  type="button"
                                  onClick={() => openLightboxForAsset(entry.asset.id)}
                                  aria-label={
                                    language === 'ne'
                                      ? `भिडियो प्ले गर्नुहोस्: ${cleanTitle}`
                                      : `Play video: ${cleanTitle}`
                                  }
                                  className="relative block aspect-[4/3] w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-[#521322]"
                                >
                                  <DirectVideoPoster
                                    asset={entry.asset}
                                    memory={mem}
                                    title={caption || cleanTitle || entry.asset.fileName}
                                    language={language}
                                  />
                                </button>
                                {caption && (
                                  <figcaption className="font-display bg-[#FFFFFF] px-3 py-2 text-xs italic text-[#5B484B]">
                                    {caption}
                                  </figcaption>
                                )}
                              </figure>
                            </ArchivalMediaFrame>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Fill any remaining chapter visual slots up to 3 with tailored Story Art */}
            {chapterSlots.remainingStoryArtPlates.length > 0 &&
              (chapterMediaFilter === 'all' || chapterSlots.verifiedCount === 0) && (
                <div className="mt-6">
                  {chapterSlots.verifiedCount > 0 && (
                    <p className="mb-3 text-xs tracking-[0.16em] text-[#521322] uppercase">
                      {language === 'ne'
                        ? 'पूरक अध्याय कथा कला (Story Art)'
                        : 'Companion Chapter Story Art'}
                    </p>
                  )}
                  <div
                    className={`grid gap-4 ${
                      chapterSlots.remainingStoryArtPlates.length === 1
                        ? 'sm:grid-cols-2'
                        : chapterSlots.remainingStoryArtPlates.length === 2
                        ? 'sm:grid-cols-2'
                        : 'sm:grid-cols-3'
                    }`}
                  >
                    {chapterSlots.remainingStoryArtPlates.map((plateIdx) => (
                      <StoryArtCard
                        key={`linked-art-${chapter.number}-${plateIdx}`}
                        chapter={chapter}
                        plateIndex={plateIdx}
                        language={language}
                        onClick={() => setStoryArtPlateIndex(plateIdx)}
                      />
                    ))}
                  </div>
                </div>
              )}
          </div>

          {/* Previous / Next Chapter Pagination */}
          <nav
            aria-label="Chapter pagination"
            className="mt-14 flex flex-col justify-between gap-4 border-t border-[#1D1214]/20 pt-8 sm:flex-row"
          >
            {prevChapter ? (
              <button
                type="button"
                onClick={() => {
                  onSelectChapter(prevChapter.number);
                  smoothScrollToTop(prefersReducedMotion ?? false);
                }}
                className="group flex flex-col items-start border border-[#1D1214]/15 bg-[#FFFFFF]/65 px-5 py-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#521322] hover:bg-[#FFFFFF]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-[#521322]">
                  <ArrowLeft
                    className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                  <span>{t.previousChapter}</span>
                </span>
                <span className="font-display mt-1 text-lg text-[#1D1214]">
                  {String(prevChapter.number).padStart(2, '0')}.{' '}
                  {language === 'ne' ? prevChapter.titleNe : prevChapter.title}
                </span>
              </button>
            ) : (
              <div />
            )}

            {nextChapter ? (
              <button
                type="button"
                onClick={() => {
                  onSelectChapter(nextChapter.number);
                  smoothScrollToTop(prefersReducedMotion ?? false);
                }}
                className="group flex flex-col items-end border border-[#1D1214]/15 bg-[#FFFFFF]/65 px-5 py-4 text-right transition-all duration-300 hover:-translate-y-0.5 hover:border-[#521322] hover:bg-[#FFFFFF]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-[#521322]">
                  <span>{t.nextChapter}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
                <span className="font-display mt-1 text-lg text-[#1D1214]">
                  {String(nextChapter.number).padStart(2, '0')}.{' '}
                  {language === 'ne' ? nextChapter.titleNe : nextChapter.title}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('christmas-2027')}
                className="group flex flex-col items-end border border-[#521322] bg-[#521322] px-5 py-4 text-right text-[#F6F1E7] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#3B0D18]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs text-[#E6CB8E]">
                  <span>{language === 'ne' ? 'अन्तिम उत्सव' : 'Final Chapter'}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
                <span className="font-display mt-1 text-lg">
                  {language === 'ne'
                    ? 'क्रिसमस र नयाँ वर्ष २०२७'
                    : 'Christmas & New Year 2027'}
                </span>
              </button>
            )}
          </nav>
            </motion.article>
          </AnimatePresence>
        </div>

        {/* Right Margin Rail: Complete 23-Chapter Index */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 border border-[#1D1214]/15 bg-[#EBE1D0]/65 p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-[#1D1214]/15 pb-3">
              <BookOpen className="h-4 w-4 text-[#521322]" aria-hidden="true" />
              <h2 className="text-xs font-medium tracking-[0.2em] text-[#521322] uppercase">
                {language === 'ne' ? 'सबै २३ अध्यायहरू' : 'All 23 Chapters'}
              </h2>
            </div>

            <div className="mt-3 max-h-[62vh] space-y-1 overflow-y-auto pr-1">
              {BOOK_CHAPTERS.map((ch) => {
                const isActive = ch.number === chapter.number;
                const summary = getChapterMediaSummary(ch.number, publishedMemories);
                return (
                  <button
                    key={ch.number}
                    type="button"
                    onClick={() => {
                      onSelectChapter(ch.number);
                      smoothScrollToTop(prefersReducedMotion ?? false);
                    }}
                    className={`flex w-full items-baseline justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#521322] text-[#F6F1E7]'
                        : 'text-[#1D1214]/80 hover:bg-[#1D1214]/8 hover:text-[#1D1214]'
                    }`}
                  >
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <span className="tabular-nums w-5 shrink-0 opacity-75">
                        {String(ch.number).padStart(2, '0')}
                      </span>
                      <span className="leading-snug">
                        {language === 'ne' ? ch.titleNe : ch.title}
                      </span>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 text-[10px] ${
                        isActive ? 'text-[#E6CB8E]' : 'text-[#5B484B]'
                      }`}
                    >
                      {summary.totalMediaCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </section>

      <DirectMediaLightbox
        items={
          visibleLightboxEntries.length > 0
            ? visibleLightboxEntries
            : chapterMediaEntries
        }
        activeIndex={lightboxIndex}
        language={language}
        onChangeIndex={setLightboxIndex}
      />

      <StoryArtLightboxModal
        chapter={chapter}
        plateIndex={storyArtPlateIndex}
        language={language}
        onChangePlate={setStoryArtPlateIndex}
      />
    </div>
  );
}
