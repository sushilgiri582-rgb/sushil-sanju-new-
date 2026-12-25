import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, BookOpen, Camera, Globe, Heart, MapPin, Sparkles } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import velvetBackdrop from '../assets/images/atmosphere_burgundy_velvet_1797568163317.jpg';
import { ChristmasCelebrationHero } from '../components/ChristmasCelebrationHero';
import { ChronicleChaptersSection } from '../components/ChronicleChaptersSection';
import { AmbientMotes, ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import { GiftsFromTheHeartSection } from '../components/GiftsFromTheHeartSection';
import { PreNewYear2027Section } from '../components/PreNewYear2027Section';
import {
  DirectMediaLightbox,
  DirectPhotoImage,
  GalleryMediaEntry,
  HoverExpandHint,
  getArchiveMediaStats,
  getPublicMemoryDisplayMeta,
  normalizeMemoryAssets,
} from '../components/MediaGalleryPrimitives';
import { BOOK_CHAPTERS } from '../data/chapters';
import { COPY, SITE_PAGES } from '../data/i18n';
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import { HeartGift, Language, MemoryRecord, PageId } from '../types/story';

gsap.registerPlugin(ScrollTrigger);

interface HomeViewProps {
  language: Language;
  activeChapterNumber: number;
  publishedMemories: MemoryRecord[];
  gifts: HeartGift[];
  onNavigate: (page: PageId) => void;
  onSelectChapter: (chapterNumber: number) => void;
  onToggleLanguage: (lang: Language) => void;
  onCelebrate: () => void;
  onReplayHeartIntro?: () => void;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomeView({
  language,
  activeChapterNumber,
  publishedMemories,
  gifts,
  onNavigate,
  onSelectChapter,
  onToggleLanguage,
  onCelebrate,
  onReplayHeartIntro,
}: HomeViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { publicNotes } = useViewerMemoryNotes();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      if (heroBgRef.current && heroSectionRef.current) {
        gsap.fromTo(
          heroBgRef.current,
          { scale: 1.06, yPercent: 0 },
          {
            scale: 1.14,
            yPercent: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      gsap.from('.home-volume-card', {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.home-volumes-grid',
          start: 'top 84%',
          once: true,
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const curatedPages = SITE_PAGES.filter((p) => p.id !== 'home');
  const archiveStats = useMemo(
    () => getArchiveMediaStats(publishedMemories),
    [publishedMemories]
  );
  const publishedMemoriesCount = archiveStats.memoryCount;

  const featuredHighlights = useMemo(() => {
    const items: GalleryMediaEntry[] = [];
    const seen = new Set<string>();
    for (const mem of publishedMemories) {
      const normalized = normalizeMemoryAssets(mem);
      for (const entry of normalized.photos) {
        const key = entry.driveFileId || entry.asset.displayUrl || entry.asset.id;
        if (key && !seen.has(key)) {
          seen.add(key);
          items.push(entry);
          break;
        }
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [publishedMemories]);

  const scrollToLoveStory = () => {
    if (typeof document !== 'undefined') {
      const target = document.getElementById('our-love-story-section');
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        return;
      }
    }
    onNavigate('our-story');
  };

  return (
    <div ref={rootRef}>
      {/* PART 1: CHRISTMAS 2026 CELEBRATION HERO */}
      <ChristmasCelebrationHero
        language={language}
        onToggleLanguage={onToggleLanguage}
        onCelebrate={onCelebrate}
        onContinueToLoveStory={scrollToLoveStory}
        onNavigate={onNavigate}
        onReplayHeartIntro={onReplayHeartIntro}
      />

      {/* PARTS 2 & 3: PRE-NEW-YEAR 2027 + OUR NEW BEGINNING + FINAL GREETING */}
      <PreNewYear2027Section
        language={language}
        onCelebrate={onCelebrate}
        onContinueToLoveStory={scrollToLoveStory}
      />

      {/* PREMIUM INTERACTIVE SECTION: Gifts From The Heart ❤️ */}
      <GiftsFromTheHeartSection
        language={language}
        gifts={gifts}
        publishedMemories={publishedMemories}
        onNavigate={onNavigate}
        onCelebrate={onCelebrate}
      />

      {/* SECOND SECTION (AFTER CELEBRATION): Original Our Love Story Opening */}
      <section
        id="our-love-story-section"
        ref={heroSectionRef}
        className="relative flex min-h-[82vh] items-end overflow-hidden border-b border-[#D9B668]/20 pb-16 pt-20 sm:items-center sm:py-24"
      >
        {/* Atmospheric people-free burgundy velvet candlelight backdrop with parallax */}
        <img
          ref={heroBgRef}
          src={velvetBackdrop}
          alt="Deep burgundy silk and warm candlelight cinema atmosphere"
          referrerPolicy="no-referrer"
          className="absolute inset-0 z-0 h-full w-full object-cover opacity-55 will-change-transform"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-gradient-to-t from-[#0B090A]/90 via-[#0B090A]/58 to-[#24070E]/55"
        />
        <div
          aria-hidden="true"
          className="cinema-vignette pointer-events-none absolute inset-0 z-0"
        />
        <div
          aria-hidden="true"
          className="cinema-grain pointer-events-none absolute inset-0 z-0"
        />

        {/* Gentle glowing ambient embers */}
        <AmbientMotes density="normal" />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: CINEMA_EASE }}
            className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#D9B668]/20 pb-4"
          >
            <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
              {language === 'ne'
                ? 'उत्सवपछि · हाम्रो वास्तविक प्रेम कथा'
                : `After the Celebration · ${t.heroEditionLine}`}
            </p>
            <span className="tabular-nums text-xs text-[#DFD5C3]/80">
              {language === 'ne' ? '२३ अध्याय · ५५ पृष्ठको दस्तावेज' : '23 Chapters · 55-Page Manuscript'}
            </span>
          </motion.div>

          <div className="max-w-3xl">
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.65, delay: 0.08, ease: CINEMA_EASE }}
              className="tabular-nums text-xs tracking-[0.32em] text-[#E6CB8E] uppercase sm:text-sm"
            >
              {t.heroYears} · {language === 'ne' ? 'सुशील र सञ्जु' : 'Sushil & Sanju'}
            </motion.p>

            <div className="mt-4 overflow-hidden">
              <motion.h2
                initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.8, delay: 0.16, ease: CINEMA_EASE }}
                className="font-display text-balance text-5xl leading-[1.03] font-medium tracking-tight text-[#F6F1E7] sm:text-7xl lg:text-8xl"
              >
                {t.heroTitle}
              </motion.h2>
            </div>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.34, ease: CINEMA_EASE }}
              className="font-display mt-3 text-2xl italic text-[#E6CB8E] sm:text-4xl"
            >
              {t.heroSubtitle}
            </motion.p>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.46, ease: CINEMA_EASE }}
              className="mt-6 max-w-xl text-base leading-relaxed text-[#DFD5C3] sm:text-lg"
            >
              {t.heroSummary}
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.58, ease: CINEMA_EASE }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <button
                type="button"
                onClick={() => onNavigate('our-story')}
                className="group inline-flex min-h-[48px] items-center gap-3 bg-[#D9B668] px-6 py-3 text-sm font-medium tracking-wide text-[#0B090A] shadow-[0_10px_28px_rgba(217,182,104,0.18)] transition-all duration-300 hover:bg-[#E6CB8E] hover:shadow-[0_12px_34px_rgba(217,182,104,0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{t.beginChronicle}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('christmas-2027')}
                className="inline-flex min-h-[48px] items-center gap-2 border border-[#D9B668]/45 bg-[#3B0D18]/50 px-6 py-3 text-sm font-medium tracking-wide text-[#F6F1E7] backdrop-blur-sm transition-all duration-300 hover:border-[#D9B668] hover:bg-[#3B0D18]/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
              >
                <span>{t.openInvitation}</span>
              </button>

              <button
                type="button"
                onClick={onCelebrate}
                className="inline-flex min-h-[48px] items-center gap-2 border border-[#D9B668]/30 bg-[#140C0E]/75 px-5 py-3 text-sm font-medium tracking-wide text-[#E6CB8E] backdrop-blur-sm transition-all duration-300 hover:border-[#D9B668] hover:text-[#F6F1E7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
              >
                <Sparkles className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'सम्झनाहरूको उत्सव मनाऔं'
                    : 'Celebrate Our Memories'}
                </span>
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4-Column Edition Overview Strip */}
      <section className="relative border-b border-[#D9B668]/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#120B0D]/72"
        />
        <div className="relative z-10 mx-auto grid max-w-6xl divide-y divide-[#D9B668]/15 px-5 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:px-8 lg:grid-cols-4">
          <CinemaReveal delay={0} className="py-7 sm:pr-6">
            <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
              {language === 'ne' ? 'अध्याय संरचना' : 'Chronicle Structure'}
            </p>
            <p className="font-display tabular-nums mt-2 text-2xl text-[#F6F1E7]">
              {language === 'ne' ? '२३ अध्याय' : `${BOOK_CHAPTERS.length} Chapters`}
            </p>
            <p className="mt-1 text-xs text-[#DFD5C3]/75">
              {language === 'ne' ? 'पहिलो भेटदेखि २०२७ सम्म' : 'From first encounter to 2027'}
            </p>
          </CinemaReveal>

          <CinemaReveal delay={0.07} className="py-7 sm:px-6">
            <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
              {language === 'ne' ? 'प्रकाशित अभिलेख' : 'Published Archive'}
            </p>
            <p className="font-display tabular-nums mt-2 text-2xl text-[#F6F1E7]">
              {publishedMemoriesCount}{' '}
              {language === 'ne'
                ? 'सम्झनाहरू'
                : publishedMemoriesCount === 1
                ? 'Memory'
                : 'Memories'}
            </p>
            <p className="tabular-nums mt-1 text-xs text-[#DFD5C3]/75">
              {language === 'ne'
                ? `${archiveStats.photoCount} तस्बिर · ${archiveStats.videoCount} भिडियो`
                : `${archiveStats.photoCount} ${
                    archiveStats.photoCount === 1 ? 'Photo' : 'Photos'
                  } · ${archiveStats.videoCount} ${
                    archiveStats.videoCount === 1 ? 'Video' : 'Videos'
                  }`}
            </p>
          </CinemaReveal>

          <CinemaReveal delay={0.14} className="py-7 sm:px-6">
            <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
              {language === 'ne' ? 'द्विभाषी अनुभव' : 'Bilingual Edition'}
            </p>
            <p className="font-display mt-2 flex items-center gap-2 text-2xl text-[#F6F1E7]">
              <Globe className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
              <span>English · नेपाली</span>
            </p>
            <p className="mt-1 text-xs text-[#DFD5C3]/75">
              {language === 'ne' ? 'भाव र भाषाको संरक्षण' : 'Preserving Nepali expressions'}
            </p>
          </CinemaReveal>

          <CinemaReveal delay={0.21} className="py-7 sm:pl-6">
            <p className="text-xs tracking-[0.18em] text-[#A8998C] uppercase">
              {language === 'ne' ? 'दृश्य ग्यालरी' : 'Visual Archive'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('our-memories')}
              className="font-display mt-2 inline-flex items-center gap-2 text-2xl text-[#E6CB8E] transition-colors hover:text-[#F6F1E7]"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{language === 'ne' ? 'हाम्रा सम्झनाहरू' : 'Our Memories'}</span>
            </button>
            <p className="mt-1 text-xs text-[#DFD5C3]/75">
              {language === 'ne'
                ? 'वास्तविक तस्बिर र भिडियो रीलहरू'
                : 'Original photographs & film reels'}
            </p>
          </CinemaReveal>
        </div>
      </section>

      {/* Featured Visual Moments Showcase when published photos exist */}
      {featuredHighlights.length > 0 && (
        <section className="relative border-b border-[#D9B668]/15 py-16 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[#0E080A]/75"
          />
          <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
            <CinemaReveal className="flex flex-col justify-between gap-4 border-b border-[#D9B668]/18 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs tracking-[0.24em] text-[#D9B668] uppercase">
                  {language === 'ne' ? 'छानिएका मौलिक पलहरू' : 'Featured Visual Moments'}
                </p>
                <h2 className="font-display mt-2 text-3xl font-medium text-[#F6F1E7] sm:text-4xl">
                  {language === 'ne'
                    ? 'समयका फ्रेमहरूमा कैद गरिएका सम्झना'
                    : 'Glimpses Held in True Light'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('our-memories')}
                className="group inline-flex min-h-[40px] items-center gap-2 text-sm text-[#D9B668] transition-colors hover:text-[#E6CB8E]"
              >
                <span>
                  {language === 'ne' ? 'पूर्ण ग्यालरी खोल्नुहोस्' : 'Open Full Visual Archive'}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </CinemaReveal>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredHighlights.map((entry, idx) => {
                const meta = getPublicMemoryDisplayMeta(
                  entry.memory,
                  language,
                  entry.asset,
                  publicNotes
                );
                return (
                  <ArchivalMediaFrame
                    key={`${entry.memory.id}-${entry.asset.id}`}
                    delay={idx * 0.05}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group block w-full border border-[#D9B668]/20 bg-[#140C0E] p-3 text-left transition-all duration-300 hover:border-[#D9B668]/60"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B090A]">
                        <DirectPhotoImage
                          asset={entry.asset}
                          memory={entry.memory}
                          alt={meta.caption || meta.title}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <HoverExpandHint />
                      </div>
                      <div className="mt-3 px-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#D9B668]/85">
                          <span className="tabular-nums">{entry.memory.eventDate}</span>
                          {meta.location && (
                            <span className="inline-flex items-center gap-1 text-[#DFD5C3]/85">
                              <MapPin className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                              <span className="truncate">{meta.location}</span>
                            </span>
                          )}
                        </div>
                        <p className="font-display mt-0.5 truncate text-xl text-[#F6F1E7] group-hover:text-[#E6CB8E]">
                          {meta.title}
                        </p>
                        {meta.feeling && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#E6CB8E]/90">
                            <Heart className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                            <span>{meta.feeling}</span>
                          </p>
                        )}
                      </div>
                    </button>
                  </ArchivalMediaFrame>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Editorial 9-Section Directory with Asymmetric Feature Hierarchy */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <CinemaReveal className="flex flex-col justify-between gap-4 border-b border-[#D9B668]/20 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
              {language === 'ne' ? 'वेबसाइटका खण्डहरू' : 'The Curated Volumes'}
            </p>
            <h2 className="font-display mt-2 text-3xl font-medium text-[#F6F1E7] sm:text-5xl">
              {language === 'ne'
                ? 'हाम्रो यात्राको प्रत्येक पाना'
                : 'Every Chapter, Intentionally Composed'}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#A8998C]">
            {t.archivalIntegrityBody}
          </p>
        </CinemaReveal>

        <div className="home-volumes-grid mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {curatedPages.map((page) => {
            const isLeadVolume = page.id === 'our-story';
            const isFinaleVolume = page.id === 'christmas-2027';
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => onNavigate(page.id)}
                className={`home-volume-card group relative flex flex-col justify-between overflow-hidden border p-7 text-left transition-all duration-500 ${
                  isLeadVolume
                    ? 'border-[#D9B668]/35 bg-gradient-to-br from-[#24070E]/90 via-[#160A0D] to-[#0B090A] sm:col-span-2 lg:col-span-2 hover:border-[#D9B668]/75'
                    : isFinaleVolume
                    ? 'border-[#D9B668]/35 bg-gradient-to-br from-[#1B0A0F] via-[#2A0B14]/75 to-[#0B090A] sm:col-span-2 lg:col-span-2 hover:border-[#D9B668]/75'
                    : 'border-[#D9B668]/18 bg-[#130B0D]/90 hover:border-[#D9B668]/60 hover:bg-[#24070E]/60'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#D9B668]/0 blur-3xl transition-colors duration-500 group-hover:bg-[#D9B668]/10"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs tracking-[0.24em] text-[#D9B668]">
                      {page.roman}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-[#A8998C] transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-[#D9B668]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3
                    className={`font-display mt-5 font-medium text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E] ${
                      isLeadVolume || isFinaleVolume ? 'text-3xl sm:text-4xl' : 'text-2xl'
                    }`}
                  >
                    {language === 'ne' ? page.labelNe : page.labelEn}
                  </h3>
                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#A8998C] transition-colors group-hover:text-[#DFD5C3]/85">
                    {language === 'ne' ? page.subtitleNe : page.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <ChronicleChaptersSection
          language={language}
          publishedMemories={publishedMemories}
          activeChapterNumber={activeChapterNumber}
          onSelectChapter={onSelectChapter}
          onNavigate={onNavigate}
        />

        {/* FINAL SECTION ANCHOR: Our Journey 2027 */}
        <CinemaReveal className="mt-20 border border-[#D9B668]/30 bg-gradient-to-br from-[#24070E]/90 via-[#140C0E] to-[#0E261D]/65 p-8 text-center sm:p-12">
          <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
            {language === 'ne' ? 'अन्तिम गन्तव्य · खण्ड ०९' : 'Final Chapter · Section 09'}
          </p>
          <h2 className="font-display mt-3 text-3xl font-medium text-[#F6F1E7] sm:text-5xl">
            {language === 'ne' ? 'हाम्रो यात्रा २०२७ र अन्तिम निमन्त्रणा' : 'Our Journey 2027'}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#DFD5C3] sm:text-base">
            {language === 'ne'
              ? '२३ अध्याय र ५५ पृष्ठको इमान्दार यात्रालाई पार गर्दै—अब क्रिसमस र नयाँ वर्ष २०२७ को शान्त साँझ, आशाका शब्दहरू र नयाँ सुरुवातको निमन्त्रणा यहाँ प्रतीक्षारत छ।'
              : 'Walk beyond all 23 chapters into the closing evening of our chronicle—Christmas & New Year 2027 candlelights, shared wishes, and an open heart for what comes next.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('christmas-2027')}
              className="group inline-flex min-h-[48px] items-center gap-2.5 bg-[#D9B668] px-7 py-3 text-xs font-semibold tracking-wider text-[#0B090A] uppercase transition-colors hover:bg-[#E6CB8E]"
            >
              <span>
                {language === 'ne' ? 'हाम्रो यात्रा २०२७ खोल्नुहोस्' : 'Open Our Journey 2027'}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </CinemaReveal>
      </section>

      <DirectMediaLightbox
        items={featuredHighlights}
        activeIndex={lightboxIndex}
        language={language}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
