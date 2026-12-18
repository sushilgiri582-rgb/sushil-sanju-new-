import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Language } from '../types/story';

interface FlowerPetalRainProps {
  /** Incrementing this counter triggers a heightened celebration burst & message */
  triggerKey: number;
  language: Language;
  onReplay: () => void;
  showReplayHint?: boolean;
  /** Gently lowers ambient density & hides celebration banners on private /admin */
  subtleAmbient?: boolean;
  /** Wait until initial cinematic preloader finishes before starting global rain (optional) */
  enabled?: boolean;
}

type ParticleKind = 'rose' | 'sakura' | 'floret' | 'sparkle';

interface PetalParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  size: number;
  vy: number;
  vx: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  rotZ: number;
  rotSpeedZ: number;
  pitch: number;
  pitchSpeed: number;
  colorA: string;
  colorB: string;
  baseAlpha: number;
  twinkleOffset: number;
  isBurstExtra: boolean;
}

const ROSE_PALETTE: Array<[string, string]> = [
  ['#7B172C', '#4D0C19'],
  ['#9E253E', '#671224'],
  ['#BD4459', '#811D30'],
  ['#D9788A', '#9A384C'],
];

const SAKURA_PALETTE: Array<[string, string]> = [
  ['#FCE1E8', '#F2B5C5'],
  ['#F9CDD9', '#E69BB0'],
  ['#FDEBF0', '#F5C4D2'],
];

const GOLD_PALETTE: Array<[string, string]> = [
  ['#F4DF9F', '#D9B668'],
  ['#FFF2C7', '#E6CB8E'],
];

const BURST_DURATION_MS = 6800;
const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function createParticle(
  width: number,
  height: number,
  distributeAcrossViewport: boolean,
  isBurstExtra: boolean
): PetalParticle {
  const roll = Math.random();
  let kind: ParticleKind = 'rose';
  if (roll < 0.4) kind = 'rose';
  else if (roll < 0.72) kind = 'sakura';
  else if (roll < 0.85) kind = 'floret';
  else kind = 'sparkle';

  const palette =
    kind === 'rose'
      ? ROSE_PALETTE
      : kind === 'sakura' || kind === 'floret'
      ? SAKURA_PALETTE
      : GOLD_PALETTE;
  const [colorA, colorB] = palette[Math.floor(Math.random() * palette.length)];

  const baseSize =
    kind === 'rose'
      ? 8.5 + Math.random() * 10
      : kind === 'sakura'
      ? 7 + Math.random() * 8
      : kind === 'floret'
      ? 4.6 + Math.random() * 4.2
      : 2.2 + Math.random() * 2.5;

  const isMobile = width < 640;
  const speedScale = isMobile ? 0.85 : 1;
  const ambientSlowFactor = isBurstExtra ? 1.28 : 0.76;

  return {
    kind,
    x: Math.random() * (width + 90) - 45,
    y: distributeAcrossViewport
      ? Math.random() * (height + 40) - 20
      : -24 - Math.random() * 65,
    size: baseSize,
    vy:
      (kind === 'sparkle'
        ? 36 + Math.random() * 42
        : 46 + Math.random() * 58) *
      speedScale *
      ambientSlowFactor,
    vx: (Math.random() - 0.45) * 22,
    swayPhase: Math.random() * Math.PI * 2,
    swayFreq: 0.9 + Math.random() * 1.45,
    swayAmp: 14 + Math.random() * 30,
    rotZ: Math.random() * Math.PI * 2,
    rotSpeedZ: (Math.random() - 0.5) * 1.55,
    pitch: Math.random() * Math.PI * 2,
    pitchSpeed: 1.0 + Math.random() * 1.85,
    colorA,
    colorB,
    baseAlpha:
      kind === 'sparkle'
        ? 0.58 + Math.random() * 0.34
        : 0.62 + Math.random() * 0.3,
    twinkleOffset: Math.random() * Math.PI * 2,
    isBurstExtra,
  };
}

