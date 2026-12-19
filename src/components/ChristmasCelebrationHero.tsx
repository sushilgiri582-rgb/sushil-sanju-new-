import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  BookOpen,
  Calendar,
  Camera,
  Flame,
  Gift,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import xmasGiftsImg from '../assets/images/xmas_candles_gifts_hearth_1797649658437.jpg';
import xmasTreeImg from '../assets/images/xmas_luxury_tree_gala_1797649656474.jpg';
import xmasSnowPathImg from '../assets/images/xmas_snow_landscape_path_1797649659400.jpg';
import xmasVillageImg from '../assets/images/xmas_snow_village_twilight_1797649655598.jpg';
import nyFireworksImg from '../assets/images/ny2027_golden_fireworks_sky_1797649660487.jpg';
import { celebrationAudio } from '../services/celebrationAudio';
import { Language, PageId } from '../types/story';

interface ChristmasCelebrationHeroProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  onCelebrate: () => void;
  onContinueToLoveStory: () => void;
  onNavigate: (page: PageId) => void;
}

interface HolidayScene {
  id: 'tree' | 'village' | 'gifts' | 'snow-path' | 'fireworks';
  image: string;
  altEn: string;
  altNe: string;
  labelEn: string;
  labelNe: string;
  captionEn: string;
  captionNe: string;
}

const HOLIDAY_SCENES: HolidayScene[] = [
  {
    id: 'tree',
    image: xmasTreeImg,
    altEn: 'Luxury emerald Christmas tree illuminated with champagne-gold fairy lights beside snowy cathedral windows',
    altNe: 'हिउँ परिरहेको झ्यालछेउ सुनौलो बत्तीले सजिएको भव्य क्रिसमस ट्री',
    labelEn: 'Christmas Tree & Snow',
    labelNe: 'क्रिसमस ट्री',
    captionEn: 'Evergreen warmth, candlelight & softly falling snow',
    captionNe: 'सदाबहार हरियाली, मैनबत्ती र हिउँको न्यानो साँझ',
  },
  {
    id: 'village',
    image: xmasVillageImg,
    altEn: 'Snow-covered alpine Christmas village glowing with cozy cottage lights at blue hour twilight',
    altNe: 'हिउँले ढाकिएको झिलिमिली क्रिसमस गाउँ र न्यानो साँझ',
    labelEn: 'Snowy Village',
    labelNe: 'हिउँदे गाउँ',
    captionEn: 'Magical winter village glowing beneath alpine twilight',
    captionNe: 'पहाडी साँझमा उज्यालो छरिरहेको जादुमय क्रिसमस गाउँ',
  },
  {
    id: 'gifts',
    image: xmasGiftsImg,
    altEn: 'Crimson silk and champagne-gold wrapped Christmas presents beside flickering ivory taper candles and ornaments',
    altNe: 'रातो र सुनौलो रिबनले बेरिएका क्रिसमस उपहार र बलिरहेका मैनबत्तीहरू',
    labelEn: 'Gifts & Candles',
    labelNe: 'उपहार र मैनबत्ती',
    captionEn: 'Curated velvet ribbons, warm candles & treasured ornaments',
    captionNe: 'सजिएको उपहार, न्यानो मैनबत्ती र चाडपर्वको रौनक',
  },
  {
    id: 'snow-path',
    image: xmasSnowPathImg,
    altEn: 'Romantic snow-blanketed pine forest pathway lit by warm vintage brass lanterns at winter dusk',
    altNe: 'सुनौला लाल्टिनले उज्यालो बनाएको हिउँले ढाकिएको शान्त बाटो',
    labelEn: 'Winter Trail',
    labelNe: 'हिमाली बाटो',
    captionEn: 'Lantern-lit footsteps walking gently toward tomorrow',
    captionNe: 'नयाँ आशातर्फ लम्किरहेको उज्यालो हिउँदे बाटो',
  },
  {
    id: 'fireworks',
    image: nyFireworksImg,
    altEn: 'Spectacular champagne-gold and crimson New Year midnight fireworks bursting above mountain lake',
    altNe: 'आकाशभरि झिलिमिली सुनौला आतिशबाजी र २०२७ को उत्सव',
    labelEn: '2027 Fireworks',
    labelNe: '२०२७ आतिशबाजी',
    captionEn: 'Midnight golden fireworks welcoming New Year 2027',
    captionNe: 'नयाँ वर्ष २०२७ लाई स्वागत गर्ने सुनौला आतिशबाजी',
  },
];

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SEQUENCE_DURATION_MS = 3800;
const AMBIENT_DURATION_MS = 6500;

