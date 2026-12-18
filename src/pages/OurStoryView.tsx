import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, FileText, MapPin } from 'lucide-react';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import { BOOK_CHAPTERS, STORY_INVENTORY } from '../data/chapters';
import { COPY } from '../data/i18n';
import { smoothScrollToTop } from '../hooks/useLenisScroll';
import { Language, MemoryRecord, PageId } from '../types/story';

interface OurStoryViewProps {
  language: Language;
  activeChapterNumber: number;
  publishedMemories: MemoryRecord[];
  onSelectChapter: (chapterNumber: number) => void;
  onNavigate: (page: PageId) => void;
}

const STORY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function OurStoryView({
  language,
  activeChapterNumber,
  publishedMemories,
  onSelectChapter,
  onNavigate,
}: OurStoryViewProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const chapter =
    BOOK_CHAPTERS.find((c) => c.number === activeChapterNumber) ?? BOOK_CHAPTERS[0];

  const prevChapter = BOOK_CHAPTERS.find((c) => c.number === chapter.number - 1);
  const nextChapter = BOOK_CHAPTERS.find((c) => c.number === chapter.number + 1);

  const linkedMemories = publishedMemories.filter(
    (m) => m.chapterNumber === chapter.number
  );
  const linkedInventory = STORY_INVENTORY.filter(
    (item) => item.proposedChapterNumber === chapter.number
  );

  const paragraphs =
    language === 'ne' && chapter.paragraphsNe?.length
      ? chapter.paragraphsNe
      : chapter.paragraphs;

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

        <div className="relative z-10 mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs font-medium tracking-[0.26em] text-[#521322] uppercase">
              {language === 'ne' ? 'अध्याय' : 'Chapter'}{' '}
              <span className="tabular-nums">
                {String(chapter.number).padStart(2, '0')} / {BOOK_CHAPTERS.length}
              </span>{' '}
              · {chapter.era}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('our-journey')}
              className="text-xs font-medium tracking-wider text-[#521322] underline decoration-[#521322]/40 underline-offset-4 transition-colors hover:text-[#1D1214]"
            >
              {language === 'ne' ? 'समयरेखामा हेर्नुहोस्' : 'View Master Timeline'}
            </button>
          </div>

          <motion.div
            key={`hdr-${chapter.number}-${language}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: STORY_EASE }}
          >
            <h1 className="font-display text-balance mt-5 max-w-4xl text-4xl leading-[1.1] font-medium text-[#1D1214] sm:text-5xl lg:text-6xl">
              {language === 'ne' ? chapter.titleNe : chapter.title}
            </h1>

            <p className="font-nepali mt-3 text-lg text-[#5B484B]">
              {language === 'ne' ? chapter.title : chapter.titleNe}
            </p>
          </motion.div>

          {(chapter.dateDisplay || chapter.location || chapter.sourceReference) && (
            <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-[#1D1214]/12 pt-5 text-xs text-[#5B484B]">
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
            </div>
          )}
        </div>
      </section>

      {/* Asymmetric Reading Canvas (70% Manuscript / 30% Chapter Index Sidebar) */}
      <section className="relative z-10 mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
        <motion.article
          key={chapter.number}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: STORY_EASE }}
          className="lg:col-span-8"
        >
          {chapter.nepaliExpression && (
            <blockquote className="mb-10 max-w-prose border-y border-[#521322]/25 py-6 text-center">
              <p className="font-nepali text-lg leading-relaxed italic text-[#521322]">
                “{chapter.nepaliExpression}”
              </p>
            </blockquote>
          )}

          {paragraphs.length > 0 ? (
            <div className="max-w-prose space-y-6 text-base leading-[1.9] text-[#1D1214] sm:text-[17px]">
              {paragraphs.map((para, idx) => (
                <CinemaReveal key={`${chapter.number}-${idx}`} delay={Math.min(idx * 0.04, 0.2)} y={12}>
                  <p
                    className={
                      idx === 0
                        ? 'first-letter:font-display first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:text-5xl first-letter:leading-none first-letter:font-medium first-letter:text-[#521322]'
                        : ''
                    }
                  >
                    {para}
                  </p>
                </CinemaReveal>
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
          <div className="mt-12 border-t border-[#1D1214]/15 pt-10">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-medium text-[#1D1214]">
                {language === 'ne'
                  ? 'सम्बन्धित तस्बिर र भिडियोहरू'
                  : 'Linked Photographs & Videos'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('our-memories')}
                className="text-xs font-medium text-[#521322] underline underline-offset-4 hover:text-[#1D1214]"
              >
                {language === 'ne' ? 'सम्झना ग्यालरी हेर्नुहोस्' : 'Open Visual Gallery'}
              </button>
            </div>

            {linkedMemories.length > 0 ? (
              <div className="mt-6 space-y-6">
                {linkedMemories.map((mem) => (
                  <div
                    key={mem.id}
                    className="border border-[#1D1214]/15 bg-[#FFFFFF]/75 p-6"
                  >
                    <p className="text-xs text-[#5B484B]">
                      <span className="tabular-nums">{mem.eventDate}</span>
                      {mem.location ? ` · ${mem.location}` : ''}
                    </p>
                    <h4 className="font-display mt-1 text-xl text-[#1D1214]">
                      {language === 'ne' && mem.titleNe ? mem.titleNe : mem.title}
                    </h4>
                    {(mem.description || mem.descriptionNe) && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#5B484B]">
                        {language === 'ne' && mem.descriptionNe
                          ? mem.descriptionNe
                          : mem.description}
                      </p>
                    )}

                    {(mem.photos.length > 0 || mem.videos.length > 0) && (
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {mem.photos.map((photo, pIdx) => (
                          <ArchivalMediaFrame key={photo.id} delay={pIdx * 0.06}>
                            <figure className="bg-[#0B090A]/5 p-2.5">
                              <img
                                src={photo.displayUrl}
                                alt={photo.caption || mem.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="max-h-80 w-full object-contain"
                              />
                              {photo.caption && (
                                <figcaption className="font-display mt-2 px-1 text-xs italic text-[#5B484B]">
                                  {photo.caption}
                                </figcaption>
                              )}
                            </figure>
                          </ArchivalMediaFrame>
                        ))}
                        {mem.videos.map((video) => (
                          <ArchivalMediaFrame key={video.id}>
                            <div className="bg-black p-1">
                              <video
                                src={video.displayUrl}
                                controls
                                preload="metadata"
                                playsInline
                                className="max-h-80 w-full bg-black"
                              />
                            </div>
                          </ArchivalMediaFrame>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 border border-dashed border-[#1D1214]/20 p-6 text-sm text-[#5B484B]">
                {t.noFakePhotosNotice}
              </p>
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

        {/* Right Margin Rail: Complete 23-Chapter Index */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 border border-[#1D1214]/15 bg-[#EBE1D0]/65 p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2 border-b border-[#1D1214]/15 pb-3">
              <BookOpen className="h-4 w-4 text-[#521322]" aria-hidden="true" />
              <h2 className="text-xs font-medium tracking-[0.2em] text-[#521322] uppercase">
                {language === 'ne' ? 'सबै २३ अध्यायहरू' : 'All 23 Chapters'}
              </h2>
            </div>

            <div className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto pr-1">
              {BOOK_CHAPTERS.map((ch) => {
                const isActive = ch.number === chapter.number;
                return (
                  <button
                    key={ch.number}
                    type="button"
                    onClick={() => {
                      onSelectChapter(ch.number);
                      smoothScrollToTop(prefersReducedMotion ?? false);
                    }}
                    className={`flex w-full items-baseline gap-2.5 px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#521322] text-[#F6F1E7]'
                        : 'text-[#1D1214]/80 hover:bg-[#1D1214]/8 hover:text-[#1D1214]'
                    }`}
                  >
                    <span className="tabular-nums w-5 shrink-0 opacity-75">
                      {String(ch.number).padStart(2, '0')}
                    </span>
                    <span className="leading-snug">
                      {language === 'ne' ? ch.titleNe : ch.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
