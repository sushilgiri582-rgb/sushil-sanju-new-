import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, Gift, Heart, MapPin, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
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
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import { Language, MemoryCategory, MemoryRecord, PageId } from '../types/story';

interface SpecialMomentsViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  onNavigate: (page: PageId) => void;
}

const MOMENT_GROUPS: {
  key: MemoryCategory;
  labelEn: string;
  labelNe: string;
  descEn: string;
  descNe: string;
}[] = [
  {
    key: 'Birthdays',
    labelEn: 'Birthdays',
    labelNe: 'जन्मदिनहरू',
    descEn: 'Celebrations, surprises, and wishes marking another year together.',
    descNe: 'जन्मदिनका सरप्राइज, शुभकामना र विशेष सम्झनाहरू।',
  },
  {
    key: 'Festivals',
    labelEn: 'Festivals',
    labelNe: 'चाडपर्वहरू',
    descEn: 'Holi colors, Dashain, Tihar, and shared cultural warmth.',
    descNe: 'होलीका रङ, दसैं, तिहार र सांस्कृतिक आत्मीयता।',
  },
  {
    key: 'Travel and Adventures',
    labelEn: 'Trips & Adventures',
    labelNe: 'यात्रा र घुमघाम',
    descEn: 'Roads, hills, village evenings, and places that carry our footsteps.',
    descNe: 'बाटाघाटा, पहाड, गाउँका साँझ र हाम्रा पाइला बसेका ठाउँहरू।',
  },
  {
    key: 'Special Gifts',
    labelEn: 'Gifts & Keepsakes',
    labelNe: 'उपहार र चिनोहरू',
    descEn: 'Meaningful tokens exchanged with quiet intention.',
    descNe: 'माया र सम्झनाको चिनोका रूपमा साटिएका उपहारहरू।',
  },
  {
    key: "Valentine's Day",
    labelEn: "Valentine's & Milestones",
    labelNe: 'भ्यालेन्टाइन र विशेष दिन',
    descEn: 'Seven days of Valentine memories and turning-point occasions.',
    descNe: 'भ्यालेन्टाइन सप्ताह र जीवनका महत्वपूर्ण मोडहरू।',
  },
];