function getLiveCountdownTo2027() {
  const target = new Date('2027-01-01T00:00:00').getTime();
  const diff = Math.max(0, target - Date.now());
  return {
    isReached: diff === 0,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hue: string;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  twinkle: number;
}

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  sway: number;
  alpha: number;
  goldTint: boolean;
}

const FIREWORK_PALETTE = [
  ['#F6E3A6', '#D9B668', '#FFF8E2'],
  ['#F4C46B', '#E88B5A', '#FFF4D6'],
  ['#F7A9B8', '#D94B6A', '#FFE9EE'],
  ['#8CE0B4', '#D9B668', '#F6F1E7'],
];

export function ChristmasCelebrationHero({
  language,
  onToggleLanguage,
  onCelebrate,
  onContinueToLoveStory,
  onNavigate,
}: ChristmasCelebrationHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const salvoQueueRef = useRef<number>(0);

  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [liveCountdown, setLiveCountdown] = useState(getLiveCountdownTo2027);
  const [previewCountdown, setPreviewCountdown] = useState<number | null>(null);
  const [celebrationRevealed, setCelebrationRevealed] = useState(false);
  const [isSequenceActive, setIsSequenceActive] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isGalleryHovered, setIsGalleryHovered] = useState(false);
  const [sequenceRunId, setSequenceRunId] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const soundEnabledRef = useRef(false);
  soundEnabledRef.current = soundEnabled;

  // Live New Year 2027 clock tick
  useEffect(() => {
    const id = window.setInterval(() => setLiveCountdown(getLiveCountdownTo2027()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const triggerFireworkSalvo = useCallback((burstCount = 5) => {
    salvoQueueRef.current = Math.min(salvoQueueRef.current + burstCount, 18);
  }, []);

  const isCycling =
    previewCountdown === null && !isManuallyPaused && !isGalleryHovered;
  const activeIntervalMs = isSequenceActive
    ? SEQUENCE_DURATION_MS
    : AMBIENT_DURATION_MS;

  // Smooth cinematic 5-scene auto-advance (01/05 -> 02/05 -> 03/05 -> 04/05 -> 05/05)
  // Pauses cleanly on manual thumbnail selection, hover, or during 5s countdown preview
  useEffect(() => {
    if (!isCycling) return;
    const timer = window.setTimeout(() => {
      const next = (activeSceneIndex + 1) % HOLIDAY_SCENES.length;
      setActiveSceneIndex(next);
      if (isSequenceActive && next === HOLIDAY_SCENES.length - 1) {
        triggerFireworkSalvo(6);
      }
    }, activeIntervalMs);
    return () => window.clearTimeout(timer);
  }, [
    isCycling,
    activeSceneIndex,
    activeIntervalMs,
    isSequenceActive,
    sequenceRunId,
    triggerFireworkSalvo,
  ]);

  // Stop holiday audio gracefully on unmount
  useEffect(() => {
    return () => {
      celebrationAudio.stopAmbientHolidayMusic();
    };
  }, []);

  const handleToggleSound = () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      celebrationAudio.stopAmbientHolidayMusic();
    } else {
      setSoundEnabled(true);
      celebrationAudio.startAmbientHolidayMusic();
      celebrationAudio.playFireworkBurst(0.05, 0.1);
    }
  };

  const handleCelebrateClick = () => {
    setCelebrationRevealed(true);
    setPreviewCountdown(null);
    setIsSequenceActive(true);
    setIsManuallyPaused(false);
    setIsGalleryHovered(false);
    setActiveSceneIndex(0); // Start cinematic sequence at 01/05 and cycle through 05/05
    setSequenceRunId((n) => n + 1);
    triggerFireworkSalvo(10);
    onCelebrate();

    if (!soundEnabled) {
      setSoundEnabled(true);
      celebrationAudio.startAmbientHolidayMusic();
    }
    celebrationAudio.playCelebrateFanfare();
  };

  const handleToggleSequencePlayback = () => {
    if (isManuallyPaused) {
      setIsManuallyPaused(false);
      setSequenceRunId((n) => n + 1);
    } else {
      setIsManuallyPaused(true);
    }
  };

  const handleThumbnailClick = (idx: number) => {
    if (idx === activeSceneIndex && isManuallyPaused) {
      // Clicking the paused active thumbnail resumes the sequence smoothly
      setIsManuallyPaused(false);
      setSequenceRunId((n) => n + 1);
    } else {
      setActiveSceneIndex(idx);
      setIsManuallyPaused(true);
    }
    if (HOLIDAY_SCENES[idx]?.id === 'fireworks') {
      triggerFireworkSalvo(5);
    }
  };

  const startCountdownPreview = () => {
    setCelebrationRevealed(false);
    setIsSequenceActive(false);
    setIsManuallyPaused(false);
    setPreviewCountdown(5);
    setActiveSceneIndex(3);
    if (soundEnabledRef.current) {
      celebrationAudio.playCountdownTick(false);
    }
  };

  useEffect(() => {
    if (previewCountdown === null) return;
    if (previewCountdown === 0) {
      setCelebrationRevealed(true);
      setActiveSceneIndex(4);
      triggerFireworkSalvo(10);
      onCelebrate();
      if (soundEnabledRef.current) {
        celebrationAudio.playCountdownTick(true);
      }
      const clearTimer = window.setTimeout(() => setPreviewCountdown(null), 350);
      return () => window.clearTimeout(clearTimer);
    }

    const timer = window.setTimeout(() => {
      const nextVal = previewCountdown - 1;
      setPreviewCountdown(nextVal);
      if (soundEnabledRef.current && nextVal > 0) {
        celebrationAudio.playCountdownTick(false);
      }
    }, 850);
    return () => window.clearTimeout(timer);
  }, [previewCountdown, onCelebrate, triggerFireworkSalvo]);

  // High-FPS Canvas 2D Physics: Falling Snow + Sparkles + Realistic Fireworks
  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const snowCount = width < 640 ? 34 : 68;
    const snowParticles: SnowParticle[] = Array.from({ length: snowCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.1 + Math.random() * 2.4,
      vy: 20 + Math.random() * 34,
      vx: (Math.random() - 0.5) * 14,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.52,
      goldTint: Math.random() < 0.28,
    }));

    const rockets: FireworkRocket[] = [];
    const sparks: FireworkSpark[] = [];

    const launchRocket = (fromSideBias = false) => {
      const palette =
        FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const x = fromSideBias
        ? width * (Math.random() < 0.5 ? 0.14 + Math.random() * 0.22 : 0.64 + Math.random() * 0.22)
        : width * (0.12 + Math.random() * 0.76);
      const targetY = height * (0.14 + Math.random() * 0.32);
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 55,
        vy: -(height * (0.62 + Math.random() * 0.22)),
        targetY,
        hue: palette[Math.floor(Math.random() * palette.length)],
        trail: [],
      });
    };

    const explodeAt = (x: number, y: number) => {
      const palette =
        FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const sparkTotal = width < 640 ? 38 : 66;
      for (let i = 0; i < sparkTotal; i++) {
        const angle = (Math.PI * 2 * i) / sparkTotal + (Math.random() - 0.5) * 0.14;
        const speed = 75 + Math.random() * 205;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.52 + Math.random() * 0.45,
          size: 1.4 + Math.random() * 2.1,
          color: palette[Math.floor(Math.random() * palette.length)],
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    };

    // Initial welcoming celebratory burst
    salvoQueueRef.current = 3;

    let lastTime = performance.now();
    let ambientTimer = 0;
    let salvoTimer = 0;
    let rafId = 0;
    let paused = document.visibilityState === 'hidden';

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        paused = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        paused = false;
        lastTime = performance.now();
        if (!rafId) rafId = window.requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const frame = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Ambient periodic fireworks + salvo queue drainage
      ambientTimer += dt;
      if (ambientTimer > 1.75) {
        ambientTimer = 0;
        launchRocket(true);
      }

      if (salvoQueueRef.current > 0) {
        salvoTimer += dt;
        if (salvoTimer >= 0.22) {
          salvoTimer = 0;
          salvoQueueRef.current -= 1;
          launchRocket(false);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Snow & golden dust
      for (const s of snowParticles) {
        s.sway += dt * 1.4;
        s.x += (s.vx + Math.sin(s.sway) * 18) * dt;
        s.y += s.vy * dt;

        if (s.y > height + 8) {
          s.y = -8;
          s.x = Math.random() * width;
        }
        if (s.x < -10) s.x = width + 8;
        else if (s.x > width + 10) s.x = -8;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.goldTint
          ? `rgba(230, 203, 142, ${s.alpha})`
          : `rgba(246, 241, 231, ${s.alpha})`;
        ctx.fill();
      }

      // 2. Ascending firework shells
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 175 * dt;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 217, 155, ${((t + 1) / r.trail.length) * 0.5})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = r.hue;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -40) {
          explodeAt(r.x, r.y);
          rockets.splice(i, 1);
        }
      }

      // 3. Exploding golden & crimson firework embers
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.vx *= 0.985;
        sp.vy *= 0.985;
        sp.vy += 88 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.alpha -= sp.decay * dt;
        sp.twinkle += dt * 10;

        if (sp.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = 0.65 + 0.35 * Math.sin(sp.twinkle);
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha * flicker);
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [prefersReducedMotion]);

  const activeScene = HOLIDAY_SCENES[activeSceneIndex] ?? HOLIDAY_SCENES[0];

  return (
    <section
      aria-label={
        language === 'ne'
          ? 'क्रिसमस र नयाँ वर्ष २०२७ भव्य उत्सव'
          : 'Christmas & New Year 2027 Opening Celebration'
      }
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden border-b border-[#D9B668]/30 bg-[#070508]"
    >
      {/* Full-Screen Cinematic Holiday Photography Backdrop with Crossfade */}
      <AnimatePresence mode="sync">
        <motion.img
          key={activeScene.id}
          src={activeScene.image}
          alt={language === 'ne' ? activeScene.altNe : activeScene.altEn}
          referrerPolicy="no-referrer"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 0.72, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.2 : 1.15, ease: 'easeOut' }}
          className="absolute inset-0 z-0 h-full w-full object-cover will-change-transform"
        />
      </AnimatePresence>

      {/* Deep Romantic Crimson, Emerald & Midnight Measured Contrast Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#070508]/78 via-[#12080E]/55 to-[#0B090A]/94"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(circle_at_50%_38%,rgba(217,182,104,0.14),transparent_60%),radial-gradient(circle_at_15%_80%,rgba(14,56,40,0.28),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(82,19,34,0.34),transparent_50%)]"
      />

      {/* Real-Time Canvas Snow + Golden Sparks + Midnight Fireworks (Always behind UI controls) */}
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4] h-full w-full"
        />
      )}

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-5 pt-6 pb-8 sm:px-8 sm:pt-8 sm:pb-10">
        {/* Top Celebration Control Strip: Bilingual Switcher + Audio Mute/Unmute + Scene Caption */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9B668]/20 pb-4">
          <div className="flex items-center gap-2.5 text-xs text-[#E6CB8E]">
            <Snowflake className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
            <span className="tracking-[0.22em] uppercase">
              {language === 'ne'
                ? 'सुशील र सञ्जु · क्रिसमस र नयाँ वर्ष २०२७ उत्सव'
                : 'Sushil & Sanju · Christmas & New Year 2027'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Explicit Mute / Unmute Control (zero autoplay until user opts in) */}
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 border px-3 text-xs font-medium backdrop-blur-md transition-colors ${
                soundEnabled
                  ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                  : 'border-[#D9B668]/40 bg-[#0B090A]/80 text-[#F6F1E7] hover:border-[#D9B668]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
              )}
              <span>
                {soundEnabled
                  ? language === 'ne'
                    ? 'संगीत रोक्नुहोस् (म्युट)'
                    : 'Pause / Mute Music'
                  : language === 'ne'
                  ? 'संगीत सुरु गर्नुहोस्'
                  : 'Play Holiday Music'}
              </span>
            </button>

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
          </div>
        </div>

        {/* Centerpiece Celebration Stage */}
        <div className="my-auto grid items-center gap-8 py-6 lg:grid-cols-12 lg:py-8">
          <div className="text-center lg:col-span-7 lg:text-left">
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: HERO_EASE }}
              className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.26em] text-[#E6CB8E] uppercase"
            >
              <Trees className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'क्रिसमस र नववर्ष उत्सव संस्करण'
                  : 'Winter Wonderland · Midnight Celebration'}
              </span>
            </motion.p>

            {/* Giant Glowing 2027 Visual + Headline */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: HERO_EASE }}
              className="mt-3"
            >
              <div className="inline-flex items-baseline gap-4">
                <span
                  aria-label="2027"
                  className="font-display tabular-nums bg-gradient-to-b from-[#FFF6D6] via-[#E6CB8E] to-[#B68932] bg-clip-text text-7xl leading-none font-semibold tracking-tight text-transparent drop-shadow-[0_0_32px_rgba(217,182,104,0.45)] sm:text-8xl lg:text-[7.2rem]"
                >
                  2027
                </span>
                <span className="font-display text-lg italic text-emerald-300/95 sm:text-2xl">
                  {language === 'ne' ? 'नयाँ आशाको वर्ष' : 'Midnight Threshold'}
                </span>
              </div>

              <h1 className="font-display text-balance mt-2 text-3xl leading-[1.08] font-medium text-[#F6F1E7] sm:text-5xl lg:text-[3.3rem]">
                {celebrationRevealed || previewCountdown === 0 ? (
                  <span className="text-[#F5DDA0]">
                    {language === 'ne'
                      ? 'क्रिसमसको शुभकामना तथा नयाँ वर्ष २०२७ को हार्दिक मंगलमय शुभकामना ❤️'
                      : 'Merry Christmas & Happy New Year 2027!'}
                  </span>
                ) : language === 'ne' ? (
                  'क्रिसमसको शुभकामना तथा नयाँ वर्ष २०२७ को हार्दिक मंगलमय शुभकामना ❤️'
                ) : (
                  'MERRY CHRISTMAS & HAPPY NEW YEAR 2027 ❤️'
                )}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E6DFD2] sm:text-base lg:text-left">
                {language === 'ne'
                  ? '“हामीले सँगालेका सुन्दर सम्झनाहरू, साझा गरेको माया र भोलिका सम्भावनाहरूका लागि।”'
                  : '“To the beautiful memories we cherish, the love we shared, and the possibilities of tomorrow.”'}
              </p>
            </motion.div>

            {/* Heartfelt Required Nepali Romantic Quote */}
            <motion.blockquote
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.18, ease: HERO_EASE }}
              className="mt-5 max-w-2xl border border-[#D9B668]/30 bg-[#0B090A]/78 p-4 text-left backdrop-blur-md sm:p-5"
            >
              <p className="font-nepali text-base leading-relaxed text-[#FFF6E5] sm:text-lg">
                “यो Christmas र New Year केवल एउटा उत्सव होइन, हाम्रा सुन्दर सम्झनाहरूलाई फेरि सम्झिने र नयाँ आशासहित अगाडि बढ्ने एउटा अवसर हो। ❤️”
              </p>
              {language === 'en' && (
                <p className="mt-2 text-xs leading-relaxed text-[#E6CB8E]/90 sm:text-sm">
                  “This Christmas and New Year is not merely a festival—it is an opportunity to remember our beautiful memories once again and step forward with new hope.”
                </p>
              )}
            </motion.blockquote>

            {/* Revealed Celebration Tribute Card when LET'S CELEBRATE ❤️ or Countdown Climax Triggers */}
            <AnimatePresence>
              {celebrationRevealed && (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: HERO_EASE }}
                  className="mt-5 max-w-2xl border border-[#E6CB8E]/55 bg-gradient-to-r from-[#4A1020]/90 via-[#191114]/92 to-[#0E3326]/85 p-4 text-left shadow-[0_18px_46px_rgba(0,0,0,0.65)] backdrop-blur-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-[#F5DDA0] uppercase">
                      <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                      <span>HAPPY NEW YEAR 2027!</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => triggerFireworkSalvo(7)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#E6CB8E] underline underline-offset-4 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>{language === 'ne' ? 'फेरि आतिशबाजी हेर्नुहोस्' : 'More Fireworks'}</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#F6F1E7]">
                    {language === 'ne'
                      ? 'क्रिसमसको न्यानो उज्यालो र २०२७ को आतिशबाजीसँगै—अब तल हाम्रा वास्तविक सम्झना र प्रेम कथाको यात्रामा प्रवेश गरौं।'
                      : 'Beneath Christmas candlelight and 2027 golden fireworks—may this year bring warmth, clarity, and our finest shared memories ahead.'}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary Interactive Action Row: LET'S CELEBRATE ❤️ + Transition to Love Story */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28, ease: HERO_EASE }}
              className="mt-6 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start"
            >
              <button
                type="button"
                onClick={handleCelebrateClick}
                className="group relative inline-flex min-h-[52px] items-center gap-2.5 overflow-hidden bg-gradient-to-r from-[#8C1D35] via-[#B42846] to-[#D9B668] px-7 py-3.5 text-sm font-semibold tracking-[0.1em] text-[#FFFFFF] shadow-[0_14px_38px_rgba(180,40,70,0.42)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_16px_46px_rgba(217,182,104,0.42)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
              >
                <Sparkles className="h-4 w-4 text-[#FFF4D1] transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
                <span>LET&apos;S CELEBRATE ❤️</span>
              </button>

              <button
                type="button"
                onClick={onContinueToLoveStory}
                className="group inline-flex min-h-[52px] items-center gap-2 border border-[#D9B668]/55 bg-[#0B090A]/80 px-6 py-3.5 text-sm font-medium text-[#F6F1E7] backdrop-blur-md transition-all duration-300 hover:border-[#D9B668] hover:bg-[#24070E]/90"
              >
                <BookOpen className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'हाम्रो प्रेम कथामा जानुहोस्'
                    : 'Enter Our Love Story'}
                </span>
                <ArrowDown className="h-4 w-4 text-[#D9B668] transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('our-memories')}
                className="inline-flex min-h-[52px] items-center gap-2 border border-emerald-400/35 bg-[#0A2218]/75 px-5 py-3.5 text-xs font-medium tracking-wider text-emerald-100 uppercase backdrop-blur-md transition-colors hover:border-emerald-300/70 hover:text-white"
              >
                <Camera className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>{language === 'ne' ? 'सम्झना ग्यालरी' : 'Memories'}</span>
              </button>
            </motion.div>
          </div>

          {/* Right Column: Cinematic Countdown Panel & Season Still Card */}
          <div className="space-y-4 lg:col-span-5">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.22, ease: HERO_EASE }}
              className="border border-[#D9B668]/35 bg-[#0B090A]/84 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#D9B668]/18 pb-3">
                <p className="inline-flex items-center gap-2 text-xs tracking-[0.2em] text-[#D9B668] uppercase">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {previewCountdown !== null
                      ? language === 'ne'
                        ? 'काउन्टडाउन पूर्वावलोकन'
                        : 'Midnight Finale Preview'
                      : language === 'ne'
                      ? 'नयाँ वर्ष २०२७ काउन्टडाउन'
                      : 'Countdown to New Year 2027'}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={startCountdownPreview}
                  className="inline-flex min-h-[28px] items-center gap-1 border border-[#D9B668]/35 px-2.5 text-[11px] font-medium text-[#E6CB8E] transition-colors hover:border-[#D9B668] hover:text-white"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>{language === 'ne' ? '५..४..३ परीक्षण' : '5s Climax Preview'}</span>
                </button>
              </div>

              {previewCountdown !== null ? (
                <div className="py-6 text-center">
                  <motion.p
                    key={previewCountdown}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.35 }}
                    className="font-display tabular-nums text-6xl font-semibold text-[#F5DDA0] drop-shadow-[0_0_24px_rgba(217,182,104,0.6)]"
                  >
                    {previewCountdown > 0 ? previewCountdown : '2027!'}
                  </motion.p>
                  <p className="mt-2 text-xs tracking-[0.24em] text-[#DFD5C3] uppercase">
                    {previewCountdown > 0
                      ? language === 'ne'
                        ? 'नयाँ वर्षको स्वागत हुँदैछ...'
                        : 'Preparing Midnight Fireworks...'
                      : 'HAPPY NEW YEAR 2027!'}
                  </p>
                </div>
              ) : liveCountdown.isReached || celebrationRevealed ? (
                <div className="py-5 text-center">
                  <p className="font-display text-3xl font-medium text-[#F5DDA0] sm:text-4xl">
                    HAPPY NEW YEAR 2027!
                  </p>
                  <p className="mt-2 text-xs text-[#DFD5C3]">
                    {language === 'ne'
                      ? 'मेरी क्रिसमस र नयाँ वर्ष २०२७ को शुभकामना, सुशील र सञ्जु ❤️'
                      : 'Merry Christmas & Happy New Year 2027 · Sushil & Sanju ❤️'}
                  </p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-4 border border-[#D9B668]/25 bg-[#120B0D]/90">
                  {[
                    { label: language === 'ne' ? 'दिन' : 'Days', val: liveCountdown.days },
                    { label: language === 'ne' ? 'घण्टा' : 'Hours', val: liveCountdown.hours },
                    { label: language === 'ne' ? 'मिनेट' : 'Mins', val: liveCountdown.minutes },
                    { label: language === 'ne' ? 'सेकेन्ड' : 'Secs', val: liveCountdown.seconds },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="border-r border-[#D9B668]/15 py-3.5 text-center last:border-r-0"
                    >
                      <p className="font-display tabular-nums text-2xl font-medium text-[#F6F1E7] sm:text-3xl">
                        {String(unit.val).padStart(2, '0')}
                      </p>
                      <p className="mt-0.5 text-[10px] tracking-[0.18em] text-[#A8998C] uppercase">
                        {unit.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Featured Scene Still Card (Crossfades in sync with 5-scene gallery) */}
              <div
                className="mt-4 overflow-hidden border border-[#D9B668]/20 bg-[#140C0E]"
                onMouseEnter={() => setIsGalleryHovered(true)}
                onMouseLeave={() => setIsGalleryHovered(false)}
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-[#0B090A]">
                  <AnimatePresence mode="sync">
                    <motion.img
                      key={activeScene.id}
                      src={activeScene.image}
                      alt={language === 'ne' ? activeScene.altNe : activeScene.altEn}
                      referrerPolicy="no-referrer"
                      initial={{ opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.2 : 0.9,
                        ease: 'easeOut',
                      }}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </AnimatePresence>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B090A]/85 via-transparent to-transparent"
                  />
                  <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#F5DDA0]">
                      {activeScene.id === 'gifts' ? (
                        <Gift className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                      ) : activeScene.id === 'fireworks' ? (
                        <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                      ) : (
                        <Flame className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
                      )}
                      <span>
                        {language === 'ne' ? activeScene.labelNe : activeScene.labelEn}
                      </span>
                    </span>
                    <span className="tabular-nums text-[10px] text-[#DFD5C3]/80">
                      0{activeSceneIndex + 1} / 0{HOLIDAY_SCENES.length}
                    </span>
                  </div>
                </div>
                <p className="px-3.5 py-2.5 text-xs text-[#DFD5C3]">
                  {language === 'ne' ? activeScene.captionNe : activeScene.captionEn}
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom 5-Scene Real Christmas & New Year 2027 Photographic Gallery Switcher */}
        <div
          className="pt-2"
          onMouseEnter={() => setIsGalleryHovered(true)}
          onMouseLeave={() => setIsGalleryHovered(false)}
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#DFD5C3]/85">
            <span className="inline-flex items-center gap-1.5 tracking-[0.18em] text-[#D9B668] uppercase">
              <Heart className="h-3 w-3 text-[#E6647B]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'क्रिसमस र २०२७ दृश्य संग्रह — हेर्न फोटोमा क्लिक गर्नुहोस्'
                  : 'Christmas & 2027 Celebration Gallery — Select Any Scene'}
              </span>
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleSequencePlayback}
                aria-pressed={isManuallyPaused}
                className="inline-flex min-h-[26px] items-center gap-1.5 border border-[#D9B668]/35 bg-[#0B090A]/75 px-2.5 text-[11px] font-medium text-[#E6CB8E] transition-colors hover:border-[#D9B668] hover:text-white"
              >
                {isCycling ? (
                  <Pause className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                ) : (
                  <Play className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                )}
                <span>
                  {isManuallyPaused
                    ? language === 'ne'
                      ? 'फेरि चलाउनुहोस्'
                      : 'Resume Tour'
                    : isGalleryHovered
                    ? language === 'ne'
                      ? 'रोकिएको (होभर)'
                      : 'Paused on Hover'
                    : language === 'ne'
                    ? `चल्दैछ 0${activeSceneIndex + 1}/0${HOLIDAY_SCENES.length}`
                    : `Auto Tour 0${activeSceneIndex + 1}/0${HOLIDAY_SCENES.length}`}
                </span>
              </button>

              <span className="hidden text-[#A8998C] sm:inline">
                {language === 'ne'
                  ? 'तल हाम्रो वास्तविक प्रेम कथा सुरु हुन्छ ↓'
                  : 'Our Original Love Story Continues Below ↓'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {HOLIDAY_SCENES.map((scene, idx) => {
              const selected = idx === activeSceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleThumbnailClick(idx)}
                  aria-pressed={selected}
                  aria-label={
                    language === 'ne'
                      ? `${scene.labelNe} (${idx + 1}/5)`
                      : `${scene.labelEn} (${idx + 1}/5)`
                  }
                  className={`group relative overflow-hidden border text-left transition-all duration-200 ${
                    selected
                      ? 'border-[#D9B668] ring-1 ring-[#D9B668]/50'
                      : 'border-[#D9B668]/25 hover:border-[#D9B668]/65'
                  }`}
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#0B090A]">
                    <img
                      src={scene.image}
                      alt={language === 'ne' ? scene.altNe : scene.altEn}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B090A]/85 via-[#0B090A]/20 to-transparent"
                    />
                  </div>
                  <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between gap-1">
                    <p className="truncate text-[11px] font-medium text-[#F6F1E7]">
                      {language === 'ne' ? scene.labelNe : scene.labelEn}
                    </p>
                    <span className="tabular-nums shrink-0 text-[9px] text-[#E6CB8E]/80">
                      0{idx + 1}
                    </span>
                  </div>
                  {selected && isCycling && !prefersReducedMotion && (
                    <motion.span
                      key={`${scene.id}-${sequenceRunId}-${isSequenceActive ? 'seq' : 'amb'}`}
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: activeIntervalMs / 1000,
                        ease: 'linear',
                      }}
                      style={{ transformOrigin: '0% 50%' }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#D9B668]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
