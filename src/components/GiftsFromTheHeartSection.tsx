import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Pause,
  Play,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveGiftImage } from '../data/defaultGifts';
import { celebrationAudio } from '../services/celebrationAudio';
import { useViewerMemoryNotes } from '../services/viewerNotesStore';
import {
  HeartGift,
  Language,
  MemoryRecord,
  PageId,
} from '../types/story';
import { GIFT_THEME_STYLES, GiftBoxArtwork } from './GiftBoxArtwork';
import {
  DirectPhotoImage,
  GalleryMediaEntry,
  getPublicMemoryDisplayMeta,
  getVideoPlayerSource,
  normalizeMemoryAssets,
} from './MediaGalleryPrimitives';

interface GiftsFromTheHeartSectionProps {
  language: Language;
  gifts: HeartGift[];
  publishedMemories: MemoryRecord[];
  onNavigate: (page: PageId) => void;
  onCelebrate: () => void;
}

type OpenPhase = 'untie' | 'open' | 'reveal';

const GIFT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  delay: number;
  kind: 'petal' | 'blossom' | 'heart' | 'spark';
}

function createBurstParticles(count: number): BurstParticle[] {
  return Array.from({ length: count }, (_, idx) => {
    const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.35;
    const dist = 120 + Math.random() * 190;
    const roll = idx % 4;
    return {
      id: idx,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 70,
      rotate: (Math.random() - 0.5) * 260,
      scale: 0.75 + Math.random() * 0.65,
      delay: (idx % 6) * 0.04,
      kind:
        roll === 0
          ? 'petal'
          : roll === 1
          ? 'heart'
          : roll === 2
          ? 'blossom'
          : 'spark',
    };
  });
}

function audioVariantForGift(kind: HeartGift['kind']) {
  switch (kind) {
    case 'love-letter':
      return 'letter' as const;
    case 'rose':
      return 'rose' as const;
    case 'promise':
      return 'promise' as const;
    case 'christmas':
      return 'christmas' as const;
    case 'future':
      return 'future' as const;
    case 'memory-box':
    default:
      return 'memory' as const;
  }
}

const KIND_LABELS: Record<HeartGift['kind'], { en: string; ne: string }> = {
  'love-letter': { en: 'Love Letter', ne: 'मायाको चिठी' },
  'memory-box': { en: 'Memory Archive', ne: 'सम्झना संग्रह' },
  rose: { en: 'Blooming Rose', ne: 'फक्रिरहेको गुलाब' },
  promise: { en: 'Promise Card', ne: 'इमान्दार वाचा' },
  christmas: { en: 'Holiday Surprise', ne: 'क्रिसमस उपहार' },
  future: { en: 'Our Journey 2027', ne: 'हाम्रो यात्रा २०२७' },
  custom: { en: 'Special Keepsake', ne: 'विशेष उपहार' },
};

