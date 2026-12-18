import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Feather, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { BookChapter, Language, MemoryRecord } from '../types/story';
import {
  GalleryMediaEntry,
  normalizeMemoryAssets,
} from './MediaGalleryPrimitives';

export type ChapterMediaSlot =
  | {
      slotKey: string;
      kind: 'verified';
      entry: GalleryMediaEntry;
    }
  | {
      slotKey: string;
      kind: 'story-art';
      chapter: BookChapter;
      plateIndex: 0 | 1 | 2;
    };

export interface ChapterSlotsSummary {
  allVerified: GalleryMediaEntry[];
  slots: ChapterMediaSlot[];
  verifiedPhotoCount: number;
  verifiedVideoCount: number;
  verifiedCount: number;
  storyArtCount: number;
  remainingStoryArtPlates: Array<0 | 1 | 2>;
}

type SceneMotif =
  | 'first-spark'
  | 'tea-thimi'
  | 'temple-bell'
  | 'moon-chats'
  | 'valley-paths'
  | 'holi-colors'
  | 'village-moon'
  | 'rain-hills'
  | 'birthday-candle'
  | 'keepsake-letter'
  | 'chariot-horizon'
  | 'aarti-lamps'
  | 'airport-night'
  | 'distance-arc'
  | 'valentine-rose'
  | 'split-clock'
  | 'calm-mist'
  | 'unspoken-seal'
  | 'still-lotus'
  | 'rising-peaks'
  | 'twin-moons'
  | 'open-door'
  | 'christmas-star';

interface ChapterArtTheme {
  motif: SceneMotif;
  bgPrimary: string;
  bgSecondary: string;
  accent: string;
  roseTint: string;
  plateTitlesEn: [string, string, string];
  plateTitlesNe: [string, string, string];
}

