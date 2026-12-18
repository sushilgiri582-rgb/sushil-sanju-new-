import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Mail, Sparkles } from 'lucide-react';
import { DeveloperFloralEmblem } from '../components/DeveloperFloralEmblem';
import {
  DEVELOPER_IDENTITY,
  DeveloperProfileData,
} from '../services/developerProfileService';
import { Language } from '../types/story';

interface DeveloperProfileViewProps {
  language: Language;
  profile: DeveloperProfileData;
  onBackToSite: () => void;
}

export function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.45L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M9.4 9.2c.25-.55.5-.56.75-.57h.64c.2 0 .48.07.67.52.23.54.76 1.85.83 1.99.07.14.12.3.02.49-.1.18-.15.3-.3.46-.14.16-.3.36-.43.48-.15.14-.3.3-.13.6.17.29.77 1.26 1.65 2.04 1.13 1 2.08 1.32 2.38 1.46.3.15.48.12.66-.07.18-.2.77-.89.97-1.2.2-.3.4-.25.67-.15.28.1 1.76.83 2.06.98.3.15.5.22.58.35.07.13.07.75-.19 1.48-.26.73-1.52 1.4-2.1 1.47-.55.07-1.24.1-2-.14-.46-.15-1.05-.35-1.8-.68-3.17-1.37-5.24-4.63-5.4-4.84-.15-.22-1.28-1.7-1.28-3.24 0-1.54.81-2.3 1.1-2.61Z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function DeveloperProfileView({
  language,
  profile,
  onBackToSite,
}: DeveloperProfileViewProps) {
  const prefersReducedMotion = useReducedMotion();

  const contacts = [
    {
      id: 'email',
      label: language === 'ne' ? 'इमेल' : 'Email',
      value: DEVELOPER_IDENTITY.email,
      actionLabel: language === 'ne' ? 'इमेल पठाउनुहोस्' : 'Send Email',
      href: DEVELOPER_IDENTITY.links.email,
      external: false,
      icon: Mail,
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      value: language === 'ne' ? 'व्हाट्सएप सन्देश' : 'Direct WhatsApp',
      actionLabel: language === 'ne' ? 'च्याट खोल्नुहोस्' : 'Open WhatsApp',
      href: DEVELOPER_IDENTITY.links.whatsapp,
      external: true,
      icon: WhatsAppIcon,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      value: '@sushil_giri2057',
      actionLabel: language === 'ne' ? 'प्रोफाइल हेर्नुहोस्' : 'Open Instagram',
      href: DEVELOPER_IDENTITY.links.instagram,
      external: true,
      icon: InstagramIcon,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      value: 'Sushil Giri',
      actionLabel: language === 'ne' ? 'प्रोफाइल हेर्नुहोस्' : 'Open Facebook',
      href: DEVELOPER_IDENTITY.links.facebook,
      external: true,
      icon: FacebookIcon,
    },
  ];

  return (
    <div className="relative overflow-hidden text-[#F6F1E7]">
      {/* Subtle burgundy & gold candlelight backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_18%,rgba(82,19,34,0.34),transparent_58%)]"
      />

      <div className="relative z-10 mx-auto max-w-4xl px-5 pt-12 pb-24 sm:px-8 sm:pt-16 sm:pb-28">
        <div className="mb-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex min-h-[42px] items-center gap-2 border border-[#D9B668]/35 bg-[#140C0E]/85 px-4 text-xs tracking-[0.14em] text-[#DFD5C3] uppercase transition-all duration-300 hover:border-[#D9B668] hover:text-[#F6F1E7]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
            <span>{language === 'ne' ? 'मुख्य वेबसाइटमा फर्कनुहोस्' : 'Return to Website'}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 border border-[#D9B668]/25 bg-[#140C0E]/80 px-3 py-1.5 text-[11px] tracking-[0.2em] text-[#D9B668] uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{language === 'ne' ? 'निर्माता परिचय' : 'Creator Attribution'}</span>
          </span>
        </div>

        {/* Dedicated Developer Profile Card */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative border border-[#D9B668]/30 bg-gradient-to-b from-[#1A0D12]/94 via-[#120A0D]/96 to-[#0B090A]/96 p-7 shadow-[0_28px_70px_rgba(0,0,0,0.65)] sm:p-12"
        >
          {/* Delicate inner frame corners */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#D9B668]/12"
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Floral Emblem Crest */}
            <motion.div
              whileHover={prefersReducedMotion ? undefined : { scale: 1.05, rotate: 4 }}
              transition={{ duration: 0.4 }}
              className="mb-6"
            >
              <DeveloperFloralEmblem className="h-20 w-20 drop-shadow-[0_6px_18px_rgba(217,182,104,0.28)] sm:h-24 sm:w-24" />
            </motion.div>

            {/* Portrait Frame (Uploaded Portrait or Luxury Placeholder) */}
            <div className="relative mb-7">
              <div className="relative h-40 w-40 overflow-hidden rounded-full border border-[#D9B668]/50 bg-[#1B0B11] p-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.55)] sm:h-44 sm:w-44">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={DEVELOPER_IDENTITY.name}
                    className="h-full w-full rounded-full object-cover object-center transition-transform duration-500 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-dashed border-[#D9B668]/35 bg-[radial-gradient(circle_at_50%_38%,rgba(82,19,34,0.65),rgba(11,9,10,0.95))] px-4 text-center">
                    <span className="font-display text-3xl font-medium tracking-[0.14em] text-[#E6CB8E]">
                      SG
                    </span>
                    <span className="mt-1.5 text-[10px] tracking-[0.2em] text-[#DFD5C3]/75 uppercase">
                      {language === 'ne' ? 'तस्बिर स्थान सुरक्षित' : 'Portrait Placeholder'}
                    </span>
                  </div>
                )}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full border border-[#D9B668]/18"
              />
            </div>

            {/* Name & Role */}
            <p className="text-[11px] tracking-[0.28em] text-[#D9B668] uppercase">
              {language === 'ne' ? DEVELOPER_IDENTITY.roleNe : DEVELOPER_IDENTITY.role}
            </p>
            <h1 className="font-display mt-3 text-4xl font-medium tracking-[0.09em] text-[#F6F1E7] sm:text-6xl">
              {DEVELOPER_IDENTITY.displayNameUpper}
            </h1>
            <p className="mt-2 text-sm tracking-[0.16em] text-[#DFD5C3]/85 uppercase">
              {DEVELOPER_IDENTITY.role}
            </p>

            <div aria-hidden="true" className="gold-hairline my-8 w-36 opacity-80" />

            {/* Official Contact Channels */}
            <div className="w-full max-w-2xl">
              <p className="mb-5 text-xs tracking-[0.22em] text-[#A8998C] uppercase">
                {language === 'ne' ? 'आधिकारिक सम्पर्क माध्यमहरू' : 'Official Contact Links'}
              </p>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {contacts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      className="group flex items-center justify-between gap-3 border border-[#D9B668]/25 bg-[#0B090A]/85 px-5 py-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9B668] hover:bg-[#3B0D18]/45 hover:shadow-[0_12px_28px_rgba(217,182,104,0.12)]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D9B668]/35 bg-[#1B0B11] text-[#D9B668] transition-all duration-300 group-hover:scale-105 group-hover:border-[#D9B668] group-hover:bg-[#D9B668] group-hover:text-[#0B090A]">
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] tracking-[0.18em] text-[#D9B668] uppercase">
                            {item.label}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-medium text-[#F6F1E7]">
                            {item.value}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#D9B668]/70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E6CB8E]"
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