export function GiftsFromTheHeartSection({
  language,
  gifts,
  publishedMemories,
  onNavigate,
  onCelebrate,
}: GiftsFromTheHeartSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { publicNotes } = useViewerMemoryNotes();

  const [activeGiftId, setActiveGiftId] = useState<string | null>(null);
  const [openPhase, setOpenPhase] = useState<OpenPhase>('untie');
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [letterViewLang, setLetterViewLang] = useState<'en' | 'ne' | 'both'>(
    language === 'ne' ? 'ne' : 'en'
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideshowPlaying, setSlideshowPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => celebrationAudio.isMusicActive
  );
  const [burstKey, setBurstKey] = useState(0);
  const timersRef = useRef<number[]>([]);

  const burstParticles = useMemo(
    () => createBurstParticles(prefersReducedMotion ? 0 : 28),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burstKey, prefersReducedMotion]
  );

  const visibleGifts = useMemo(
    () =>
      gifts
        .filter((g) => g.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [gifts]
  );

  const activeGift = useMemo(
    () => visibleGifts.find((g) => g.id === activeGiftId) ?? null,
    [visibleGifts, activeGiftId]
  );

  useEffect(() => {
    setLetterViewLang(language === 'ne' ? 'ne' : 'en');
  }, [language]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Memory slideshow items strictly from verified published memories + owner extraMedia
  const activeSlides = useMemo(() => {
    if (!activeGift) return [];
    const slides: Array<
      | { kind: 'archive'; entry: GalleryMediaEntry }
      | {
          kind: 'extra';
          id: string;
          mediaType: 'photo' | 'video';
          url: string;
          caption: string;
        }
    > = [];

    const sourceMemories =
      activeGift.linkedMemoryIds.length > 0
        ? publishedMemories.filter((m) =>
            activeGift.linkedMemoryIds.includes(m.id)
          )
        : publishedMemories;

    const seen = new Set<string>();
    for (const mem of sourceMemories) {
      const normalized = normalizeMemoryAssets(mem);
      for (const entry of normalized.all) {
        const key = entry.driveFileId || entry.asset.displayUrl || entry.asset.id;
        if (key && !seen.has(key)) {
          seen.add(key);
          slides.push({ kind: 'archive', entry });
          if (slides.length >= 24) break;
        }
      }
      if (slides.length >= 24) break;
    }

    for (const extra of activeGift.extraMedia) {
      if (extra.url && extra.url.startsWith('https://')) {
        slides.push({
          kind: 'extra',
          id: extra.id,
          mediaType: extra.type,
          url: extra.url,
          caption: extra.caption || '',
        });
      }
    }

    return slides;
  }, [activeGift, publishedMemories]);

  // Auto-advance memory slideshow smoothly when revealed
  useEffect(() => {
    if (
      !activeGift ||
      activeGift.kind !== 'memory-box' ||
      openPhase !== 'reveal' ||
      !slideshowPlaying ||
      activeSlides.length <= 1
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [activeGift, openPhase, slideshowPlaying, activeSlides.length]);

  // Close with Escape
  useEffect(() => {
    if (!activeGift) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseGift();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleToggleAudio = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      celebrationAudio.stopAmbientHolidayMusic();
    } else {
      setSoundEnabled(true);
      celebrationAudio.startAmbientHolidayMusic();
      celebrationAudio.playRibbonUntie();
    }
  };

  const handleOpenGift = (gift: HeartGift) => {
    clearTimers();
    setActiveGiftId(gift.id);
    setEnvelopeOpened(false);
    setSlideIndex(0);
    setSlideshowPlaying(true);
    setBurstKey((k) => k + 1);

    if (soundEnabled) {
      celebrationAudio.playRibbonUntie();
    }

    if (prefersReducedMotion) {
      setOpenPhase('reveal');
      if (gift.kind === 'christmas') onCelebrate();
      return;
    }

    setOpenPhase('untie');
    const t1 = window.setTimeout(() => {
      setOpenPhase('open');
      setBurstKey((k) => k + 1);
      if (soundEnabled) {
        celebrationAudio.playGiftRevealChime(audioVariantForGift(gift.kind));
      }
      if (gift.kind === 'christmas' || gift.kind === 'future') {
        onCelebrate();
      }
    }, 560);

    const t2 = window.setTimeout(() => {
      setOpenPhase('reveal');
    }, 1220);

    timersRef.current = [t1, t2];
  };

  const handleCloseGift = () => {
    clearTimers();
    setActiveGiftId(null);
    setOpenPhase('untie');
    setEnvelopeOpened(false);
  };

  const handleBreakWaxSeal = () => {
    if (soundEnabled) {
      celebrationAudio.playLetterFold();
    }
    setEnvelopeOpened(true);
    setBurstKey((k) => k + 1);
  };

  const giftTitle = (gift: HeartGift) =>
    language === 'ne' && gift.titleNe ? gift.titleNe : gift.title;

  const giftSubtitle = (gift: HeartGift) =>
    language === 'ne' && gift.subtitleNe
      ? gift.subtitleNe
      : gift.subtitle || '';

  return (
    <section
      id="gifts-from-the-heart"
      aria-label={
        language === 'ne' ? 'मुटुदेखिका उपहारहरू' : 'Gifts From The Heart'
      }
      className="relative overflow-hidden border-b border-[#D9B668]/25 bg-[#0C0609] py-20 sm:py-28"
    >
      {/* Subtle Ambient Rose, Gold & Emerald Atmosphere Behind Content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_18%_22%,rgba(138,24,48,0.28),transparent_48%),radial-gradient(circle_at_82%_28%,rgba(18,74,56,0.24),transparent_46%),radial-gradient(circle_at_50%_78%,rgba(217,182,104,0.12),transparent_58%)]"
      />
      <div
        aria-hidden="true"
        className="cinema-grain pointer-events-none absolute inset-0 z-0 opacity-70"
      />

      {/* Twinkling Fairy Lights Strand Along Top Edge (Non-Blocking) */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 flex justify-around px-4 pt-3"
        >
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              style={{ animationDelay: `${(i * 0.27).toFixed(2)}s` }}
              className={`animate-gift-twinkle h-1.5 w-1.5 rounded-full ${
                i % 3 === 0
                  ? 'bg-[#FFE7A3] shadow-[0_0_12px_#FFE7A3]'
                  : i % 3 === 1
                  ? 'bg-[#F59DB4] shadow-[0_0_10px_#F59DB4]'
                  : 'bg-[#A6E5C5] shadow-[0_0_10px_#A6E5C5]'
              }`}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* Section Header + Explicit Music Control */}
        <div className="flex flex-col items-center justify-between gap-6 border-b border-[#D9B668]/20 pb-10 text-center md:flex-row md:items-end md:text-left">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.26em] text-[#E6CB8E] uppercase">
              {language === 'ne'
                ? 'क्रिसमस र नयाँ वर्ष २०२७ · विशेष उपहार संग्रह'
                : 'Christmas & New Year 2027 · Interactive Keepsakes'}
            </p>
            <h2 className="font-display text-balance mt-3 text-4xl font-medium tracking-tight text-[#F6F1E7] sm:text-5xl lg:text-6xl">
              {language === 'ne'
                ? 'मुटुदेखिका उपहारहरू ❤️'
                : 'GIFTS FROM THE HEART ❤️'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]/90 sm:text-base">
              {language === 'ne'
                ? 'कुनै पनि उपहारको बक्समा छुनुहोस्—सुनौलो रिबन खुल्नेछ, बत्ती बल्नेछ र भित्रका चिठी, गुलाब, वास्तविक सम्झना र २०२७ का आशाहरू प्रकट हुनेछन्।'
                : 'Tap any gift box below to untie its ribbon, lift the lid, and unveil handwritten letters, blooming roses, real memories, and quiet wishes for 2027.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleAudio}
            aria-pressed={soundEnabled}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap border px-4 py-2 text-xs font-medium transition-colors ${
              soundEnabled
                ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                : 'border-[#D9B668]/45 bg-[#160B0F]/85 text-[#F6F1E7] hover:border-[#D9B668]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
            )}
            <span>
              {soundEnabled
                ? language === 'ne'
                  ? 'संगीत र ध्वनि: सुरु (म्युट)'
                  : 'Mute Gift Music & SFX'
                : language === 'ne'
                ? 'रोमान्टिक संगीत सुरु गर्नुहोस्'
                : 'Play Soft Gift Music'}
            </span>
          </button>
        </div>

        {/* Luxury Animated Gift Box Collection */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleGifts.map((gift, idx) => {
            const themeStyle =
              GIFT_THEME_STYLES[gift.theme] ?? GIFT_THEME_STYLES.crimson;
            const kindLabel = KIND_LABELS[gift.kind] ?? KIND_LABELS.custom;
            return (
              <motion.button
                key={gift.id}
                type="button"
                onClick={() => handleOpenGift(gift)}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 18 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={prefersReducedMotion ? undefined : { y: -5 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                transition={{
                  duration: 0.55,
                  delay: Math.min(idx * 0.06, 0.36),
                  ease: GIFT_EASE,
                }}
                className="group relative flex flex-col justify-between overflow-hidden border border-[#D9B668]/25 bg-gradient-to-b from-[#1A0D12]/92 via-[#12080C]/95 to-[#0B0608] p-6 text-center transition-colors duration-300 hover:border-[#D9B668]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B668]"
              >
                {/* Hover Warm Radial Glow */}
                <div
                  aria-hidden="true"
                  style={{
                    background: `radial-gradient(circle at 50% 42%, ${themeStyle.glow}, transparent 68%)`,
                  }}
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-60"
                />

                <div className="relative z-10 w-full">
                  <p className="text-[11px] tracking-[0.22em] text-[#D9B668]/85 uppercase">
                    {String(idx + 1).padStart(2, '0')} ·{' '}
                    {language === 'ne' ? kindLabel.ne : kindLabel.en}
                  </p>

                  {/* Interactive Animated Gift Box */}
                  <div className="mt-4 mb-5 transition-transform duration-500 ease-out group-hover:scale-[1.06]">
                    <GiftBoxArtwork
                      theme={gift.theme}
                      stage={activeGiftId === gift.id ? openPhase === 'untie' ? 'untie' : 'open' : 'closed'}
                      size="card"
                    />
                  </div>

                  <h3 className="font-display text-2xl font-medium text-[#F6F1E7] transition-colors group-hover:text-[#F5DDA0] sm:text-[1.7rem]">
                    {giftTitle(gift)}
                  </h3>
                  {giftSubtitle(gift) && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#DFD5C3]/80 sm:text-[13px]">
                      {giftSubtitle(gift)}
                    </p>
                  )}
                </div>

                <div className="relative z-10 mt-6 flex items-center justify-center gap-2 border-t border-[#D9B668]/15 pt-4 text-xs font-medium tracking-wider text-[#E6CB8E] transition-colors group-hover:text-[#FFF3D1]">
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {language === 'ne' ? 'खोल्न यहाँ छुनुहोस्' : 'Tap to Open Gift'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Cinematic Full-Screen Gift Unwrapping & Reveal Modal */}
      <AnimatePresence>
        {activeGift && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={giftTitle(activeGift)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.35 }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#060306]/92 p-4 backdrop-blur-xl sm:p-6"
          >
            {/* Background tap closes modal */}
            <button
              type="button"
              aria-label="Close gift overlay"
              onClick={handleCloseGift}
              className="fixed inset-0 z-0 cursor-default"
            />

            {/* Floating Outward Rose Petals, Cherry Blossoms, Glowing Hearts & Golden Sparkles */}
            {!prefersReducedMotion && (
              <div
                key={`burst-${burstKey}`}
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
              >
                {burstParticles.map((p) => (
                  <motion.span
                    key={p.id}
                    initial={{ x: 0, y: 20, opacity: 0, scale: 0.25, rotate: 0 }}
                    animate={{
                      x: p.x,
                      y: p.y,
                      opacity: [0, 1, 0.9, 0],
                      scale: [0.3, p.scale, p.scale * 0.9, 0.5],
                      rotate: p.rotate,
                    }}
                    transition={{
                      duration: 1.9,
                      delay: p.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute"
                  >
                    {p.kind === 'heart' ? (
                      <Heart
                        className="h-4 w-4 fill-[#E65A78] text-[#F7B2C2] drop-shadow-[0_0_8px_rgba(230,90,120,0.8)]"
                        aria-hidden="true"
                      />
                    ) : p.kind === 'petal' ? (
                      <span className="block h-3.5 w-2.5 rounded-tl-full rounded-br-full bg-gradient-to-br from-[#C42546] to-[#7D1027] shadow-[0_0_6px_rgba(196,37,70,0.55)]" />
                    ) : p.kind === 'blossom' ? (
                      <span className="block h-3 w-3 rounded-full bg-gradient-to-br from-[#FFD6E1] to-[#F39DB4] opacity-90" />
                    ) : (
                      <span className="block h-1.5 w-1.5 rounded-full bg-[#FFE6A3] shadow-[0_0_10px_#FFE6A3]" />
                    )}
                  </motion.span>
                ))}
              </div>
            )}

            {/* Modal Inner Stage */}
            <div className="relative z-10 my-auto w-full max-w-4xl">
              {/* Top Utility Controls: Back to Gifts + Audio Toggle + Close */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleCloseGift}
                  className="inline-flex min-h-[40px] items-center gap-2 border border-[#D9B668]/45 bg-[#12080C]/90 px-4 py-2 text-xs font-medium text-[#F5DDA0] transition-colors hover:border-[#D9B668] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {language === 'ne'
                      ? 'उपहारहरूमा फर्कनुहोस्'
                      : 'Back to Gifts'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleAudio}
                    aria-label={soundEnabled ? 'Mute sound' : 'Play music'}
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D9B668]/35 bg-[#12080C]/90 px-3 text-xs text-[#DFD5C3] hover:border-[#D9B668] hover:text-white"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-[#D9B668]" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-[#A8998C]" />
                    )}
                    <span className="hidden sm:inline">
                      {soundEnabled
                        ? language === 'ne'
                          ? 'म्युट'
                          : 'Mute'
                        : language === 'ne'
                        ? 'संगीत'
                        : 'Play Music'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseGift}
                    aria-label="Close gift"
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#D9B668]/35 bg-[#12080C]/90 text-[#F6F1E7] hover:border-[#D9B668]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {openPhase !== 'reveal' ? (
                  /* Stage 1 & 2: Enlarged Gift Box Untying Ribbon & Opening Lid */
                  <motion.div
                    key="unwrapping-stage"
                    initial={{ scale: 0.72, opacity: 0, y: 30 }}
                    animate={{ scale: 1.05, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: -24 }}
                    transition={{ duration: 0.55, ease: GIFT_EASE }}
                    className="flex min-h-[380px] flex-col items-center justify-center border border-[#D9B668]/30 bg-gradient-to-b from-[#1A0C12]/92 to-[#0B0608]/95 p-8 text-center shadow-[0_30px_90px_rgba(0,0,0,0.8)]"
                  >
                    <GiftBoxArtwork
                      theme={activeGift.theme}
                      stage={openPhase === 'untie' ? 'untie' : 'open'}
                      size="stage"
                    />
                    <p className="font-display mt-8 text-2xl italic text-[#F5DDA0] sm:text-3xl">
                      {openPhase === 'untie'
                        ? language === 'ne'
                          ? 'रिबन खुल्दैछ...'
                          : 'Untying your gift...'
                        : language === 'ne'
                        ? 'भित्रको उपहार प्रकट हुँदैछ...'
                        : 'Revealing what waits inside...'}
                    </p>
                  </motion.div>
                ) : (
                  /* Stage 3: Bespoke Gift Interior Reveal */
                  <motion.div
                    key={`revealed-${activeGift.id}`}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 24, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.6, ease: GIFT_EASE }}
                    className="overflow-hidden border border-[#D9B668]/35 bg-[#120A0E] shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
                  >
                    {/* === A. LOVE LETTER: Physical Cream Envelope + Wax Seal + Unfolding Handwritten Letter === */}
                    {activeGift.kind === 'love-letter' && (
                      <div className="relative p-6 sm:p-10">
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(217,182,104,0.14),transparent_65%)]" />

                        {!envelopeOpened ? (
                          <div className="relative z-10 flex flex-col items-center py-6 text-center">
                            <p className="text-xs tracking-[0.26em] text-[#E6CB8E] uppercase">
                              {language === 'ne'
                                ? 'प्रेम पत्र · लाहा छाप खोल्नुहोस्'
                                : 'Sealed Love Letter · Tap Wax Seal'}
                            </p>

                            {/* Interactive Physical Cream Envelope */}
                            <button
                              type="button"
                              onClick={handleBreakWaxSeal}
                              className="group relative mt-8 w-full max-w-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
                            >
                              <div className="relative aspect-[16/11] w-full overflow-hidden border border-[#C9B38C] bg-gradient-to-br from-[#FAF4E8] via-[#F2E7D3] to-[#E6D6BC] shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-transform duration-500 group-hover:scale-[1.03]">
                                {/* Top Triangular Envelope Flap */}
                                <svg
                                  viewBox="0 0 400 180"
                                  className="absolute inset-x-0 top-0 h-[56%] w-full drop-shadow-[0_6px_12px_rgba(64,42,16,0.2)]"
                                  preserveAspectRatio="none"
                                >
                                  <polygon
                                    points="0,0 400,0 200,170"
                                    fill="#FBF6EC"
                                    stroke="#D4BE98"
                                    strokeWidth="1.5"
                                  />
                                </svg>
                                {/* Diagonal Fold Lines */}
                                <svg
                                  viewBox="0 0 400 275"
                                  className="pointer-events-none absolute inset-0 h-full w-full"
                                  preserveAspectRatio="none"
                                >
                                  <line
                                    x1="0"
                                    y1="275"
                                    x2="200"
                                    y2="145"
                                    stroke="#D7C39F"
                                    strokeWidth="1.2"
                                  />
                                  <line
                                    x1="400"
                                    y1="275"
                                    x2="200"
                                    y2="145"
                                    stroke="#D7C39F"
                                    strokeWidth="1.2"
                                  />
                                </svg>

                                {/* Embossed Golden Wax Seal with Heart */}
                                <motion.div
                                  whileHover={{ scale: 1.12 }}
                                  className="absolute top-[52%] left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FCE8B2]/75 bg-gradient-to-br from-[#E7C26C] via-[#C39537] to-[#8C6418] shadow-[0_8px_22px_rgba(120,82,16,0.55)]"
                                >
                                  <Heart
                                    className="h-7 w-7 fill-[#7E1729] text-[#FCE6AA]"
                                    aria-hidden="true"
                                  />
                                </motion.div>

                                <p className="font-handwriting absolute inset-x-0 bottom-5 text-center text-2xl text-[#5D3F22]">
                                  {language === 'ne'
                                    ? 'सञ्जुको लागि ❤️'
                                    : 'For Sanju, with love'}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={handleBreakWaxSeal}
                              className="mt-8 inline-flex min-h-[46px] items-center gap-2 bg-[#D9B668] px-7 py-3 text-xs font-semibold tracking-wider text-[#0B090A] uppercase transition-colors hover:bg-[#E6CB8E]"
                            >
                              <Heart className="h-4 w-4 fill-[#521322] text-[#521322]" aria-hidden="true" />
                              <span>
                                {language === 'ne'
                                  ? 'छाप खोलेर चिठी पढ्नुहोस्'
                                  : 'Open Wax Seal & Read Letter'}
                              </span>
                            </button>
                          </div>
                        ) : (
                          /* Unfolded Physical Cream Handwritten Letter */
                          <motion.div
                            initial={
                              prefersReducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, scaleY: 0.72, y: 20 }
                            }
                            animate={{ opacity: 1, scaleY: 1, y: 0 }}
                            transition={{ duration: 0.72, ease: GIFT_EASE }}
                            style={{ transformOrigin: 'top center' }}
                            className="relative mx-auto max-w-2xl border border-[#D4C09B] bg-[#FAF4E8] p-7 text-[#241612] shadow-[0_24px_70px_rgba(0,0,0,0.55)] sm:p-12"
                          >
                            {/* Decorative Wax Seal Header & Language Toggle */}
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8C6D3F]/25 pb-5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#DFB962] to-[#997121] shadow-md">
                                  <Heart className="h-4 w-4 fill-[#6B1224] text-[#FFF1C7]" />
                                </div>
                                <div>
                                  <p className="font-display text-lg font-medium text-[#521322]">
                                    {giftTitle(activeGift)}
                                  </p>
                                  <p className="text-[11px] tracking-wider text-[#7A6148]">
                                    2025 — 2027
                                  </p>
                                </div>
                              </div>

                              <div className="inline-flex border border-[#8C6D3F]/30 bg-[#EFE6D4] p-0.5 text-[11px]">
                                {(
                                  [
                                    { id: 'en', label: 'English' },
                                    { id: 'ne', label: 'नेपाली' },
                                    { id: 'both', label: 'Both' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setLetterViewLang(opt.id)}
                                    className={`min-h-[30px] px-2.5 font-medium transition-colors ${
                                      letterViewLang === opt.id
                                        ? 'bg-[#521322] text-[#FAF4E8]'
                                        : 'text-[#5C4430] hover:text-[#1F120E]'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Letter Paper Image Accent */}
                            {resolveGiftImage(activeGift) && (
                              <div className="mt-6 aspect-[16/7] w-full overflow-hidden border border-[#C9B38C]/50">
                                <img
                                  src={resolveGiftImage(activeGift)!}
                                  alt="Cream wax-sealed love letter and crimson rose petals"
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            )}

                            {/* Handwritten Letter Body */}
                            <div className="mt-8 space-y-8">
                              {(letterViewLang === 'en' ||
                                letterViewLang === 'both') && (
                                <div className="whitespace-pre-line font-handwriting text-2xl leading-[1.6] text-[#2B1914] sm:text-[1.75rem]">
                                  {activeGift.message}
                                </div>
                              )}

                              {letterViewLang === 'both' && (
                                <div className="h-px w-full bg-[#8C6D3F]/25" />
                              )}

                              {(letterViewLang === 'ne' ||
                                letterViewLang === 'both') && (
                                <div className="font-nepali whitespace-pre-line text-lg leading-[1.95] text-[#2B1914] sm:text-[1.22rem]">
                                  {activeGift.messageNe || activeGift.message}
                                </div>
                              )}
                            </div>

                            {/* Soft Glowing Heart Footer */}
                            <div className="mt-10 flex flex-col items-center gap-3 border-t border-[#8C6D3F]/25 pt-6 text-center">
                              <Heart className="h-6 w-6 fill-[#9E1E36] text-[#9E1E36] drop-shadow-[0_0_12px_rgba(158,30,54,0.45)]" />
                              <button
                                type="button"
                                onClick={() => setEnvelopeOpened(false)}
                                className="text-xs text-[#6B4E35] underline underline-offset-4 hover:text-[#2B1914]"
                              >
                                {language === 'ne'
                                  ? 'फेरि खाममा बन्द गर्नुहोस्'
                                  : 'Fold Letter Back Into Envelope'}
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    )}

                    {/* === B. MEMORY GIFT: Real Original Relationship Photographs & Videos Slideshow === */}
                    {activeGift.kind === 'memory-box' && (
                      <div className="p-5 sm:p-8">
                        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D9B668]/20 pb-4">
                          <div>
                            <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
                              {language === 'ne'
                                ? 'वास्तविक अभिलेख स्लाइडशो'
                                : 'Real Archive Slideshow'}
                            </p>
                            <h3 className="font-display mt-1 text-3xl text-[#F6F1E7]">
                              {giftTitle(activeGift)}
                            </h3>
                          </div>
                          {activeSlides.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setSlideshowPlaying((prev) => !prev)
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D9B668]/40 px-3.5 text-xs text-[#E6CB8E] hover:border-[#D9B668]"
                            >
                              {slideshowPlaying ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {slideshowPlaying
                                  ? language === 'ne'
                                    ? 'रोक्नुहोस्'
                                    : 'Pause'
                                  : language === 'ne'
                                  ? 'चलाउनुहोस्'
                                  : 'Play'}
                              </span>
                            </button>
                          )}
                        </div>

                        {activeSlides.length === 0 ? (
                          <div className="my-8 border border-[#D9B668]/20 bg-[#0B0608] p-10 text-center">
                            <Gift className="mx-auto h-10 w-10 text-[#D9B668]/70" />
                            <p className="mt-4 font-display text-2xl text-[#F6F1E7]">
                              {language === 'ne'
                                ? 'वास्तविक तस्बिरहरू छनौट हुन बाँकी छन्'
                                : 'Ready for Your Original Memories'}
                            </p>
                            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A8998C]">
                              {language === 'ne'
                                ? 'हामी कहिल्यै काल्पनिक तस्बिर राख्दैनौं। प्रकाशित सम्झनाहरू लोड भएपछि वा /admin बाट छानिएपछि यहाँ वास्तविक स्लाइडशो देखा पर्नेछ।'
                                : 'No invented photographs are shown here. Original photographs and videos from published Firestore memories appear automatically as they load or are selected in /admin.'}
                            </p>
                          </div>
                        ) : (
                          <div className="mt-6">
                            {(() => {
                              const current =
                                activeSlides[slideIndex % activeSlides.length];
                              const archiveMeta =
                                current.kind === 'archive'
                                  ? getPublicMemoryDisplayMeta(
                                      current.entry.memory,
                                      language,
                                      current.entry.asset,
                                      publicNotes
                                    )
                                  : null;

                              return (
                                <div className="relative overflow-hidden border border-[#D9B668]/25 bg-[#080406]">
                                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                                    {current.kind === 'archive' ? (
                                      current.entry.mediaKind === 'photo' ? (
                                        <DirectPhotoImage
                                          asset={current.entry.asset}
                                          memory={current.entry.memory}
                                          alt={archiveMeta?.title || 'Memory'}
                                          className="h-full w-full object-contain"
                                        />
                                      ) : (
                                        (() => {
                                          const srcInfo = getVideoPlayerSource(
                                            current.entry.asset,
                                            current.entry.driveFileId
                                          );
                                          if (!srcInfo) return null;
                                          return srcInfo.kind === 'iframe' ? (
                                            <iframe
                                              src={srcInfo.src}
                                              title={archiveMeta?.title || 'Memory Video'}
                                              allow="autoplay; encrypted-media; fullscreen"
                                              className="h-full w-full border-0"
                                            />
                                          ) : (
                                            <video
                                              src={srcInfo.src}
                                              controls
                                              className="h-full w-full object-contain"
                                            />
                                          );
                                        })()
                                      )
                                    ) : current.mediaType === 'photo' ? (
                                      <img
                                        src={current.url}
                                        alt={current.caption || giftTitle(activeGift)}
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-contain"
                                      />
                                    ) : (
                                      <video
                                        src={current.url}
                                        controls
                                        className="h-full w-full object-contain"
                                      />
                                    )}

                                    {activeSlides.length > 1 && (
                                      <>
                                        <button
                                          type="button"
                                          aria-label="Previous memory"
                                          onClick={() =>
                                            setSlideIndex(
                                              (prev) =>
                                                (prev - 1 + activeSlides.length) %
                                                activeSlides.length
                                            )
                                          }
                                          className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#D9B668]/45 bg-[#0B090A]/80 text-[#F6F1E7] hover:border-[#D9B668]"
                                        >
                                          <ChevronLeft className="h-5 w-5" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label="Next memory"
                                          onClick={() =>
                                            setSlideIndex(
                                              (prev) =>
                                                (prev + 1) % activeSlides.length
                                            )
                                          }
                                          className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#D9B668]/45 bg-[#0B090A]/80 text-[#F6F1E7] hover:border-[#D9B668]"
                                        >
                                          <ChevronRight className="h-5 w-5" />
                                        </button>
                                      </>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D9B668]/15 px-4 py-3 text-xs">
                                    <div className="min-w-0">
                                      <p className="truncate font-display text-lg text-[#F6F1E7]">
                                        {current.kind === 'archive'
                                          ? archiveMeta?.title
                                          : current.caption || giftTitle(activeGift)}
                                      </p>
                                      {current.kind === 'archive' && (
                                        <p className="text-[11px] text-[#D9B668]/85">
                                          {current.entry.memory.eventDate}
                                          {archiveMeta?.location
                                            ? ` · ${archiveMeta.location}`
                                            : ''}
                                        </p>
                                      )}
                                    </div>
                                    <span className="tabular-nums text-[11px] text-[#A8998C]">
                                      {slideIndex + 1} / {activeSlides.length}
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        )}

                        <p className="mt-5 text-sm leading-relaxed text-[#DFD5C3]">
                          {language === 'ne' && activeGift.messageNe
                            ? activeGift.messageNe
                            : activeGift.message}
                        </p>
                      </div>
                    )}

                    {/* === C. ROSE GIFT: Gently Blooming Glowing Red Rose === */}
                    {activeGift.kind === 'rose' && (
                      <div className="relative p-6 text-center sm:p-10">
                        <div className="relative mx-auto max-w-2xl overflow-hidden border border-[#E58AA3]/35 bg-[#17050B]">
                          {resolveGiftImage(activeGift) && (
                            <motion.img
                              src={resolveGiftImage(activeGift)!}
                              alt="Glowing deep crimson velvet rose blooming softly"
                              referrerPolicy="no-referrer"
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { scale: 0.9, opacity: 0 }
                              }
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 1.2, ease: GIFT_EASE }}
                              className="aspect-[16/10] w-full object-cover"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17050B]/88 via-transparent to-transparent"
                          />
                          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 text-xs tracking-[0.26em] text-[#FAD2DE] uppercase">
                            <Heart className="h-3.5 w-3.5 fill-[#E84C6E] text-[#E84C6E]" />
                            <span>
                              {language === 'ne'
                                ? 'फक्रिरहेको रातो गुलाब'
                                : 'In Full Bloom'}
                            </span>
                          </div>
                        </div>

                        <h3 className="font-display mt-7 text-3xl text-[#F6F1E7] sm:text-4xl">
                          {giftTitle(activeGift)}
                        </h3>
                        <p className="font-nepali mx-auto mt-4 max-w-xl text-base leading-[1.9] text-[#F5E8EC] sm:text-lg">
                          {language === 'ne' && activeGift.messageNe
                            ? activeGift.messageNe
                            : activeGift.message}
                        </p>
                      </div>
                    )}

                    {/* === D. PROMISE GIFT: Golden Promise Card (Zero Pressure) === */}
                    {activeGift.kind === 'promise' && (
                      <div className="relative p-6 sm:p-10">
                        <div className="mx-auto max-w-2xl border border-[#D9B668]/55 bg-gradient-to-br from-[#FBF5E6] via-[#F2E6C8] to-[#E5D2A6] p-7 text-[#23170D] shadow-[0_24px_70px_rgba(0,0,0,0.6)] sm:p-12">
                          <div className="flex flex-col items-center text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#8E6A26]/40 bg-[#FAF1DA]">
                              <Heart className="h-5 w-5 fill-[#8C1D35] text-[#8C1D35]" />
                            </div>
                            <p className="mt-4 text-[11px] tracking-[0.28em] text-[#7A591B] uppercase">
                              {language === 'ne'
                                ? 'शान्त र स्वतन्त्र वाचा'
                                : 'A Quiet Promise · Zero Pressure'}
                            </p>
                            <h3 className="font-display mt-2 text-3xl font-medium text-[#3E121E] sm:text-4xl">
                              {giftTitle(activeGift)}
                            </h3>
                          </div>

                          <div className="mt-7 whitespace-pre-line border-t border-[#8E6A26]/25 pt-6 text-[15px] leading-[1.9] text-[#2E1E14] sm:text-base">
                            {language === 'ne' && activeGift.messageNe
                              ? activeGift.messageNe
                              : activeGift.message}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* === E. CHRISTMAS SURPRISE: Lights, Tree, Snow & 2027 Greeting === */}
                    {activeGift.kind === 'christmas' && (
                      <div className="relative overflow-hidden bg-gradient-to-b from-[#061D15] via-[#0B1713] to-[#080B0A] p-6 text-center sm:p-10">
                        {/* Subtle Snow Overlay */}
                        {!prefersReducedMotion && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-hidden"
                          >
                            {Array.from({ length: 16 }).map((_, i) => (
                              <motion.span
                                key={i}
                                initial={{ y: -20, opacity: 0 }}
                                animate={{ y: 520, opacity: [0, 0.85, 0] }}
                                transition={{
                                  duration: 5 + (i % 5),
                                  repeat: Infinity,
                                  delay: i * 0.35,
                                  ease: 'linear',
                                }}
                                style={{ left: `${(i * 6.5) % 98}%` }}
                                className="absolute top-0 h-1.5 w-1.5 rounded-full bg-white/80"
                              />
                            ))}
                          </div>
                        )}

                        <div className="relative z-10 mx-auto max-w-2xl">
                          {resolveGiftImage(activeGift) && (
                            <div className="overflow-hidden border border-[#D9B668]/45 shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
                              <img
                                src={resolveGiftImage(activeGift)!}
                                alt="Glowing emerald Christmas tree with fairy lights and falling snow"
                                referrerPolicy="no-referrer"
                                className="aspect-[16/10] w-full object-cover"
                              />
                            </div>
                          )}

                          <p className="mt-6 inline-flex items-center gap-2 text-xs tracking-[0.26em] text-[#A6E5C5] uppercase">
                            <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {language === 'ne'
                                ? 'क्रिसमस र नववर्ष २०२७'
                                : 'Merry Christmas · 2027'}
                            </span>
                          </p>
                          <h3 className="font-display mt-2 text-3xl text-[#F5DDA0] sm:text-4xl">
                            {giftTitle(activeGift)}
                          </h3>
                          <p className="font-nepali mx-auto mt-4 max-w-xl text-base leading-[1.9] text-[#ECF6F0] sm:text-lg">
                            {language === 'ne' && activeGift.messageNe
                              ? activeGift.messageNe
                              : activeGift.message}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* === F. OUR FUTURE GIFT: "Our Journey 2027" Dawn Horizon === */}
                    {activeGift.kind === 'future' && (
                      <div className="relative p-6 text-center sm:p-10">
                        <div className="mx-auto max-w-2xl">
                          {resolveGiftImage(activeGift) && (
                            <div className="overflow-hidden border border-[#D9B668]/45 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                              <img
                                src={resolveGiftImage(activeGift)!}
                                alt="Warm brass lanterns overlooking misty mountain dawn representing Our Journey 2027"
                                referrerPolicy="no-referrer"
                                className="aspect-[16/10] w-full object-cover"
                              />
                            </div>
                          )}

                          <p className="mt-6 inline-flex items-center gap-2 text-xs tracking-[0.26em] text-[#E6CB8E] uppercase">
                            <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                            <span>
                              {language === 'ne'
                                ? 'हाम्रो यात्रा २०२७'
                                : 'Our Journey 2027'}
                            </span>
                          </p>
                          <h3 className="font-display mt-2 text-3xl text-[#F6F1E7] sm:text-4xl">
                            {giftTitle(activeGift)}
                          </h3>
                          <p className="font-nepali mx-auto mt-4 max-w-xl text-base leading-[1.9] text-[#EAE2D4] sm:text-lg">
                            {language === 'ne' && activeGift.messageNe
                              ? activeGift.messageNe
                              : activeGift.message}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              handleCloseGift();
                              onNavigate('christmas-2027');
                            }}
                            className="mt-7 inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#0B090A] uppercase transition-colors hover:bg-[#E6CB8E]"
                          >
                            <span>
                              {language === 'ne'
                                ? 'हाम्रो यात्रा २०२७ अध्याय पढ्नुहोस्'
                                : 'Read Our Journey 2027'}
                            </span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* === CUSTOM OWNER-ADDED GIFT === */}
                    {activeGift.kind === 'custom' && (
                      <div className="p-6 text-center sm:p-10">
                        {resolveGiftImage(activeGift) && (
                          <div className="mx-auto max-w-2xl overflow-hidden border border-[#D9B668]/35">
                            <img
                              src={resolveGiftImage(activeGift)!}
                              alt={giftTitle(activeGift)}
                              referrerPolicy="no-referrer"
                              className="aspect-[16/10] w-full object-cover"
                            />
                          </div>
                        )}
                        <h3 className="font-display mt-6 text-3xl text-[#F5DDA0] sm:text-4xl">
                          {giftTitle(activeGift)}
                        </h3>
                        <p className="font-nepali mx-auto mt-4 max-w-2xl whitespace-pre-line text-base leading-[1.9] text-[#F6F1E7]">
                          {language === 'ne' && activeGift.messageNe
                            ? activeGift.messageNe
                            : activeGift.message}
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
