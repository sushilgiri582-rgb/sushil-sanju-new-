import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Language } from '../types/story';
import { AmbientMotes } from './CinemaMotion';

interface CinematicPreloaderProps {
  language: Language;
  onComplete: () => void;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function CinematicPreloader({ language, onComplete }: CinematicPreloaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const duration = prefersReducedMotion ? 400 : 1450;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="cinematic-preloader"
          initial={{ opacity: 1, y: 0 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.3 } }
              : {
                  opacity: 0,
                  y: '-4%',
                  transition: { duration: 0.8, ease: CINEMA_EASE },
                }
          }
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0B090A] px-6 text-center"
        >
          {/* Ambient radial candlelight & deep burgundy spotlight */}
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,rgba(92,20,38,0.42),rgba(11,9,10,0.92)_64%)]"
          />

          <div
            aria-hidden="true"
            className="cinema-grain pointer-events-none absolute inset-0"
          />

          <AmbientMotes density="normal" />

          {/* Subtle champagne-gold horizontal light sweep */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ x: '-110%', opacity: 0 }}
              animate={{ x: '110%', opacity: [0, 0.35, 0] }}
              transition={{ duration: 1.9, delay: 0.35, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#D9B668]/10 to-transparent"
            />
          )}

          <div className="relative z-10 flex max-w-2xl flex-col items-center">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.1, ease: CINEMA_EASE }}
              className="overflow-hidden"
            >
              <p className="text-[11px] font-medium tracking-[0.34em] text-[#D9B668] uppercase sm:text-xs">
                {language === 'ne' ? 'व्यक्तिगत चलचित्र र दस्तावेज' : 'A Personal Digital Monograph'}
              </p>
            </motion.div>

            {/* Dramatic Reveal of "OUR STORY — SUSHIL & SANJU" */}
            <div className="mt-5 overflow-hidden">
              <motion.h1
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 28, letterSpacing: '0.18em' }
                }
                animate={{ opacity: 1, y: 0, letterSpacing: '0.08em' }}
                transition={{ duration: 0.95, delay: 0.25, ease: CINEMA_EASE }}
                className="font-display text-balance text-3xl font-medium tracking-[0.08em] text-[#F6F1E7] uppercase sm:text-5xl lg:text-6xl"
              >
                {language === 'ne'
                  ? 'हाम्रो कथा — सुशील र सञ्जु'
                  : 'OUR STORY — SUSHIL & SANJU'}
              </motion.h1>
            </div>

            {/* Golden Hairline Draw */}
            <motion.div
              initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.95, delay: 0.55, ease: CINEMA_EASE }}
              className="my-6 h-px w-44 origin-center bg-gradient-to-r from-transparent via-[#D9B668] to-transparent"
            />

            <motion.p
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7, ease: CINEMA_EASE }}
              className="font-display text-xl italic text-[#E6CB8E] sm:text-2xl"
            >
              {language === 'ne' ? 'दुई मुटु, एउटै यात्रा' : 'Two Hearts, One Journey'}
            </motion.p>

            <motion.p
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.9, ease: CINEMA_EASE }}
              className="tabular-nums mt-2 text-xs tracking-[0.28em] text-[#A8998C]"
            >
              {language === 'ne' ? '२०२५ — २०२७ · क्रिसमस संस्करण' : '2025 — 2027 · CHRISTMAS EDITION'}
            </motion.p>

            <motion.button
              type="button"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.45 }}
              onClick={() => setVisible(false)}
              className="mt-10 min-h-[40px] border border-[#D9B668]/30 bg-[#140C0E]/60 px-5 py-2 text-[11px] tracking-[0.22em] text-[#DFD5C3] uppercase transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668]"
            >
              {language === 'ne' ? 'प्रवेश गर्नुहोस् · Skip' : 'Skip Intro'}
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
