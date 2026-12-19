import { Language, PageId } from '../types/story';

export interface NavItemConfig {
  id: PageId;
  roman: string;
  labelEn: string;
  labelNe: string;
  subtitleEn: string;
  subtitleNe: string;
}

export const SITE_PAGES: NavItemConfig[] = [
  {
    id: 'home',
    roman: '01',
    labelEn: 'Home',
    labelNe: 'गृहपृष्ठ',
    subtitleEn: 'Two Hearts, One Journey · 2025 — 2027',
    subtitleNe: 'दुई मुटु, एउटै यात्रा · २०२५ — २०२७',
  },
  {
    id: 'our-story',
    roman: '02',
    labelEn: 'Our Story',
    labelNe: 'हाम्रो कथा',
    subtitleEn: 'The complete digital chronicle in 23 chapters',
    subtitleNe: '२३ अध्यायमा हाम्रो सम्पूर्ण सम्बन्धको कथा',
  },
  {
    id: 'our-journey',
    roman: '03',
    labelEn: 'Our Journey',
    labelNe: 'हाम्रो यात्रा',
    subtitleEn: 'Chronological master timeline',
    subtitleNe: 'कालक्रम अनुसार हाम्रो समयरेखा',
  },
  {
    id: 'our-memories',
    roman: '04',
    labelEn: 'Our Memories',
    labelNe: 'हाम्रा सम्झनाहरू',
    subtitleEn: 'Original photographs and video reels',
    subtitleNe: 'वास्तविक तस्बिर र भिडियो संग्रह',
  },
  {
    id: 'special-moments',
    roman: '05',
    labelEn: 'Special Moments',
    labelNe: 'विशेष पलहरू',
    subtitleEn: 'Birthdays, festivals, trips, gifts & milestones',
    subtitleNe: 'जन्मदिन, चाडपर्व, यात्रा, उपहार र विशेष दिनहरू',
  },
  {
    id: 'our-letters',
    roman: '06',
    labelEn: 'Our Letters',
    labelNe: 'हाम्रा पत्रहरू',
    subtitleEn: 'Personal letters and heartfelt prose',
    subtitleNe: 'व्यक्तिगत चिठी र मनका भावनाहरू',
  },
  {
    id: 'my-feelings',
    roman: '07',
    labelEn: 'My Feelings',
    labelNe: 'मेरा भावनाहरू',
    subtitleEn: 'Love, mistakes, growth, and quiet hope',
    subtitleNe: 'माया, गल्ती, सिकाइ र आशाको आत्ममन्थन',
  },
  {
    id: 'my-journey',
    roman: '08',
    labelEn: 'My Journey',
    labelNe: 'मेरो व्यक्तिगत यात्रा',
    subtitleEn: 'Struggles, Japanese studies, career & public service',
    subtitleNe: 'संघर्ष, जापानी भाषा अध्ययन, करियर र राजनीतिक यात्रा',
  },
  {
    id: 'christmas-2027',
    roman: '09',
    labelEn: 'Our Journey 2027',
    labelNe: 'हाम्रो यात्रा २०२७',
    subtitleEn: 'Final chapter · Christmas & New Year 2027 invitation',
    subtitleNe: 'अन्तिम अध्याय · क्रिसमस र नयाँ वर्ष २०२७ निमन्त्रणा',
  },
];

export const COPY: Record<
  Language,
  {
    brand: string;
    edition: string;
    heroTitle: string;
    heroSubtitle: string;
    heroYears: string;
    heroEditionLine: string;
    heroSummary: string;
    beginChronicle: string;
    openInvitation: string;
    openChapters: string;
    close: string;
    previousChapter: string;
    nextChapter: string;
    chaptersIndex: string;
    archivalIntegrityTitle: string;
    archivalIntegrityBody: string;
    awaitingManuscriptBadge: string;
    awaitingManuscriptNote: string;
    noFakePhotosNotice: string;
    footerLine: string;
    footerRights: string;
    languageLabel: string;
  }
