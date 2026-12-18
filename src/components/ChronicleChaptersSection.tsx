import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { KeyboardEvent, useMemo, useState } from 'react';
import { BOOK_CHAPTERS } from '../data/chapters';
import { BookChapter, Language, MediaAsset, MemoryRecord, PageId } from '../types/story';
import {
  DirectPhotoImage,
  DirectVideoPoster,
  normalizeMemoryAssets,
} from './MediaGalleryPrimitives';

export type ChapterFilterId =
  | 'all'
  | 'has-media'
  | 'needs-review'
  | 'early-bond'
  | 'distance'
  | '2027';

export interface ChapterMediaSummary {
  memories: MemoryRecord[];
  photos: MediaAsset[];
  videos: MediaAsset[];
  totalMediaCount: number;
}

interface FeaturedSpotlightConfig {
  id: string;
  chapterNumber: number;
  tagEn: string;
  tagNe: string;
  moodEn: string;
  moodNe: string;
  subtitleEn: string;
  subtitleNe: string;
}

const FEATURED_SPOTLIGHTS: FeaturedSpotlightConfig[] = [
  {
    id: 'the-beginning',
    chapterNumber: 1,
    tagEn: 'The Beginning',
    tagNe: 'सुरुवात',
    moodEn: 'First Sight · Quiet Spark',
    moodNe: 'पहिलो झलक · शान्त स्पन्दन',
    subtitleEn: 'A fleeting glance, days of searching, and finding her name on 2025/02/27.',
    subtitleNe: 'पहिलो मौन झलक, खोजिएका दिनहरू र २०२५/०२/२७ मा फेसबुकमा भेटिएको नाम।',
  },
  {
    id: 'first-meet',
    chapterNumber: 2,
    tagEn: 'First Meet',
    tagNe: 'पहिलो भेट',
    moodEn: 'Thimi · Tea & Laughter',
    moodNe: 'ठिमी · पहिलो चिया र हाँसो',
    subtitleEn: 'Ten minutes across the city to Everest MOMO and the warmest first cup of tea.',
    subtitleNe: '१० मिनेटमै ठिमी पुगेको त्यो दौड र एभरेष्ट म:म: पछि सँगै पिएको पहिलो चिया।',
  },
  {
    id: 'gift',
    chapterNumber: 10,
    tagEn: 'Gift',
    tagNe: 'उपहार',
    moodEn: 'Keepsakes & Promises',
    moodNe: 'चिनो र वाचाहरू',
    subtitleEn: 'A Hanuman Chalisa booklet, everyday keepsakes, an airport letter, and honest intent.',
    subtitleNe: 'हनुमान चालिसा, साना उपहार, एयरपोर्टको चिठी र निस्वार्थ मायाको भावना।',
  },
  {
    id: 'memory',
    chapterNumber: 5,
    tagEn: 'Memory',
    tagNe: 'सम्झना',
    moodEn: 'Living Landmarks',
    moodNe: 'जीवन्त ठाउँहरू',
    subtitleEn: 'Thimi, Koteshwor, Suryabinayak, Dakshinkali, and streets holding echoes of laughter.',
    subtitleNe: 'ठिमी, कोटेश्वर, सूर्यविनायक र दक्षिणकालीका बाटाहरूमा बाँकी रहेका यादहरू।',
  },
  {
    id: 'christmas',
    chapterNumber: 23,
    tagEn: 'Christmas',
    tagNe: 'क्रिसमस',
    moodEn: 'Candlelight · Year-End Warmth',
    moodNe: 'क्रिसमस उज्यालो र न्यानोपन',
    subtitleEn: 'Standing gently at the close of 2026 with gratitude, reflection, and an open candlelit invitation.',
    subtitleNe: '२०२६ को अन्त्यमा कृतज्ञता, आत्मसमीक्षा र क्रिसमसको न्यानो निमन्त्रणा।',
  },
  {
    id: 'new-year',
    chapterNumber: 20,
    tagEn: 'New Year',
    tagNe: 'नयाँ वर्ष २०२७',
    moodEn: 'Resilience · Horizon 2027',
    moodNe: 'संघर्ष · २०२७ को क्षितिज',
    subtitleEn: 'Rising through setbacks toward Japanese studies, career readiness, and a purposeful tomorrow.',
    subtitleNe: 'चुनौतीहरू पार गर्दै जापानी भाषा, करियर र उज्यालो भविष्यतर्फको अटल यात्रा।',
  },
  {
    id: 'can-you-be-again',
    chapterNumber: 22,
    tagEn: 'Can You Be Again',
    tagNe: 'फेरि सुरु गर्न सक्छौँ?',
    moodEn: 'Open Heart · Honest Dialogue',
    moodNe: 'इमान्दार संवाद र खुला मन',
    subtitleEn: 'No pride and no pressure—only an honest invitation to speak openly and begin anew if both hearts choose.',
    subtitleNe: 'कुनै करकाप वा घमण्ड बिना—केवल खुलस्त संवाद र दुवैको सहमतिमा नयाँ सुरुवातको आशा।',
  },
];