const CHAPTER_ART_THEMES: Record<number, ChapterArtTheme> = {
  1: {
    motif: 'first-spark',
    bgPrimary: '#240812',
    bgSecondary: '#0E070A',
    accent: '#E6CB8E',
    roseTint: '#C86D84',
    plateTitlesEn: ['Quiet First Glance', 'Late Evening Search', 'Found on 2025/02/27'],
    plateTitlesNe: ['पहिलो मौन झलक', 'खोजिएका साँझहरू', 'फेसबुकमा भेटिएको दिन'],
  },
  2: {
    motif: 'tea-thimi',
    bgPrimary: '#2C0E18',
    bgSecondary: '#11090C',
    accent: '#D9B668',
    roseTint: '#D88C7E',
    plateTitlesEn: ['Rush Across the City', 'Everest MOMO Laughter', 'First Cup of Tea'],
    plateTitlesNe: ['दश मिनेटको दौड', 'एभरेष्ट म:म: को हाँसो', 'पहिलो चियाको न्यानोपन'],
  },
  3: {
    motif: 'temple-bell',
    bgPrimary: '#301016',
    bgSecondary: '#12080B',
    accent: '#E8C574',
    roseTint: '#D47B6A',
    plateTitlesEn: ['Suryabinayak Steps', 'Sacred Temple Bells', 'An Unhurried Promise'],
    plateTitlesNe: ['सूर्यविनायकका सिँढीहरू', 'मन्दिरको घण्ट र फूल', 'सधैँ तयार साथ'],
  },
  4: {
    motif: 'moon-chats',
    bgPrimary: '#1F0C18',
    bgSecondary: '#0B080D',
    accent: '#DFC17B',
    roseTint: '#B97896',
    plateTitlesEn: ['Evening Window Light', 'Shared Playful Frames', 'Warm Home-Cooked Care'],
    plateTitlesNe: ['साँझको झ्याल र उज्यालो', 'रमाइला सेल्फी र गफ', 'मायाले पकाएको खाना'],
  },
  5: {
    motif: 'valley-paths',
    bgPrimary: '#261015',
    bgSecondary: '#0D090A',
    accent: '#D9B668',
    roseTint: '#C97B6E',
    plateTitlesEn: ['Streets of Kathmandu', 'Temples & Turning Lanes', 'Landmarks of Memory'],
    plateTitlesNe: ['काठमाडौँका गल्लीहरू', 'मन्दिर र भेटिएका मोड', 'जीवन्त सम्झनाका ठाउँ'],
  },
  6: {
    motif: 'holi-colors',
    bgPrimary: '#380D1E',
    bgSecondary: '#13070D',
    accent: '#F0CA75',
    roseTint: '#E06C9F',
    plateTitlesEn: ['Journey Back for Holi', 'Koteshwor Afternoon', 'Colors & Tea Together'],
    plateTitlesNe: ['होलीका लागि फर्किएको यात्रा', 'कोटेश्वरको दिउँसो', 'रङ र चियाका पल'],
  },
  7: {
    motif: 'village-moon',
    bgPrimary: '#1A1120',
    bgSecondary: '#090910',
    accent: '#E8D19A',
    roseTint: '#A984B0',
    plateTitlesEn: ['Full Moon Over Hills', 'Lanterns in the Village', 'Footsteps Homeward'],
    plateTitlesNe: ['गाउँमाथिको पूर्णिमा', 'साँझको लालटिन उज्यालो', 'हिँड्दै फर्किएको बाटो'],
  },
  8: {
    motif: 'rain-hills',
    bgPrimary: '#1B141D',
    bgSecondary: '#0A0B0F',
    accent: '#D9B668',
    roseTint: '#8FA2B8',
    plateTitlesEn: ['Rain in Nagarkot', 'Midnight Rides Together', 'Hetauda & Birgunj Miles'],
    plateTitlesNe: ['नगरकोटको झरी', 'रातभरका यात्राहरू', 'हेटौँडा र वीरगञ्जका दिन'],
  },
  9: {
    motif: 'birthday-candle',
    bgPrimary: '#340F1C',
    bgSecondary: '#12080C',
    accent: '#F2D288',
    roseTint: '#D8839B',
    plateTitlesEn: ['Candlelight Surprise', 'Monk Temple Evening', 'Meeting Your Family'],
    plateTitlesNe: ['मैनबत्तीको सरप्राइज', 'मन्क टेम्पलको साँझ', 'परिवारसँगको परिचय'],
  },
  10: {
    motif: 'keepsake-letter',
    bgPrimary: '#2A0E15',
    bgSecondary: '#10080A',
    accent: '#E6C67A',
    roseTint: '#C77A84',
    plateTitlesEn: ['Hanuman Chalisa Search', 'Everyday Brass Keepsakes', 'The Airport Letter'],
    plateTitlesNe: ['हनुमान चालिसाको खोज', 'दैनिक मायाका चिनोहरू', 'एयरपोर्टमा दिइएको चिठी'],
  },
  11: {
    motif: 'chariot-horizon',
    bgPrimary: '#241219',
    bgSecondary: '#0C090D',
    accent: '#D9B668',
    roseTint: '#C48A78',
    plateTitlesEn: ['Two Wheels, One Chariot', 'Maps of Tomorrow', 'Shared Quiet Resolve'],
    plateTitlesNe: ['एउटै रथका दुई पाङ्ग्रा', 'भोलिको नक्सा', 'समान प्रयासको सपना'],
  },
  12: {
    motif: 'aarti-lamps',
    bgPrimary: '#311214',
    bgSecondary: '#100908',
    accent: '#F4CE74',
    roseTint: '#D97B59',
    plateTitlesEn: ['Evening Forms & Pride', 'Visa Approval Smile', 'Pashupatinath Aarti Glow'],
    plateTitlesNe: ['कागजपत्र र गर्वको साथ', 'भिसा लाग्दाको उज्यालो', 'पशुपति आरतीको दीप'],
  },
  13: {
    motif: 'airport-night',
    bgPrimary: '#1A0E1B',
    bgSecondary: '#08070C',
    accent: '#DFBE76',
    roseTint: '#9C7894',
    plateTitlesEn: ['Evening Before Boarding', 'Hidden Tears & Smile', 'Terminal Lights at 11 PM'],
    plateTitlesNe: ['उडानअघिको साँझ', 'आँसु लुकाएको मुस्कान', 'राति ११ बजेको एयरपोर्ट'],
  },
  14: {
    motif: 'distance-arc',
    bgPrimary: '#151224',
    bgSecondary: '#07080E',
    accent: '#E2C37B',
    roseTint: '#7B8EB8',
    plateTitlesEn: ['Nepal & USA Skies', 'Late-Night Calls', 'Patience Across Oceans'],
    plateTitlesNe: ['नेपाल र अमेरिकाको आकाश', 'रातका लामा संवाद', 'समुद्रपारको धैर्य'],
  },
  15: {
    motif: 'valentine-rose',
    bgPrimary: '#360918',
    bgSecondary: '#10060A',
    accent: '#E8C67D',
    roseTint: '#D65C7A',
    plateTitlesEn: ['Seven Rose Pages', 'Crafted Through Midnight', 'Quiet Valentine Hope'],
    plateTitlesNe: ['गुलाबका सात दिन', 'मेहनतले बनाइएको उपहार', 'भ्यालेन्टाइन साँझको आशा'],
  },
  16: {
    motif: 'split-clock',
    bgPrimary: '#241117',
    bgSecondary: '#0B080A',
    accent: '#D5B26A',
    roseTint: '#9E747E',
    plateTitlesEn: ['6 AM Reminder Calls', 'Heavy Silence & Rain', 'Lessons in Presence'],
    plateTitlesNe: ['बिहान ६ बजेको सम्झना', 'गहिरो मौनता र चोट', 'वर्तमानको उपस्थिति'],
  },
  17: {
    motif: 'calm-mist',
    bgPrimary: '#1F131A',
    bgSecondary: '#0B090C',
    accent: '#D8B978',
    roseTint: '#A48894',
    plateTitlesEn: ['Parting the Mist', 'Honest Self-Account', 'Pages Without Blame'],
    plateTitlesNe: ['कुहिरो पारिको सत्य', 'आफ्नै कमजोरीको स्वीकार', 'दोषरहित आत्मसमीक्षा'],
  },
  18: {
    motif: 'unspoken-seal',
    bgPrimary: '#220D16',
    bgSecondary: '#0A070A',
    accent: '#DEC07C',
    roseTint: '#B27282',
    plateTitlesEn: ['At 10:57 PM Silence', 'Unspoken Letters Kept', 'Self-Respect & Grace'],
    plateTitlesNe: ['राति १०:५७ को मौन निर्णय', 'मनमै थुनिएका अक्षर', 'आत्मसम्मान र शान्ति'],
  },
  19: {
    motif: 'still-lotus',
    bgPrimary: '#1E141D',
    bgSecondary: '#09090D',
    accent: '#E5C682',
    roseTint: '#B4849C',
    plateTitlesEn: ['Still Waters at Dawn', 'Mature Devotion', 'Wishing True Peace'],
    plateTitlesNe: ['शान्त बिहानीको ताल', 'परिपक्व मायाको अर्थ', 'साँचो खुसीको कामना'],
  },
  20: {
    motif: 'rising-peaks',
    bgPrimary: '#271417',
    bgSecondary: '#0C0909',
    accent: '#EBC978',
    roseTint: '#C88B68',
    plateTitlesEn: ['Rebuilding Through Trials', 'Japanese Horizon Studies', 'Steadfast Tomorrow'],
    plateTitlesNe: ['संघर्षबाट पुनः निर्माण', 'जापानी भाषा र लक्ष्य', 'अटल भविष्यको यात्रा'],
  },
  21: {
    motif: 'twin-moons',
    bgPrimary: '#2B0D1B',
    bgSecondary: '#0C070C',
    accent: '#ECCD88',
    roseTint: '#CA7A94',
    plateTitlesEn: ['Incomplete Yet Whole', 'Blossoms Beyond Time', 'Unfading Warmth Kept'],
    plateTitlesNe: ['अधुरा तर पूरा यादहरू', 'समयभन्दा परको सुगन्ध', 'सम्मानित आत्मीयता'],
  },
  22: {
    motif: 'open-door',
    bgPrimary: '#261218',
    bgSecondary: '#0D080A',
    accent: '#E6C784',
    roseTint: '#C48A92',
    plateTitlesEn: ['All Truth on the Table', 'An Open Calm Doorway', 'Peace With Either Path'],
    plateTitlesNe: ['सत्यको खुला पाना', 'शान्त संवादको ढोका', 'निर्णयप्रति पूर्ण सम्मान'],
  },
  23: {
    motif: 'christmas-star',
    bgPrimary: '#2E0A16',
    bgSecondary: '#0A0809',
    accent: '#F5D68B',
    roseTint: '#C96E83',
    plateTitlesEn: ['Christmas Eve Candlelight', 'Threshold of 2027', 'Can We Begin Again?'],
    plateTitlesNe: ['क्रिसमस साँझको उज्यालो', 'नयाँ वर्ष २०२७ को दैलो', 'के हामी फेरि सुरु गर्न सक्छौँ?'],
  },
};

