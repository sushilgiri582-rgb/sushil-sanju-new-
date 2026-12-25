import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Calendar, Gift, Heart, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import nyFireworksImg from '../assets/images/ny2027_golden_fireworks_sky_1797649660487.jpg';
import { Language } from '../types/story';

interface PreNewYear2027SectionProps {
  language: Language;
  onCelebrate: () => void;
  onContinueToLoveStory: () => void;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface CountdownState {
  isReached: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getCountdownTo2027(): CountdownState {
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

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
}

interface AmbientStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  warm: boolean;
}

interface RosePetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  swayPhase: number;
  alpha: number;
}

const FIREWORK_COLORS = ['#FFF2C8', '#E6CB8E', '#D9B668', '#F2B86E', '#F29BB5'];

/**
 * Isolated ambient canvas rendering golden fireworks, twinkling stars,
 * glowing particles, and gently drifting rose petals (pointer-events-none).
 */
function PreNewYearCanvas({
  burstSignal,
  reducedMotion,
}: {
  burstSignal: number;
  reducedMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<FireworkParticle[]>([]);
  const sizeRef = useRef({ w: 1200, h: 900 });

  const spawnBurst = useCallback((cx?: number, cy?: number, count = 42) => {
    const { w, h } = sizeRef.current;
    const ox = cx ?? w * (0.16 + Math.random() * 0.68);
    const oy = cy ?? h * (0.12 + Math.random() * 0.4);
    const color =
      FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const spd = 1.2 + Math.random() * 3.8;
      particlesRef.current.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.35,
        alpha: 1,
        decay: 0.008 + Math.random() * 0.011,
        size: 1.4 + Math.random() * 2.2,
        color: i % 5 === 0 ? '#FFF9E8' : color,
      });
    }
    if (particlesRef.current.length > 520) {
      particlesRef.current.splice(0, particlesRef.current.length - 520);
    }
  }, []);

  useEffect(() => {
    if (reducedMotion || burstSignal === 0) return;
    for (let i = 0; i < 4; i++) {
      window.setTimeout(() => spawnBurst(undefined, undefined, 46), i * 190);
    }
  }, [burstSignal, reducedMotion, spawnBurst]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { w, h };
    };
    resize();

    const { w: initW, h: initH } = sizeRef.current;
    const isNarrow = initW < 640;

    const stars: AmbientStar[] = Array.from(
      { length: isNarrow ? 34 : 68 },
      () => ({
        x: Math.random() * initW,
        y: Math.random() * initH,
        r: 0.7 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.8,
        warm: Math.random() > 0.35,
      })
    );

    const petals: RosePetal[] = Array.from(
      { length: isNarrow ? 12 : 22 },
      () => ({
        x: Math.random() * initW,
        y: Math.random() * initH,
        vx: -0.18 + Math.random() * 0.36,
        vy: 0.35 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.018,
        scale: 0.6 + Math.random() * 0.65,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 0.38 + Math.random() * 0.35,
      })
    );

    let rafId = 0;
    let lastBurst = performance.now();
    const startMs = lastBurst;
    spawnBurst(initW * 0.25, initH * 0.2, 34);
    spawnBurst(initW * 0.76, initH * 0.24, 34);

    const frame = (now: number) => {
      const { w, h } = sizeRef.current;
      const t = (now - startMs) / 1000;
      ctx.clearRect(0, 0, w, h);

      // Gentle twinkling stars
      for (const s of stars) {
        const twinkle = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = s.warm ? '#F5DDA0' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s.x % w, s.y % h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Softly drifting rose petals
      for (const p of petals) {
        p.x += p.vx + Math.sin(t * 0.9 + p.swayPhase) * 0.38;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > h + 20) {
          p.y = -18;
          p.x = Math.random() * w;
        }
        if (p.x < -20) p.x = w + 18;
        if (p.x > w + 20) p.x = -18;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = '#E06C8E';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5 * p.scale, 3.1 * p.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Periodic golden firework blooms
      if (now - lastBurst > 3200) {
        lastBurst = now;
        spawnBurst(undefined, undefined, isNarrow ? 26 : 38);
      }

      const alive: FireworkParticle[] = [];
      for (const fp of particlesRef.current) {
        fp.x += fp.vx;
        fp.y += fp.vy;
        fp.vy += 0.032;
        fp.vx *= 0.985;
        fp.vy *= 0.985;
        fp.alpha -= fp.decay;
        if (fp.alpha <= 0.02) continue;
        alive.push(fp);
        ctx.globalAlpha = fp.alpha;
        ctx.fillStyle = fp.color;
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, fp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      particlesRef.current = alive;
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(frame);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [reducedMotion, spawnBurst]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
    />
  );
}

/**
 * Isolated, self-contained Part 2 (Pre-New-Year 2027) + Part 3 (Our New Beginning)
 * + Final Greeting section connected seamlessly after ChristmasCelebrationHero.
 */
export function PreNewYear2027Section({
  language,
  onCelebrate,
  onContinueToLoveStory,
}: PreNewYear2027SectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    getCountdownTo2027()
  );
  const [burstSignal, setBurstSignal] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCountdownTo2027());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleLaunchFireworks = () => {
    setBurstSignal((n) => n + 1);
    onCelebrate();
  };

  const scrollToSection = (id: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <section
      id="pre-new-year-2027"
      aria-label={
        language === 'ne'
          ? 'प्रि-नयाँ वर्ष २०२७ उत्सव र नयाँ सुरुवात'
          : 'Pre-New-Year Celebration 2027 and Our New Beginning'
      }
      className="relative overflow-hidden border-b border-[#D9B668]/25 bg-[#090609] py-20 sm:py-28"
    >
      {/* Atmospheric Golden Fireworks Backdrop (reusing existing site asset) */}
      <img
        src={nyFireworksImg}
        alt="Golden Pre-New-Year 2027 fireworks sparkling over a midnight winter horizon"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-32"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#0B090A] via-[#12080F]/72 to-[#0B090A]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_50%_22%,rgba(217,182,104,0.18),transparent_58%),radial-gradient(circle_at_15%_75%,rgba(120,24,52,0.28),transparent_55%),radial-gradient(circle_at_85%_80%,rgba(217,182,104,0.12),transparent_52%)]"
      />

      {/* Golden Fireworks + Stars + Glowing Particles + Rose Petals */}
      <PreNewYearCanvas
        burstSignal={burstSignal}
        reducedMotion={Boolean(prefersReducedMotion)}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
        {/* ================= PART 2 — PRE-NEW-YEAR 2027 ================= */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="text-center"
        >
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.26em] text-[#E6CB8E] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
            <span>
              {language === 'ne'
                ? 'भाग २ · डिसेम्बर २५, २०२६ → जनवरी १, २०२७'
                : 'Part 2 · December 25, 2026 → January 1, 2027'}
            </span>
          </p>

          <p className="mt-4 text-xs font-medium tracking-[0.3em] text-[#F2B8C8] uppercase sm:text-sm">
            COUNTING DOWN TO A NEW BEGINNING
          </p>

          <h2 className="font-display mt-2 text-balance text-3xl font-medium tracking-[0.06em] text-[#F6F1E7] sm:text-5xl">
            PRE-NEW-YEAR CELEBRATION 2027
          </h2>

          {/* Cinematic 2027 Display */}
          <div className="mt-6 flex flex-col items-center">
            <span
              aria-label="2027"
              className="font-display tabular-nums bg-gradient-to-b from-[#FFF8DF] via-[#E6CB8E] to-[#B68932] bg-clip-text text-8xl leading-none font-semibold tracking-[0.08em] text-transparent drop-shadow-[0_0_40px_rgba(217,182,104,0.48)] sm:text-[8.5rem]"
            >
              2027
            </span>
            <p className="mt-3 text-sm font-semibold tracking-[0.28em] text-[#F5DDA0] uppercase sm:text-base">
              2027 IS COMING...
            </p>
            <p className="mt-2 max-w-2xl text-xs font-medium tracking-[0.2em] text-[#E6DFD2] uppercase sm:text-sm">
              A NEW YEAR. A NEW MINDSET. A BETTER VERSION OF OURSELVES.
            </p>
          </div>

          {/* Live Countdown strictly to January 1, 2027 */}
          <div className="mx-auto mt-8 max-w-xl border border-[#D9B668]/35 bg-[#0B090A]/82 p-4 sm:p-5">
            <p className="mb-3 inline-flex items-center gap-2 text-[11px] tracking-[0.22em] text-[#D9B668] uppercase">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {countdown.isReached
                  ? language === 'ne'
                    ? '२०२७ को शुभारम्भ भइसकेको छ'
                    : 'January 1, 2027 Has Arrived'
                  : language === 'ne'
                  ? 'जनवरी १, २०२७ आउन बाँकी समय'
                  : 'Time Remaining Until January 1, 2027'}
              </span>
            </p>

            {countdown.isReached ? (
              <p className="font-display py-3 text-2xl font-medium text-[#F5DDA0] sm:text-3xl">
                WELCOME 2027
              </p>
            ) : (
              <div className="grid grid-cols-4 border border-[#D9B668]/25 bg-[#120B0E]/92">
                {[
                  { label: language === 'ne' ? 'दिन' : 'Days', val: countdown.days },
                  { label: language === 'ne' ? 'घण्टा' : 'Hours', val: countdown.hours },
                  { label: language === 'ne' ? 'मिनेट' : 'Mins', val: countdown.minutes },
                  { label: language === 'ne' ? 'सेकेन्ड' : 'Secs', val: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="border-r border-[#D9B668]/15 py-3.5 text-center last:border-r-0 sm:py-4"
                  >
                    <p className="font-display tabular-nums text-2xl font-semibold text-[#FFF4D6] sm:text-4xl">
                      {String(unit.val).padStart(2, '0')}
                    </p>
                    <p className="mt-0.5 text-[10px] tracking-[0.2em] text-[#B8A89A] uppercase">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={handleLaunchFireworks}
              className="inline-flex min-h-[48px] items-center gap-2 bg-gradient-to-r from-[#8C1D35] via-[#B42846] to-[#D9B668] px-6 text-xs font-semibold tracking-[0.16em] text-white uppercase shadow-[0_14px_34px_rgba(180,40,70,0.36)] transition-transform duration-300 hover:scale-[1.02]"
            >
              <Sparkles className="h-4 w-4 text-[#FFF4D1]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'सुनौलो आतिशबाजी सुरु गर्नुहोस्'
                  : 'Launch Golden Fireworks'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('our-new-beginning-2027')}
              className="inline-flex min-h-[48px] items-center gap-2 border border-[#D9B668]/50 bg-[#0B090A]/80 px-6 text-xs font-medium tracking-[0.16em] text-[#F6F1E7] uppercase transition-colors hover:border-[#D9B668] hover:bg-[#24070E]/90"
            >
              <span>
                {language === 'ne' ? 'हाम्रो नयाँ सुरुवात' : 'Our New Beginning'}
              </span>
              <ArrowDown className="h-4 w-4 text-[#D9B668]" aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {/* ================= PART 3 — OUR NEW BEGINNING ================= */}
        <motion.div
          id="our-new-beginning-2027"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: EASE }}
          className="mt-20 border border-[#D9B668]/35 bg-gradient-to-b from-[#1D0811]/90 via-[#0E090C]/92 to-[#140A10]/90 p-7 shadow-[0_28px_72px_rgba(0,0,0,0.68)] sm:mt-24 sm:p-12"
        >
          <div className="text-center">
            <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.26em] text-[#D9B668] uppercase">
              <Heart className="h-3.5 w-3.5 text-[#E86D8E]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'भाग ३ · हाम्रो नयाँ सुरुवात'
                  : 'Part 3 · Our New Beginning'}
              </span>
            </p>
            <h3 className="font-display mt-2 text-2xl font-medium text-[#FFF4DE] sm:text-4xl">
              {language === 'ne' ? 'नयाँ वर्ष, नयाँ आशा' : 'Our New Beginning'}
            </h3>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-10">
            {/* Exact Nepali Message */}
            <div className="border-t border-[#D9B668]/25 pt-6 md:border-t-0 md:border-r md:pt-0 md:pr-10">
              <p className="mb-3 text-[11px] font-medium tracking-[0.24em] text-[#D9B668]/85 uppercase">
                नेपाली संदेश
              </p>
              <p className="font-nepali whitespace-pre-line text-base leading-[1.95] text-[#FFF6E5] sm:text-lg">
{`पुराना गल्तीबाट सिक्दै,
आफूलाई सुधार्दै,
नयाँ सोच र नयाँ आशासहित
२०२७ तर्फ अगाडि बढौँ।

नयाँ वर्ष केवल पात्रो परिवर्तन होइन,
आफूलाई अझ राम्रो बनाउने एउटा नयाँ अवसर हो।`}
              </p>
            </div>

            {/* Exact English Message */}
            <div className="border-t border-[#D9B668]/25 pt-6 md:border-t-0 md:pt-0">
              <p className="mb-3 text-[11px] font-medium tracking-[0.24em] text-[#D9B668]/85 uppercase">
                English Reflection
              </p>
              <p className="font-display whitespace-pre-line text-lg leading-[1.8] font-normal italic text-[#F4EAE0] sm:text-xl">
{`Learning from yesterday,
improving ourselves,
and moving forward with new hope.

A new year is not just a change of calendar.
It is another opportunity to become a better version of ourselves.`}
              </p>
            </div>
          </div>

          {/* ================= FINAL GREETING ================= */}
          <div className="mt-10 border-t border-[#D9B668]/28 pt-9 text-center">
            <p className="text-xs font-medium tracking-[0.28em] text-[#E6CB8E] uppercase sm:text-sm">
              MERRY CHRISTMAS 2026
            </p>
            <p className="mt-1.5 text-xs font-medium tracking-[0.28em] text-[#F4B8CA] uppercase sm:text-sm">
              HAPPY PRE-NEW-YEAR 2027
            </p>

            <h4 className="font-display mt-5 text-3xl font-medium tracking-[0.14em] text-[#FFF6E6] sm:text-5xl">
              SUSHIL ❤️ SANJU
            </h4>
            <p className="mt-2 text-xs font-medium tracking-[0.34em] text-[#D9B668] uppercase sm:text-sm">
              TWO HEARTS, ONE JOURNEY
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('gifts-from-the-heart')}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/50 bg-[#0B090A]/80 px-5 text-xs font-medium tracking-[0.14em] text-[#F5DDA0] uppercase transition-colors hover:border-[#D9B668] hover:bg-[#2A0E19]"
              >
                <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {language === 'ne'
                    ? 'मुटुदेखिका उपहारहरू खोल्नुहोस्'
                    : 'Open Gifts From The Heart'}
                </span>
              </button>
              <button
                type="button"
                onClick={onContinueToLoveStory}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/28 bg-transparent px-5 text-xs font-medium tracking-[0.14em] text-[#DFD5C3] uppercase transition-colors hover:border-[#D9B668]/70 hover:text-white"
              >
                <span>
                  {language === 'ne'
                    ? 'हाम्रो प्रेम कथामा जानुहोस्'
                    : 'Enter Our Love Story'}
                </span>
                <ArrowDown className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