function drawRosePetal(
  ctx: CanvasRenderingContext2D,
  s: number,
  colorA: string,
  colorB: string
) {
  const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.25, s * 0.1, 0, 0, s * 1.1);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.95);
  ctx.bezierCurveTo(s * 0.85, -s * 0.82, s * 0.95, s * 0.2, s * 0.22, s * 0.88);
  ctx.quadraticCurveTo(0, s * 1.02, -s * 0.24, s * 0.82);
  ctx.bezierCurveTo(-s * 0.92, s * 0.22, -s * 0.72, -s * 0.75, 0, -s * 0.95);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(246, 224, 210, 0.22)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  s: number,
  colorA: string,
  colorB: string
) {
  const grad = ctx.createLinearGradient(0, -s, 0, s);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, s * 0.92);
  ctx.bezierCurveTo(s * 0.78, s * 0.45, s * 0.88, -s * 0.45, s * 0.24, -s * 0.92);
  ctx.lineTo(0, -s * 0.64);
  ctx.lineTo(-s * 0.24, -s * 0.92);
  ctx.bezierCurveTo(-s * 0.88, -s * 0.45, -s * 0.78, s * 0.45, 0, s * 0.92);
  ctx.closePath();
  ctx.fill();

  // Gentle border keeps cherry blossoms legible against warm ivory chapter paper
  ctx.strokeStyle = 'rgba(189, 102, 124, 0.26)';
  ctx.lineWidth = 0.55;
  ctx.stroke();
}