export function getChapterMediaSummary(
  chapterNumber: number,
  publishedMemories: MemoryRecord[]
): ChapterMediaSummary {
  const memories = publishedMemories.filter((m) => m.chapterNumber === chapterNumber);
  const photos: MediaAsset[] = [];
  const videos: MediaAsset[] = [];
  const seenKeys = new Set<string>();

  for (const mem of memories) {
    const normalized = normalizeMemoryAssets(mem);
    for (const entry of normalized.photos) {
      const key = entry.driveFileId || entry.asset.displayUrl || entry.asset.id;
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        photos.push(entry.asset);
      }
    }
    for (const entry of normalized.videos) {
      const key = entry.driveFileId || entry.asset.displayUrl || entry.asset.id;
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        videos.push(entry.asset);
      }
    }
  }

  return {
    memories,
    photos,
    videos,
    totalMediaCount: photos.length + videos.length,
  };
}

export function getChapterMoodLabel(
  chapterNumber: number,
  language: Language
): string {
  if (chapterNumber <= 3) {
    return language === 'ne' ? 'पहिलो झलक र सुरुवात' : 'First Spark · Early Bond';
  }
  if (chapterNumber <= 9) {
    return language === 'ne' ? 'नजिकिँदो साथ र यात्रा' : 'Warmth & Shared Adventures';
  }
  if (chapterNumber <= 13) {
    return language === 'ne' ? 'वाचा र बिदाइको मोड' : 'Keepsakes & Turning Point';
  }
  if (chapterNumber <= 19) {
    return language === 'ne' ? 'दूरी, धैर्य र आत्मचिन्तन' : 'Long Distance & Reflection';
  }
  if (chapterNumber <= 22) {
    return language === 'ne' ? 'संघर्ष, आशा र इमान्दारी' : 'Resilience & Open Heart';
  }
  return language === 'ne' ? 'क्रिसमस र नयाँ वर्ष २०२७' : 'Christmas & New Year 2027';
}

export function matchesChapterFilter(
  chapter: BookChapter,
  filterId: ChapterFilterId,
  summary: ChapterMediaSummary
): boolean {
  switch (filterId) {
    case 'has-media':
      return summary.totalMediaCount > 0;
    case 'needs-review':
      return summary.totalMediaCount === 0;
    case 'early-bond':
      return chapter.number >= 1 && chapter.number <= 12;
    case 'distance':
      return chapter.number >= 13 && chapter.number <= 22;
    case '2027':
      return chapter.number === 23 || chapter.era.includes('2027');
    case 'all':
    default:
      return true;
  }
}

export function matchesChapterSearch(chapter: BookChapter, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const numStr = String(chapter.number);
  const paddedStr = numStr.padStart(2, '0');
  return (
    numStr === q ||
    paddedStr === q ||
    chapter.title.toLowerCase().includes(q) ||
    chapter.titleNe.toLowerCase().includes(q) ||
    chapter.era.toLowerCase().includes(q) ||
    (chapter.location?.toLowerCase().includes(q) ?? false) ||
    (chapter.dateDisplay?.toLowerCase().includes(q) ?? false)
  );
}

