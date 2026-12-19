import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Calendar, Heart, MapPin } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArchivalMediaFrame } from '../components/CinemaMotion';
import {
  DirectMediaLightbox,
  DirectPhotoImage,
  DirectVideoPoster,
  GalleryMediaEntry,
  HoverExpandHint,
  getPublicMemoryDisplayMeta,
  normalizeMemoryAssets,
  sanitizePublicMediaText,
  translateCategory,
} from '../components/MediaGalleryPrimitives';
import { STORY_INVENTORY } from '../data/chapters';
import { COPY } from '../data/i18n';
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import { Language, MemoryRecord, PageId } from '../types/story';

gsap.registerPlugin(ScrollTrigger);

interface OurJourneyViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  onNavigate: (page: PageId) => void;
  onSelectChapter: (chapterNumber: number) => void;
}

export function OurJourneyView({
  language,
  publishedMemories,
  onNavigate,
  onSelectChapter,
}: OurJourneyViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const { publicNotes } = useViewerMemoryNotes();
  const [yearFilter, setYearFilter] = useState<'all' | '2025' | '2026' | '2027'>('all');
  const timelineWrapRef = useRef<HTMLDivElement | null>(null);
  const spineRef = useRef<HTMLDivElement | null>(null);
  const [lightboxItems, setLightboxItems] = useState<GalleryMediaEntry[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const timelineItems = useMemo(() => {
    const combined = [
      ...STORY_INVENTORY.map((item) => ({
        id: `inv-${item.id}`,
        date: item.dateDisplay,
        title: language === 'ne' && item.eventTitleNe ? item.eventTitleNe : item.eventTitle,
        location: item.location,
        feeling: '',
        description:
          language === 'ne' && item.importantDetailsNe
            ? item.importantDetailsNe
            : item.importantDetails,
        category: item.category,
        chapterNumber: item.proposedChapterNumber,
        mediaEntries: [] as GalleryMediaEntry[],
      })),
      ...publishedMemories.map((mem) => {
        const normalized = normalizeMemoryAssets(mem);
        const leadMeta = getPublicMemoryDisplayMeta(
          mem,
          language,
          normalized.all[0]?.asset,
          publicNotes
        );
        const cleanDesc = sanitizePublicMediaText(
          language === 'ne' && mem.descriptionNe ? mem.descriptionNe : mem.description
        );
        return {
          id: `mem-${mem.id}`,
          date: mem.eventDate,
          title: leadMeta.title,
          location: leadMeta.location,
          feeling: leadMeta.feeling,
          description: leadMeta.note || cleanDesc,
          category: mem.category,
          chapterNumber: mem.chapterNumber,
          mediaEntries: normalized.all,
        };
      }),
    ];

    const filtered =
      yearFilter === 'all'
        ? combined
        : combined.filter((entry) => entry.date.includes(yearFilter));

    return filtered.sort((a, b) => a.date.localeCompare(b.date));
  }, [language, publishedMemories, publicNotes, yearFilter]);

  useLayoutEffect(() => {
    if (prefersReducedMotion || !timelineWrapRef.current || timelineItems.length === 0) {
      return;
    }

    const ctx = gsap.context(() => {
      if (spineRef.current) {
        gsap.fromTo(
          spineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            transformOrigin: 'top center',
            scrollTrigger: {
              trigger: timelineWrapRef.current,
              start: 'top 65%',
              end: 'bottom 80%',
              scrub: 0.4,
            },
          }
        );
      }

      gsap.utils.toArray<HTMLElement>('.timeline-scene-node').forEach((card) => {
        gsap.from(card, {
          opacity: 0,
          y: 28,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, timelineWrapRef);

    return () => ctx.revert();
  }, [prefersReducedMotion, yearFilter, timelineItems.length]);

  return (
    <div className="relative min-h-screen text-[#F6F1E7]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#160A0D]/78"
      />
      <section className="relative overflow-hidden border-b border-[#D9B668]/20 py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#24070E]/65"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_80%_20%,rgba(217,182,104,0.08),transparent_52%)]"
        />
        <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
          <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
            {language === 'ne'
              ? '०३ · कालक्रम अनुसार समयरेखा'
              : '03 · Chronological Master Timeline'}
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
            {language === 'ne' ? 'हाम्रो यात्रा' : 'Our Journey'}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'पहिलो भेटदेखि प्रत्येक उत्सव, यात्रा र कठिन दिनहरूसम्मको प्रमाणित समयरेखा।'
              : 'Every verified milestone, conversation, celebration, and shared journey ordered truthfully by date.'}
          </p>

          {/* Animated Year Filter Tabs */}
          <div className="mt-8 inline-flex border border-[#D9B668]/30 bg-[#0B090A]/80 p-1">
            {(['all', '2025', '2026', '2027'] as const).map((yr) => {
              const active = yearFilter === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className={`relative tabular-nums min-h-[38px] px-4 text-xs font-medium transition-colors ${
                    active ? 'text-[#0B090A]' : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="journey-year-highlight"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                      className="absolute inset-0 bg-[#D9B668]"
                    />
                  )}
                  <span className="relative z-10">
                    {yr === 'all' ? (language === 'ne' ? 'सबै वर्ष' : 'All Years') : yr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        {timelineItems.length > 0 ? (
          <div ref={timelineWrapRef} className="relative pl-8 sm:pl-14">
            {/* Static background spine */}
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-0 w-px bg-[#D9B668]/18"
            />
            {/* GSAP ScrollTrigger scrubbed gold timeline spine */}
            <div
              ref={spineRef}
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-0 w-px bg-gradient-to-b from-[#E6CB8E] via-[#D9B668] to-[#D9B668]/60 shadow-[0_0_10px_rgba(217,182,104,0.5)]"
            />

            {timelineItems.map((item, idx) => (
              <article
                key={item.id}
                className="timeline-scene-node relative mb-14 last:mb-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[37px] top-1.5 h-3 w-3 rounded-full border border-[#D9B668] bg-[#160A0D] shadow-[0_0_10px_rgba(217,182,104,0.55)] sm:-left-[61px]"
                />

                <div className="border border-[#D9B668]/18 bg-[#12080B]/85 p-6 transition-colors duration-300 hover:border-[#D9B668]/45 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#E6CB8E]">
                      <span className="tabular-nums inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.date}
                      </span>
                      {item.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[#DFD5C3]">
                            <MapPin className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                            {item.location}
                          </span>
                        </>
                      )}
                      {item.feeling && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#E6CB8E]">
                            <Heart className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                            {item.feeling}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#A8998C]">
                        {translateCategory(item.category, language)}
                      </span>
                    </div>

                    <span className="tabular-nums text-[11px] tracking-[0.22em] text-[#D9B668]/70 uppercase">
                      {language === 'ne' ? 'दृश्य' : 'SCENE'}{' '}
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h2 className="font-display mt-3 text-2xl font-medium text-[#F6F1E7] sm:text-3xl">
                    {item.title}
                  </h2>

                  {item.description && (
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#DFD5C3] sm:text-base">
                      {item.description}
                    </p>
                  )}

                  {item.mediaEntries.length > 0 && (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      {item.mediaEntries.map((entry, mIdx) => {
                        const entryMeta = getPublicMemoryDisplayMeta(
                          entry.memory,
                          language,
                          entry.asset,
                          publicNotes
                        );
                        const caption = entryMeta.caption;
                        return (
                          <ArchivalMediaFrame key={entry.asset.id} delay={mIdx * 0.05}>
                            <figure className="group overflow-hidden border border-[#D9B668]/20 bg-[#0B090A]">
                              <button
                                type="button"
                                onClick={() => {
                                  setLightboxItems(item.mediaEntries);
                                  setLightboxIndex(mIdx);
                                }}
                                className="relative block aspect-[4/3] w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-[#D9B668]"
                              >
                                {entry.mediaKind === 'photo' ? (
                                  <>
                                    <DirectPhotoImage
                                      asset={entry.asset}
                                      memory={entry.memory}
                                      alt={caption || item.title}
                                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                    />
                                    <HoverExpandHint />
                                  </>
                                ) : (
                                  <DirectVideoPoster
                                    asset={entry.asset}
                                    memory={entry.memory}
                                    title={caption || item.title}
                                    language={language}
                                  />
                                )}
                              </button>
                              {caption && (
                                <figcaption className="font-display px-3 py-2 text-xs italic text-[#A8998C]">
                                  {caption}
                                </figcaption>
                              )}
                            </figure>
                          </ArchivalMediaFrame>
                        );
                      })}
                    </div>
                  )}

                  {item.chapterNumber && (
                    <button
                      type="button"
                      onClick={() => onSelectChapter(item.chapterNumber!)}
                      className="group mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B668] transition-colors hover:text-[#E6CB8E]"
                    >
                      <span>
                        {language === 'ne'
                          ? `अध्याय ${item.chapterNumber} पढ्नुहोस्`
                          : `Read Chapter ${item.chapterNumber}`}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="border border-[#D9B668]/25 bg-[#0B090A]/65 p-8 sm:p-12">
            <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
              {language === 'ne' ? 'छानिएको वर्ष खाली छ' : 'No Events for Selected Year'}
            </p>
            <h2 className="font-display mt-3 text-3xl text-[#F6F1E7]">
              {language === 'ne'
                ? 'यस वर्षका लागि कुनै प्रकाशित सम्झना छैन'
                : 'No Published Events Recorded for This Year Yet'}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#DFD5C3]">
              {language === 'ne'
                ? 'यस वर्षका लागि हाल प्रकाशित अभिलेख उपलब्ध छैन। २०२५–२०२७ का प्रमाणित घटनाहरू पढ्न माथिको "सबै वर्ष" छान्नुहोस्।'
                : 'Select "All Years" above to explore every verified 2025–2027 milestone across our shared chronicle.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => setYearFilter('all')}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-5 py-2.5 text-xs font-medium text-[#0B090A] hover:bg-[#E6CB8E]"
              >
                <span>{language === 'ne' ? 'सबै वर्ष देखाउनुहोस्' : 'Show All Years'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('our-story')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/40 px-5 py-2.5 text-xs font-medium text-[#F6F1E7] hover:border-[#D9B668]"
              >
                <span>{t.beginChronicle}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <DirectMediaLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        language={language}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
