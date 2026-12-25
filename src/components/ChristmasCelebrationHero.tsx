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
  onReplayHeartIntro?: () => void;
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
    captionEn: 'Golden fireworks counting down to Pre-New-Year 2027',
    captionNe: 'प्रि-नयाँ वर्ष २०२७ तर्फको सुनौला आतिशबाजी उत्सव',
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

interface LightAnchor {
  x: number; // %
  y: number; // %
  size: number; // px for preview (scaled for hero)
  dur: number;
  delay: number;
  color: string;
}

const SCENE_CANDLE_ANCHORS: Record<HolidayScene['id'], LightAnchor[]> = {
  // 01 Christmas Tree & Snow: foreground candelabra, fireplace mantle, chandelier, right candelabra
  tree: [
    { x: 9, y: 62, size: 58, dur: 2.3, delay: 0.0, color: 'rgba(255, 198, 92, 0.52)' },
    { x: 14, y: 51, size: 46, dur: 2.8, delay: 0.4, color: 'rgba(255, 184, 76, 0.48)' },
    { x: 21, y: 24, size: 64, dur: 3.1, delay: 0.9, color: 'rgba(255, 210, 120, 0.42)' },
    { x: 29, y: 56, size: 34, dur: 2.5, delay: 0.2, color: 'rgba(255, 192, 88, 0.44)' },
    { x: 94, y: 45, size: 52, dur: 2.6, delay: 0.6, color: 'rgba(255, 194, 84, 0.48)' },
  ],
  // 02 Snowy Village: warm glowing cottage windows, lampposts & chalet eaves
  village: [
    { x: 20, y: 65, size: 46, dur: 2.9, delay: 0.1, color: 'rgba(255, 202, 98, 0.56)' },
    { x: 28, y: 76, size: 36, dur: 3.3, delay: 0.6, color: 'rgba(255, 182, 76, 0.54)' },
    { x: 35, y: 75, size: 42, dur: 2.7, delay: 0.9, color: 'rgba(255, 198, 92, 0.56)' },
    { x: 53, y: 63, size: 46, dur: 2.6, delay: 0.4, color: 'rgba(255, 212, 122, 0.54)' },
    { x: 64, y: 72, size: 40, dur: 3.1, delay: 1.1, color: 'rgba(255, 194, 88, 0.50)' },
    { x: 68, y: 66, size: 38, dur: 3.4, delay: 0.3, color: 'rgba(255, 204, 102, 0.54)' },
    { x: 78, y: 66, size: 40, dur: 2.8, delay: 0.8, color: 'rgba(255, 186, 82, 0.56)' },
    { x: 89, y: 42, size: 34, dur: 3.2, delay: 1.3, color: 'rgba(255, 196, 92, 0.48)' },
    { x: 75, y: 26, size: 30, dur: 3.5, delay: 0.5, color: 'rgba(255, 206, 108, 0.46)' },
  ],
  // 03 Gifts & Candles: three glowing ivory taper candles + warm fireplace hearth behind
  gifts: [
    { x: 72, y: 21, size: 54, dur: 2.0, delay: 0.0, color: 'rgba(255, 206, 102, 0.62)' },
    { x: 78, y: 16, size: 58, dur: 2.4, delay: 0.45, color: 'rgba(255, 196, 86, 0.66)' },
    { x: 85, y: 14, size: 54, dur: 2.15, delay: 0.9, color: 'rgba(255, 212, 118, 0.62)' },
    { x: 77, y: 58, size: 84, dur: 2.9, delay: 0.2, color: 'rgba(255, 152, 62, 0.42)' },
  ],
  // 04 Winter Trail: brass lanterns lining the snowy pine path
  'snow-path': [
    { x: 30, y: 61, size: 46, dur: 2.7, delay: 0.0, color: 'rgba(255, 196, 88, 0.50)' },
    { x: 43, y: 62, size: 34, dur: 3.2, delay: 0.6, color: 'rgba(255, 202, 102, 0.44)' },
    { x: 62, y: 62, size: 34, dur: 2.9, delay: 1.1, color: 'rgba(255, 198, 92, 0.42)' },
    { x: 75, y: 60, size: 48, dur: 2.5, delay: 0.3, color: 'rgba(255, 192, 82, 0.52)' },
  ],
  // 05 2027 Fireworks: gentle golden lake reflection pulse beneath bursts
  fireworks: [
    { x: 48, y: 82, size: 78, dur: 3.0, delay: 0.2, color: 'rgba(246, 208, 122, 0.30)' },
    { x: 38, y: 86, size: 52, dur: 3.4, delay: 1.0, color: 'rgba(232, 118, 142, 0.24)' },
  ],
};

