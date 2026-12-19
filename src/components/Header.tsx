import { motion, useReducedMotion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { COPY } from '../data/i18n';
import { Language, PageId } from '../types/story';

interface HeaderProps {
  activePage: PageId;
  language: Language;
  onNavigate: (page: PageId) => void;
  onOpenDrawer: () => void;
  onToggleLanguage: (lang: Language) => void;
}

const PRIMARY_NAV_IDS: PageId[] = [
  'our-story',
  'our-journey',
  'our-memories',
  'our-letters',
  'christmas-2027',
];

export function Header({
  activePage,
  language,
  onNavigate,
  onOpenDrawer,
  onToggleLanguage,
}: HeaderProps) {
  const t = COPY[language];
  const prefersReducedMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLabels: Record<PageId, string> = {
    home: language === 'ne' ? 'गृहपृष्ठ' : 'Home',
    'our-story': language === 'ne' ? 'हाम्रो कथा' : 'Our Story',
    'our-journey': language === 'ne' ? 'हाम्रो यात्रा' : 'Our Journey',
    'our-memories': language === 'ne' ? 'सम्झनाहरू' : 'Memories',
    'special-moments': language === 'ne' ? 'विशेष पल' : 'Moments',
    'our-letters': language === 'ne' ? 'पत्रहरू' : 'Letters',
    'my-feelings': language === 'ne' ? 'भावना' : 'Feelings',
    'my-journey': language === 'ne' ? 'मेरो यात्रा' : 'My Journey',
    'christmas-2027': language === 'ne' ? 'हाम्रो यात्रा २०२७' : 'Our Journey 2027',
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b transition-all duration-300 ${
        scrolled
          ? 'border-[#D9B668]/25 bg-[#0B090A]/94 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-xl'
          : 'border-[#D9B668]/12 bg-[#0B090A]/80 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-medium tracking-tight text-[#F6F1E7] transition-colors hover:text-[#D9B668] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line navigation links (Desktop) with shared layout underline */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {PRIMARY_NAV_IDS.map((pageId) => {
            const isActive = activePage === pageId;
            return (
              <button
                key={pageId}
                type="button"
                onClick={() => onNavigate(pageId)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668] ${
                  isActive
                    ? 'text-[#F6F1E7]'
                    : 'text-[#DFD5C3]/75 hover:text-[#F6F1E7]'
                }`}
              >
                <span>{navLabels[pageId]}</span>
                {isActive && (
                  <motion.span
                    layoutId="header-active-underline"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 360, damping: 32 }
                    }
                    className="absolute right-0 bottom-0 left-0 h-px bg-[#D9B668]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Bilingual switcher + Chapters index button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex shrink-0 items-center border border-[#D9B668]/35 bg-[#0B090A]/85 p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('ne')}
              aria-pressed={language === 'ne'}
              className={`font-nepali min-h-[32px] whitespace-nowrap px-2 text-[11px] font-medium transition-colors sm:px-2.5 ${
                language === 'ne'
                  ? 'bg-[#D9B668] text-[#0B090A]'
                  : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
              }`}
            >
              <span className="sm:hidden">ने</span>
              <span className="hidden sm:inline">नेपाली</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              aria-pressed={language === 'en'}
              className={`min-h-[32px] whitespace-nowrap px-2 text-[11px] font-medium transition-colors sm:px-2.5 ${
                language === 'en'
                  ? 'bg-[#D9B668] text-[#0B090A]'
                  : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
              }`}
            >
              <span className="sm:hidden">EN</span>
              <span className="hidden sm:inline">English</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#D9B668]/40 bg-[#3B0D18]/75 px-3 py-2 text-xs font-medium tracking-wide text-[#F6F1E7] transition-all duration-300 hover:border-[#D9B668] hover:bg-[#4E1422] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B668] sm:px-4"
          >
            <Menu className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
            <span className="hidden sm:inline">{t.openChapters}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
