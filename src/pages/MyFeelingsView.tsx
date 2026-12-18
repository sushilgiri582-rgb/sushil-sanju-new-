import { CinemaReveal } from '../components/CinemaMotion';
import { COPY } from '../data/i18n';
import { Language, PageId } from '../types/story';

interface MyFeelingsViewProps {
  language: Language;
  onNavigate: (page: PageId) => void;
}

const REFLECTION_PILLARS = [
  {
    index: '01',
    titleEn: 'Love & Gratitude',
    titleNe: 'माया र कृतज्ञता',
    summaryEn:
      'Preserving the quiet grace of what we shared—never forgetting the warmth, patience, and laughter that gave ordinary days lasting meaning.',
    summaryNe:
      'हामीले सँगै बिताएका पलहरूको न्यानोपन, धैर्य र मुस्कानप्रतिको गहिरो सम्मान र कृतज्ञता।',
  },
  {
    index: '02',
    titleEn: 'Mistakes & Accountability',
    titleNe: 'गल्ती र आत्मस्वीकृति',
    summaryEn:
      'A space dedicated to honest self-reflection without blame, excuses, or shifting responsibility—acknowledging where I fell short and what hurt.',
    summaryNe:
      'कसैलाई दोष नदिई आफ्ना कमजोरी, गल्ती र नबोली बुझ्न नसकेका कुराहरूलाई इमान्दारीपूर्वक स्वीकार गर्ने स्थान।',
  },
  {
    index: '03',
    titleEn: 'Growth & Restraint',
    titleNe: 'सिकाइ र परिपक्वता',
    summaryEn:
      'Learning to listen more deeply, communicate calmly before misunderstandings grow, and carry discipline into every part of life.',
    summaryNe:
      'गहिरो गरी सुन्न सिक्ने, गलतफहमी बढ्नुअघि शान्त भएर संवाद गर्ने र जीवनमा अनुशासन ल्याउने अभ्यास।',
  },
  {
    index: '04',
    titleEn: 'Quiet Hope',
    titleNe: 'शान्त र इमान्दार आशा',
    summaryEn:
      'Holding hope with respect and openness—free of pressure, guilt, or promises that cannot be kept, trusting only sincere truth.',
    summaryNe:
      'कुनै दबाब वा भावनात्मक करकाप बिना, केवल साँचो मन र पारस्परिक सम्मानमा आधारित शान्त आशा।',
  },
];

export function MyFeelingsView({ language, onNavigate }: MyFeelingsViewProps) {
  const t = COPY[language];

  return (
    <div className="relative min-h-screen text-[#F6F1E7]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#16080C]/78"
      />
      <section className="relative overflow-hidden border-b border-[#D9B668]/20 py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#24070E]/70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_70%_20%,rgba(217,182,104,0.09),transparent_54%)]"
        />
        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8">
          <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
            {language === 'ne' ? '०७ · आत्ममन्थन' : '07 · Personal Reflection'}
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
            {language === 'ne' ? 'मेरा भावनाहरू' : 'My Feelings'}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'माया, गल्ती, सिकाइ र आशाको एक शान्त र इमान्दार अध्याय।'
              : 'An honest reflection on love, mistakes, personal growth, and quiet hope—written with dignity and care.'}
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20">
        {/* Pull Quote framed with gold gradient hairline dividers */}
        <CinemaReveal>
          <blockquote className="relative py-10 text-center">
            <div aria-hidden="true" className="gold-hairline mb-8 w-full" />
            <p className="font-display text-2xl italic leading-relaxed text-[#E6CB8E] sm:text-3xl">
              {language === 'ne'
                ? '“साँचो सम्मान तब सुरु हुन्छ जब हामी अरूलाई दोष दिन छोडेर आफ्नै कमजोरीलाई स्पष्ट देख्न थाल्छौं।”'
                : '“True care begins when we stop defending our pride and look honestly at how we can grow.”'}
            </p>
            <div aria-hidden="true" className="gold-hairline mt-8 w-full" />
          </blockquote>
        </CinemaReveal>

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {REFLECTION_PILLARS.map((pillar, idx) => (
            <CinemaReveal key={pillar.index} delay={idx * 0.07}>
              <article className="group h-full border border-[#D9B668]/20 bg-[#0B090A]/65 p-7 transition-colors duration-300 hover:border-[#D9B668]/50 hover:bg-[#13080C]">
                <span className="tabular-nums text-xs tracking-[0.22em] text-[#D9B668]">
                  {pillar.index}
                </span>
                <h2 className="font-display mt-3 text-2xl text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
                  {language === 'ne' ? pillar.titleNe : pillar.titleEn}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
                  {language === 'ne' ? pillar.summaryNe : pillar.summaryEn}
                </p>
              </article>
            </CinemaReveal>
          ))}
        </div>

        <CinemaReveal className="mt-14 border border-[#D9B668]/22 bg-[#0B090A]/55 p-8">
          <p className="text-xs tracking-[0.2em] text-[#D9B668] uppercase">
            {t.awaitingManuscriptBadge}
          </p>
          <p className="font-nepali mt-4 text-base leading-relaxed italic text-[#E6CB8E]">
            “माया गर्नु सजिलो रहेछ, तर माया जोगाइराख्न धेरै धैर्य र विश्वास चाहिँदो रहेछ। मेरो ego ठूलो थिएन। मेरो अपेक्षा केवल जिम्मेवारीको शब्द थियो।”
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'गल्ती, गलतफहमी, आत्मस्वीकृति र खुला संवादको अनुरोध अध्याय १७–१९ र २२ मा पूर्ण रूपमा पढ्नुहोस्।'
              : 'Read the complete verified chapters on misunderstandings, accountability, silent hurt, and the honest invitation to speak openly in Chapters 17–19 and 22.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('our-story')}
            className="mt-5 text-xs font-medium text-[#D9B668] underline underline-offset-4 transition-colors hover:text-[#E6CB8E]"
          >
            {t.beginChronicle} →
          </button>
        </CinemaReveal>
      </section>
    </div>
  );
}