interface ChronicleChaptersSectionProps {
  language: Language;
  publishedMemories: MemoryRecord[];
  activeChapterNumber: number;
  onSelectChapter: (chapterNumber: number) => void;
  onNavigate: (page: PageId) => void;
}

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ChronicleChaptersSection({
  language,
  publishedMemories,
  activeChapterNumber,
  onSelectChapter,
  onNavigate,
}: ChronicleChaptersSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [filterId, setFilterId] = useState<ChapterFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [slideState, setSlideState] = useState<{ index: number; dir: number }>({
    index: 0,
    dir: 1,
  });

  const summariesByChapter = useMemo(() => {
    const map = new Map<number, ChapterMediaSummary>();
    for (const ch of BOOK_CHAPTERS) {
      map.set(ch.number, getChapterMediaSummary(ch.number, publishedMemories));
    }
    return map;
  }, [publishedMemories]);

  const counts = useMemo(() => {
    let chaptersWithMedia = 0;
    let totalVerifiedAssets = 0;
    let needsReview = 0;
    let earlyBond = 0;
    let distance = 0;
    let y2027 = 0;

    for (const ch of BOOK_CHAPTERS) {
      const s = summariesByChapter.get(ch.number)!;
      if (s.totalMediaCount > 0) {
        chaptersWithMedia += 1;
        totalVerifiedAssets += s.totalMediaCount;
      } else {
        needsReview += 1;
      }
      if (ch.number <= 12) earlyBond += 1;
      if (ch.number >= 13 && ch.number <= 22) distance += 1;
      if (ch.number === 23 || ch.era.includes('2027')) y2027 += 1;
    }

    return {
      all: BOOK_CHAPTERS.length,
      chaptersWithMedia,
      totalVerifiedAssets,
      needsReview,
      earlyBond,
      distance,
      y2027,
    };
  }, [summariesByChapter]);

  const filteredChapters = useMemo(
    () =>
      BOOK_CHAPTERS.filter((ch) => {
        const s = summariesByChapter.get(ch.number)!;
        return (
          matchesChapterFilter(ch, filterId, s) && matchesChapterSearch(ch, searchQuery)
        );
      }),
    [summariesByChapter, filterId, searchQuery]
  );

  const activeChapter =
    BOOK_CHAPTERS.find((c) => c.number === activeChapterNumber) ?? BOOK_CHAPTERS[0];
  const readingPercent = Math.round((activeChapter.number / BOOK_CHAPTERS.length) * 100);

  const currentSpotlight = FEATURED_SPOTLIGHTS[slideState.index] ?? FEATURED_SPOTLIGHTS[0];
  const currentSpotlightChapter =
    BOOK_CHAPTERS.find((c) => c.number === currentSpotlight.chapterNumber) ?? BOOK_CHAPTERS[0];
  const currentSpotlightSummary = summariesByChapter.get(currentSpotlightChapter.number)!;
  const deckProgressPercent = Math.round(
    ((slideState.index + 1) / FEATURED_SPOTLIGHTS.length) * 100
  );

  const goToSlide = (nextIdx: number) => {
    const total = FEATURED_SPOTLIGHTS.length;
    const wrapped = ((nextIdx % total) + total) % total;
    const dir = nextIdx >= slideState.index ? 1 : -1;
    setSlideState({ index: wrapped, dir });
  };

  const handleDeckKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToSlide(slideState.index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToSlide(slideState.index - 1);
    }
  };

  const filterTabs: Array<{
    id: ChapterFilterId;
    labelEn: string;
    labelNe: string;
    count: number;
  }> = [
    { id: 'all', labelEn: 'All 23', labelNe: 'सबै २३', count: counts.all },
    {
      id: 'has-media',
      labelEn: 'Has Media',
      labelNe: 'मिडिया भएको',
      count: counts.chaptersWithMedia,
    },
    {
      id: 'needs-review',
      labelEn: 'Needs Review',
      labelNe: 'समीक्षा प्रतीक्षा',
      count: counts.needsReview,
    },
    {
      id: 'early-bond',
      labelEn: 'Early Bond',
      labelNe: 'सुरुवाती साथ',
      count: counts.earlyBond,
    },
    {
      id: 'distance',
      labelEn: 'Distance',
      labelNe: 'दूरी र संवाद',
      count: counts.distance,
    },
    { id: '2027', labelEn: '2027', labelNe: '२०२७', count: counts.y2027 },
  ];

  return (
    <div className="mt-24 border-t border-[#D9B668]/20 pt-16">
      {/* Editorial Section Header */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: CINEMA_EASE }}
        className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs tracking-[0.22em] text-[#D9B668] uppercase">
            {language === 'ne' ? 'डिजिटल पुस्तक सूची' : 'Digital Book Architecture'}
          </p>
          <h2 className="font-display text-balance mt-2 text-3xl font-medium text-[#F6F1E7] sm:text-4xl lg:text-5xl">
            {language === 'ne'
              ? '२३ अध्यायको पूर्ण रूपरेखा'
              : 'Twenty-Three Chapters of the Chronicle'}
          </h2>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#A8998C] sm:text-sm">
            {language === 'ne'
              ? 'प्रमुख अध्यायहरूको विशेष सिनेमाई झलक र क्रमिक २३ अध्यायहरूको पूर्ण संग्रह—प्रत्येक कार्डमा प्रमाणित मिति र वास्तविक मिडिया संख्या सहित।'
              : 'Explore key opening chapters in our cinematic deck first, then jump across all twenty-three verified chapters and live Firestore media counts.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('our-story')}
          className="group inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#D9B668]/40 bg-[#140C0E]/90 px-4 py-2 text-xs font-medium text-[#E6CB8E] transition-all duration-300 hover:border-[#D9B668] hover:text-[#F6F1E7] hover:shadow-[0_0_24px_rgba(217,182,104,0.2)]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#D9B668]" aria-hidden="true" />
          <span>{language === 'ne' ? 'पूर्ण पुस्तक खोल्नुहोस्' : 'Open Full Book'}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </button>
      </motion.div>

      {/* 1. Cinematic Featured Chapter Slide Deck */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: CINEMA_EASE }}
        tabIndex={0}
        onKeyDown={handleDeckKeyDown}
        aria-label={
          language === 'ne'
            ? 'प्रमुख अध्याय सिनेमाई स्लाइड डेक'
            : 'Featured Chronicle Chapters Slide Deck'
        }
        className="mt-9 border border-[#D9B668]/30 bg-gradient-to-br from-[#230810]/90 via-[#140C0E] to-[#0B090A] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9B668] sm:p-8"
      >
        {/* Spotlight Selector Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9B668]/15 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {FEATURED_SPOTLIGHTS.map((spot, idx) => {
              const isCurrent = idx === slideState.index;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 text-[11px] transition-all duration-200 ${
                    isCurrent
                      ? 'border-[#D9B668] bg-[#D9B668] font-semibold text-[#0B090A] shadow-[0_0_20px_rgba(217,182,104,0.22)]'
                      : 'border-[#D9B668]/20 bg-[#0B090A]/75 text-[#DFD5C3] hover:border-[#D9B668]/55 hover:text-[#F6F1E7]'
                  }`}
                >
                  <span className="tabular-nums opacity-75">
                    {String(spot.chapterNumber).padStart(2, '0')}
                  </span>
                  <span>{language === 'ne' ? spot.tagNe : spot.tagEn}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToSlide(slideState.index - 1)}
              aria-label="Previous featured chapter slide"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center border border-[#D9B668]/25 bg-[#0B090A]/80 text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(slideState.index + 1)}
              aria-label="Next featured chapter slide"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center border border-[#D9B668]/25 bg-[#0B090A]/80 text-[#DFD5C3] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Animated Slide Content */}
        <div className="relative mt-6 min-h-[260px] overflow-hidden">
          <AnimatePresence mode="wait" custom={slideState.dir}>
            <motion.div
              key={currentSpotlight.id}
              custom={slideState.dir}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: slideState.dir * 26 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: slideState.dir * -26 }
              }
              transition={{ duration: 0.34, ease: CINEMA_EASE }}
              className="grid items-stretch gap-8 lg:grid-cols-12"
            >
              {/* Left Narrative Column */}
              <div className="flex flex-col justify-between lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D9B668]">
                    <span className="inline-flex items-center gap-1.5 font-medium tracking-[0.2em] uppercase">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {language === 'ne' ? currentSpotlight.tagNe : currentSpotlight.tagEn}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-[#D9B668]/45">
                      ·
                    </span>
                    <span className="tabular-nums text-[#E6CB8E]">
                      {language === 'ne'
                        ? `अध्याय ${String(currentSpotlightChapter.number).padStart(2, '0')}`
                        : `Chapter ${String(currentSpotlightChapter.number).padStart(2, '0')}`}
                    </span>
                    <span aria-hidden="true" className="text-[#D9B668]/45">
                      ·
                    </span>
                    <span className="text-[#A8998C]">
                      {language === 'ne'
                        ? currentSpotlight.moodNe
                        : currentSpotlight.moodEn}
                    </span>
                  </div>

                  <h3 className="font-display text-balance mt-4 text-3xl leading-[1.12] font-medium text-[#F6F1E7] sm:text-4xl">
                    {language === 'ne'
                      ? currentSpotlightChapter.titleNe
                      : currentSpotlightChapter.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#DFD5C3]">
                    {language === 'ne'
                      ? currentSpotlight.subtitleNe
                      : currentSpotlight.subtitleEn}
                  </p>

                  {currentSpotlightChapter.nepaliExpression && (
                    <p className="font-nepali mt-4 border-y border-[#D9B668]/18 py-3 text-sm italic leading-relaxed text-[#E6CB8E]">
                      “{currentSpotlightChapter.nepaliExpression}”
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A8998C]">
                    {currentSpotlightChapter.dateDisplay && (
                      <span className="tabular-nums text-[#DFD5C3]">
                        {currentSpotlightChapter.dateDisplay}
                      </span>
                    )}
                    {currentSpotlightChapter.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#D9B668]" aria-hidden="true" />
                        <span>{currentSpotlightChapter.location}</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectChapter(currentSpotlightChapter.number)}
                    className="group inline-flex min-h-[44px] items-center gap-2 bg-[#D9B668] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#0B090A] transition-all duration-300 hover:bg-[#E6CB8E] hover:shadow-[0_0_26px_rgba(217,182,104,0.28)]"
                  >
                    <span>
                      {language === 'ne'
                        ? `अध्याय ${String(currentSpotlightChapter.number).padStart(2, '0')} पढ्नुहोस्`
                        : `Read Chapter ${String(currentSpotlightChapter.number).padStart(2, '0')}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>

              {/* Right Visual / Media Preview Panel */}
              <div className="flex flex-col justify-between border border-[#D9B668]/20 bg-[#0B090A]/80 p-5 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-[#D9B668]/15 pb-3 text-xs">
                  <span className="tracking-[0.18em] text-[#D9B668] uppercase">
                    {language === 'ne' ? 'मिडिया झलक' : 'Chapter Media Vault'}
                  </span>
                  <span className="tabular-nums text-[#DFD5C3]">
                    {currentSpotlightSummary.totalMediaCount > 0
                      ? language === 'ne'
                        ? `${currentSpotlightSummary.photos.length} तस्बिर · ${currentSpotlightSummary.videos.length} भिडियो`
                        : `${currentSpotlightSummary.photos.length} Photos · ${currentSpotlightSummary.videos.length} Videos`
                      : language === 'ne'
                      ? '० प्रमाणित मिडिया'
                      : '0 Verified Media'}
                  </span>
                </div>

                {currentSpotlightSummary.totalMediaCount > 0 ? (
                  <div className="my-4 grid grid-cols-2 gap-2.5">
                    {currentSpotlightSummary.photos.slice(0, 4).map((photo) => (
                      <div
                        key={photo.id}
                        className="aspect-[4/3] overflow-hidden border border-[#D9B668]/20 bg-[#140C0E]"
                      >
                        <DirectPhotoImage
                          asset={photo}
                          alt={photo.caption || currentSpotlightChapter.title}
                          compact
                        />
                      </div>
                    ))}
                    {currentSpotlightSummary.photos.length < 4 &&
                      currentSpotlightSummary.videos
                        .slice(0, 4 - currentSpotlightSummary.photos.length)
                        .map((vid) => (
                          <div
                            key={vid.id}
                            className="aspect-[4/3] overflow-hidden border border-[#D9B668]/20 bg-[#140C0E]"
                          >
                            <DirectVideoPoster
                              asset={vid}
                              title={vid.caption || currentSpotlightChapter.title}
                              language={language}
                              compact
                            />
                          </div>
                        ))}
                  </div>
                ) : (
                  <div className="my-4 flex flex-1 flex-col items-center justify-center border border-[#D9B668]/12 bg-[#140C0E]/75 px-4 py-8 text-center">
                    <Camera className="h-6 w-6 text-[#D9B668]/65" aria-hidden="true" />
                    <p className="mt-3 text-xs font-medium tracking-wider text-[#E6CB8E] uppercase">
                      {language === 'ne' ? 'ड्राइभ सिङ्क प्रतीक्षा' : 'Awaiting Drive Sync'}
                    </p>
                    <p className="mt-1.5 max-w-xs text-[11px] leading-relaxed text-[#A8998C]">
                      {language === 'ne'
                        ? 'यो अध्यायमा सुरक्षित वास्तविक तस्बिर तथा भिडियोहरू आयात र प्रमाणित भएपछि यहाँ स्वतः देखिनेछन्।'
                        : 'Verified photographs and film reels for this chapter will appear here automatically once synced from Google Drive.'}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#D9B668]/15 pt-3 text-[11px] text-[#A8998C]">
                  <span>{currentSpotlightChapter.sourceReference}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('our-memories')}
                    className="text-[#D9B668] underline underline-offset-4 hover:text-[#E6CB8E]"
                  >
                    {language === 'ne' ? 'सम्झना ग्यालरी' : 'Open Visual Gallery'}
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide Deck Progress Bar & Dot Indicators */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#D9B668]/15 pt-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Slide dots">
            {FEATURED_SPOTLIGHTS.map((spot, idx) => {
              const active = idx === slideState.index;
              return (
                <button
                  key={spot.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Slide ${idx + 1}: ${spot.tagEn}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2 transition-all duration-300 ${
                    active
                      ? 'w-7 bg-[#D9B668]'
                      : 'w-2 bg-[#D9B668]/30 hover:bg-[#D9B668]/65'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex flex-1 items-center gap-3 sm:max-w-xs">
            <div className="h-1 flex-1 overflow-hidden bg-[#0B090A]">
              <div
                className="h-full bg-gradient-to-r from-[#8B6B2E] via-[#D9B668] to-[#F2D99B] transition-all duration-300"
                style={{ width: `${deckProgressPercent}%` }}
              />
            </div>
            <span className="tabular-nums text-[11px] text-[#A8998C]">
              {slideState.index + 1} / {FEATURED_SPOTLIGHTS.length}
            </span>
          </div>
        </div>
      </motion.div>

      {/* 2. Quick Jump Bar (01-23) + Active Chronicle Progress */}
      <div className="mt-8 border border-[#D9B668]/20 bg-[#140C0E]/85 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#DFD5C3]">
            <span className="tabular-nums font-medium text-[#E6CB8E]">
              {language === 'ne'
                ? `सक्रिय अध्याय ${String(activeChapter.number).padStart(2, '0')} / २३`
                : `Active Chapter ${String(activeChapter.number).padStart(2, '0')} / ${BOOK_CHAPTERS.length}`}
            </span>
            <span aria-hidden="true" className="text-[#D9B668]/45">
              ·
            </span>
            <span className="max-w-md truncate text-[#F6F1E7]">
              {language === 'ne' ? activeChapter.titleNe : activeChapter.title}
            </span>
          </div>

          <div className="tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#A8998C]">
            <span>
              {counts.chaptersWithMedia}/{BOOK_CHAPTERS.length}{' '}
              {language === 'ne' ? 'अध्यायमा मिडिया' : 'chapters with media'}
            </span>
            <span aria-hidden="true" className="text-[#D9B668]/45">
              ·
            </span>
            <span>
              {counts.totalVerifiedAssets}{' '}
              {language === 'ne' ? 'प्रमाणित फाइल' : 'verified assets'}
            </span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={activeChapter.number}
          aria-valuemin={1}
          aria-valuemax={BOOK_CHAPTERS.length}
          aria-label="Chronicle reading progress"
          className="mt-3 h-1 w-full overflow-hidden bg-[#0B090A]"
        >
          <div
            className="h-full bg-gradient-to-r from-[#8B6B2E] via-[#D9B668] to-[#F2D99B] transition-all duration-300"
            style={{ width: `${readingPercent}%` }}
          />
        </div>

        {/* Numbered Quick Jump Controls 01-23 */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1.5 text-[11px] tracking-[0.16em] text-[#A8998C] uppercase">
            {language === 'ne' ? 'छिटो छलाङ:' : 'Quick Jump:'}
          </span>
          {BOOK_CHAPTERS.map((ch) => {
            const isSelected = ch.number === activeChapterNumber;
            const hasMedia = (summariesByChapter.get(ch.number)?.totalMediaCount ?? 0) > 0;
            return (
              <button
                key={ch.number}
                type="button"
                onClick={() => onSelectChapter(ch.number)}
                title={language === 'ne' ? ch.titleNe : ch.title}
                aria-current={isSelected ? 'page' : undefined}
                className={`tabular-nums inline-flex min-h-[32px] min-w-[34px] items-center justify-center border px-1.5 text-[11px] transition-all duration-200 ${
                  isSelected
                    ? 'border-[#D9B668] bg-[#D9B668] font-semibold text-[#0B090A]'
                    : hasMedia
                    ? 'border-[#D9B668]/45 bg-[#240911]/70 text-[#E6CB8E] hover:border-[#D9B668] hover:shadow-[0_0_12px_rgba(217,182,104,0.2)]'
                    : 'border-[#D9B668]/18 bg-[#0B090A]/80 text-[#DFD5C3] hover:border-[#D9B668]/55 hover:text-[#F6F1E7]'
                }`}
              >
                {String(ch.number).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Compact Filter & Search Bar */}
      <div className="mt-5 flex flex-col gap-3 border-b border-[#D9B668]/15 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label={language === 'ne' ? 'अध्याय फिल्टर' : 'Filter chapters'}
          className="flex flex-wrap items-center gap-1.5"
        >
          {filterTabs.map((tab) => {
            const active = filterId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterId(tab.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-xs transition-colors ${
                  active
                    ? 'border-[#D9B668] bg-[#D9B668] font-medium text-[#0B090A]'
                    : 'border-[#D9B668]/20 bg-[#140C0E]/80 text-[#DFD5C3] hover:border-[#D9B668]/50 hover:text-[#F6F1E7]'
                }`}
              >
                <span>{language === 'ne' ? tab.labelNe : tab.labelEn}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-[#0B090A]/75' : 'text-[#A8998C]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A8998C]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === 'ne' ? 'अध्याय वा स्थान खोज्नुहोस्...' : 'Filter by title, place, 01–23...'
            }
            aria-label={language === 'ne' ? 'अध्याय खोज्नुहोस्' : 'Search 23 chapters'}
            className="min-h-[38px] w-full border border-[#D9B668]/25 bg-[#0B090A]/90 pr-8 pl-8 text-xs text-[#F6F1E7] placeholder:text-[#A8998C] focus:border-[#D9B668] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear chapter search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[#A8998C] hover:text-[#F6F1E7]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4. All 23 Numbered Editorial Chapter Cards */}
      {filteredChapters.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChapters.map((ch, cardIdx) => {
            const isActive = ch.number === activeChapterNumber;
            const summary = summariesByChapter.get(ch.number)!;
            const excerpt =
              language === 'ne' && ch.paragraphsNe?.[0]
                ? ch.paragraphsNe[0]
                : ch.paragraphs[0] || '';
            const previewStrip = [
              ...summary.photos.map((p) => ({ kind: 'photo' as const, asset: p })),
              ...summary.videos.map((v) => ({ kind: 'video' as const, asset: v })),
            ].slice(0, 4);
            const overflowCount = Math.max(0, summary.totalMediaCount - previewStrip.length);

            return (
              <motion.button
                key={ch.number}
                type="button"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : Math.min((cardIdx % 6) * 0.04, 0.2),
                  ease: CINEMA_EASE,
                }}
                whileHover={prefersReducedMotion ? undefined : { y: -3 }}
                onClick={() => onSelectChapter(ch.number)}
                className={`group flex flex-col justify-between border p-5 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B668] ${
                  isActive
                    ? 'border-[#D9B668] bg-gradient-to-br from-[#2B0A14]/90 via-[#160B0E] to-[#0B090A] shadow-[0_12px_34px_rgba(217,182,104,0.16)]'
                    : 'border-[#D9B668]/20 bg-[#140C0E]/88 hover:border-[#D9B668]/65 hover:bg-[#1B0C11] hover:shadow-[0_10px_30px_rgba(217,182,104,0.14)]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 border-b border-[#D9B668]/12 pb-3">
                    <span className="font-display tabular-nums text-2xl font-medium text-[#D9B668]">
                      {String(ch.number).padStart(2, '0')}
                    </span>

                    <div className="flex items-center gap-2 text-[11px]">
                      {isActive ? (
                        <span className="font-medium tracking-wider text-[#E6CB8E] uppercase">
                          {language === 'ne' ? 'सक्रिय' : 'Reading'}
                        </span>
                      ) : (
                        <span className="tabular-nums text-[#A8998C]">
                          {ch.dateDisplay || ch.era}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] tracking-wider text-[#D9B668]/75 uppercase">
                    {getChapterMoodLabel(ch.number, language)}
                  </p>

                  <h3 className="font-display mt-1.5 text-xl leading-snug font-medium text-[#F6F1E7] transition-colors group-hover:text-[#E6CB8E]">
                    {language === 'ne' ? ch.titleNe : ch.title}
                  </h3>

                  {ch.location && (
                    <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-[#A8998C]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#D9B668]/75" aria-hidden="true" />
                      <span className="truncate">{ch.location}</span>
                    </p>
                  )}

                  {excerpt && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#DFD5C3]/75">
                      {excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-[#D9B668]/14 pt-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="tabular-nums text-[#DFD5C3]">
                      {summary.totalMediaCount > 0 ? (
                        language === 'ne' ? (
                          `${summary.photos.length} तस्बिर · ${summary.videos.length} भिडियो`
                        ) : (
                          `${summary.photos.length} ${
                            summary.photos.length === 1 ? 'Photo' : 'Photos'
                          } · ${summary.videos.length} ${
                            summary.videos.length === 1 ? 'Video' : 'Videos'
                          }`
                        )
                      ) : (
                        <span className="text-[#A8998C]">
                          {language === 'ne' ? '० प्रमाणित मिडिया' : '0 Verified Media'}
                        </span>
                      )}
                    </span>

                    {summary.totalMediaCount === 0 && (
                      <span className="inline-flex items-center gap-1 text-[#D9B668]/85">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {language === 'ne' ? 'सिङ्क प्रतीक्षा' : 'Awaiting Drive Sync'}
                        </span>
                      </span>
                    )}
                  </div>

                  {previewStrip.length > 0 ? (
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {previewStrip.map((entry, idx) => (
                        <div
                          key={entry.asset.id}
                          className="relative aspect-[4/3] overflow-hidden border border-[#D9B668]/20 bg-[#0B090A]"
                        >
                          {entry.kind === 'photo' ? (
                            <DirectPhotoImage
                              asset={entry.asset}
                              alt={entry.asset.caption || ch.title}
                              compact
                            />
                          ) : (
                            <DirectVideoPoster
                              asset={entry.asset}
                              title={entry.asset.caption || ch.title}
                              language={language}
                              compact
                            />
                          )}
                          {idx === previewStrip.length - 1 && overflowCount > 0 && (
                            <span className="tabular-nums absolute inset-0 flex items-center justify-center bg-[#0B090A]/75 text-xs font-medium text-[#E6CB8E]">
                              +{overflowCount}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2.5 flex items-center justify-between border border-[#D9B668]/12 bg-[#0B090A]/65 px-3 py-2 text-[11px] text-[#A8998C]">
                      <span className="inline-flex items-center gap-1.5">
                        <Camera className="h-3.5 w-3.5 text-[#D9B668]/60" aria-hidden="true" />
                        <span>
                          {language === 'ne'
                            ? 'कुनै नक्कली तस्बिर छैन'
                            : 'Original media vault ready'}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[#D9B668]/70 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#D9B668]"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 border border-[#D9B668]/20 bg-[#140C0E]/85 p-8 text-center">
          <p className="font-display text-2xl text-[#F6F1E7]">
            {filterId === 'has-media'
              ? language === 'ne'
                ? 'अहिलेसम्म कुनै अध्यायमा प्रमाणित मिडिया आयात गरिएको छैन'
                : 'No Chapters With Verified Media Yet'
              : language === 'ne'
              ? 'खोजसँग मिल्ने अध्याय भेटिएन'
              : 'No Matching Chapters Found'}
          </p>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[#A8998C]">
            {filterId === 'has-media'
              ? language === 'ne'
                ? 'गुगल ड्राइभ सिङ्क पूरा भएपछि वास्तविक तस्बिर र भिडियो भएका अध्यायहरू स्वतः यहाँ देखिनेछन्।'
                : 'Verified Drive photos and videos appear here automatically once imported and published to Cloud Firestore.'
              : language === 'ne'
              ? 'फिल्टर रिसेट गरेर सबै २३ अध्याय हेर्नुहोस्।'
              : 'Clear your active filter or search term to view all twenty-three chapters.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterId('all');
              setSearchQuery('');
            }}
            className="mt-5 inline-flex min-h-[40px] items-center gap-2 border border-[#D9B668]/45 px-4 text-xs font-medium text-[#E6CB8E] hover:border-[#D9B668] hover:text-[#F6F1E7]"
          >
            {language === 'ne' ? 'सबै २३ अध्याय देखाउनुहोस्' : 'Show All 23 Chapters'}
          </button>
        </div>
      )}
    </div>
  );
}