export function getChapterArtTheme(chapterNumber: number): ChapterArtTheme {
  return CHAPTER_ART_THEMES[chapterNumber] ?? CHAPTER_ART_THEMES[1];
}

/**
 * Deterministically builds 3 filled slots per chapter:
 * 1) Verified Cloud Firestore Drive photos/videos first
 * 2) Tailored romantic/editorial Story Art plates for any remaining slots up to 3
 */
export function buildChapterThreeSlots(
  chapter: BookChapter,
  publishedMemories: MemoryRecord[]
): ChapterSlotsSummary {
  const chapterMemories = publishedMemories.filter(
    (m) => m.chapterNumber === chapter.number
  );

  const allVerified: GalleryMediaEntry[] = [];
  const seenKeys = new Set<string>();

  for (const mem of chapterMemories) {
    const normalized = normalizeMemoryAssets(mem);
    for (const entry of normalized.all) {
      const key =
        entry.driveFileId ||
        entry.asset.id ||
        entry.asset.displayUrl ||
        entry.asset.fileName;
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        allVerified.push(entry);
      }
    }
  }

  let verifiedPhotoCount = 0;
  let verifiedVideoCount = 0;
  for (const item of allVerified) {
    if (item.mediaKind === 'video') verifiedVideoCount += 1;
    else verifiedPhotoCount += 1;
  }

  const slots: ChapterMediaSlot[] = allVerified.slice(0, 3).map((entry) => ({
    slotKey: `verified-${entry.asset.id}`,
    kind: 'verified',
    entry,
  }));

  const remainingStoryArtPlates: Array<0 | 1 | 2> = [];
  let plateIdx: 0 | 1 | 2 = 0;
  while (slots.length < 3 && plateIdx <= 2) {
    slots.push({
      slotKey: `story-art-${chapter.number}-${plateIdx}`,
      kind: 'story-art',
      chapter,
      plateIndex: plateIdx,
    });
    remainingStoryArtPlates.push(plateIdx);
    plateIdx = (plateIdx + 1) as 0 | 1 | 2;
  }

  return {
    allVerified,
    slots,
    verifiedPhotoCount,
    verifiedVideoCount,
    verifiedCount: allVerified.length,
    storyArtCount: remainingStoryArtPlates.length,
    remainingStoryArtPlates,
  };
}

