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
        err instanceof Error
          ? err.message
          : language === 'ne'
          ? 'अहिले सन्देश सुरक्षित गर्न सकिएन।'
          : 'Unable to save reflection right now.'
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
            {language === 'ne'
              ? 'अन्तिम प्रमुख अध्याय · हाम्रो यात्रा २०२७'
              : 'Final Major Chapter · Our Journey 2027'}
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.2, ease: GALA_EASE }}
            className="font-display text-balance mt-5 text-4xl font-medium tracking-wide text-[#F6F1E7] sm:text-6xl lg:text-7xl"
          >
            {language === 'ne' ? 'हाम्रो यात्रा २०२७ ❤️' : 'OUR JOURNEY 2027 ❤️'}
          </motion.h1>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease: GALA_EASE }}
            className="font-nepali mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-[#E6CB8E] sm:text-xl"
          >
            {language === 'ne'
              ? '“२०२७ — मायालाई सुधार्दै, आफूलाई बदल्दै र नयाँ आशासहित अगाडि बढ्ने यात्रा।”'
              : '“2027 — A journey of love, self-improvement, new hopes and the possibility of a beautiful new beginning.”'}
          </motion.p>
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.48, ease: GALA_EASE }}
            className="font-display mt-3 text-lg italic text-[#DFD5C3] sm:text-xl"
          >
            {language === 'ne'
              ? 'मेरी क्रिसमस र ह्याप्पी न्यु इयर २०२७ — सञ्जु र सुशील'
              : 'Merry Christmas & Happy New Year 2027 · A Gentle New Chapter'}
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
                  ? 'फेरि उत्सव मनाऔं ❤️'
                  : "LET'S CELEBRATE ❤️"}
              </span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* Final Chapter: Complete 11-Section Editorial Narrative ("OUR JOURNEY 2027 ❤️") */}
      <section className="relative py-16 text-[#1D1214] sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#F5EFE4]"
        />
        <article className="relative z-10 mx-auto max-w-3xl px-5 sm:px-8">
          <CinemaReveal>
            <p className="text-xs tracking-[0.24em] text-[#521322] uppercase">
              {language === 'ne'
                ? 'सुशील र सञ्जु · ११ खण्डको इमान्दार आत्मअभिव्यक्ति'
                : 'Sushil & Sanju · Eleven Quiet Reflections'}
            </p>
            <h2 className="font-display mt-3 text-3xl font-medium text-[#1D1214] sm:text-5xl">
              {language === 'ne'
                ? 'दूरी, आत्मसुधार र २०२७ को नयाँ आशा'
                : 'Honesty, Growth, and Quiet Hope for 2027'}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#4B3639] sm:text-base">
              {language === 'ne'
                ? 'तलका शब्दहरू कुनै दबाब, अपेक्षा वा दोषारोपणका लागि होइनन्—केवल इमान्दार सम्मान, कृतज्ञता र खुला मनका साथ साझा गरिएका भावना हुन्।'
                : 'Every word below is written without pressure, guilt, or expectation—only with honesty, respect, and gratitude for everything genuine we lived.'}
            </p>
          </CinemaReveal>

          <div className="mt-12 space-y-14">
            {/* Section 01 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                01 · {language === 'ne' ? 'हिजोदेखि आजसम्मको हाम्रो कथा' : 'Our Story From Yesterday to Today'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'हिजोदेखि आजसम्मको हाम्रो कथा'
                  : 'Our Story From Yesterday to Today'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C] first-letter:font-display first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-5xl first-letter:leading-none first-letter:font-medium first-letter:text-[#521322]">
                {language === 'ne'
                  ? 'सञ्जु, २०२५ को सुरुवातदेखि आजसम्म हामीले जे–जति बितायौं—हाँसो, मौनता, यात्रा, गल्ती, सिकाइ र टाढा बसेर पनि मनमा बोकेर हिँडेको सम्झना—ती सब हाम्रो वास्तविक जीवनका हिस्सा हुन्। समय बित्दै गयो, परिस्थितिहरू बदलिए, तर मैले तिमीसँग बिताएका हरेक साँचो पललाई सम्मान र कृतज्ञताका साथ सम्झिरहन्छु।'
                  : 'Sanju, from the earliest moments of our story in 2025 to where we stand today, every laugh, silence, journey, mistake, lesson, and quiet memory across distance belongs to our real lived truth. Circumstances shifted and time moved forward, yet I continue to honor every honest moment we shared.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“मैले अन्तिम पटक हाम्रो सम्बन्धलाई जोगाउने मनले प्रयास गर्दैछु भनेको थिएँ। त्यो केवल शब्द थिएन, मेरो मनमा अझै बाँकी रहेको आशा थियो।”'
                    : '“I told you that I wanted to make one final sincere effort to save our relationship. It was not just a promise made with words. It came from the hope that I still carried in my heart.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 02 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                02 · {language === 'ne' ? 'तिमीप्रतिको मेरो माया' : 'My Love For You'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne' ? 'तिमीप्रतिको मेरो माया' : 'My Love For You'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'मेरो माया कुनै नाटक वा दिखावा होइन। शान्त समयमा, व्यस्त दिनमा र कठिन क्षणमा तिमीसँगको संवादले मलाई सधैं हल्का र सजीव बनाएको छ। मलाई सधैं एउटै जिज्ञासा लागिरहन्छ—हामी बोल्दा तिम्रो मनमा पनि कतै त्यस्तै न्यानोपन बाँकी छ कि?'
                  : 'My care for you has never been performance or fleeting emotion. In quiet evenings, busy days, and difficult seasons, speaking honestly with you always brought warmth and meaning to my heart. Do you ever feel something similar when we talk, or is this feeling only mine?'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“सञ्जु, तिम्रो मनमा अहिले पनि मेरो लागि केही भावना बाँकी छन्? हाम्रो सम्बन्धलाई फेरि नयाँ समझदारीका साथ अगाडि बढाउने इच्छा छ? छ भने खुलेर भन है। छैन भने पनि सत्य कुरा भन। म तिम्रो मनको कुरा सम्मानपूर्वक सुन्न चाहन्छु।”'
                    : '“Sanju, do any feelings for me still remain in your heart? Do you wish to move our relationship forward again with fresh understanding? If yes, please speak openly. If not, please tell me the truth too. I want to listen to your heart with complete respect.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 03 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                03 · {language === 'ne' ? 'दूरीले मायाको अर्थ तोक्न सक्दैन' : 'Distance Cannot Define Love'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'दूरीले मायाको अर्थ तोक्न सक्दैन'
                  : 'Distance Cannot Define Love'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'फरक देश, फरक समय र टाढाको बासले संवादलाई कहिलेकाहीँ गाह्रो बनाउँछ। गलतफहमी र मौनता दूरीले नै बढाउन सक्छ। तर मैले सिकेको सत्य के हो भने, दूरी आफैंले सम्बन्ध तोड्दैन—केवल दुवै जनाको प्रयास, धैर्य र इमान्दारी चाहिन्छ।'
                  : 'Different cities, time zones, and separate routines can make communication fragile and allow misunderstandings to grow quietly. Yet what I have learned is simple: physical distance alone does not define what two people mean to each other—shared effort, patience, and honesty do.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“शरीरको दूरीभन्दा मनको नजिकपन ठूलो हो। तर त्यो नजिकपन दुवैको प्रयास, विश्वास र इच्छाले मात्र सम्भव हुन्छ।”'
                    : '“Closeness of heart is greater than physical distance. Yet that closeness becomes possible only through both people’s effort, trust, and willingness.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 04 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                04 · {language === 'ne' ? 'मेरो राजनीतिक र सामाजिक यात्रा' : 'My Political Journey'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'मेरो राजनीतिक र सामाजिक यात्रा'
                  : 'My Political Journey'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'मेरो सार्वजनिक र राजनीतिक यात्रा सजिलो छैन। यसमा जिम्मेदारी, धैर्य, आलोचना, सिकाइ र निरन्तर आत्ममूल्यांकन छ। म कुनै ठूलो दाबी गर्न चाहन्नँ—केवल यति भन्न चाहन्छु कि समाजप्रतिको जिम्मेवारी निभाउँदै म अझ परिपक्व, संयमित र इमान्दार व्यक्ति बन्ने प्रयासमा छु।'
                  : 'My civic and political journey asks for patience, accountability, humility, and steady growth. I do not want to exaggerate achievements or make grand claims—I only wish to continue learning, serving responsibly, and becoming a calmer, more grounded person through honest effort.'}
              </p>
            </CinemaReveal>

            {/* Section 05 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                05 · {language === 'ne' ? 'मेरो जापानी भाषा र करियर यात्रा' : 'My Japanese Language and Career Journey'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'मेरो जापानी भाषा र करियर यात्रा'
                  : 'My Japanese Language and Career Journey'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'जापानी भाषा अध्ययन र भविष्यको करियर निर्माण मेरो लागि केवल परीक्षा वा लक्ष्य मात्र होइन—यो आफ्नो कमजोरीलाई जितेर अझ अनुशासित र सक्षम बन्ने संघर्ष हो। कठिनाइ र ढिलाइ आए पनि म हरेक दिन एक कदम अगाडि बढिरहेछु।'
                  : 'Studying the Japanese language and building a long-term career path is not merely a task or exam—it is a quiet daily discipline of overcoming setbacks, staying patient through delays, and becoming stronger step by step.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“म अहिले जहाँ छु, त्यो मेरो अन्तिम गन्तव्य होइन। म अझै सिक्दै छु, संघर्ष गर्दै छु र आफूलाई सुधार्दै छु।”'
                    : '“Where I stand today is not my final destination. I am still learning, persevering, and working to become better every day.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 06 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                06 · {language === 'ne' ? 'तिम्रो साथले मलाई अझ बलियो बनाउँछ' : 'Your Support Makes Me Stronger'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'तिम्रो साथले मलाई अझ बलियो बनाउँछ'
                  : 'Your Support Makes Me Stronger'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'जीवनको यात्रामा एउटै व्यक्ति सबै कुरा जान्ने हुँदैन। सम्मान, हौसला र आपसी विश्वासले मान्छेलाई कठिन दिनमा पनि उभिन सिकाउँछ। म केवल आफ्नो सपना मात्र होइन, तिम्रा सपना र खुसीहरूमा पनि इमान्दार साथ दिन चाहन्छु।'
                  : 'No one walks through life without moments of doubt. Mutual respect, quiet encouragement, and shared pride give us strength on ordinary and difficult days alike. Just as I hope to stand beside my own goals, I also deeply wish to cheer for your dreams and joy.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“म सफल हुँदा तिमीले मुस्कुराएर बधाई दिएको देख्न चाहन्छु। म असफल हुँदा मलाई फेरि प्रयास गर्न हौसला दिएको सुन्न चाहन्छु। अनि तिमीले पनि आफ्नो सपना पूरा गर्दा म तिम्रो खुसीको एउटा हिस्सा बन्न पाऊँ भन्ने चाहन्छु।”'
                    : '“When I succeed, I want to see you smile and congratulate me. When I stumble, I want to hear you encourage me to try again. And when you fulfill your own dreams, I hope I can be a genuine part of your happiness too.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 07 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                07 · {language === 'ne' ? 'म तिमीलाई मेरो अन्तिम माया बनाउन चाहन्छु' : 'I Want You To Be My Last Love'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'म तिमीलाई मेरो अन्तिम माया बनाउन चाहन्छु'
                  : 'I Want You To Be My Last Love'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'कसैलाई मन पराउनु भनेको उसलाई बाँध्नु होइन। मेरो चाहना तिम्रो स्वतन्त्रता, सपना र आत्मसम्मानलाई पूर्ण सम्मान गर्दै एउटै इमान्दार, शान्त र विश्वासिलो सम्बन्ध बनाउने हो—जहाँ दुवै जना मनदेखि सुरक्षित र खुसी महसुस गरून्।'
                  : 'True love is never about possession or control. My sincere wish is to honor your freedom, your dreams, and your peace—building a calm, trustworthy bond where both hearts genuinely choose one another with happiness and respect.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“मेरो चाहना तिमीलाई आफ्नो बनाउनु मात्र होइन, तिमीले पनि मनदेखि मलाई आफ्नो मान्न सक्ने सम्बन्ध बनाउनु हो।”'
                    : '“My wish is not merely to call you mine—it is to build a relationship where you can genuinely, wholeheartedly choose me as yours too.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 08 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                08 · {language === 'ne' ? 'कृपया मन खोलेर भन' : 'Please Speak Openly To Me'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne' ? 'कृपया मन खोलेर भन' : 'Please Speak Openly To Me'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'मौनताले कहिलेकाहीँ सत्यभन्दा धेरै गलतफहमी जन्माउँछ। यदि तिमी सहज महसुस गर्छौ भने, म यी कुराहरूमा तिम्रो इमान्दार विचार सुन्न चाहन्छु:'
                  : 'Silence often leaves more room for doubt than honesty ever does. Whenever you feel ready, I would truly value hearing your honest thoughts on these quiet questions:'}
              </p>
              <ol className="mt-5 space-y-2.5 border border-[#521322]/15 bg-[#EDE4D3]/55 p-5 text-sm leading-relaxed text-[#28191C] sm:text-[15px]">
                {(language === 'ne'
                  ? [
                      '१. अहिले तिम्रो मनमा हाम्रो बारेमा कस्तो भावना छ?',
                      '२. मेरा कुन गल्ती वा व्यवहारले तिमीलाई सबैभन्दा बढी दुखायो?',
                      '३. मैले आफूमा कुन कुरा अझ सुधार्न आवश्यक छ?',
                      '४. तिम्रो लागि एक स्वस्थ र खुसी सम्बन्धको अर्थ के हो?',
                      '५. दूरीमा हुँदा हामी कसरी अझ राम्रो संवाद र विश्वास कायम गर्न सक्छौं?',
                      '६. आउँदा वर्षहरूमा तिमी आफ्ना कस्ता सपना र लक्ष्य पूरा गर्न चाहन्छौ?',
                      '७. के तिमी फेरि एकपटक नयाँ समझदारीसहित सुरुवात गर्ने सोच राख्छौ?',
                    ]
                  : [
                      '1. How do you honestly feel about us right now?',
                      '2. Which mistakes or moments from my side hurt you the most?',
                      '3. What should I genuinely improve in myself moving forward?',
                      '4. What does a healthy, peaceful relationship look like to you?',
                      '5. How could we communicate more thoughtfully across distance?',
                      '6. What dreams and goals matter most to you in the coming years?',
                      '7. Do you see space for a fresh beginning built on new understanding?',
                    ]
                ).map((q) => (
                  <li key={q} className="font-nepali">
                    {q}
                  </li>
                ))}
              </ol>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“म तिमीबाट पूर्णता खोजिरहेको छैनँ। म पनि पूर्ण मान्छे होइन। तर हामी दुवैले एकअर्कालाई सुन्न, बुझ्न र सम्मान गर्न सिक्यौँ भने सम्बन्ध अझ राम्रो हुन सक्छ भन्ने विश्वास गर्छु।”'
                    : '“I am not asking for perfection from you. I am not perfect either. Yet I believe that if we both learn to listen, understand, and respect each other, a relationship can grow far stronger.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 09 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                09 · {language === 'ne' ? 'भगवान् साक्षी राखेर एउटा वाचा' : 'A Promise Before God'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'भगवान् साक्षी राखेर एउटा वाचा'
                  : 'A Promise Before God'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'यो कुनै बोझ वा शर्त होइन—यो केवल मेरो आफ्नै इमान्दार संकल्प हो, जसमा तिम्रो कुनै बाध्यता छैन।'
                  : 'This is not a condition or burden placed upon you—only my own quiet personal commitment, offered freely with zero pressure.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“भगवान् साक्षी राखेर म आफ्नो मनको एउटा कुरा भन्न चाहन्छु। म तिमीप्रतिको आफ्नो माया साँचो राख्नेछु। तिम्रो सम्मान गर्नेछु। तिमीलाई बुझ्ने प्रयास गर्नेछु। हाम्रो सम्बन्धलाई राम्रो बनाउन सक्ने हरेक सकारात्मक प्रयास गर्नेछु।”'
                    : '“With God as my witness, I want to speak one truth from my heart. I will keep my love for you sincere. I will respect you. I will try to understand you. And I will make every positive effort I can to care for what we build.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 10 */}
            <CinemaReveal className="border-t border-[#521322]/20 pt-8">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                10 · {language === 'ne' ? 'म आफ्नो भविष्य निर्माण गरिरहनेछु' : 'I Will Keep Building My Future'}
              </p>
              <h3 className="font-display mt-2 text-2xl font-medium text-[#1D1214] sm:text-3xl">
                {language === 'ne'
                  ? 'म आफ्नो भविष्य निर्माण गरिरहनेछु'
                  : 'I Will Keep Building My Future'}
              </h3>
              <p className="mt-4 text-base leading-[1.9] text-[#28191C]">
                {language === 'ne'
                  ? 'स्वस्थ माया त्यो हो, जसमा दुई जना नै आ–आफ्नो कर्तव्य र सपना पूरा गर्दै अझ परिपक्व बन्दै जान्छन्। म आफ्नो पढाइ, काम र जिम्मेदारीमा निरन्तर अघि बढिरहनेछु।'
                  : 'Healthy love allows both people to keep growing, fulfilling their duties, and maturing into better versions of themselves. I will keep building my studies, career, and responsibilities with quiet determination.'}
              </p>
              <blockquote className="mt-6 border-l-2 border-[#521322] bg-[#EDE4D3]/75 px-5 py-4">
                <p className="font-nepali text-base leading-relaxed text-[#521322] sm:text-lg">
                  {language === 'ne'
                    ? '“म तिम्रो प्रतीक्षामा आफ्नो जीवन रोक्ने छैनँ, तर तिमीले पनि मनबाट चाह्यौ भने मेरो जीवनको सबैभन्दा सुन्दर यात्रामा तिम्रो लागि ठाउँ सधैँ विशेष रहनेछ।”'
                    : '“I will not put my life on pause while waiting—yet if your heart truly wishes it too, there will always remain a special place for you in the most meaningful journey of my life.”'}
                </p>
              </blockquote>
            </CinemaReveal>

            {/* Section 11 */}
            <CinemaReveal className="border-t-2 border-[#521322]/30 pt-10">
              <p className="tabular-nums text-xs tracking-[0.26em] text-[#8E6A26] uppercase">
                11 · {language === 'ne' ? '२०२७ मा हाम्रो नयाँ सुरुवात' : 'Our New Beginning In 2027'}
              </p>
              <h3 className="font-display mt-2 text-3xl font-medium text-[#1D1214] sm:text-4xl">
                {language === 'ne'
                  ? '२०२७ मा हाम्रो नयाँ सुरुवात'
                  : 'Our New Beginning In 2027'}
              </h3>

              <div className="mt-6 space-y-5 border border-[#521322]/25 bg-[#EDE4D3]/75 p-6 text-center sm:p-8">
                {language === 'ne' ? (
                  <p className="font-nepali text-lg leading-[1.95] text-[#2B171B] sm:text-xl">
                    “सञ्जु, २०२५ मा सुरु भएको हाम्रो कथा सजिलो थिएन, तर त्यो कथा सधैँ मेरो मनको नजिक रह्यो। २०२७ आउँदै गर्दा म पुरानो गल्ती बोकेर होइन, त्यसबाट सिकेर, अझ परिपक्व भएर र अझ राम्रो मान्छे बनेर अगाडि बढ्न चाहन्छु। यदि तिम्रो मनमा पनि अझै सानो आशा बाँकी छ भने, आऊ, हामी फेरि एकपटक इमान्दारी, सम्मान र नयाँ समझदारीका साथ कुरा गरौं। क्रिसमसको शुभकामना तथा नयाँ वर्ष २०२७ को हार्दिक मंगलमय शुभकामना।”
                  </p>
                ) : (
                  <p className="font-display text-xl leading-[1.75] text-[#2B171B] sm:text-2xl">
                    “Sanju, our story that began in 2025 was not always easy, yet it has always remained close to my heart. As 2027 approaches, I do not want to carry old mistakes forward—I want to learn from them, grow stronger, and move ahead as a better person. If even a small hope still lives in your heart, let us speak openly once again with honesty, respect, and fresh understanding. Merry Christmas and Happy New Year 2027.”
                  </p>
                )}

                <p className="border-t border-[#521322]/20 pt-5 font-display text-lg italic text-[#521322] sm:text-xl">
                  {language === 'ne'
                    ? 'माया, आशा र अझै देखिरहेको सुन्दर भविष्यको कामनासहित — सुशील ❤️'
                    : 'With Love, Hope & A Future I Still Dream Of. — Sushil ❤️'}
                </p>
              </div>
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
                {language === 'ne' ? 'अनलाइन उत्सव निमन्त्रणा' : 'Online Celebration Invitation'}
              </span>
            </div>
            <h3 className="font-display mt-3 text-3xl text-[#F6F1E7]">
              {language === 'ne' ? 'नयाँ वर्ष २०२७ साँझको भिडियो भेट' : 'New Year 2027 Evening Call'}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
              {language === 'ne'
                ? 'हामीले बाँचेका पलहरूको सम्मान गर्न, खुलेर कुरा गर्न र दयालु मनले २०२७ लाई स्वागत गर्न समयको दूरी पार गर्ने एक शान्त, दबाबरहित भिडियो भेट।'
                : 'A quiet, pressure-free video toast across time zones to honor what we lived, speak openly, and welcome 2027 with kindness.'}
            </p>
            <div className="mt-6 space-y-2 border-t border-[#D9B668]/20 pt-5 text-xs text-[#DFD5C3]">
              <p>
                <span className="text-[#D9B668]">
                  {language === 'ne' ? 'अवसर:' : 'Occasion:'}
                </span>{' '}
                {language === 'ne' ? 'क्रिसमस र नयाँ वर्ष २०२७' : 'Christmas & New Year 2027'}
              </p>
              <p>
                <span className="text-[#D9B668]">
                  {language === 'ne' ? 'माध्यम:' : 'Format:'}
                </span>{' '}
                {language === 'ne'
                  ? 'निजी अनलाइन भिडियो भेट (दुई मन)'
                  : 'Private Online Video Gathering (Two Hearts)'}
              </p>
              <p>
                <span className="text-[#D9B668]">
                  {language === 'ne' ? 'भाव:' : 'Spirit:'}
                </span>{' '}
                {language === 'ne'
                  ? 'इमान्दार संवाद, न्यानोपन, शून्य दबाब'
                  : 'Honest conversation, warmth, zero pressure'}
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
              {language === 'ne'
                ? 'सुशील र सञ्जु दुवैले आउँदो वर्षका लागि आफ्नो विचार वा शुभकामना लेख्न सक्छन्।'
                : 'Both Sushil and Sanju may leave a thoughtful reflection or wish for the coming year.'}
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
                    {language === 'ne' ? (name === 'Sushil' ? 'सुशील' : 'सञ्जु') : name}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  language === 'ne'
                    ? '२०२७ का लागि कुनै सम्झना, विचार वा शान्त शुभकामना लेख्नुहोस्...'
                    : 'Write a memory, thought, or quiet wish for 2027...'
                }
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
                <span>
                  {submitting
                    ? language === 'ne'
                      ? 'सुरक्षित हुँदै...'
                      : 'Saving...'
                    : language === 'ne'
                    ? 'नोट साझा गर्नुहोस्'
                    : 'Share Note'}
                </span>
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