export function SpecialMomentsView({
  language,
  publishedMemories,
  onNavigate,
}: SpecialMomentsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const { publicNotes } = useViewerMemoryNotes();
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const specialMemories = publishedMemories.filter((m) =>
    MOMENT_GROUPS.some((g) => g.key === m.category) ||
    m.category === 'New Year Memories' ||
    m.category === 'Family Memories'
  );

  const visibleMemories =
    activeGroup === 'all'
      ? specialMemories
      : specialMemories.filter((m) => m.category === activeGroup);

  const lightboxEntries = useMemo<GalleryMediaEntry[]>(() => {
    const entries: GalleryMediaEntry[] = [];
    for (const mem of visibleMemories) {
      const normalized = normalizeMemoryAssets(mem);
      entries.push(...normalized.all);
    }
    return entries;
  }, [visibleMemories]);

  const openLightboxForAsset = (assetId: string) => {
    const idx = lightboxEntries.findIndex((e) => e.asset.id === assetId);
    if (idx >= 0) setLightboxIndex(idx);
  };

  return (
    <div className="min-h-screen text-[#F6F1E7]">
      <section className="relative overflow-hidden border-b border-[#D9B668]/20 py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#24070E]/55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_75%_20%,rgba(217,182,104,0.08),transparent_55%)]"
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
            {language === 'ne' ? '०५ · उत्सव र कोसेढुङ्गा' : '05 · Celebrations & Milestones'}
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
            {language === 'ne' ? 'विशेष पलहरू' : 'Special Moments'}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'जन्मदिन, चाडपर्व, यात्रा, उपहार र हाम्रा महत्वपूर्ण दिनहरूको संग्रह।'
              : 'Birthdays, festivals, trips, gifts, and treasured turning points preserved in their original light.'}
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveGroup('all');
                setLightboxIndex(null);
              }}
              className={`relative min-h-[38px] border px-4 text-xs font-medium transition-colors ${
                activeGroup === 'all'
                  ? 'border-[#D9B668] text-[#0B090A]'
                  : 'border-[#D9B668]/30 text-[#DFD5C3] hover:border-[#D9B668]'
              }`}
            >
              {activeGroup === 'all' && (
                <motion.span
                  layoutId="special-moment-tab"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 360, damping: 32 }
                  }
                  className="absolute inset-0 bg-[#D9B668]"
                />
              )}
              <span className="relative z-10">
                {language === 'ne' ? 'सबै विशेष पल' : 'All Moments'}
              </span>
            </button>
            {MOMENT_GROUPS.map((grp) => {
              const active = activeGroup === grp.key;
              return (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => {
                    setActiveGroup(grp.key);
                    setLightboxIndex(null);
                  }}
                  className={`relative min-h-[38px] border px-4 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#D9B668] text-[#0B090A]'
                      : 'border-[#D9B668]/30 text-[#DFD5C3] hover:border-[#D9B668]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="special-moment-tab"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                      className="absolute inset-0 bg-[#D9B668]"
                    />
                  )}
                  <span className="relative z-10">
                    {language === 'ne' ? grp.labelNe : grp.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16 sm:px-8">
        {visibleMemories.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2">
            {visibleMemories.map((mem, idx) => {
              const normalized = normalizeMemoryAssets(mem);
              const leadPhoto = normalized.photos[0];
              const leadVideo = normalized.videos[0];
              const leadAsset = leadPhoto?.asset || leadVideo?.asset;
              const meta = getPublicMemoryDisplayMeta(mem, language, leadAsset, publicNotes);
              const cleanDesc = sanitizePublicMediaText(
                language === 'ne' && mem.descriptionNe ? mem.descriptionNe : mem.description
              );

              return (
                <CinemaReveal key={mem.id} delay={Math.min(idx * 0.05, 0.25)}>
                  <article className="group border border-[#D9B668]/20 bg-[#140C0E] p-6 transition-colors duration-300 hover:border-[#D9B668]/55">
                    {leadPhoto ? (
                      <ArchivalMediaFrame className="mb-5 aspect-[4/3] overflow-hidden bg-[#0B090A]">
                        <button
                          type="button"
                          onClick={() => openLightboxForAsset(leadPhoto.asset.id)}
                          className="relative block h-full w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-[#D9B668]"
                        >
                          <DirectPhotoImage
                            asset={leadPhoto.asset}
                            memory={mem}
                            alt={meta.caption || meta.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <HoverExpandHint />
                        </button>
                      </ArchivalMediaFrame>
                    ) : leadVideo ? (
                      <ArchivalMediaFrame className="mb-5 aspect-[4/3] overflow-hidden bg-[#0B090A]">
                        <button
                          type="button"
                          onClick={() => openLightboxForAsset(leadVideo.asset.id)}
                          className="relative block h-full w-full overflow-hidden focus-visible:outline-2 focus-visible:outline-[#D9B668]"
                        >
                          <DirectVideoPoster
                            asset={leadVideo.asset}
                            memory={mem}
                            title={meta.caption || meta.title}
                            language={language}
                          />
                        </button>
                      </ArchivalMediaFrame>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#D9B668]">
                      <span className="tabular-nums inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {mem.eventDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{translateCategory(mem.category, language)}</span>
                      {meta.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#DFD5C3]">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.location}
                          </span>
                        </>
                      )}
                      {meta.feeling && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#E6CB8E]">
                            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.feeling}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display mt-3 text-2xl text-[#F6F1E7]">
                      {meta.title}
                    </h2>
                    {meta.note ? (
                      <p className="mt-2 text-sm leading-relaxed italic text-[#DFD5C3]">
                        “{meta.note}”
                      </p>
                    ) : cleanDesc ? (
                      <p className="mt-2 text-sm leading-relaxed text-[#DFD5C3]">
                        {cleanDesc}
                      </p>
                    ) : null}
                  </article>
                </CinemaReveal>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MOMENT_GROUPS.map((grp, idx) => (
              <CinemaReveal
                key={grp.key}
                delay={idx * 0.06}
                className="group relative flex flex-col justify-between overflow-hidden border border-[#D9B668]/18 bg-[#140C0E] p-7 transition-colors duration-300 hover:border-[#D9B668]/55 hover:bg-[#1B0D11]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-16 -right-16 h-36 w-36 rounded-full bg-[#D9B668]/0 blur-3xl transition-colors duration-500 group-hover:bg-[#D9B668]/10"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums text-xs tracking-[0.2em] text-[#D9B668]">
                      0{idx + 1}
                    </span>
                    {idx === 3 ? (
                      <Gift className="h-4 w-4 text-[#D9B668]/70" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-[#D9B668]/70" aria-hidden="true" />
                    )}
                  </div>
                  <h2 className="font-display mt-4 text-2xl text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
                    {language === 'ne' ? grp.labelNe : grp.labelEn}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A8998C]">
                    {language === 'ne' ? grp.descNe : grp.descEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('our-memories')}
                  className="relative z-10 mt-6 text-left text-xs font-medium text-[#D9B668] transition-colors hover:text-[#E6CB8E]"
                >
                  {language === 'ne' ? 'सम्झना ग्यालरी हेर्नुहोस्' : 'View in Our Memories'} →
                </button>
              </CinemaReveal>
            ))}
          </div>
        )}
      </section>

      <DirectMediaLightbox
        items={lightboxEntries}
        activeIndex={lightboxIndex}
        language={language}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
