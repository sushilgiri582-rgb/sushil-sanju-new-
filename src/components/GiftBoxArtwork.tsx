import { motion, useReducedMotion } from 'framer-motion';
import { HeartGiftTheme } from '../types/story';

export const GIFT_THEME_STYLES: Record<
  HeartGiftTheme,
  {
    boxBg: string;
    boxShadow: string;
    lidBg: string;
    pattern: string;
    ribbon: string;
    ribbonHighlight: string;
    glow: string;
    accentText: string;
    border: string;
    seal: string;
  }
> = {
  crimson: {
    boxBg: 'linear-gradient(155deg, #7A1629 0%, #4E0D1B 60%, #2C060E 100%)',
    boxShadow: '0 20px 44px rgba(122, 22, 41, 0.42)',
    lidBg: 'linear-gradient(145deg, #981F36 0%, #641122 100%)',
    pattern: 'repeating-linear-gradient(45deg, rgba(217,182,104,0.08) 0px, rgba(217,182,104,0.08) 1px, transparent 1px, transparent 11px)',
    ribbon: 'linear-gradient(180deg, #F4DFA2 0%, #D9B668 52%, #A67E2B 100%)',
    ribbonHighlight: '#FFF2C8',
    glow: 'rgba(217, 182, 104, 0.45)',
    accentText: '#F5DDA0',
    border: 'rgba(217, 182, 104, 0.42)',
    seal: '#C99E44',
  },
  burgundy: {
    boxBg: 'linear-gradient(155deg, #4B1528 0%, #2E0B18 60%, #19050C 100%)',
    boxShadow: '0 20px 44px rgba(75, 21, 40, 0.48)',
    lidBg: 'linear-gradient(145deg, #621E36 0%, #3C0F20 100%)',
    pattern: 'radial-gradient(rgba(230,203,142,0.12) 1px, transparent 1px)',
    ribbon: 'linear-gradient(180deg, #F7E5B4 0%, #D4AF5A 52%, #9A7422 100%)',
    ribbonHighlight: '#FFF6D8',
    glow: 'rgba(230, 179, 120, 0.42)',
    accentText: '#EED397',
    border: 'rgba(217, 182, 104, 0.36)',
    seal: '#B88D38',
  },
  rose: {
    boxBg: 'linear-gradient(155deg, #8F2544 0%, #5B1429 58%, #320916 100%)',
    boxShadow: '0 20px 44px rgba(178, 52, 92, 0.38)',
    lidBg: 'linear-gradient(145deg, #AC3055 0%, #731A35 100%)',
    pattern: 'repeating-linear-gradient(-45deg, rgba(255,215,222,0.08) 0px, rgba(255,215,222,0.08) 1px, transparent 1px, transparent 12px)',
    ribbon: 'linear-gradient(180deg, #FCE4C6 0%, #E5C178 52%, #B58834 100%)',
    ribbonHighlight: '#FFF5E5',
    glow: 'rgba(244, 143, 177, 0.44)',
    accentText: '#FAD2DE',
    border: 'rgba(244, 180, 198, 0.42)',
    seal: '#D9A755',
  },
  gold: {
    boxBg: 'linear-gradient(155deg, #8F6D26 0%, #634814 58%, #3B2809 100%)',
    boxShadow: '0 20px 44px rgba(190, 148, 56, 0.38)',
    lidBg: 'linear-gradient(145deg, #B58C38 0%, #7B5C1D 100%)',
    pattern: 'repeating-linear-gradient(90deg, rgba(255,244,209,0.08) 0px, rgba(255,244,209,0.08) 1px, transparent 1px, transparent 10px)',
    ribbon: 'linear-gradient(180deg, #7A1426 0%, #520C19 52%, #31050D 100%)',
    ribbonHighlight: '#E6B668',
    glow: 'rgba(246, 214, 134, 0.5)',
    accentText: '#FFF0C2',
    border: 'rgba(245, 221, 160, 0.52)',
    seal: '#9C1F38',
  },
  emerald: {
    boxBg: 'linear-gradient(155deg, #134A38 0%, #0C3125 60%, #061A14 100%)',
    boxShadow: '0 20px 44px rgba(19, 74, 56, 0.46)',
    lidBg: 'linear-gradient(145deg, #1A624B 0%, #0F4030 100%)',
    pattern: 'repeating-linear-gradient(45deg, rgba(217,182,104,0.1) 0px, rgba(217,182,104,0.1) 1px, transparent 1px, transparent 12px)',
    ribbon: 'linear-gradient(180deg, #F6E2A8 0%, #D9B668 55%, #A57C28 100%)',
    ribbonHighlight: '#FFF6D8',
    glow: 'rgba(134, 218, 178, 0.36)',
    accentText: '#BCEAD2',
    border: 'rgba(217, 182, 104, 0.45)',
    seal: '#C99E44',
  },
  ivory: {
    boxBg: 'linear-gradient(155deg, #EDE4D4 0%, #D6C7AF 62%, #B6A387 100%)',
    boxShadow: '0 20px 44px rgba(217, 182, 104, 0.25)',
    lidBg: 'linear-gradient(145deg, #F7F1E6 0%, #E0D2BA 100%)',
    pattern: 'radial-gradient(rgba(142,106,38,0.14) 1px, transparent 1px)',
    ribbon: 'linear-gradient(180deg, #9F2038 0%, #6D1426 55%, #480A17 100%)',
    ribbonHighlight: '#F5DDA0',
    glow: 'rgba(246, 224, 166, 0.5)',
    accentText: '#F5DDA0',
    border: 'rgba(217, 182, 104, 0.55)',
    seal: '#A88231',
  },
};

