import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Feather, MailOpen } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import archivalDeskImg from '../assets/images/atmosphere_archival_desk_1797568163227.jpg';
import { ArchivalMediaFrame, CinemaReveal } from '../components/CinemaMotion';
import { DirectPhotoImage } from '../components/MediaGalleryPrimitives';
import { Language, MemoryRecord, PageId } from '../types/story';

gsap.registerPlugin(ScrollTrigger);

interface OurLettersViewProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  onNavigate: (page: PageId) => void;
}

interface VerifiedCorrespondence {
  id: string;
  dateLabel: string;
  dateLabelNe: string;
  titleEn: string;
  titleNe: string;
  sourceRef: string;
  sourceRefNe: string;
  bodyEn: string;
  bodyNe: string;
  quoteNe: string;
}

const LETTERS_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const VERIFIED_LETTERS: VerifiedCorrespondence[] = [
  {
    id: 'airport-letter',
    dateLabel: 'Departure Night · 11:00 PM Flight',
    dateLabelNe: 'बिदाइ रात · राती ११:०० बजेको उडान',
    titleEn: 'Sanju’s Airport Farewell Letter',
    titleNe: 'एयरपोर्टमा सञ्जुले दिएको बिदाइ चिठी',
    sourceRef: 'Manuscript Pages 22 & 31',
    sourceRefNe: 'मूल दस्तावेज पृष्ठ २२ र ३१',
    quoteNe: '“म तिमी बिना अपूर्ण छु”',
    bodyEn:
      'On the evening she departed abroad, Sanju handed Sushil a letter at the airport. It was not ordinary paper—her handwriting expressed gratitude for their relationship, praise for Sushil’s steady support during her visa preparation, faith in their bond, and a promise to return. Sushil kept it neatly arranged and reread it whenever distance felt heavy.',
    bodyNe:
      'बिदेश जान लागेकी दिन एयरपोर्टमा उनले एक चिठी दिएकी थिइन्। त्यो साधारण कागज मात्र थिएन—उनले हाम्रो सम्बन्धको कदर गरेकी थिइन्, मेरो साथको प्रशंसा गरेकी थिइन्, र भविष्यमा फर्केर आउने वाचा लेखेकी थिइन्। त्यही शब्दहरूले आजसम्म मलाई पूर्ण रूपमा टुट्न दिएनन्।',
  },
  {
    id: 'email-reconciliation',
    dateLabel: 'Long Distance Reflection',
    dateLabelNe: 'लामो दूरीबीचको आत्मसमीक्षा',
    titleEn: 'Honest Email Across the Distance',
    titleNe: 'दूरीबीच लेखिएको इमान्दार इमेल',
    sourceRef: 'Manuscript Page 10',
    sourceRefNe: 'मूल दस्तावेज पृष्ठ १०',
    quoteNe: '“All the best, You can do it ❤”',
    bodyEn:
      'During a period of hurt and misunderstanding after painful remarks, Sushil wrote plainly by email about having patiently forgiven earlier mistakes while being judged harshly for one error of his own. In reply, Sanju sent a brief note of encouragement—“All the best, You can do it ❤”—which lightened his heart as he awaited his Malta interview and Loksewa results.',
    bodyNe:
      'एक–अर्काको गल्ती र पीडाबीच मैले इमेल मार्फत मनको कुरा लेखेँ। त्यसपछि सञ्जुले “All the best, You can do it ❤” भनेर प्रतिक्रिया दिइन्, जसले माल्टा अन्तर्वार्ता र लोकसेवाको नतिजा कुरिरहेको मेरो मनलाई धेरै हौसला दियो।',
  },
  {
    id: 'valentine-messages',
    dateLabel: 'Valentine’s Week · Feb 7–14',
    dateLabelNe: 'भ्यालेन्टाइन सप्ताह · फेब्रुअरी ७–१४',
    titleEn: 'Messages Written for the Seven Days Website',
    titleNe: 'भ्यालेन्टाइन सप्ताह वेबसाइट र सन्देशहरू',
    sourceRef: 'Manuscript Pages 29–30 & 41–43',
    sourceRefNe: 'मूल दस्तावेज पृष्ठ २९–३० र ४१–४३',
    quoteNe: '“Distance ले हामी टाढा भए पनि, मेरो माया तिमी सँगै छ।”',
    bodyEn:
      'Starting two days before Valentine’s Day, Sushil built dedicated pages from Rose Day to Valentine’s Day (sentwithlove.netlify.app/u/dEftCUByAY/...) filled with their memories, Rose Day greetings, and an unguarded Propose Day confession that choosing her was still his confident choice.',
    bodyNe:
      'भ्यालेन्टाइन आउनु दुई दिनअघि नै मैले Rose Day देखि Valentine’s Day सम्म अलग–अलग पृष्ठ भएको वेबसाइट बनाएँ, ताकी दूरी हुँदाहुँदै पनि भिडियो कलमा सँगै बसेर ती यादहरू खोल्न सकियोस्।',
  },
  {
    id: 'complete-chronicle-letter',
    dateLabel: 'Final Manuscript Address',
    dateLabelNe: 'अन्तिम दस्तावेज सम्बोधन',
    titleEn: 'The 55-Page Email: Heart & Reason',
    titleNe: '५५ पृष्ठको सम्पूर्ण मनको कथा',
    sourceRef: 'Manuscript Pages 53–55',
    sourceRefNe: 'मूल दस्तावेज पृष्ठ ५३–५५',
    quoteNe: '“यो सायद मेरो अन्तिम प्रयास हो — तिमीलाई गुमाउन नचाहने मन र आफैँलाई बचाउन चाहने बुद्धि बीचको।”',
    bodyEn:
      'After waiting seven silent days without pushing, Sushil gathered every joy, date, misunderstanding, and reflection into over fifty written pages to hand over transparently by email—not to accuse or force, but to honor what they shared and accept with dignity whatever decision her heart made.',
    bodyNe:
      'सात दिनको मौन प्रतीक्षापछि मैले सुरुदेखि अन्तिमसम्मका सबै खुसी, पीडा, गल्ती र सम्झनाहरू ५० पानाभन्दा बढीको कथामा उतारेर इमेल मार्फत बुझाउने निर्णय गरेँ—जबरजस्ती गर्न होइन, तर मनका कुनै कुरा बाँकी नराख्न।',
  },
];

