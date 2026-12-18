import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { BOOK_CHAPTERS } from '../data/chapters';
import { COPY, SITE_PAGES } from '../data/i18n';
import { Language, PageId } from '../types/story';

interface ChapterDrawerProps {
  open: boolean;
  activePage: PageId;
  activeChapterNumber: number;
  language: Language;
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
  onClose,
  onNavigate,
  onSelectChapter,
  onToggleLanguage,
}: ChapterDrawerProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.15 : 0.32, ease: DRAWER_EASE }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#0B090A]/97 backdrop-blur-xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(59,13,24,0.35),transparent_55%)]"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.4, ease: DRAWER_EASE }}
            className="relative z-10 mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-10"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#D9B668]/20 pb-5">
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

            {/* Two-column Index: 9 Public Website Sections + 23 Book Chapters */}
            <div className="mt-8 grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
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
                        initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
                        onClick={() => {
                          onNavigate(item.id);
                          onClose();
                        }}
                        className="group flex w-full items-baseline justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[#3B0D18]/25"
                      >
                        <div className="flex items-baseline gap-4 px-2">
                          <span className="tabular-nums text-xs text-[#D9B668]">
                            {item.roman}.
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-display text-xl transition-colors ${
                                  isCurrent
                                    ? 'text-[#D9B668]'
                                    : 'text-[#F6F1E7] group-hover:text-[#D9B668]'
                                }`}
                              >
                                {language === 'ne' ? item.labelNe : item.labelEn}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#A8998C]">
                              {language === 'ne' ? item.subtitleNe : item.subtitleEn}
                            </p>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="mb-4 text-xs tracking-[0.2em] text-[#A8998C] uppercase">
                  {language === 'ne'
                    ? 'पुस्तकका २३ अध्यायहरू'
                    : 'Digital Book — Twenty-Three Chapters'}
                </p>
                <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {BOOK_CHAPTERS.map((chapter, idx) => {
                    const selected =
                      activePage === 'our-story' && activeChapterNumber === chapter.number;
                    return (
                      <motion.button
                        key={chapter.number}
                        type="button"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: Math.min(idx * 0.015, 0.3) }}
                        onClick={() => {
                          onSelectChapter(chapter.number);
                          onClose();
                        }}
                        className={`flex items-baseline gap-3 border-b border-[#D9B668]/12 py-2.5 text-left transition-colors hover:border-[#D9B668]/50 ${
                          selected ? 'text-[#D9B668]' : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                        }`}
                      >
                        <span className="tabular-nums w-6 shrink-0 text-xs text-[#D9B668]/85">
                          {String(chapter.number).padStart(2, '0')}
                        </span>
                        <span className="text-sm leading-snug">
                          {language === 'ne' ? chapter.titleNe : chapter.title}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
