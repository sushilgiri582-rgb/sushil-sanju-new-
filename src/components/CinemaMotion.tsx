import { motion, useReducedMotion } from 'framer-motion';
import { ReactNode } from 'react';

interface CinemaRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function CinemaReveal({
  children,
  className = '',
  delay = 0,
  y = 18,
}: CinemaRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.65, delay, ease: CINEMA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ArchivalMediaFrameProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function ArchivalMediaFrame({
  children,
  className = '',
  delay = 0,
}: ArchivalMediaFrameProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, clipPath: 'inset(8% 0% 0% 0%)', scale: 1.02 }}
      whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.85, delay, ease: CINEMA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const MOTE_SEEDS = [
  { id: 1, left: '9%', top: '26%', size: 4, duration: 7.5, delay: 0 },
  { id: 2, left: '21%', top: '68%', size: 3, duration: 9.2, delay: 1.2 },
  { id: 3, left: '38%', top: '20%', size: 5, duration: 8.4, delay: 0.6 },
  { id: 4, left: '54%', top: '76%', size: 3, duration: 10.1, delay: 1.9 },
  { id: 5, left: '67%', top: '34%', size: 4, duration: 8.8, delay: 0.9 },
  { id: 6, left: '81%', top: '58%', size: 5, duration: 9.6, delay: 2.3 },
  { id: 7, left: '91%', top: '24%', size: 3, duration: 7.8, delay: 1.5 },
  { id: 8, left: '14%', top: '44%', size: 2, duration: 11.0, delay: 2.7 },
];

export function AmbientMotes({ density = 'normal' }: { density?: 'subtle' | 'normal' }) {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return null;

  const list = density === 'subtle' ? MOTE_SEEDS.slice(0, 5) : MOTE_SEEDS;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {list.map((mote) => (
        <motion.span
          key={mote.id}
          initial={{ opacity: 0.08, y: 0 }}
          animate={{
            opacity: [0.08, 0.42, 0.14, 0.36, 0.08],
            y: [-10, 8, -4, 10, -10],
            x: [-4, 5, -2, 4, -4],
          }}
          transition={{
            duration: mote.duration,
            repeat: Infinity,
            delay: mote.delay,
            ease: 'easeInOut',
          }}
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
          }}
          className="absolute rounded-full bg-[#E6CB8E] blur-[0.8px]"
        />
      ))}
    </div>
  );
}