interface ChapterStoryArtIllustrationProps {
  chapter: BookChapter;
  plateIndex: 0 | 1 | 2;
  className?: string;
}

export function ChapterStoryArtIllustration({
  chapter,
  plateIndex,
  className = 'h-full w-full',
}: ChapterStoryArtIllustrationProps) {
  const theme = getChapterArtTheme(chapter.number);
  const gradId = `sa_bg_${chapter.number}_${plateIndex}`;
  const glowId = `sa_glow_${chapter.number}_${plateIndex}`;
  const softId = `sa_soft_${chapter.number}_${plateIndex}`;

  const motifLayer = useMemo(() => {
    const a = theme.accent;
    const r = theme.roseTint;

    // Slight compositional variations across Plate I, II, III for every chapter
    const cx = plateIndex === 0 ? 200 : plateIndex === 1 ? 235 : 165;
    const cy = plateIndex === 0 ? 132 : plateIndex === 1 ? 116 : 140;

    switch (theme.motif) {
      case 'tea-thimi':
        return (
          <g>
            {/* Thimi arch & steaming teacup */}
            <path
              d="M110 250 L110 120 Q200 45 290 120 L290 250"
              fill="none"
              stroke={a}
              strokeOpacity="0.28"
              strokeWidth="1.4"
            />
            <path
              d="M152 170 Q200 182 248 170 L238 206 Q200 222 162 206 Z"
              fill={a}
              fillOpacity="0.18"
              stroke={a}
              strokeWidth="1.6"
            />
            <path
              d="M245 174 C264 174 264 198 242 200"
              fill="none"
              stroke={a}
              strokeWidth="1.5"
            />
            <ellipse cx="200" cy="216" rx="64" ry="7" fill={a} fillOpacity="0.25" />
            <path
              d="M182 152 C174 134 192 122 184 102 M202 148 C196 128 214 114 205 94 M222 152 C214 135 229 124 221 106"
              fill="none"
              stroke={r}
              strokeOpacity="0.82"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        );
      case 'temple-bell':
        return (
          <g>
            <path
              d="M84 96 L316 96 M112 96 L112 245 M288 96 L288 245"
              stroke={a}
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
            <path
              d="M132 96 Q200 62 268 96"
              fill="none"
              stroke={a}
              strokeWidth="1.8"
              strokeOpacity="0.65"
            />
            <line x1="200" y1="78" x2="200" y2="122" stroke={a} strokeWidth="1.5" />
            <path
              d="M178 164 C178 134 190 122 200 122 C210 122 222 134 222 164 L232 174 L168 174 Z"
              fill={a}
              fillOpacity="0.24"
              stroke={a}
              strokeWidth="1.6"
            />
            <circle cx="200" cy="180" r="5" fill={r} />
            <path
              d="M130 220 Q200 198 270 220"
              fill="none"
              stroke={r}
              strokeOpacity="0.55"
              strokeWidth="1.3"
            />
          </g>
        );
      case 'holi-colors':
        return (
          <g>
            <circle cx={cx - 42} cy={cy - 12} r="54" fill={r} fillOpacity="0.22" />
            <circle cx={cx + 38} cy={cy - 2} r="48" fill={a} fillOpacity="0.2" />
            <circle cx={cx} cy={cy + 36} r="40" fill="#B5497E" fillOpacity="0.22" />
            <circle
              cx="148"
              cy="92"
              r="3"
              fill={a}
              fillOpacity="0.85"
            />
            <circle cx="258" cy="108" r="2.5" fill={r} fillOpacity="0.9" />
            <circle cx="222" cy="192" r="3" fill={a} fillOpacity="0.7" />
            <circle cx="174" cy="182" r="2" fill="#F6F1E7" fillOpacity="0.65" />
            <path
              d="M168 148 Q200 112 232 148 Q200 184 168 148 Z"
              fill="none"
              stroke={a}
              strokeOpacity="0.65"
              strokeWidth="1.4"
            />
          </g>
        );
      case 'rain-hills':
        return (
          <g>
            <path
              d="M0 205 Q95 148 195 188 T400 176 L400 300 L0 300 Z"
              fill={a}
              fillOpacity="0.12"
            />
            <path
              d="M0 228 Q135 168 250 208 T400 198"
              fill="none"
              stroke={a}
              strokeOpacity="0.55"
              strokeWidth="1.4"
            />
            {[95, 138, 182, 224, 266, 305].map((x, idx) => (
              <line
                key={x}
                x1={x}
                y1={56 + (idx % 3) * 18}
                x2={x - 16}
                y2={122 + (idx % 2) * 26}
                stroke={r}
                strokeOpacity="0.45"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            ))}
          </g>
        );
      case 'birthday-candle':
      case 'aarti-lamps':
        return (
          <g>
            <ellipse cx="200" cy="212" rx="92" ry="12" fill={a} fillOpacity="0.16" />
            {[155, 200, 245].map((x, idx) => {
              const h = idx === 1 ? 74 : 56;
              const topY = 205 - h;
              return (
                <g key={x}>
                  <rect
                    x={x - 7}
                    y={topY}
                    width="14"
                    height={h}
                    rx="2"
                    fill={a}
                    fillOpacity="0.24"
                    stroke={a}
                    strokeOpacity="0.6"
                    strokeWidth="1.2"
                  />
                  <path
                    d={`M${x} ${topY - 22} C${x + 8} ${topY - 10} ${x + 5} ${topY - 3} ${x} ${topY - 3} C${x - 5} ${topY - 3} ${x - 8} ${topY - 10} ${x} ${topY - 22} Z`}
                    fill={idx === 1 ? a : r}
                    fillOpacity="0.9"
                  />
                </g>
              );
            })}
          </g>
        );
      case 'keepsake-letter':
      case 'unspoken-seal':
        return (
          <g>
            <rect
              x="120"
              y="98"
              width="160"
              height="108"
              fill={a}
              fillOpacity="0.1"
              stroke={a}
              strokeOpacity="0.68"
              strokeWidth="1.5"
            />
            <path
              d="M120 98 L200 156 L280 98"
              fill="none"
              stroke={a}
              strokeOpacity="0.72"
              strokeWidth="1.4"
            />
            <circle cx="200" cy="156" r="14" fill={r} fillOpacity="0.88" stroke={a} strokeWidth="1.2" />
            <path
              d="M196 156 Q200 150 204 156 Q200 162 196 156 Z"
              fill="#F6F1E7"
              fillOpacity="0.85"
            />
          </g>
        );
      case 'chariot-horizon':
        return (
          <g>
            <line x1="40" y1="196" x2="360" y2="196" stroke={a} strokeOpacity="0.35" strokeWidth="1.2" />
            {[146, 254].map((wheelX) => (
              <g key={wheelX}>
                <circle
                  cx={wheelX}
                  cy="160"
                  r="34"
                  fill={a}
                  fillOpacity="0.1"
                  stroke={a}
                  strokeOpacity="0.75"
                  strokeWidth="1.5"
                />
                <circle cx={wheelX} cy="160" r="6" fill={r} />
                {[0, 45, 90, 135].map((deg) => (
                  <line
                    key={deg}
                    x1={wheelX}
                    y1={128}
                    x2={wheelX}
                    y2={192}
                    stroke={a}
                    strokeOpacity="0.35"
                    strokeWidth="1"
                    transform={`rotate(${deg} ${wheelX} 160)`}
                  />
                ))}
              </g>
            ))}
            <line x1="146" y1="160" x2="254" y2="160" stroke={r} strokeWidth="1.6" strokeOpacity="0.75" />
          </g>
        );
      case 'distance-arc':
      case 'airport-night':
        return (
          <g>
            <circle cx="118" cy="186" r="18" fill={a} fillOpacity="0.18" stroke={a} strokeWidth="1.3" />
            <circle cx="282" cy="186" r="18" fill={r} fillOpacity="0.22" stroke={r} strokeWidth="1.3" />
            <path
              d="M118 186 Q200 76 282 186"
              fill="none"
              stroke={a}
              strokeDasharray="4 4"
              strokeWidth="1.6"
            />
            <circle cx="200" cy="131" r="4" fill="#F6F1E7" />
            <path
              d="M40 218 Q200 182 360 218"
              fill="none"
              stroke={a}
              strokeOpacity="0.3"
              strokeWidth="1.2"
            />
          </g>
        );
      case 'valentine-rose':
        return (
          <g>
            <circle cx="200" cy="144" r="48" fill={r} fillOpacity="0.16" />
            <path
              d="M200 100 C222 100 236 118 232 140 C228 164 206 174 200 184 C194 174 172 164 168 140 C164 118 178 100 200 100 Z"
              fill={r}
              fillOpacity="0.4"
              stroke={a}
              strokeWidth="1.4"
            />
            <path
              d="M200 116 C214 126 212 148 200 158 C188 148 186 126 200 116 Z"
              fill={a}
              fillOpacity="0.38"
            />
            <line x1="200" y1="184" x2="200" y2="236" stroke={a} strokeOpacity="0.7" strokeWidth="1.5" />
          </g>
        );
      case 'rising-peaks':
        return (
          <g>
            <circle cx="200" cy="126" r="34" fill={a} fillOpacity="0.22" stroke={a} strokeOpacity="0.55" strokeWidth="1.2" />
            <path
              d="M36 226 L128 134 L182 184 L238 118 L364 226 Z"
              fill={a}
              fillOpacity="0.14"
              stroke={a}
              strokeOpacity="0.68"
              strokeWidth="1.5"
            />
            <path
              d="M210 148 L238 118 L272 154"
              fill={r}
              fillOpacity="0.25"
            />
          </g>
        );
      case 'christmas-star':
        return (
          <g>
            {/* Glowing Christmas & 2027 North Star */}
            <circle cx="200" cy="134" r="54" fill={a} fillOpacity="0.12" />
            <path
              d="M200 72 L209 124 L256 134 L209 144 L200 196 L191 144 L144 134 L191 124 Z"
              fill={a}
              fillOpacity="0.45"
              stroke={a}
              strokeWidth="1.4"
            />
            <path
              d="M120 222 Q200 198 280 222"
              fill="none"
              stroke={r}
              strokeOpacity="0.65"
              strokeWidth="1.4"
            />
            <circle cx="144" cy="96" r="2.2" fill="#F6F1E7" />
            <circle cx="262" cy="92" r="2" fill={a} />
          </g>
        );
      default:
        return (
          <g>
            {/* Romantic Twin Moons, Botanical Petals & Orbit */}
            <circle cx={cx - 18} cy={cy} r="44" fill={r} fillOpacity="0.2" stroke={r} strokeOpacity="0.55" strokeWidth="1.2" />
            <circle cx={cx + 22} cy={cy} r="44" fill={a} fillOpacity="0.16" stroke={a} strokeOpacity="0.72" strokeWidth="1.3" />
            <path
              d={`M${cx} ${cy - 34} C${cx + 18} ${cy - 12} ${cx + 18} ${cy + 12} ${cx} ${cy + 34} C${cx - 18} ${cy + 12} ${cx - 18} ${cy - 12} ${cx} ${cy - 34} Z`}
              fill={a}
              fillOpacity="0.28"
              stroke="#F6F1E7"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          </g>
        );
    }
  }, [theme, plateIndex]);

  return (
    <svg
      viewBox="0 0 400 300"
      role="img"
      aria-label={`${chapter.title} — Story Art Plate ${plateIndex + 1}`}
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={theme.bgPrimary} />
          <stop offset="55%" stopColor="#16090D" />
          <stop offset="100%" stopColor={theme.bgSecondary} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="44%" r="58%">
          <stop offset="0%" stopColor={theme.accent} stopOpacity="0.34" />
          <stop offset="55%" stopColor={theme.roseTint} stopOpacity="0.14" />
          <stop offset="100%" stopColor={theme.bgSecondary} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={softId} cx={plateIndex === 1 ? '75%' : '25%'} cy="25%" r="52%">
          <stop offset="0%" stopColor={theme.roseTint} stopOpacity="0.26" />
          <stop offset="100%" stopColor={theme.bgPrimary} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="400" height="300" fill={`url(#${gradId})`} />
      <rect width="400" height="300" fill={`url(#${glowId})`} />
      <rect width="400" height="300" fill={`url(#${softId})`} />

      {/* Subtle archival border frame */}
      <rect
        x="14"
        y="14"
        width="372"
        height="272"
        fill="none"
        stroke={theme.accent}
        strokeOpacity="0.26"
        strokeWidth="1"
      />
      <rect
        x="20"
        y="20"
        width="360"
        height="260"
        fill="none"
        stroke={theme.accent}
        strokeOpacity="0.1"
        strokeWidth="0.75"
      />

      {/* Constellation / Candlelight Stars */}
      <circle cx="52" cy="54" r="1.4" fill={theme.accent} fillOpacity="0.75" />
      <circle cx="348" cy="58" r="1.6" fill={theme.accent} fillOpacity="0.65" />
      <circle cx="322" cy="236" r="1.3" fill={theme.roseTint} fillOpacity="0.75" />
      <circle cx="68" cy="230" r="1.2" fill="#F6F1E7" fillOpacity="0.55" />

      {/* Delicate celestial orbit ring varied per plate */}
      <circle
        cx={plateIndex === 0 ? 200 : plateIndex === 1 ? 216 : 184}
        cy="144"
        r={plateIndex === 2 ? 96 : 84}
        fill="none"
        stroke={theme.accent}
        strokeOpacity="0.16"
        strokeWidth="0.9"
        strokeDasharray={plateIndex === 1 ? '3 5' : undefined}
      />

      {motifLayer}
    </svg>
  );
}

