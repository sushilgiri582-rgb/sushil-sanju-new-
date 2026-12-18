import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, BookOpen, Calendar, Camera, Globe, Sparkles } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import velvetBackdrop from '../assets/images/atmosphere_burgundy_velvet_1797568163317.jpg';
import { AmbientMotes, ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import { BOOK_CHAPTERS } from '../data/chapters';
import { COPY, SITE_PAGES } from '../data/i18n';
import { Language, MediaAsset, MemoryRecord, PageId } from '../types/story';

gsap.registerPlugin(ScrollTrigger);

interface HomeViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  onNavigate: (page: PageId) => void;
  onSelectChapter: (chapterNumber: number) => void;
  onToggleLanguage: (lang: Language) => void;
  onCelebrate: () => void;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomeView({
  language,
  publishedMemories,
  onNavigate,
  onSelectChapter,
  onToggleLanguage,
  onCelebrate,
}: HomeViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);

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
  const publishedMemoriesCount = publishedMemories.length;

  const featuredHighlights = useMemo(() => {
    const items: Array<{ asset: MediaAsset; memory: MemoryRecord }> = [];
    const seen = new Set<string>();
    for (const mem of publishedMemories) {
      for (const p of mem.photos) {
        if (p.displayUrl && !seen.has(p.displayUrl)) {
          seen.add(p.displayUrl);
          items.push({ asset: p, memory: mem });
          break;
        }
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [publishedMemories]);

  return (
    <div ref={rootRef}>
      {/* Opening Cinematic Screen */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-[calc(100vh-4rem)] items-end overflow-hidden border-b border-[#D9B668]/20 pb-16 pt-20 sm:items-center sm:py-24"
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
          {/* Sub-hero utility row: Edition marker + Language Switcher */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: CINEMA_EASE }}
            className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#D9B668]/20 pb-4"
          >
            <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
              {t.heroEditionLine}
            </p>

            <div className="inline-flex border border-[#D9B668]/35 bg-[#0B090A]/80 p-0.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[34px] px-3 text-xs font-medium transition-colors ${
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
                className={`font-nepali min-h-[34px] px-3 text-xs font-medium transition-colors ${
                  language === 'ne'
                    ? 'bg-[#D9B668] text-[#0B090A]'
                    : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                }`}
              >
                नेपाली
              </button>
            </div>
          </motion.div>

          <div className="max-w-3xl">
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1, ease: CINEMA_EASE }}
              className="tabular-nums text-xs tracking-[0.32em] text-[#E6CB8E] uppercase sm:text-sm"
            >
              {t.heroYears} · {language === 'ne' ? 'सुशील र सञ्जु' : 'Sushil & Sanju'}
            </motion.p>

            <div className="mt-4 overflow-hidden">
              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 34 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.2, ease: CINEMA_EASE }}
                className="font-display text-balance text-5xl leading-[1.03] font-medium tracking-tight text-[#F6F1E7] sm:text-7xl lg:text-8xl"
              >
                {t.heroTitle}
              </motion.h1>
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
            <p className="mt-1 text-xs text-[#DFD5C3]/75">
              {language === 'ne' ? 'केवल मौलिक तस्बिर र भिडियो' : 'Original media only'}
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
              {featuredHighlights.map(({ asset, memory }, idx) => (
                <ArchivalMediaFrame key={`${memory.id}-${asset.id}`} delay={idx * 0.05}>
                  <button
                    type="button"
                    onClick={() => onNavigate('our-memories')}
                    className="group block w-full border border-[#D9B668]/20 bg-[#140C0E] p-3 text-left transition-all duration-300 hover:border-[#D9B668]/60"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B090A]">
                      <img
                        src={asset.displayUrl}
                        alt={asset.caption || memory.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3 px-1">
                      <p className="tabular-nums text-[11px] text-[#D9B668]/85">
                        {memory.eventDate}
                        {memory.location ? ` · ${memory.location}` : ''}
                      </p>
                      <p className="font-display mt-0.5 truncate text-xl text-[#F6F1E7] group-hover:text-[#E6CB8E]">
                        {language === 'ne' && memory.titleNe ? memory.titleNe : memory.title}
                      </p>
                    </div>
                  </button>
                </ArchivalMediaFrame>
              ))}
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

        {/* Complete 23 Book Chapters Index */}
        <div className="mt-24 border-t border-[#D9B668]/20 pt-16">
          <CinemaReveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
                {language === 'ne' ? 'डिजिटल पुस्तक सूची' : 'Digital Book Architecture'}
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium text-[#F6F1E7] sm:text-4xl">
                {language === 'ne'
                  ? '२३ अध्यायको पूर्ण रूपरेखा'
                  : 'Twenty-Three Chapters of the Chronicle'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('our-story')}
              className="group inline-flex min-h-[40px] items-center gap-2 text-sm text-[#D9B668] transition-colors hover:text-[#E6CB8E]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{language === 'ne' ? 'पूर्ण पुस्तक खोल्नुहोस्' : 'Open Full Book'}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </CinemaReveal>

          <div className="mt-10 grid gap-x-10 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {BOOK_CHAPTERS.map((ch) => (
              <button
                key={ch.number}
                type="button"
                onClick={() => onSelectChapter(ch.number)}
                className="group flex items-baseline gap-3 border-b border-[#D9B668]/12 py-3.5 text-left transition-all duration-300 hover:border-[#D9B668]/55 hover:pl-1.5"
              >
                <span className="tabular-nums w-6 shrink-0 text-xs text-[#D9B668]/85 transition-colors group-hover:text-[#D9B668]">
                  {String(ch.number).padStart(2, '0')}
                </span>
                <span className="text-sm text-[#DFD5C3] transition-colors group-hover:text-[#F6F1E7]">
                  {language === 'ne' ? ch.titleNe : ch.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
