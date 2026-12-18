import { ArrowUpRight, Mail } from 'lucide-react';
import { COPY, SITE_PAGES } from '../data/i18n';
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
} from '../pages/DeveloperProfileView';
import {
  DEVELOPER_IDENTITY,
  DeveloperProfileData,
} from '../services/developerProfileService';
import { Language, PageId } from '../types/story';
import { DeveloperFloralEmblem } from './DeveloperFloralEmblem';

interface FooterProps {
  language: Language;
  developerProfile: DeveloperProfileData;
  onNavigate: (page: PageId) => void;
  onOpenDeveloperProfile: () => void;
  onToggleLanguage: (lang: Language) => void;
}

export function Footer({
  language,
  developerProfile,
  onNavigate,
  onOpenDeveloperProfile,
  onToggleLanguage,
}: FooterProps) {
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

        {/* Dedicated Developer Profile & Contact Attribution (Strictly separate from romantic story) */}
        <section
          aria-label="Website Creator and Developer"
          className="mt-14 border border-[#D9B668]/24 bg-gradient-to-r from-[#170B10]/90 via-[#11090C]/92 to-[#170B10]/90 p-5 sm:p-7"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              {/* Floral Emblem + Portrait Lockup */}
              <div className="flex items-center gap-3">
                <DeveloperFloralEmblem className="h-12 w-12 shrink-0 drop-shadow-[0_4px_12px_rgba(217,182,104,0.22)] sm:h-14 sm:w-14" />
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#D9B668]/45 bg-[#1C0C12] p-0.5 sm:h-14 sm:w-14">
                  {developerProfile.photoUrl ? (
                    <img
                      src={developerProfile.photoUrl}
                      alt={DEVELOPER_IDENTITY.name}
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full border border-dashed border-[#D9B668]/35 bg-[#140A0E] text-xs font-medium tracking-[0.14em] text-[#E6CB8E]">
                      SG
                    </div>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[10px] tracking-[0.24em] text-[#D9B668] uppercase">
                  {language === 'ne'
                    ? DEVELOPER_IDENTITY.roleNe
                    : DEVELOPER_IDENTITY.role}
                </p>
                <h3 className="font-display mt-1 text-2xl font-medium tracking-[0.08em] text-[#F6F1E7] sm:text-3xl">
                  {DEVELOPER_IDENTITY.displayNameUpper}
                </h3>
                <p className="mt-0.5 text-xs tracking-[0.12em] text-[#A8998C]">
                  {DEVELOPER_IDENTITY.role}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <a
                href={DEVELOPER_IDENTITY.links.email}
                aria-label="Email Sushil Giri"
                title={DEVELOPER_IDENTITY.email}
                className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#D9B668] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#D9B668] hover:text-[#0B090A]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={DEVELOPER_IDENTITY.links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Sushil Giri"
                title="WhatsApp"
                className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#D9B668] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#D9B668] hover:text-[#0B090A]"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>

              <a
                href={DEVELOPER_IDENTITY.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Sushil Giri"
                title="Instagram"
                className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#D9B668] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#D9B668] hover:text-[#0B090A]"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>

              <a
                href={DEVELOPER_IDENTITY.links.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Sushil Giri"
                title="Facebook"
                className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9B668]/30 bg-[#0B090A]/80 text-[#D9B668] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#D9B668] hover:text-[#0B090A]"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={onOpenDeveloperProfile}
                className="ml-0 inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/45 bg-[#3B0D18]/65 px-4 text-xs font-medium tracking-[0.12em] text-[#F6F1E7] uppercase transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#4E1422] sm:ml-1"
              >
                <span>
                  {language === 'ne' ? 'निर्माता प्रोफाइल' : 'Developer Profile'}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#D9B668]/12 pt-6 text-xs text-[#A8998C] sm:flex-row sm:items-center">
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