interface StoryArtCardProps {
  chapter: BookChapter;
  plateIndex: 0 | 1 | 2;
  language: Language;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StoryArtCard({
  chapter,
  plateIndex,
  language,
  compact = false,
  onClick,
  className = '',
}: StoryArtCardProps) {
  const theme = getChapterArtTheme(chapter.number);
  const plateTitle =
    language === 'ne'
      ? theme.plateTitlesNe[plateIndex]
      : theme.plateTitlesEn[plateIndex];
  const roman = plateIndex === 0 ? 'I' : plateIndex === 1 ? 'II' : 'III';

  const inner = (
    <div
      className={`group relative aspect-[4/3] w-full overflow-hidden border border-[#D9B668]/30 bg-[#140C0E] ${className}`}
    >
      <ChapterStoryArtIllustration
        chapter={chapter}
        plateIndex={plateIndex}
        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />

      {/* Measured Gradient Scrim for crisp legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B090A]/85 via-[#0B090A]/15 to-transparent"
      />

      {/* Explicit Story Art Badge */}
      <span
        className={`pointer-events-none absolute top-1.5 left-1.5 inline-flex items-center gap-1 border border-[#D9B668]/50 bg-[#0B090A]/85 font-medium tracking-[0.12em] text-[#E6CB8E] uppercase backdrop-blur-sm ${
          compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[10px]'
        }`}
      >
        Story Art
      </span>

      {compact ? (
        <div className="pointer-events-none absolute inset-x-1.5 bottom-1 flex items-center justify-between text-[9px] text-[#F6F1E7]/90">
          <span className="truncate pr-1">{plateTitle}</span>
          <span className="tabular-nums shrink-0 text-[#D9B668]/85">{roman}</span>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2 text-left">
          <div className="min-w-0">
            <p className="tabular-nums text-[10px] tracking-[0.16em] text-[#D9B668] uppercase">
              {language === 'ne'
                ? `अध्याय ${String(chapter.number).padStart(2, '0')} · चित्र ${roman}`
                : `Chapter ${String(chapter.number).padStart(2, '0')} · Plate ${roman}`}
            </p>
            <p className="font-display mt-0.5 truncate text-sm text-[#F6F1E7]">
              {plateTitle}
            </p>
          </div>
          <Feather
            className="h-3.5 w-3.5 shrink-0 text-[#D9B668]/80"
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`View Story Art: ${plateTitle} (${chapter.title})`}
        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B668]"
      >
        {inner}
      </button>
    );
  }