export function OurLettersView({
  language,
  publishedMemories,
  onNavigate,
}: OurLettersViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [openedIds, setOpenedIds] = useState<Record<string, boolean>>({});
  const deskSectionRef = useRef<HTMLElement | null>(null);
  const deskImgRef = useRef<HTMLImageElement | null>(null);

  const letterMemories = publishedMemories.filter((m) => m.category === 'Letters');

  useLayoutEffect(() => {
    if (prefersReducedMotion || !deskSectionRef.current || !deskImgRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        deskImgRef.current,
        { scale: 1.06, yPercent: -4 },
        {
          scale: 1.12,
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: deskSectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, deskSectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const toggleLetter = (id: string) => {
    setOpenedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="relative min-h-screen text-[#F6F1E7]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#140B0E]/78"
      />
      {/* Archival Desk Intro Split */}
      <section ref={deskSectionRef} className="relative z-10 overflow-hidden border-b border-[#D9B668]/20">
        <div className="mx-auto grid max-w-6xl items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:col-span-6 lg:py-24">
            <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
              {language === 'ne' ? '०६ · पत्राचार र शब्दहरू' : '06 · Correspondence & Keepsakes'}
            </p>
            <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
              {language === 'ne' ? 'हाम्रा पत्रहरू' : 'Our Letters'}
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#DFD5C3]">
              {language === 'ne'
                ? 'मनका गहिरा भावना, एयरपोर्टको चिठी, इमेल र कहिल्यै बिर्सन नसकिने सन्देशहरूको सुरक्षित संकलन।'
                : 'Personal letters, emails, and quiet written words from the verified chronicle—each held behind a wax-sealed archival envelope.'}
            </p>
          </div>

          <div className="relative min-h-[290px] overflow-hidden border-t border-[#D9B668]/15 lg:col-span-6 lg:border-t-0 lg:border-l">
            <img
              ref={deskImgRef}
              src={archivalDeskImg}
              alt="Blank archival cotton stationery paper, brass fountain pen, and wax seal on dark walnut desk"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover will-change-transform"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#140B0E]/75 via-[#140B0E]/15 to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Verified Manuscript Letters + Uploaded Letter Memories */}
      <section className="relative z-10 mx-auto max-w-4xl space-y-12 px-5 py-16 sm:px-8 sm:py-20">
        {letterMemories.length > 0 && (
          <div className="space-y-6">
            <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
              {language === 'ne' ? 'अपलोड गरिएका मौलिक पत्रहरू' : 'Uploaded Original Letters'}
            </p>
            {letterMemories.map((letter) => {
              const isOpen = !!openedIds[letter.id];
              return (
                <div
                  key={letter.id}
                  className="overflow-hidden border border-[#D9B668]/25 bg-[#1D0F13]"
                >
                  <button
                    type="button"
                    onClick={() => toggleLetter(letter.id)}
                    className="flex w-full items-center justify-between gap-4 p-6 text-left transition-colors hover:bg-[#24070E]"
                  >
                    <div>
                      <p className="tabular-nums text-xs tracking-widest text-[#D9B668] uppercase">
                        {letter.eventDate}
                        {letter.location ? ` · ${letter.location}` : ''}
                      </p>
                      <h2 className="font-display mt-1 text-2xl text-[#F6F1E7]">
                        {letter.title}
                      </h2>
                    </div>
                    <span className="inline-flex min-h-[40px] shrink-0 items-center gap-2 border border-[#D9B668]/40 px-4 text-xs text-[#E6CB8E]">
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isOpen
                          ? language === 'ne'
                            ? 'पत्र बन्द गर्नुहोस्'
                            : 'Fold Letter'
                          : language === 'ne'
                          ? 'खोलिहेर्नुहोस्'
                          : 'Unseal Letter'}
                      </span>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', y: -8 }
                        }
                        animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }
                        }
                        transition={{ duration: 0.5, ease: LETTERS_EASE }}
                        className="border-t border-[#D9B668]/20 bg-[#F5EFE4] p-7 text-[#1D1214] sm:p-10"
                      >
                        <div className="mx-auto max-w-prose whitespace-pre-line text-base leading-[1.85]">
                          {letter.description}
                        </div>
                        {letter.photos.length > 0 && (
                          <div className="mt-6 grid gap-4 sm:grid-cols-2">
                            {letter.photos.map((p) => (
                              <ArchivalMediaFrame key={p.id}>
                                <div className="aspect-[4/3] overflow-hidden bg-white p-2">
                                  <DirectPhotoImage
                                    asset={p}
                                    memory={letter}
                                    alt={p.caption || letter.title}
                                    className="h-full w-full object-contain"
                                  />
                                </div>
                              </ArchivalMediaFrame>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}

        {/* Verified Correspondence from the 55-Page Manuscript */}
        <div className="space-y-6">
          <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
            {language === 'ne'
              ? 'दस्तावेजमा उल्लिखित पत्र र सन्देशहरू'
              : 'Correspondence Preserved from the 55-Page Manuscript'}
          </p>

          {VERIFIED_LETTERS.map((item, idx) => {
            const isOpen = !!openedIds[item.id];
            return (
              <CinemaReveal key={item.id} delay={idx * 0.06}>
                <div className="overflow-hidden border border-[#D9B668]/25 bg-[#1D0F13] shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
                  <button
                    type="button"
                    onClick={() => toggleLetter(item.id)}
                    className="group flex w-full flex-col items-start justify-between gap-4 p-6 text-left transition-colors hover:bg-[#270D14] sm:flex-row sm:items-center sm:p-7"
                  >
                    <div>
                      <p className="text-xs tracking-[0.2em] text-[#D9B668] uppercase">
                        {language === 'ne' ? item.dateLabelNe : item.dateLabel} ·{' '}
                        {language === 'ne' ? item.sourceRefNe : item.sourceRef}
                      </p>
                      <h2 className="font-display mt-1.5 text-2xl text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
                        {language === 'ne' ? item.titleNe : item.titleEn}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? 'border-[#D9B668]/30 bg-[#24070E] text-[#D9B668]/70'
                            : 'border-[#D9B668]/55 bg-[#521322] text-[#E6CB8E] shadow-[0_0_14px_rgba(82,19,34,0.75)]'
                        }`}
                      >
                        <Feather className="h-3.5 w-3.5" />
                      </span>
                      <span className="inline-flex min-h-[40px] shrink-0 items-center gap-2 border border-[#D9B668]/45 px-4 text-xs font-medium text-[#E6CB8E]">
                        {isOpen
                          ? language === 'ne'
                            ? 'खाम बन्द गर्नुहोस्'
                            : 'Fold Letter'
                          : language === 'ne'
                          ? 'खाम खोल्नुहोस्'
                          : 'Unseal Letter'}
                      </span>
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', y: -10 }
                        }
                        animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }
                        }
                        transition={{ duration: 0.55, ease: LETTERS_EASE }}
                        className="border-t border-[#D9B668]/20 bg-[#F5EFE4] p-7 text-[#1D1214] sm:p-11"
                      >
                        <div className="mx-auto max-w-prose">
                          <blockquote className="border-y border-[#521322]/25 py-5 text-center">
                            <p className="font-nepali text-lg leading-relaxed italic text-[#521322]">
                              {item.quoteNe}
                            </p>
                          </blockquote>
                          <p className="mt-6 text-base leading-[1.9] text-[#1D1214]">
                            {language === 'ne' ? item.bodyNe : item.bodyEn}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </CinemaReveal>
            );
          })}
        </div>

        <CinemaReveal className="border border-[#D9B668]/20 bg-[#0B090A]/55 p-7 text-center">
          <p className="font-display text-xl italic text-[#E6CB8E]">
            {language === 'ne'
              ? 'केही शब्दहरू समयको दूरी पार गरेर पनि उस्तै साँचो रहन्छन्।'
              : 'Some words stay just as truthful across every mile and season.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('our-memories')}
              className="inline-flex min-h-[42px] items-center border border-[#D9B668]/40 px-5 py-2 text-xs font-medium text-[#F6F1E7] transition-colors hover:border-[#D9B668]"
            >
              {language === 'ne' ? 'हाम्रा सम्झनाहरू हेर्नुहोस्' : 'Explore Our Memories'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('christmas-2027')}
              className="inline-flex min-h-[42px] items-center bg-[#D9B668] px-5 py-2 text-xs font-medium text-[#0B090A] transition-colors hover:bg-[#E6CB8E]"
            >
              {language === 'ne' ? 'अन्तिम अध्याय २०२७' : 'Read 2027 Final Chapter'}
            </button>
          </div>
        </CinemaReveal>
      </section>
    </div>
  );
}
