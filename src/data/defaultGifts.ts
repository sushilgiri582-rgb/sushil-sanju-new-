import giftChristmasTreeImg from '../assets/images/gift_christmas_sparkle_tree_1797652133118.jpg';
import giftFutureHorizonImg from '../assets/images/gift_golden_future_horizon_1797652132972.jpg';
import giftRedRoseImg from '../assets/images/gift_glowing_red_rose_1797652131586.jpg';
import giftWaxLetterImg from '../assets/images/gift_wax_sealed_letter_1797652132799.jpg';
import { HeartGift, HeartGiftKind } from '../types/story';

export const DEFAULT_GIFT_IMAGES: Partial<Record<HeartGiftKind, string>> = {
  'love-letter': giftWaxLetterImg,
  rose: giftRedRoseImg,
  christmas: giftChristmasTreeImg,
  future: giftFutureHorizonImg,
};

export function resolveGiftImage(gift: HeartGift): string | null {
  if (gift.imageUrl && gift.imageUrl.startsWith('https://')) {
    return gift.imageUrl;
  }
  return DEFAULT_GIFT_IMAGES[gift.kind] ?? null;
}

export const DEFAULT_HEART_GIFTS: HeartGift[] = [
  {
    id: 'gift_love_letter',
    title: 'Love Letter',
    titleNe: 'मायाको चिठी',
    subtitle: 'A wax-sealed letter written quietly from the heart',
    subtitleNe: 'सुनौलो लाहा छाप लागेको मनदेखिको प्रेम पत्र',
    message: `My dearest Sanju,

Some feelings are easier to place gently on paper than to rush inside a fleeting message. Across every season since our story began in 2025, through warm afternoons, quiet laughter, long distances, and the imperfect moments we lived through, your place in my heart has remained honest and deeply respected.

I do not write this letter to ask for perfection, nor to place any weight upon your shoulders. I write simply to say thank you for every genuine memory we shared, for every lesson I learned along the way, and for the quiet warmth that still visits my mind whenever I think of you.

If ever there comes a moment when both of our hearts wish to speak openly again—with patience, kindness, and fresh understanding—I will listen with gratitude and calm sincerity.

With honesty, warmth, and respect,
Sushil`,
    messageNe: `प्यारी सञ्जु,

कतिपय भावनाहरू हतारका सन्देशभन्दा शान्त कागजमा कोमल ढंगले लेख्दा अझ साँचो लाग्छन्। २०२५ मा हाम्रो कथा सुरु भएयताका प्रत्येक मौसम—न्यानो दिनहरू, शान्त हाँसो, टाढाको दूरी र हामीले भोगेका अपूर्ण पलहरू—सबैको बीचमा मेरो मनमा तिम्रो लागि रहेको स्थान सधैं इमान्दार र सम्मानजनक रह्यो।

यो चिठी तिमीबाट पूर्णता खोज्न वा कुनै बोझ थोपर्न लेखिएको होइन। हामीले सँगै बाँचेका प्रत्येक वास्तविक सम्झना, ती पलबाट मैले सिकेका पाठ र तिमीलाई सम्झिँदा आज पनि मनमा आउने न्यानोपनका लागि धन्यवाद भन्न मात्र लेखिएको हो।

यदि कहिल्यै हाम्रा दुवै मनले फेरि धैर्य, दया र नयाँ समझदारीका साथ खुलेर बोल्ने इच्छा गर्छन् भने, म शान्त मन र कृतज्ञताका साथ तिम्रा कुरा सुन्नेछु।

इमान्दारिता, न्यानोपन र सम्मानसहित,
सुशील`,
    kind: 'love-letter',
    theme: 'crimson',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 1,
    status: 'published',
    isDefaultSeed: true,
  },
  {
    id: 'gift_memory_box',
    title: 'Memory Gift',
    titleNe: 'सम्झनाको बाकस',
    subtitle: 'Original photographs and video reels from our real archive',
    subtitleNe: 'हाम्रा वास्तविक तस्बिर र भिडियोहरूको चलचित्र झलक',
    message:
      'Every photograph and reel inside this box comes directly from our real shared archive—never invented, never staged. Take your time stepping softly through the light we genuinely lived.',
    messageNe:
      'यस बाकसभित्र रहेका प्रत्येक तस्बिर र भिडियो हाम्रो वास्तविक अभिलेखबाटै छानिएका हुन्—कुनै काल्पनिक वा नक्कली पल होइन। हामीले साँच्चै बाँचेको उज्यालोलाई शान्तपूर्वक फेरि नियाल।',
    kind: 'memory-box',
    theme: 'burgundy',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 2,
    status: 'published',
    isDefaultSeed: true,
  },
  {
    id: 'gift_red_rose',
    title: 'Rose Gift',
    titleNe: 'रातो गुलाबको उपहार',
    subtitle: 'A softly blooming velvet rose under golden candlelight',
    subtitleNe: 'सुनौलो उज्यालोमा फक्रिरहेको रातो गुलाब',
    message:
      'A single rose does not promise a world without thorns; it simply reminds us that beauty, gentleness, and quiet care are still worth offering freely. May this blooming rose bring a soft smile to your evening, Sanju.',
    messageNe:
      'एउटा गुलाबले काँडारहित संसारको वाचा गर्दैन; यसले केवल यत्ति सम्झाउँछ कि सुन्दरता, कोमलता र निःस्वार्थ हेरचाह सधैं बाँड्न लायक हुन्छन्। यो फक्रिरहेको रातो गुलाबले तिम्रो साँझमा एउटा मीठो मुस्कान ल्याओस्, सञ्जु।',
    kind: 'rose',
    theme: 'rose',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 3,
    status: 'published',
    isDefaultSeed: true,
  },
  {
    id: 'gift_promise_card',
    title: 'Promise Gift',
    titleNe: 'इमान्दार वाचा',
    subtitle: 'Words on honesty, respect, understanding, trust & effort',
    subtitleNe: 'इमान्दारिता, सम्मान, समझदारी, विश्वास र आपसी प्रयासको कार्ड',
    message: `A quiet promise carries no pressure and asks for no obligation in return. It is simply how I choose to show up—steadily and honestly—in my own actions:

• Honesty — speaking gently and truthfully even when words feel difficult.
• Respect — honoring your peace, your dreams, and your freedom to choose.
• Understanding — listening with patience rather than rushing to defend.
• Trust — building reliability through small consistent deeds over time.
• Mutual Effort — believing that real closeness grows only when both hearts walk freely toward it.`,
    messageNe: `एउटा शान्त वाचाले कुनै दबाब वा बाध्यता बोक्दैन। यो केवल मैले आफ्ना कर्ममा अँगाल्ने इमान्दार संकल्प मात्र हो:

• इमान्दारिता — शब्द गाह्रो लाग्दा पनि सत्य र कोमल ढंगले बोल्ने।
• सम्मान — तिम्रो शान्ति, तिम्रा सपना र स्वतन्त्र निर्णयलाई पूर्ण सम्मान गर्ने।
• समझदारी — रक्षात्मक भएर होइन, धैर्यपूर्वक सुनेर बुझ्ने प्रयास गर्ने।
• विश्वास — समयसँगै स–साना निरन्तर कामबाट भरपर्दो बन्ने।
• आपसी प्रयास — साँचो नजिकपन दुवै मनको स्वतन्त्र इच्छा र प्रयासले मात्र बढ्छ भन्ने स्वीकार गर्ने।`,
    kind: 'promise',
    theme: 'gold',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 4,
    status: 'published',
    isDefaultSeed: true,
  },
  {
    id: 'gift_christmas_surprise',
    title: 'Christmas Surprise',
    titleNe: 'क्रिसमसको विशेष उपहार',
    subtitle: 'Fairy lights, winter snow & a warm greeting for 2027',
    subtitleNe: 'झिलिमिली बत्ती, हिउँ र २०२७ को न्यानो शुभकामना',
    message:
      'Merry Christmas & Happy New Year 2027, Sanju! Beneath glowing lights and falling winter snow, may your home feel warm, your heart feel light, and every step into 2027 bring peace, good health, and joyful moments.',
    messageNe:
      'मेरी क्रिसमस तथा नयाँ वर्ष २०२७ को हार्दिक मंगलमय शुभकामना, सञ्जु! झिलिमिली बत्ती र परिरहेको हिउँको न्यानो वातावरणमा तिम्रो जीवनमा शान्ति, सुस्वास्थ्य र नयाँ वर्षभरि अनगिन्ती खुसीहरू छाइरहून्।',
    kind: 'christmas',
    theme: 'emerald',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 5,
    status: 'published',
    isDefaultSeed: true,
  },
  {
    id: 'gift_our_future',
    title: 'Our Future Gift',
    titleNe: 'हाम्रो भविष्यको उपहार',
    subtitle: 'Our Journey 2027 — growth, new beginnings & open skies',
    subtitleNe: 'हाम्रो यात्रा २०२७ — आत्मसुधार, नयाँ सुरुवात र खुला आशा',
    message:
      'Our Journey 2027 is not written in stone, and neither of us needs to rush the answer. I will keep studying, growing, and building a steadier future with gratitude. Whatever tomorrow holds, may it be gentle, truthful, and freely chosen by both hearts.',
    messageNe:
      '“हाम्रो यात्रा २०२७” कुनै बाध्यताको कथा होइन। म आफ्नो पढाइ, आत्मसुधार र भविष्य निर्माणमा निरन्तर अघि बढिरहनेछु। भोलिको बाटो जे भए पनि, त्यो इमान्दार, शान्त र दुवै मनको स्वतन्त्र इच्छाले रोजिएको सुन्दर सुरुवात होस्।',
    kind: 'future',
    theme: 'ivory',
    linkedMemoryIds: [],
    extraMedia: [],
    sortOrder: 6,
    status: 'published',
    isDefaultSeed: true,
  },
];