  return inner;
}

interface StoryArtLightboxModalProps {
  chapter: BookChapter;
  plateIndex: 0 | 1 | 2 | null;
  language: Language;
  onChangePlate: (next: 0 | 1 | 2 | null) => void;
}

const MODAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function StoryArtLightboxModal({
  chapter,
  plateIndex,
  language,
  onChangePlate,
}: StoryArtLightboxModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const theme = getChapterArtTheme(chapter.number);

  useEffect(() => {
    if (plateIndex === null) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onChangePlate(null);
      if (e.key === 'ArrowRight') {
        onChangePlate((((plateIndex + 1) % 3) as 0 | 1 | 2));
      }
      if (e.key === 'ArrowLeft') {
        onChangePlate((((plateIndex + 2) % 3) as 0 | 1 | 2));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plateIndex, onChangePlate]);

  const plateTitle =
    plateIndex !== null
      ? language === 'ne'
        ? theme.plateTitlesNe[plateIndex]
        : theme.plateTitlesEn[plateIndex]
      : '';

  return (
    <AnimatePresence>
      {plateIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Story Art: ${plateTitle}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070506]/95 p-4 backdrop-blur-xl sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#DFD5C3]">
              <span className="border border-[#D9B668]/50 bg-[#140C0E] px-2 py-0.5 text-[10px] font-medium tracking-[0.14em] text-[#E6CB8E] uppercase">
                Story Art
              </span>
              <span className="tabular-nums text-[#D9B668]">
                {plateIndex + 1} / 3
              </span>
              <span aria-hidden="true" className="text-[#D9B668]/45">
                ·
              </span>
              <span className="font-display text-sm text-[#F6F1E7]">
                {plateTitle}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onChangePlate(null)}
              aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close Story Art viewer'}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[#D9B668]/35 bg-[#0B090A]/80 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center py-4">
            <button
              type="button"
              aria-label={language === 'ne' ? 'अघिल्लो चित्र' : 'Previous Story Art'}
              onClick={() => onChangePlate(((plateIndex + 2) % 3) as 0 | 1 | 2)}
              className="absolute left-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/85 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              key={`${chapter.number}-${plateIndex}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: MODAL_EASE }}
              className="aspect-[4/3] w-full max-w-3xl overflow-hidden border border-[#D9B668]/40 bg-[#140C0E] shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
            >
              <ChapterStoryArtIllustration
                chapter={chapter}
                plateIndex={plateIndex}
                className="h-full w-full"
              />
            </motion.div>

            <button
              type="button"
              aria-label={language === 'ne' ? 'अर्को चित्र' : 'Next Story Art'}
              onClick={() => onChangePlate(((plateIndex + 1) % 3) as 0 | 1 | 2)}
              className="absolute right-0 z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#D9B668]/30 bg-[#0B090A]/85 text-[#F6F1E7] transition-colors hover:border-[#D9B668] hover:text-[#D9B668]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs text-[#D9B668]">
              {language === 'ne'
                ? `अध्याय ${String(chapter.number).padStart(2, '0')} · ${chapter.titleNe}`
                : `Chapter ${String(chapter.number).padStart(2, '0')} · ${chapter.title}`}
            </p>
            <p className="mt-1 text-xs text-[#A8998C]">
              {chapter.era}
              {chapter.location ? ` · ${chapter.location}` : ''}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