const SCENE_FAIRY_LIGHTS: Record<HolidayScene['id'], LightAnchor[]> = {
  // Bulbs across the emerald Christmas tree & chandelier sparkle
  tree: [
    { x: 52, y: 12, size: 7, dur: 2.4, delay: 0.1, color: '#FFF6D6' },
    { x: 48, y: 24, size: 6, dur: 3.1, delay: 0.7, color: '#F5D27A' },
    { x: 57, y: 28, size: 7, dur: 2.8, delay: 0.3, color: '#FFF8E6' },
    { x: 45, y: 40, size: 6, dur: 3.4, delay: 1.1, color: '#F6DC94' },
    { x: 53, y: 44, size: 8, dur: 2.6, delay: 0.5, color: '#FFF5D0' },
    { x: 60, y: 49, size: 6, dur: 3.2, delay: 1.4, color: '#F3CB6E' },
    { x: 43, y: 58, size: 7, dur: 2.9, delay: 0.2, color: '#FFF8E6' },
    { x: 51, y: 63, size: 7, dur: 3.5, delay: 0.9, color: '#F5D47C' },
    { x: 58, y: 68, size: 6, dur: 2.5, delay: 1.6, color: '#FFF6D6' },
    { x: 41, y: 76, size: 7, dur: 3.0, delay: 0.4, color: '#F6DC94' },
    { x: 55, y: 79, size: 8, dur: 2.7, delay: 1.2, color: '#FFF8E6' },
    { x: 64, y: 82, size: 6, dur: 3.3, delay: 0.8, color: '#F5D27A' },
  ],
  // Starry twilight sky & glowing village eaves
  village: [
    { x: 14, y: 12, size: 5, dur: 3.2, delay: 0.2, color: '#FFF8E8' },
    { x: 26, y: 18, size: 5, dur: 2.7, delay: 0.9, color: '#E8F2FF' },
    { x: 42, y: 10, size: 6, dur: 3.6, delay: 0.4, color: '#FFF5D6' },
    { x: 58, y: 15, size: 5, dur: 2.9, delay: 1.3, color: '#FFF8E8' },
    { x: 72, y: 11, size: 5, dur: 3.3, delay: 0.7, color: '#F6E3A6' },
    { x: 35, y: 62, size: 6, dur: 2.4, delay: 0.3, color: '#F5D27A' },
    { x: 52, y: 58, size: 6, dur: 2.8, delay: 1.0, color: '#FFF5D0' },
    { x: 64, y: 54, size: 5, dur: 3.1, delay: 0.6, color: '#F6DC94' },
    { x: 80, y: 40, size: 5, dur: 2.6, delay: 1.4, color: '#F5D27A' },
  ],
  // Bokeh tree fairy lights on left & top garland bulbs
  gifts: [
    { x: 8, y: 20, size: 9, dur: 3.2, delay: 0.1, color: '#F6DC94' },
    { x: 16, y: 14, size: 8, dur: 2.7, delay: 0.8, color: '#FFF5D0' },
    { x: 12, y: 36, size: 10, dur: 3.5, delay: 0.4, color: '#F5D27A' },
    { x: 22, y: 30, size: 7, dur: 2.9, delay: 1.2, color: '#FFF8E6' },
    { x: 10, y: 52, size: 8, dur: 3.0, delay: 0.6, color: '#F6DC94' },
    { x: 20, y: 48, size: 9, dur: 2.5, delay: 1.4, color: '#FFF5D0' },
    { x: 48, y: 6, size: 6, dur: 2.8, delay: 0.2, color: '#F5D27A' },
    { x: 62, y: 5, size: 7, dur: 3.3, delay: 0.9, color: '#FFF8E6' },
    { x: 91, y: 7, size: 6, dur: 2.6, delay: 1.1, color: '#F6DC94' },
  ],
  // Dusk stars above the snowy forest trail
  'snow-path': [
    { x: 24, y: 16, size: 5, dur: 3.1, delay: 0.1, color: '#FFF8E8' },
    { x: 36, y: 10, size: 5, dur: 2.8, delay: 0.7, color: '#F6E3A6' },
    { x: 46, y: 20, size: 6, dur: 3.4, delay: 1.2, color: '#FFF8E8' },
    { x: 54, y: 12, size: 5, dur: 2.9, delay: 0.4, color: '#FFE9EE' },
    { x: 60, y: 26, size: 5, dur: 3.2, delay: 1.5, color: '#FFF5D6' },
    { x: 49, y: 61, size: 5, dur: 2.4, delay: 0.3, color: '#F5D27A' },
    { x: 55, y: 61, size: 5, dur: 2.7, delay: 0.8, color: '#FFF5D0' },
  ],
  // Sky sparkles over the fireworks lake
  fireworks: [
    { x: 28, y: 28, size: 7, dur: 2.1, delay: 0.1, color: '#FFF6D6' },
    { x: 40, y: 16, size: 8, dur: 2.5, delay: 0.6, color: '#F6DC94' },
    { x: 52, y: 22, size: 8, dur: 2.2, delay: 1.0, color: '#FFF8E6' },
    { x: 64, y: 18, size: 7, dur: 2.7, delay: 0.3, color: '#F7A9B8' },
    { x: 74, y: 30, size: 6, dur: 2.4, delay: 1.2, color: '#F6DC94' },
    { x: 34, y: 42, size: 6, dur: 2.8, delay: 0.8, color: '#F7A9B8' },
    { x: 60, y: 40, size: 7, dur: 2.3, delay: 0.5, color: '#FFF6D6' },
    { x: 48, y: 52, size: 6, dur: 2.6, delay: 1.4, color: '#E6CB8E' },
  ],
};