function drawFloret(ctx: CanvasRenderingContext2D, s: number, colorA: string) {
  ctx.fillStyle = colorA;
  const lobes = 5;
  for (let i = 0; i < lobes; i++) {
    const angle = (i / lobes) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.46, s * 0.24, s * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#D9B668';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.19, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldenSparkle(
  ctx: CanvasRenderingContext2D,
  s: number,
  colorA: string,
  twinkle: number
) {
  const pulse = 0.48 + 0.52 * Math.sin(twinkle);
  ctx.globalAlpha *= pulse;

  ctx.beginPath();
  ctx.arc(0, 0, s * 1.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(217, 182, 104, 0.24)';
  ctx.fill();

  ctx.fillStyle = colorA;
  const longArm = s * 1.7;
  const shortArm = s * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, -longArm);
  ctx.quadraticCurveTo(shortArm, -shortArm, longArm, 0);
  ctx.quadraticCurveTo(shortArm, shortArm, 0, longArm);
  ctx.quadraticCurveTo(-shortArm, shortArm, -longArm, 0);
  ctx.quadraticCurveTo(-shortArm, -shortArm, 0, -longArm);
  ctx.closePath();
  ctx.fill();
}

export function FlowerPetalRain({
  triggerKey,
  language,
  onReplay,
  showReplayHint = true,
  subtleAmbient = false,
  enabled = true,
}: FlowerPetalRainProps) {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subtleAmbientRef = useRef(subtleAmbient);
  subtleAmbientRef.current = subtleAmbient;

  const burstUntilRef = useRef(0);
  const [burstActive, setBurstActive] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [hasCelebratedOnce, setHasCelebratedOnce] = useState(false);

  // Trigger optional celebration burst & non-blocking banner without restarting canvas
  useEffect(() => {
    if (triggerKey <= 0 || subtleAmbient) return;

    burstUntilRef.current = performance.now() + BURST_DURATION_MS;
    setBurstActive(true);
    setShowBanner(true);
    setHasCelebratedOnce(true);

    const bannerTimer = window.setTimeout(() => {
      setShowBanner(false);
    }, 5200);

    const burstTimer = window.setTimeout(() => {
      setBurstActive(false);
    }, BURST_DURATION_MS);

    return () => {
      window.clearTimeout(bannerTimer);
      window.clearTimeout(burstTimer);
    };
  }, [triggerKey, subtleAmbient]);

  // Permanent single global Canvas 2D flower-petal loop across ALL routes and sections
  useEffect(() => {
    if (prefersReducedMotion || !enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.75 : 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.75 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const getAmbientTarget = () => {
      const mobile = width < 640;
      if (subtleAmbientRef.current) {
        return mobile ? 14 : 22;
      }
      return mobile ? 24 : 42;
    };

    const getBurstTarget = () => {
      const mobile = width < 640;
      return mobile ? 42 : 74;
    };

    const particles: PetalParticle[] = Array.from(
      { length: getAmbientTarget() },
      () => createParticle(width, height, true, false)
    );

    let lastTime = performance.now();
    let rafId = 0;
    let spawnAccumulator = 0;
    let isPaused = document.visibilityState === 'hidden';

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        isPaused = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        isPaused = false;
        lastTime = performance.now();
        if (!rafId) {
          rafId = window.requestAnimationFrame(frame);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const frame = (now: number) => {
      if (isPaused) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const isBursting = now < burstUntilRef.current && !subtleAmbientRef.current;
      const ambientTarget = getAmbientTarget();
      const activeTarget = isBursting ? getBurstTarget() : ambientTarget;

      // Smoothly top up particles up to target without abrupt jumps
      if (particles.length < activeTarget) {
        spawnAccumulator += dt * (isBursting ? 18 : 6.5);
        while (spawnAccumulator >= 1 && particles.length < activeTarget) {
          particles.push(createParticle(width, height, false, isBursting));
          spawnAccumulator -= 1;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const globalOpacityScale = subtleAmbientRef.current
        ? 0.52
        : isBursting
        ? 0.96
        : 0.78;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.swayPhase += p.swayFreq * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rotZ += p.rotSpeedZ * dt;
        p.pitch += p.pitchSpeed * dt;

        // Horizontal wrap so breeze never empties one side
        if (p.x < -55) p.x = width + 45;
        else if (p.x > width + 55) p.x = -45;

        // Recycle smoothly from top, or trim extra burst particles once celebration ends
        if (p.y > height + 36) {
          if (particles.length > activeTarget && (p.isBurstExtra || !isBursting)) {
            particles.splice(i, 1);
            continue;
          }
          particles[i] = createParticle(width, height, false, isBursting);
          continue;
        }

        const tiltY = p.kind === 'sparkle' ? 1 : 0.34 + 0.66 * Math.abs(Math.cos(p.pitch));

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotZ);
        ctx.scale(1, tiltY);
        ctx.globalAlpha = p.baseAlpha * globalOpacityScale;

        if (p.kind === 'rose') {
          drawRosePetal(ctx, p.size, p.colorA, p.colorB);
        } else if (p.kind === 'sakura') {
          drawSakuraPetal(ctx, p.size, p.colorA, p.colorB);
        } else if (p.kind === 'floret') {
          drawFloret(ctx, p.size, p.colorA);
        } else {
          drawGoldenSparkle(
            ctx,
            p.size,
            p.colorA,
            now * 0.0036 + p.twinkleOffset
          );
        }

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
  }, [prefersReducedMotion, enabled]);

  return (
    <>
      {/* Permanent global flower-petal layer: covers full viewport, stays behind all text/media/buttons (z-[5] < z-10) */}
      {!prefersReducedMotion && enabled && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
        />
      )}

      {/* Non-blocking CONGRATULATIONS Celebration Message Banner */}
      <AnimatePresence>
        {showBanner && !subtleAmbient && (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -12, scale: 0.98 }
            }
            transition={{ duration: 0.65, ease: CINEMA_EASE }}
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4 sm:top-24"
          >
            <div className="pointer-events-auto relative max-w-md border border-[#D9B668]/45 bg-[#140C0E]/92 px-6 py-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-md sm:px-8 sm:py-5">
              <button
                type="button"
                aria-label="Dismiss celebration message"
                onClick={() => setShowBanner(false)}
                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center text-[#A8998C] transition-colors hover:text-[#F6F1E7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              <p className="inline-flex items-center justify-center gap-1.5 text-[10px] tracking-[0.28em] text-[#D9B668] uppercase">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Sushil &amp; Sanju</span>
                <Sparkles className="h-3 w-3" aria-hidden="true" />
              </p>

              <h2 className="font-display mt-1.5 text-2xl font-medium tracking-[0.16em] text-[#F6F1E7] sm:text-3xl">
                CONGRATULATIONS
              </h2>

              <p className="font-display mt-1 text-sm italic text-[#E6CB8E] sm:text-base">
                Every memory deserves to be celebrated.
              </p>

              {language === 'ne' && (
                <p className="font-nepali mt-1 text-xs text-[#DFD5C3]/85">
                  हरेक सम्झना उत्सवको योग्य छ।
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discreet Floating Celebration Shower Button */}
      <AnimatePresence>
        {showReplayHint && !subtleAmbient && hasCelebratedOnce && !burstActive && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35 }}
            className="fixed right-4 bottom-5 z-30 sm:right-6 sm:bottom-6"
          >
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-[38px] items-center gap-2 border border-[#D9B668]/45 bg-[#140C0E]/92 px-3.5 py-2 text-xs font-medium text-[#E6CB8E] shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[#D9B668] hover:text-[#F6F1E7]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {language === 'ne' ? 'उत्सव पुनः मनाउनुहोस्' : 'Celebrate Again'}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