interface GiftBoxArtworkProps {
  theme: HeartGiftTheme;
  stage: 'closed' | 'untie' | 'open';
  size?: 'card' | 'stage';
}

export function GiftBoxArtwork({
  theme,
  stage,
  size = 'card',
}: GiftBoxArtworkProps) {
  const prefersReducedMotion = useReducedMotion();
  const s = GIFT_THEME_STYLES[theme] ?? GIFT_THEME_STYLES.crimson;
  const isUntied = stage === 'untie' || stage === 'open';
  const isOpen = stage === 'open';
  const isStage = size === 'stage';

  return (
    <div
      className={`relative mx-auto flex select-none items-end justify-center ${
        isStage ? 'h-56 w-56 sm:h-64 sm:w-64' : 'h-40 w-40'
      }`}
    >
      {/* Ambient Halo Behind Box */}
      <motion.div
        aria-hidden="true"
        animate={
          isOpen
            ? { opacity: 0.95, scale: 1.45 }
            : isUntied
            ? { opacity: 0.72, scale: 1.18 }
            : { opacity: 0.42, scale: 0.95 }
        }
        transition={{ duration: prefersReducedMotion ? 0.15 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: `radial-gradient(circle, ${s.glow} 0%, transparent 70%)`,
        }}
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl"
      />

      {/* Twinkling Fairy Light Dots Around the Present */}
      {!prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[
            { left: '6%', top: '26%', delay: '0s' },
            { left: '92%', top: '20%', delay: '0.7s' },
            { left: '14%', top: '82%', delay: '1.3s' },
            { left: '86%', top: '76%', delay: '0.4s' },
          ].map((light, i) => (
            <span
              key={i}
              style={{
                left: light.left,
                top: light.top,
                animationDelay: light.delay,
              }}
              className="animate-gift-twinkle absolute h-1.5 w-1.5 rounded-full bg-[#FFE9AE] shadow-[0_0_10px_#FFE9AE]"
            />
          ))}
        </div>
      )}

      {/* Golden Inner Light Beam When Lid Lifts */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={
          isOpen
            ? { opacity: 1, scaleY: 1.15, scaleX: 1.1 }
            : { opacity: 0, scaleY: 0.2, scaleX: 0.6 }
        }
        transition={{ duration: prefersReducedMotion ? 0.15 : 0.6, ease: 'easeOut' }}
        style={{
          transformOrigin: 'bottom center',
          background:
            'radial-gradient(ellipse at bottom, rgba(255,244,200,0.95) 0%, rgba(230,188,96,0.55) 38%, transparent 74%)',
        }}
        className={`pointer-events-none absolute bottom-[38%] z-10 ${
          isStage ? 'h-48 w-44' : 'h-28 w-28'
        }`}
      />

      {/* Gift Base Box Body */}
      <motion.div
        animate={
          isUntied && !isOpen && !prefersReducedMotion
            ? { rotate: [0, -1.6, 1.6, -0.8, 0] }
            : { rotate: 0 }
        }
        transition={{ duration: 0.52 }}
        className={`relative z-20 ${
          isStage ? 'h-32 w-44 sm:h-36 sm:w-48' : 'h-24 w-32'
        }`}
      >
        <div
          style={{
            background: s.boxBg,
            boxShadow: s.boxShadow,
            border: `1px solid ${s.border}`,
          }}
          className="relative h-full w-full overflow-hidden rounded-[3px]"
        >
          {/* Wrapping Paper Subtle Texture */}
          <div
            aria-hidden="true"
            style={{
              backgroundImage: s.pattern,
              backgroundSize: theme === 'burgundy' || theme === 'ivory' ? '12px 12px' : undefined,
            }}
            className="absolute inset-0 opacity-85"
          />

          {/* Subtle Inner Rim Illumination */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/35 to-transparent"
          />

          {/* Vertical Metallic Ribbon */}
          <motion.div
            aria-hidden="true"
            animate={
              isOpen
                ? { scaleY: 0.65, opacity: 0.5 }
                : isUntied
                ? { scaleY: 0.9, opacity: 0.85 }
                : { scaleY: 1, opacity: 1 }
            }
            transition={{ duration: prefersReducedMotion ? 0.1 : 0.45 }}
            style={{ background: s.ribbon }}
            className={`absolute inset-y-0 left-1/2 -translate-x-1/2 shadow-[inset_0_0_8px_rgba(255,255,255,0.28)] ${
              isStage ? 'w-7' : 'w-5'
            }`}
          />

          {/* Horizontal Satin Band */}
          <motion.div
            aria-hidden="true"
            animate={isOpen ? { opacity: 0.45 } : { opacity: 1 }}
            style={{ background: s.ribbon }}
            className={`absolute inset-x-0 top-1/2 -translate-y-1/2 shadow-[0_2px_8px_rgba(0,0,0,0.25)] ${
              isStage ? 'h-4' : 'h-3'
            }`}
          />

          {/* Bottom Contact Shadow */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/45 to-transparent"
          />
        </div>

        {/* Hinged Gift Lid + Glowing Bow */}
        <motion.div
          animate={
            isOpen
              ? { y: isStage ? -72 : -44, rotate: -18, x: -16, opacity: 0.9 }
              : isUntied
              ? { y: -12, rotate: -3, x: -2, opacity: 1 }
              : { y: 0, rotate: 0, x: 0, opacity: 1 }
          }
          transition={{
            duration: prefersReducedMotion ? 0.15 : 0.72,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            transformOrigin: 'left bottom',
          }}
          className={`absolute -top-5 -left-2 -right-2 z-30 ${
            isStage ? 'h-10 sm:h-11' : 'h-8'
          }`}
        >
          {/* Sculpted Satin Bow Loops */}
          <div
            aria-hidden="true"
            className={`absolute left-1/2 flex -translate-x-1/2 items-end justify-center ${
              isStage ? '-top-9 w-28' : '-top-7 w-20'
            }`}
          >
            {/* Left Loop */}
            <motion.svg
              viewBox="0 0 60 40"
              animate={
                isUntied
                  ? { x: -18, y: -14, rotate: -32, opacity: 0 }
                  : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.52, ease: 'easeOut' }}
              className={isStage ? 'h-11 w-14' : 'h-8 w-10'}
              fill="none"
            >
              <path
                d="M54 34 C38 8, 8 4, 6 20 C4 34, 34 36, 54 34 Z"
                fill={s.ribbonHighlight}
                fillOpacity="0.92"
                stroke={s.seal}
                strokeWidth="2"
              />
              <path
                d="M50 32 C35 16, 16 14, 14 22"
                stroke={s.seal}
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
            </motion.svg>

            {/* Center Knot */}
            <motion.div
              animate={
                isUntied
                  ? { scale: 0.4, y: -18, opacity: 0 }
                  : { scale: 1, y: 0, opacity: 1 }
              }
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.42 }}
              style={{
                background: s.ribbon,
                boxShadow: `0 0 14px ${s.glow}`,
              }}
              className={`-mx-2 mb-0.5 rounded-full border border-white/40 ${
                isStage ? 'h-5 w-5' : 'h-4 w-4'
              }`}
            />

            {/* Right Loop */}
            <motion.svg
              viewBox="0 0 60 40"
              animate={
                isUntied
                  ? { x: 18, y: -14, rotate: 32, opacity: 0 }
                  : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.52, ease: 'easeOut' }}
              className={isStage ? 'h-11 w-14' : 'h-8 w-10'}
              fill="none"
            >
              <path
                d="M6 34 C22 8, 52 4, 54 20 C56 34, 26 36, 6 34 Z"
                fill={s.ribbonHighlight}
                fillOpacity="0.92"
                stroke={s.seal}
                strokeWidth="2"
              />
              <path
                d="M10 32 C25 16, 44 14, 46 22"
                stroke={s.seal}
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
            </motion.svg>
          </div>

          {/* Lid Body */}
          <div
            style={{
              background: s.lidBg,
              border: `1px solid ${s.border}`,
              boxShadow: '0 8px 20px rgba(0,0,0,0.42)',
            }}
            className="relative h-full w-full overflow-hidden rounded-[3px]"
          >
            <div
              aria-hidden="true"
              style={{ background: s.ribbon }}
              className={`absolute inset-y-0 left-1/2 -translate-x-1/2 ${
                isStage ? 'w-7' : 'w-5'
              }`}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px bg-white/30"
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
