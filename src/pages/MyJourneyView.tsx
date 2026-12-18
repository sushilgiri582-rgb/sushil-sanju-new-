import { BookOpen, Briefcase, Compass, Landmark } from 'lucide-react';
import { CinemaReveal } from '../components/CinemaMotion';
import { COPY } from '../data/i18n';
import { Language, PageId } from '../types/story';

interface MyJourneyViewProps {
  language: Language;
  onNavigate: (page: PageId) => void;
}

const TRACKS = [
  {
    icon: Compass,
    code: '01',
    titleEn: 'Personal Struggles & Resilience',
    titleNe: 'व्यक्तिगत संघर्ष र धैर्य',
    descEn:
      'Standing steady through setbacks, distance, and quiet responsibility—choosing steady daily effort over discouragement.',
    descNe:
      'चुनौती, दूरी र कठिन परिस्थितिहरूमा पनि हार नमानी निरन्तर अघि बढिरहने अठोट।',
  },
  {
    icon: BookOpen,
    code: '02',
    titleEn: 'Japanese Language Studies (日本語)',
    titleNe: 'जापानी भाषा अध्ययन (日本語)',
    descEn:
      'Dedicated preparation in Japanese language and discipline—building a bridge toward new capability and international readiness.',
    descNe:
      'जापानी भाषा र अनुशासनको निरन्तर अभ्यास—नयाँ अवसर र भविष्यको तयारीका लागि।',
  },
  {
    icon: Briefcase,
    code: '03',
    titleEn: 'Career Preparation & Purpose',
    titleNe: 'करियर निर्माण र लक्ष्य',
    descEn:
      'Developing practical skills, long-term stability, and purposeful work worthy of respect and self-reliance.',
    descNe:
      'व्यावहारिक सीप, आत्मनिर्भरता र दीर्घकालीन स्थायित्वका लागि समर्पित प्रयास।',
  },
  {
    icon: Landmark,
    code: '04',
    titleEn: 'Political & Public Service Journey',
    titleNe: 'राजनीतिक र सामाजिक यात्रा',
    descEn:
      'Engaging earnestly in civic life, community responsibility, and public leadership shaped by integrity and persistence.',
    descNe:
      'समाजप्रतिको उत्तरदायित्व, इमान्दार नेतृत्व र सार्वजनिक सेवाको निरन्तर यात्रा।',
  },
];

export function MyJourneyView({ language, onNavigate }: MyJourneyViewProps) {
  const t = COPY[language];

  return (
    <div className="min-h-screen text-[#F6F1E7]">
      <section className="relative overflow-hidden border-b border-[#D9B668]/20 py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#120B0D]/76"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_80%_20%,rgba(59,13,24,0.38),transparent_55%)]"
        />
        <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
          <p className="text-xs tracking-[0.26em] text-[#D9B668] uppercase">
            {language === 'ne' ? '०८ · व्यक्तिगत निर्माण' : '08 · Personal Dossier'}
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium text-[#F6F1E7] sm:text-6xl">
            {language === 'ne' ? 'मेरो व्यक्तिगत यात्रा' : 'My Journey'}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#DFD5C3]">
            {language === 'ne'
              ? 'संघर्ष, जापानी भाषा अध्ययन, करियरका लक्ष्य र राजनीतिक यात्राको इमान्दार अभिलेख।'
              : 'My personal struggles, Japanese language studies, career preparation, and political journey—moving forward with steady purpose.'}
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="divide-y divide-[#D9B668]/18 border-t border-b border-[#D9B668]/18">
          {TRACKS.map((track, idx) => {
            const Icon = track.icon;
            return (
              <CinemaReveal key={track.code} delay={idx * 0.06}>
                <div className="group grid gap-6 py-10 transition-colors hover:bg-[#140B0E]/45 md:grid-cols-12 md:items-start md:px-4">
                  <div className="flex items-center gap-4 md:col-span-5">
                    <span className="tabular-nums text-xs text-[#D9B668]">{track.code}</span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D9B668]/30 bg-[#140C0E] text-[#D9B668] transition-colors group-hover:border-[#D9B668]/65">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-2xl text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
                      {language === 'ne' ? track.titleNe : track.titleEn}
                    </h2>
                  </div>
                  <div className="md:col-span-7">
                    <p className="text-base leading-relaxed text-[#DFD5C3]">
                      {language === 'ne' ? track.descNe : track.descEn}
                    </p>
                  </div>
                </div>
              </CinemaReveal>
            );
          })}
        </div>

        <CinemaReveal className="mt-14 flex flex-wrap items-center justify-between gap-4 border border-[#D9B668]/22 bg-[#140C0E] p-7 sm:p-8">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#D9B668] uppercase">
              {t.awaitingManuscriptBadge}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#DFD5C3]">
              {language === 'ne'
                ? 'सहकारी र ललितपुरको काम, माल्टा र लोकसेवाको प्रतीक्षा (पृष्ठ १०), होटल काममा पुनरागमन (पृष्ठ २३), नेपालको चुनाव चर्चा (पृष्ठ ४९), र जापानी भाषा तथा राजनीतिक यात्राको निरन्तर प्रयास अध्याय २० मा समेटिएको छ।'
                : 'From working at the cooperative and Lalitpur, awaiting Malta & Loksewa results (Page 10), returning to hotel work (Page 23), and following Nepal’s election together (Page 49), to dedicated Japanese language studies and ongoing civic growth—full details live in Chapter 20.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('christmas-2027')}
            className="min-h-[44px] bg-[#D9B668] px-5 py-2.5 text-xs font-medium text-[#0B090A] transition-colors hover:bg-[#E6CB8E]"
          >
            {t.openInvitation}
          </button>
        </CinemaReveal>
      </section>
    </div>
  );
}
