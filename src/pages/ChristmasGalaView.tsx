import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Calendar, Send, Sparkles } from 'lucide-react';
import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import winterGalaImg from '../assets/images/atmosphere_winter_gala_1797568163911.jpg';
import { AmbientMotes, CinemaReveal } from '../components/CinemaMotion';
import { HopeNote, Language } from '../types/story';

gsap.registerPlugin(ScrollTrigger);

interface ChristmasGalaViewProps {
  language: Language;
  hopes: HopeNote[];
  onAddHope: (author: 'Sushil' | 'Sanju', message: string) => Promise<void>;
  onCelebrate: () => void;
}

const GALA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SNOWFLAKES = [
  { id: 1, left: '6%', delay: 0, duration: 11, size: 3 },
  { id: 2, left: '15%', delay: 2.1, duration: 13, size: 2 },
  { id: 3, left: '24%', delay: 4.5, duration: 10, size: 3 },
  { id: 4, left: '35%', delay: 1.2, duration: 14, size: 2 },
  { id: 5, left: '47%', delay: 3.3, duration: 12, size: 3 },
  { id: 6, left: '58%', delay: 0.7, duration: 11, size: 2 },
  { id: 7, left: '69%', delay: 2.9, duration: 13, size: 3 },
  { id: 8, left: '78%', delay: 5.0, duration: 12, size: 2 },
  { id: 9, left: '88%', delay: 1.7, duration: 10, size: 3 },
  { id: 10, left: '94%', delay: 3.8, duration: 14, size: 2 },
];

const TREE_ORNAMENTS = [
  { cx: 40, cy: 44, delay: 0 },
  { cx: 31, cy: 60, delay: 0.6 },
  { cx: 49, cy: 62, delay: 1.1 },
  { cx: 26, cy: 76, delay: 0.4 },
  { cx: 40, cy: 75, delay: 1.4 },
  { cx: 54, cy: 77, delay: 0.8 },
];