> = {
  en: {
    brand: 'Sushil & Sanju',
    edition: 'Christmas & New Year 2027 Edition',
    heroTitle: 'Our Story',
    heroSubtitle: 'Two Hearts, One Journey',
    heroYears: '2025 — 2027',
    heroEditionLine: 'Sushil & Sanju · Christmas & New Year 2027 Edition',
    heroSummary:
      'A quiet, enduring digital monograph preserving real memories, original photographs, handwritten words, and the honest road we walked together.',
    beginChronicle: 'Read Our Story',
    openInvitation: '2027 Invitation',
    openChapters: 'Chapters',
    close: 'Close',
    previousChapter: 'Previous Chapter',
    nextChapter: 'Next Chapter',
    chaptersIndex: 'Complete Index',
    archivalIntegrityTitle: 'Verified Source-First Archive',
    archivalIntegrityBody:
      'Every chapter, timeline event, and Nepali expression is drawn faithfully from the verified 55-page manuscript ("सम्पन्न भए माया अधुरो रहे कहानि")—zero fabricated dates, conversations, or stock photos.',
    awaitingManuscriptBadge: 'Verified Original Manuscript · 55 Pages',
    awaitingManuscriptNote:
      'Extracted directly from Sushil’s 55-page handwritten relationship document, preserving original dates, places, Nepali expressions, and emotional honesty.',
    noFakePhotosNotice:
      'Original photographs and videos only. Stock imagery is strictly excluded from personal memory frames.',
    footerLine: 'Preserving every real memory with honesty, care, and respect.',
    footerRights: 'Private Digital Chronicle · Sushil & Sanju · 2025 — 2027',
    languageLabel: 'Language',
  },
  ne: {
    brand: 'सुशील र सञ्जु',
    edition: 'क्रिसमस र नयाँ वर्ष २०२७ संस्करण',
    heroTitle: 'हाम्रो कथा',
    heroSubtitle: 'दुई मुटु, एउटै यात्रा',
    heroYears: '२०२५ — २०२७',
    heroEditionLine: 'सुशील र सञ्जु · क्रिसमस र नयाँ वर्ष २०२७ संस्करण',
    heroSummary:
      'हाम्रा वास्तविक सम्झना, मौलिक तस्बिर, चिठीहरू र सँगै हिँडेको इमान्दार यात्रालाई जस्ताको तस्तै जोगाएर राख्ने डिजिटल पुस्तक।',
    beginChronicle: 'हाम्रो कथा पढ्नुहोस्',
    openInvitation: '२०२७ निमन्त्रणा',
    openChapters: 'अध्यायहरू',
    close: 'बन्द गर्नुहोस्',
    previousChapter: 'अघिल्लो अध्याय',
    nextChapter: 'अर्को अध्याय',
    chaptersIndex: 'सम्पूर्ण सूची',
    archivalIntegrityTitle: 'सत्य र मौलिकतामा आधारित अभिलेख',
    archivalIntegrityBody:
      'प्रत्येक अध्याय, समयरेखा र नेपाली अभिव्यक्ति मूल ५५ पृष्ठको दस्तावेज ("सम्पन्न भए माया अधुरो रहे कहानि") बाट जस्ताको तस्तै संकलन गरिएको छ—कुनै काल्पनिक मिति वा नक्कली तस्बिर छैन।',
    awaitingManuscriptBadge: 'प्रमाणित मूल दस्तावेज · ५५ पृष्ठ',
    awaitingManuscriptNote:
      'सुशीलको ५५ पृष्ठको मूल दस्तावेजबाट वास्तविक मिति, स्थान, नेपाली भाव र इमान्दारीपूर्वक संकलित।',
    noFakePhotosNotice:
      'केवल वास्तविक तस्बिर र भिडियोहरू मात्र। नक्कली वा स्टक तस्बिरहरू पूर्ण रूपमा निषेधित छन्।',
    footerLine: 'प्रत्येक वास्तविक सम्झनालाई इमान्दारिता, माया र सम्मानका साथ सुरक्षित गर्दै।',
    footerRights: 'निजी डिजिटल अभिलेख · सुशील र सञ्जु · २०२५ — २०२७',
    languageLabel: 'भाषा',
  },
};
