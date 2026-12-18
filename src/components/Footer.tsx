import { COPY, SITE_PAGES } from '../data/i18n';
import { Language, PageId } from '../types/story';

interface FooterProps {
  language: Language;
  onNavigate: (page: PageId) => void;
  onToggleLanguage: (lang: Language) => void;
}

export function Footer({ language, onNavigate, onToggleLanguage }: FooterProps) {
  const t = COPY[language];

  return (
    <footer className="relative border-t border-[#D9B668]/20 text-[#DFD5C3]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#0B090A]/82"
      />
      <div aria-hidden="true" className="gold-hairline relative z-10 w-full opacity-70" />
      <div className="relative z-10 mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="text-xs tracking-[0.24em] text-[#D9B668] uppercase">
              {t.edition}
            </p>
            <h2 className="font-display mt-2.5 text-3xl font-medium text-[#F6F1E7]">
              {t.brand}
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A8998C]">
              {t.footerLine}
            </p>

            <div className="mt-6 inline-flex border border-[#D9B668]/30 bg-[#161012] p-0.5">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[36px] px-3.5 text-xs font-medium transition-colors ${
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
                className={`font-nepali min-h-[36px] px-3.5 text-xs font-medium transition-colors ${
                  language === 'ne'
                    ? 'bg-[#D9B668] text-[#0B090A]'
                    : 'text-[#DFD5C3] hover:text-[#F6F1E7]'
                }`}
              >
                नेपाली
              </button>
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="mb-4 text-xs tracking-[0.2em] text-[#A8998C] uppercase">
              {t.chaptersIndex}
            </p>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
              {SITE_PAGES.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  className="group text-left text-sm text-[#DFD5C3]/85 transition-colors hover:text-[#D9B668]"
                >
                  <span className="tabular-nums mr-1.5 text-xs text-[#D9B668]/75 transition-colors group-hover:text-[#D9B668]">
                    {page.roman}.
                  </span>
                  <span>{language === 'ne' ? page.labelNe : page.labelEn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-[#D9B668]/12 pt-6 text-xs text-[#A8998C] sm:flex-row sm:items-center">
          <span>{t.footerRights}</span>
          <span>
            {language === 'ne'
              ? 'दस्तखत · इमान्दार स्मृति अभिलेख'
              : 'Curated Personal Documentary'}
          </span>
        </div>
      </div>
    </footer>
  );
}