const CSS_SNOW_FLAKES = [
  { x: 6, size: 3, dur: 5.8, delay: -0.4 },
  { x: 14, size: 2, dur: 6.9, delay: -2.1 },
  { x: 23, size: 3, dur: 5.4, delay: -3.5 },
  { x: 34, size: 2, dur: 7.1, delay: -1.2 },
  { x: 44, size: 3, dur: 6.2, delay: -4.1 },
  { x: 55, size: 2, dur: 5.9, delay: -0.9 },
  { x: 66, size: 3, dur: 6.6, delay: -2.8 },
  { x: 76, size: 2, dur: 5.7, delay: -1.7 },
  { x: 86, size: 3, dur: 6.4, delay: -3.9 },
  { x: 94, size: 2, dur: 7.2, delay: -0.6 },
];

function HolidaySceneAtmosphere({
  sceneId,
  variant,
  prefersReducedMotion,
}: {
  sceneId: HolidayScene['id'];
  variant: 'hero' | 'preview' | 'thumbnail';
  prefersReducedMotion: boolean;
}) {
  if (prefersReducedMotion) return null;

  const candles = SCENE_CANDLE_ANCHORS[sceneId];
  const bulbs = SCENE_FAIRY_LIGHTS[sceneId];
  const isHero = variant === 'hero';
  const isThumb = variant === 'thumbnail';
  const scaleGlow = isHero ? 2.8 : isThumb ? 0.42 : 1;
  const visibleBulbs = isThumb ? bulbs.slice(0, 4) : bulbs;
  const visibleCandles = isThumb ? candles.slice(0, 2) : candles;
  const visibleFlakes = isThumb ? CSS_SNOW_FLAKES.slice(0, 4) : CSS_SNOW_FLAKES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* 1. Warm Candlelight / Hearth / Lantern Flicker */}
      {visibleCandles.map((c, i) => (
        <span
          key={`candle-${sceneId}-${i}`}
          className="animate-candle-flicker absolute rounded-full mix-blend-screen"
          style={{
            left: `${c.x}%`,
            top: `${c.y}%`,
            width: `${Math.round(c.size * scaleGlow)}px`,
            height: `${Math.round(c.size * scaleGlow)}px`,
            background: `radial-gradient(circle, ${c.color} 0%, rgba(255,168,68,0.16) 44%, transparent 74%)`,
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}

      {/* 2. Twinkling Gold & Warm-White Fairy Lights / Stars */}
      {visibleBulbs.map((b, i) => {
        const dotSize = isHero ? Math.round(b.size * 1.45) : isThumb ? 3 : b.size;
        return (
          <span
            key={`bulb-${sceneId}-${i}`}
            className="animate-fairy-twinkle absolute rounded-full"
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${dotSize}px`,
              height: `${dotSize}px`,
              backgroundColor: b.color,
              boxShadow: `0 0 ${isHero ? 14 : isThumb ? 5 : 8}px ${b.color}, 0 0 ${isHero ? 24 : isThumb ? 8 : 14}px rgba(217,182,104,0.65)`,
              animationDuration: `${b.dur}s`,
              animationDelay: `${b.delay}s`,
            }}
          />
        );
      })}

      {/* 3. Scene 05 Multi-Burst Ring Shimmer + Rising Golden Sparks + Glowing 2027 */}
      {sceneId === 'fireworks' && (
        <>
          <span
            className="animate-firework-bloom absolute rounded-full border border-[#F6E3A6]/70"
            style={{
              left: '48%',
              top: '28%',
              width: isHero ? '250px' : isThumb ? '34px' : '96px',
              height: isHero ? '250px' : isThumb ? '34px' : '96px',
              background:
                'radial-gradient(circle, rgba(255,232,162,0.38) 0%, rgba(217,75,106,0.18) 48%, transparent 72%)',
              animationDuration: '3.0s',
              animationDelay: '0s',
            }}
          />
          <span
            className="animate-firework-bloom absolute rounded-full border border-[#D94B6A]/65"
            style={{
              left: '66%',
              top: '36%',
              width: isHero ? '205px' : isThumb ? '28px' : '78px',
              height: isHero ? '205px' : isThumb ? '28px' : '78px',
              background:
                'radial-gradient(circle, rgba(247,169,184,0.32) 0%, rgba(217,182,104,0.16) 48%, transparent 72%)',
              animationDuration: '3.3s',
              animationDelay: '1.1s',
            }}
          />
          <span
            className="animate-firework-bloom absolute rounded-full border border-[#FFE59E]/60"
            style={{
              left: '31%',
              top: '34%',
              width: isHero ? '185px' : isThumb ? '24px' : '68px',
              height: isHero ? '185px' : isThumb ? '24px' : '68px',
              background:
                'radial-gradient(circle, rgba(246,214,132,0.30) 0%, rgba(217,75,106,0.14) 50%, transparent 72%)',
              animationDuration: '2.9s',
              animationDelay: '1.9s',
            }}
          />

          {/* Rising Champagne-Gold Sparks */}
          {!isThumb &&
            [18, 29, 41, 49, 58, 67, 79].map((xPos, idx) => (
              <span
                key={`rising-spark-${idx}`}
                className="animate-rising-spark absolute bottom-2 rounded-full"
                style={{
                  left: `${xPos}%`,
                  width: isHero ? '4px' : '2.5px',
                  height: isHero ? '4px' : '2.5px',
                  backgroundColor: idx % 3 === 0 ? '#F7A9B8' : '#FFE8A3',
                  boxShadow:
                    idx % 3 === 0
                      ? '0 0 8px rgba(217,75,106,0.9)'
                      : '0 0 10px rgba(255,220,128,0.95)',
                  animationDuration: `${3.4 + (idx % 3) * 0.8}s`,
                  animationDelay: `${idx * -0.65}s`,
                }}
              />
            ))}

          {/* Glowing 2027 Shimmer Stamp on Active Preview Card */}
          {variant === 'preview' && (
            <span
              className="animate-shimmer-2027 font-display pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-gradient-to-b from-[#FFF8DF] via-[#F0D080] to-[#C89436] bg-clip-text text-3xl font-semibold tracking-[0.14em] text-transparent"
            >
              2027
            </span>
          )}
        </>
      )}

      {/* 4. Soft Falling CSS Snow for Thumbnails (Hero & Preview Card use smooth 60fps Canvas snow) */}
      {isThumb &&
        visibleFlakes.map((f, i) => (
          <span
            key={`snow-${variant}-${i}`}
            className="animate-snow-drift-sm absolute top-0 rounded-full bg-[#FFFDF7]/90"
            style={{
              left: `${f.x}%`,
              width: '2px',
              height: '2px',
              boxShadow: '0 0 4px rgba(255,250,235,0.6)',
              animationDuration: `${f.dur * 0.92}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
        ))}
    </div>
  );
}

/** Lightweight Canvas 2D overlay on the active 01/05–05/05 preview card:
 *  soft drifting snow on ALL 5 scenes + miniature golden/crimson firework bursts on scene 05. */
function PreviewCardCanvasOverlay({
  sceneId,
  prefersReducedMotion,
}: {
  sceneId: HolidayScene['id'];
  prefersReducedMotion: boolean;
}) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneIdRef = useRef(sceneId);
  sceneIdRef.current = sceneId;

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || 360;
    let height = canvas.clientHeight || 202;
    const resize = () => {
      width = canvas.clientWidth || 360;
      height = canvas.clientHeight || 202;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const flakes = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.6,
      vy: 14 + Math.random() * 22,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5,
      gold: Math.random() < 0.25,
    }));

    const sparks: FireworkSpark[] = [];
    const spawnBurst = () => {
      const palette =
        FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const cx = width * (0.22 + Math.random() * 0.56);
      const cy = height * (0.18 + Math.random() * 0.34);
      const count = 24;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 28 + Math.random() * 64;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.72 + Math.random() * 0.45,
          size: 1 + Math.random() * 1.4,
          color: palette[Math.floor(Math.random() * palette.length)],
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    };

    let burstTimer = 0.25;
    let last = performance.now();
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
        last = performance.now();
        if (!rafId) rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.sway += dt * 1.6;
        f.x += Math.sin(f.sway) * 10 * dt;
        f.y += f.vy * dt;
        if (f.y > height + 4) {
          f.y = -4;
          f.x = Math.random() * width;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold
          ? `rgba(246, 224, 152, ${f.alpha})`
          : `rgba(255, 252, 244, ${f.alpha})`;
        ctx.fill();
      }

      if (sceneIdRef.current === 'fireworks') {
        burstTimer -= dt;
        if (burstTimer <= 0) {
          spawnBurst();
          burstTimer = 1.15 + Math.random() * 0.6;
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.vy += 32 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.alpha -= sp.decay * dt;
        if (sp.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 5;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={miniCanvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}

export function ChristmasCelebrationHero({
  language,
  onToggleLanguage,
  onCelebrate,
  onContinueToLoveStory,
  onNavigate,
  onReplayHeartIntro,
}: ChristmasCelebrationHeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const salvoQueueRef = useRef<number>(0);

  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(0);
  const [liveCountdown, setLiveCountdown] = useState(getLiveCountdownTo2027);
  const [previewCountdown, setPreviewCountdown] = useState<number | null>(null);
  const [celebrationRevealed, setCelebrationRevealed] = useState(false);
  const [isSequenceActive, setIsSequenceActive] = useState(true);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [isTemporarilyPaused, setIsTemporarilyPaused] = useState(false);
  const [isPointerHolding, setIsPointerHolding] = useState(false);
  const [sequenceRunId, setSequenceRunId] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const soundEnabledRef = useRef(false);
  soundEnabledRef.current = soundEnabled;
  const activeSceneIdRef = useRef<HolidayScene['id']>(HOLIDAY_SCENES[0].id);
  activeSceneIdRef.current = (HOLIDAY_SCENES[activeSceneIndex] ?? HOLIDAY_SCENES[0]).id;
  const autoResumeTimerRef = useRef<number | null>(null);

  const scheduleAutoResume = useCallback((delayMs = 3600) => {
    if (autoResumeTimerRef.current !== null) {
      window.clearTimeout(autoResumeTimerRef.current);
      autoResumeTimerRef.current = null;
    }
    setIsTemporarilyPaused(true);
    autoResumeTimerRef.current = window.setTimeout(() => {
      autoResumeTimerRef.current = null;
      setIsTemporarilyPaused(false);
      setSequenceRunId((n) => n + 1);
    }, delayMs);
  }, []);

  const clearTempPause = useCallback(() => {
    if (autoResumeTimerRef.current !== null) {
      window.clearTimeout(autoResumeTimerRef.current);
      autoResumeTimerRef.current = null;
    }
    setIsTemporarilyPaused(false);
  }, []);

  // Clean up auto-resume timer on unmount
  useEffect(() => {
    return () => {
      if (autoResumeTimerRef.current !== null) {
        window.clearTimeout(autoResumeTimerRef.current);
        autoResumeTimerRef.current = null;
      }
    };
  }, []);

  // Live New Year 2027 clock tick
  useEffect(() => {
    const id = window.setInterval(() => setLiveCountdown(getLiveCountdownTo2027()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const triggerFireworkSalvo = useCallback((burstCount = 5) => {
    salvoQueueRef.current = Math.min(salvoQueueRef.current + burstCount, 22);
  }, []);

  const isCycling =
    previewCountdown === null &&
    !isManuallyPaused &&
    !isTemporarilyPaused &&
    !isPointerHolding;
  const activeIntervalMs = isSequenceActive
    ? SEQUENCE_DURATION_MS
    : AMBIENT_DURATION_MS;

  // Smooth continuous 5-scene auto-advance (01/05 -> 02/05 -> 03/05 -> 04/05 -> 05/05)
  // Auto-plays by default on load; only briefly pauses on click/hold before auto-resuming
  useEffect(() => {
    if (!isCycling) return;
    const timer = window.setTimeout(() => {
      const next = (activeSceneIndex + 1) % HOLIDAY_SCENES.length;
      setActiveSceneIndex(next);
      if (next === HOLIDAY_SCENES.length - 1) {
        triggerFireworkSalvo(7);
      }
    }, activeIntervalMs);
    return () => window.clearTimeout(timer);
  }, [
    isCycling,
    activeSceneIndex,
    activeIntervalMs,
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
    setIsPointerHolding(false);
    clearTempPause();
    setActiveSceneIndex(0); // Start cinematic sequence at 01/05 and cycle through 05/05
    setSequenceRunId((n) => n + 1);
    triggerFireworkSalvo(11);
    onCelebrate();

    if (!soundEnabled) {
      setSoundEnabled(true);
      celebrationAudio.startAmbientHolidayMusic();
    }
    celebrationAudio.playCelebrateFanfare();
  };

  const handleToggleSequencePlayback = () => {
    clearTempPause();
    setIsPointerHolding(false);
    if (isManuallyPaused) {
      setIsManuallyPaused(false);
      setSequenceRunId((n) => n + 1);
    } else {
      setIsManuallyPaused(true);
    }
  };

  const handleThumbnailClick = (idx: number) => {
    setActiveSceneIndex(idx);
    if (!isManuallyPaused) {
      // Briefly pause to inspect the clicked scene, then auto-resume automatically
      scheduleAutoResume(4200);
    }
    if (HOLIDAY_SCENES[idx]?.id === 'fireworks') {
      triggerFireworkSalvo(6);
    }
  };

  const startCountdownPreview = () => {
    setCelebrationRevealed(false);
    setIsSequenceActive(false);
    setIsManuallyPaused(false);
    clearTempPause();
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

      // Ambient periodic fireworks (intensified dual-bursts on Scene 05: 2027 Fireworks) + salvo queue drainage
      const isFireworksScene = activeSceneIdRef.current === 'fireworks';
      ambientTimer += dt;
      if (ambientTimer > (isFireworksScene ? 0.85 : 1.75)) {
        ambientTimer = 0;
        launchRocket(true);
        if (isFireworksScene) {
          launchRocket(false);
        }
      }

      if (salvoQueueRef.current > 0) {
        salvoTimer += dt;
        if (salvoTimer >= 0.2) {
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
          ? 'क्रिसमस २०२६ + प्रि-नयाँ वर्ष २०२७ उत्सव'
          : 'Christmas 2026 + Pre-New-Year 2027 Celebration'
      }
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden border-b border-[#D9B668]/30 bg-[#070508]"
    >
      {/* Full-Screen Cinematic Holiday Photography Backdrop with Crossfade + Ken Burns + Live Glow/Fairy Lights */}
      <AnimatePresence mode="sync">
        <motion.div
          key={activeScene.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.78 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.2 : 1.15, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src={activeScene.image}
            alt={language === 'ne' ? activeScene.altNe : activeScene.altEn}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover will-change-transform ${
              prefersReducedMotion
                ? ''
                : activeScene.id === 'village'
                ? 'animate-village-parallax'
                : activeSceneIndex % 2 === 0
                ? 'animate-ken-burns-a'
                : 'animate-ken-burns-b'
            }`}
          />
          <HolidaySceneAtmosphere
            sceneId={activeScene.id}
            variant="hero"
            prefersReducedMotion={Boolean(prefersReducedMotion)}
          />
        </motion.div>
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
                ? 'सुशील र सञ्जु · क्रिसमस २०२६ + प्रि-नयाँ वर्ष २०२७'
                : 'Sushil & Sanju · Christmas 2026 + Pre-New-Year 2027'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onReplayHeartIntro && (
              <button
                type="button"
                onClick={onReplayHeartIntro}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 border border-[#ff85b3]/45 bg-[#0B090A]/80 px-3 text-xs font-medium text-[#ffe6ef] backdrop-blur-md transition-colors hover:border-[#ff85b3] hover:bg-[#2a0c18]"
              >
                <Heart className="h-3.5 w-3.5 text-[#ff85b3]" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'ब्रह्माण्ड यात्रा फेरि हेर्नुहोस्'
                    : 'Replay Cosmic Intro'}
                </span>
              </button>
            )}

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
                  ? 'भाग १ · डिसेम्बर २५, २०२६ · क्रिसमस उत्सव'
                  : 'Part 1 · December 25, 2026 · Christmas Celebration'}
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
                  className={`font-display tabular-nums bg-gradient-to-b from-[#FFF6D6] via-[#E6CB8E] to-[#B68932] bg-clip-text text-7xl leading-none font-semibold tracking-tight text-transparent sm:text-8xl lg:text-[7.2rem] ${
                    activeScene.id === 'fireworks' && !prefersReducedMotion
                      ? 'animate-shimmer-2027'
                      : 'drop-shadow-[0_0_32px_rgba(217,182,104,0.45)]'
                  }`}
                >
                  2027
                </span>
                <span className="font-display text-lg italic text-emerald-300/95 sm:text-2xl">
                  {language === 'ne' ? '२०२७ आउँदैछ...' : '2027 is Coming...'}
                </span>
              </div>

              <h1 className="font-display text-balance mt-2 text-3xl leading-[1.08] font-medium text-[#F6F1E7] sm:text-5xl lg:text-[3.3rem]">
                {celebrationRevealed ? (
                  <span className="text-[#F5DDA0]">
                    {language === 'ne'
                      ? 'मेरी क्रिसमस २०२६ · प्रि-नयाँ वर्ष २०२७ को शुभकामना ❤️'
                      : 'MERRY CHRISTMAS 2026'}
                  </span>
                ) : language === 'ne' ? (
                  'मेरी क्रिसमस २०२६'
                ) : (
                  'MERRY CHRISTMAS 2026'
                )}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E6DFD2] sm:text-base lg:text-left">
                {language === 'ne'
                  ? 'यो क्रिसमसले न्यानोपन, खुशी र सुन्दर सम्झनाहरू ल्याओस्।'
                  : 'May this Christmas bring warmth, happiness and beautiful memories.'}
              </p>
              <p className="mt-2 text-xs font-medium tracking-[0.2em] text-[#E6CB8E]/90 uppercase">
                {language === 'ne'
                  ? 'नयाँ सुरुवाततर्फ काउन्टडाउन · प्रि-नयाँ वर्ष उत्सव २०२७'
                  : 'Counting down to a new beginning · Pre-New-Year Celebration 2027'}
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
                      <span>HAPPY PRE-NEW-YEAR 2027!</span>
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
                      ? 'क्रिसमस २०२६ को न्यानो उज्यालो र सुनौला आतिशबाजीसँगै—२०२७ अझ राम्रो सोच र नयाँ आशासहित आउँदैछ।'
                      : 'Beneath Christmas 2026 candlelight and golden fireworks—2027 is coming with new hope and a better version of ourselves ahead.'}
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
                <span>
                  {language === 'ne'
                    ? 'क्रिसमस र प्रि-२०२७ मनाऔं ❤️'
                    : 'CELEBRATE CHRISTMAS & PRE-2027 ❤️'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = document.getElementById('pre-new-year-2027');
                  target?.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth',
                  });
                }}
                className="group inline-flex min-h-[52px] items-center gap-2 border border-[#D9B668]/55 bg-[#0B090A]/80 px-6 py-3.5 text-sm font-medium text-[#F6F1E7] backdrop-blur-md transition-all duration-300 hover:border-[#D9B668] hover:bg-[#24070E]/90"
              >
                <Sparkles className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'प्रि-नयाँ वर्ष २०२७'
                    : 'Pre-New-Year 2027'}
                </span>
                <ArrowDown className="h-4 w-4 text-[#D9B668] transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onContinueToLoveStory}
                className="inline-flex min-h-[52px] items-center gap-2 border border-[#D9B668]/35 bg-[#0B090A]/70 px-5 py-3.5 text-xs font-medium tracking-wider text-[#F6F1E7] uppercase backdrop-blur-md transition-colors hover:border-[#D9B668]"
              >
                <BookOpen className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
                <span>{language === 'ne' ? 'हाम्रो प्रेम कथा' : 'Love Story'}</span>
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
                        ? 'आतिशबाजी पूर्वावलोकन'
                        : 'Pre-New-Year Fireworks Preview'
                      : language === 'ne'
                      ? 'प्रि-नयाँ वर्ष २०२७ काउन्टडाउन'
                      : 'Pre-New-Year 2027 Countdown'}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={startCountdownPreview}
                  className="inline-flex min-h-[28px] items-center gap-1 border border-[#D9B668]/35 px-2.5 text-[11px] font-medium text-[#E6CB8E] transition-colors hover:border-[#D9B668] hover:text-white"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>{language === 'ne' ? '५ से. आतिशबाजी परीक्षण' : '5s Fireworks Preview'}</span>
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
                    {previewCountdown > 0 ? previewCountdown : '2027'}
                  </motion.p>
                  <p className="mt-2 text-xs tracking-[0.24em] text-[#DFD5C3] uppercase">
                    {previewCountdown > 0
                      ? language === 'ne'
                        ? 'सुनौला आतिशबाजी तयार हुँदैछन्...'
                        : 'Preparing Golden Fireworks...'
                      : '2027 IS COMING... · PRE-NEW-YEAR 2027!'}
                  </p>
                </div>
              ) : liveCountdown.isReached ? (
                <div className="py-5 text-center">
                  <p className="font-display text-3xl font-medium text-[#F5DDA0] sm:text-4xl">
                    WELCOME 2027!
                  </p>
                  <p className="mt-2 text-xs text-[#DFD5C3]">
                    {language === 'ne'
                      ? 'मेरी क्रिसमस २०२६ र नयाँ वर्ष २०२७ को शुभकामना · सुशील र सञ्जु ❤️'
                      : 'Merry Christmas 2026 & Happy New Year 2027 · Sushil & Sanju ❤️'}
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

              {/* Featured Scene Still Card (Crossfades + Ken Burns / Village Parallax + Live Snow/Flicker/Lights/Fireworks) */}
              <div
                className="mt-4 overflow-hidden border border-[#D9B668]/20 bg-[#140C0E]"
                onPointerDown={() => setIsPointerHolding(true)}
                onPointerUp={() => setIsPointerHolding(false)}
                onPointerCancel={() => setIsPointerHolding(false)}
                onPointerLeave={() => setIsPointerHolding(false)}
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-[#0B090A]">
                  <AnimatePresence mode="sync">
                    <motion.div
                      key={activeScene.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.2 : 0.9,
                        ease: 'easeOut',
                      }}
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                    >
                      <img
                        src={activeScene.image}
                        alt={language === 'ne' ? activeScene.altNe : activeScene.altEn}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full object-cover will-change-transform ${
                          prefersReducedMotion
                            ? ''
                            : activeScene.id === 'village'
                            ? 'animate-village-parallax'
                            : activeSceneIndex % 2 === 0
                            ? 'animate-ken-burns-a'
                            : 'animate-ken-burns-b'
                        }`}
                      />
                      <HolidaySceneAtmosphere
                        sceneId={activeScene.id}
                        variant="preview"
                        prefersReducedMotion={Boolean(prefersReducedMotion)}
                      />
                    </motion.div>
                  </AnimatePresence>
                  <PreviewCardCanvasOverlay
                    sceneId={activeScene.id}
                    prefersReducedMotion={Boolean(prefersReducedMotion)}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-t from-[#0B090A]/85 via-transparent to-transparent"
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
          onPointerDown={() => setIsPointerHolding(true)}
          onPointerUp={() => setIsPointerHolding(false)}
          onPointerCancel={() => setIsPointerHolding(false)}
          onPointerLeave={() => setIsPointerHolding(false)}
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#DFD5C3]/85">
            <span className="inline-flex items-center gap-1.5 tracking-[0.18em] text-[#D9B668] uppercase">
              <Heart className="h-3 w-3 text-[#E6647B]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'क्रिसमस २०२६ र प्रि-नयाँ वर्ष २०२७ दृश्य संग्रह — हेर्न फोटोमा क्लिक गर्नुहोस्'
                  : 'Christmas 2026 & Pre-New-Year 2027 Gallery — Select Any Scene'}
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
                    : isTemporarilyPaused || isPointerHolding
                    ? language === 'ne'
                      ? 'केही बेर रोकिएको...'
                      : 'Resuming Shortly...'
                    : language === 'ne'
                    ? `चल्दैछ 0${activeSceneIndex + 1}/0${HOLIDAY_SCENES.length}`
                    : `Auto Tour 0${activeSceneIndex + 1}/0${HOLIDAY_SCENES.length}`}
                </span>
              </button>

              <span className="hidden text-[#A8998C] sm:inline">
                {language === 'ne'
                  ? 'तल प्रि-नयाँ वर्ष २०२७ र हाम्रो नयाँ सुरुवात ↓'
                  : 'Pre-New-Year 2027 & Our New Beginning Below ↓'}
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
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B090A]">
                    <img
                      src={scene.image}
                      alt={language === 'ne' ? scene.altNe : scene.altEn}
                      referrerPolicy="no-referrer"
                      style={{ animationDelay: `${idx * -2.2}s` }}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        prefersReducedMotion ? '' : 'animate-thumbnail-breathe'
                      }`}
                    />
                    <HolidaySceneAtmosphere
                      sceneId={scene.id}
                      variant="thumbnail"
                      prefersReducedMotion={Boolean(prefersReducedMotion)}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B090A]/85 via-[#0B090A]/20 to-transparent"
                    />
                  </div>
                  <div className="absolute inset-x-2 bottom-1.5 z-10 flex items-center justify-between gap-1">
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