function getCountdownTo2027() {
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

export function ChristmasGalaView({
  language,
  hopes,
  onAddHope,
  onCelebrate,
}: ChristmasGalaViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [countdown, setCountdown] = useState(getCountdownTo2027);
  const [author, setAuthor] = useState<'Sushil' | 'Sanju'>('Sushil');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const bannerRef = useRef<HTMLElement | null>(null);
  const bannerImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getCountdownTo2027()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useLayoutEffect(() => {
    if (prefersReducedMotion || !bannerRef.current || !bannerImgRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bannerImgRef.current,
        { scale: 1.06, yPercent: 0 },
        {
          scale: 1.14,
          yPercent: 12,
          ease: 'none',
          scrollTrigger: {
            trigger: bannerRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, bannerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    setNoteError(null);
    try {
      await onAddHope(author, message.trim());
      setMessage('');
    } catch (err) {
      setNoteError(
        err instanceof Error ? err.message : 'Unable to save reflection right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative overflow-hidden text-[#F6F1E7]">
      {/* Opening Winter Candlelight Gala Banner */}
      <section
        ref={bannerRef}
        className="relative min-h-[82vh] overflow-hidden border-b border-[#D9B668]/20 py-20 sm:py-28"
      >
        <img
          ref={bannerImgRef}
          src={winterGalaImg}
          alt="Warm glowing taper candles and winter evergreen table setting"
          referrerPolicy="no-referrer"
          className="absolute inset-0 z-0 h-full w-full object-cover opacity-50 will-change-transform"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-gradient-to-b from-[#0B090A]/82 via-[#16080C]/68 to-[#0B090A]/90"
        />
        <div
          aria-hidden="true"
          className="cinema-vignette pointer-events-none absolute inset-0 z-0"
        />

        <AmbientMotes density="subtle" />

        {/* Gentle snowfall (compositor transform/opacity only, respects reduced-motion) */}
        {!prefersReducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            {SNOWFLAKES.map((flake) => (
              <motion.span
                key={flake.id}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 740, opacity: [0, 0.55, 0] }}
                transition={{
                  duration: flake.duration,
                  repeat: Infinity,
                  delay: flake.delay,
                  ease: 'linear',
                }}
                style={{
                  left: flake.left,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                }}
                className="absolute top-0 rounded-full bg-[#F6F1E7]/75"
              />
            ))}
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-8">
          {/* Minimalist Architectural Christmas Tree SVG with warm twinkling ornaments */}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 80 96"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: GALA_EASE }}
            className="mx-auto mb-8 h-24 w-20 text-[#D9B668]"
            fill="none"
          >
            <path
              d="M40 8 L42.5 14 L49 14.5 L44 18.5 L45.5 25 L40 21.5 L34.5 25 L36 18.5 L31 14.5 L37.5 14 Z"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <path d="M40 26 L22 50 H58 Z" stroke="currentColor" strokeWidth="1.1" />
            <path d="M40 40 L16 68 H64 Z" stroke="currentColor" strokeWidth="1.1" />
            <path d="M40 54 L12 84 H68 Z" stroke="currentColor" strokeWidth="1.1" />
            <line x1="40" y1="84" x2="40" y2="94" stroke="currentColor" strokeWidth="1.3" />
            {TREE_ORNAMENTS.map((orn, idx) =>
              prefersReducedMotion ? (
                <circle key={idx} cx={orn.cx} cy={orn.cy} r="1.8" fill="#E6CB8E" />
              ) : (
                <motion.circle
                  key={idx}
                  cx={orn.cx}
                  cy={orn.cy}
                  r="1.8"
                  fill="#E6CB8E"
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  transition={{
                    duration: 2.8,
                    repeat: Infinity,
                    delay: orn.delay,
                    ease: 'easeInOut',
                  }}
                />
              )
            )}
          </motion.svg>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: GALA_EASE }}
            className="text-xs tracking-[0.3em] text-[#D9B668] uppercase"
          >
            {language === 'ne' ? 'अध्याय २३ · अन्तिम अध्याय' : 'Chapter 23 · Final Chapter'}
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.2, ease: GALA_EASE }}
            className="font-display text-balance mt-5 text-4xl font-medium tracking-wide text-[#F6F1E7] sm:text-6xl lg:text-7xl"
          >
            MERRY CHRISTMAS, SANJU
          </motion.h1>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease: GALA_EASE }}
            className="font-display mt-3 text-2xl tracking-wider text-[#E6CB8E] sm:text-3xl"
          >
            HAPPY NEW YEAR 2027
          </motion.p>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.48, ease: GALA_EASE }}
            className="font-display mt-4 text-xl italic text-[#DFD5C3] sm:text-2xl"
          >
            CAN WE BEGIN AGAIN?
          </motion.p>

          {/* Live New Year 2027 Countdown */}
          {!countdown.isReached && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.6, ease: GALA_EASE }}
              className="mx-auto mt-10 grid max-w-lg grid-cols-4 border border-[#D9B668]/35 bg-[#0B090A]/80 shadow-[0_14px_40px_rgba(0,0,0,0.55)] backdrop-blur-md"
            >
              {[
                { label: language === 'ne' ? 'दिन' : 'Days', val: countdown.days },
                { label: language === 'ne' ? 'घण्टा' : 'Hours', val: countdown.hours },
                { label: language === 'ne' ? 'मिनेट' : 'Minutes', val: countdown.minutes },
                { label: language === 'ne' ? 'सेकेन्ड' : 'Seconds', val: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="border-r border-[#D9B668]/15 py-4 last:border-r-0"
                >
                  <p className="font-display tabular-nums text-2xl text-[#F6F1E7] sm:text-3xl">
                    {String(unit.val).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-[11px] tracking-widest text-[#A8998C] uppercase">
                    {unit.label}
                  </p>
                </div>
              ))}
            </motion.div>
          )}
          {/* Celebrate Our Memories Trigger */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.72, ease: GALA_EASE }}
            className="mt-8 flex justify-center"
          >
            <button
              type="button"
              onClick={onCelebrate}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#D9B668]/45 bg-[#3B0D18]/75 px-6 py-2.5 text-xs font-medium tracking-wider text-[#E6CB8E] uppercase backdrop-blur-md transition-colors hover:border-[#D9B668] hover:bg-[#4E1422] hover:text-[#F6F1E7]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
              <span>
                {language === 'ne'
                  ? 'सम्झनाहरूको उत्सव मनाऔं'
                  : 'Celebrate Our Memories'}
              </span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* Final Chapter Sincere Letter */}
      <section className="relative py-16 text-[#1D1214] sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#F5EFE4]"
        />
        <article className="relative z-10 mx-auto max-w-prose px-5 sm:px-8">
          <CinemaReveal>
            <p className="text-xs tracking-[0.24em] text-[#521322] uppercase">
              {language === 'ne'
                ? 'नयाँ वर्ष २०२७ को इमान्दार पत्र'
                : 'A Sincere Note for Christmas & New Year 2027'}
            </p>

            <h2 className="font-display mt-3 text-3xl font-medium text-[#1D1214] sm:text-4xl">
              {language === 'ne'
                ? 'दूरी, आत्मस्वीकृति र नयाँ सुरुवातको शान्त अनुरोध'
                : 'Across the Distance, With Honesty and Gratitude'}
            </h2>
          </CinemaReveal>

          <div className="mt-8 space-y-6 text-base leading-[1.9] text-[#1D1214] sm:text-[17px]">
            <CinemaReveal delay={0.04}>
              <p className="first-letter:font-display first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:text-5xl first-letter:leading-none first-letter:font-medium first-letter:text-[#521322]">
                Sanju, as this year closes and we stand at the threshold of 2027, I know how real the distance between us has been—both the miles across the world and the quiet spaces left by words that came too late or landed imperfectly.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.08}>
              <p>
                First, I want to thank you without condition for the memories we genuinely lived. Every quiet meeting, shared festival, message across time zones, and moment of care remains something I hold with deep gratitude. None of that is diminished by time or silence.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.12}>
              <p>
                Looking back honestly, I do not hide from my own mistakes. There were moments when I misunderstood, reacted out of impatience or fear, or failed to express what was in my heart with the calmness and clarity you deserved. Whatever hurt came from my shortcomings belongs solely to me to acknowledge and learn from.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.16}>
              <p>
                I am working every day to become a steadier, better person—not to impress from afar, nor to offer grand promises I cannot guarantee, but because real growth has to be lived quietly through action. Alongside my continuing political journey and civic commitments, I am dedicating myself with discipline to Japanese language studies and long-term career preparation, persevering through setbacks step by step.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.2}>
              <p>
                This digital book asks nothing heavy of you. There is no pressure, no expectation, and no guilt. If you feel comfortable, I would truly value a calm, open conversation—to speak honestly, to listen without defensiveness, and to share an online Christmas and New Year 2027 celebration together across the screen.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.24}>
              <p>
                And if—only if—both of our hearts genuinely wish to, I hope we can walk into 2027 with fresh clarity and begin again, gently and truthfully.
              </p>
            </CinemaReveal>
            <CinemaReveal delay={0.28}>
              <blockquote className="mt-8 border-y border-[#521322]/25 py-6 text-center">
                <p className="font-nepali text-lg leading-relaxed text-[#521322]">
                  क्रिसमस र नयाँ वर्ष २०२७ को हार्दिक शुभकामना, सञ्जु। यदि दुवैको मन साँच्चै चाहन्छ भने, आउँदो वर्ष हामी खुलेर र इमान्दारीपूर्वक फेरि सुरु गरौंला।
                </p>
              </blockquote>
            </CinemaReveal>
          </div>
        </article>
      </section>

      {/* Online Celebration Invitation & Shared Memories/Hopes */}
      <section className="relative z-10 mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-22">
        <div className="grid gap-10 lg:grid-cols-12">
          <CinemaReveal className="relative overflow-hidden border border-[#D9B668]/30 bg-gradient-to-br from-[#24070E] to-[#13080C] p-8 lg:col-span-5">
            <div className="flex items-center gap-2 text-[#D9B668]">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs tracking-[0.2em] uppercase">
                Online Celebration Invitation
              </span>
            </div>
            <h3 className="font-display mt-3 text-3xl text-[#F6F1E7]">
              New Year 2027 Evening Call
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
              A quiet, pressure-free video toast across time zones to honor what we lived, speak openly, and welcome 2027 with kindness.
            </p>
            <div className="mt-6 space-y-2 border-t border-[#D9B668]/20 pt-5 text-xs text-[#DFD5C3]">
              <p>
                <span className="text-[#D9B668]">Occasion:</span> Christmas &amp; New Year 2027
              </p>
              <p>
                <span className="text-[#D9B668]">Format:</span> Private Online Video Gathering (Two Hearts)
              </p>
              <p>
                <span className="text-[#D9B668]">Spirit:</span> Honest conversation, warmth, zero pressure
              </p>
            </div>
          </CinemaReveal>

          {/* Share Memories & Hopes for 2027 */}
          <CinemaReveal delay={0.08} className="border border-[#D9B668]/25 bg-[#140C0E] p-8 lg:col-span-7">
            <h3 className="font-display text-2xl text-[#F6F1E7]">
              {language === 'ne'
                ? '२०२७ का सम्झना र आशाहरू साझा गर्नुहोस्'
                : 'Share a Memory or Hope for 2027'}
            </h3>
            <p className="mt-1 text-xs text-[#A8998C]">
              Both Sushil and Sanju may leave a thoughtful reflection or wish for the coming year.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="flex gap-2">
                {(['Sushil', 'Sanju'] as const).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setAuthor(name)}
                    className={`min-h-[38px] border px-4 text-xs font-medium transition-colors ${
                      author === name
                        ? 'border-[#D9B668] bg-[#D9B668] text-[#0B090A]'
                        : 'border-[#D9B668]/30 text-[#DFD5C3] hover:border-[#D9B668]/60'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a memory, thought, or quiet wish for 2027..."
                className="w-full border border-[#D9B668]/25 bg-[#0B090A] p-3.5 text-sm text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
              />

              {noteError && (
                <p className="border border-red-400/40 bg-red-950/50 p-3 text-xs text-red-200">
                  {noteError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-5 py-2.5 text-xs font-semibold text-[#0B090A] transition-colors hover:bg-[#E6CB8E] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? 'Saving...' : 'Share Note'}</span>
              </button>
            </form>

            {hopes.length > 0 && (
              <div className="mt-7 space-y-3 border-t border-[#D9B668]/15 pt-5">
                {hopes.map((note) => (
                  <div
                    key={note.id}
                    className="border border-[#D9B668]/15 bg-[#0B090A] p-4"
                  >
                    <p className="text-xs text-[#D9B668]">
                      {note.author} · <span className="tabular-nums">{note.createdAt}</span>
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#DFD5C3]">
                      {note.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CinemaReveal>
        </div>
      </section>
    </div>
  );
}
