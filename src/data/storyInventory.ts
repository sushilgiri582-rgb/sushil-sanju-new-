import { StoryInventoryItem } from '../types/story';

/**
 * Verified Story Content Inventory extracted strictly from Pages 1–55
 * of "सम्पन्न भए माया अधुरो रहे कहानि — सुशिल सन्जु".
 * Dates are preserved verbatim where present; approximate periods are marked explicitly.
 */
export const STORY_INVENTORY: StoryInventoryItem[] = [
  {
    id: 'ev-01',
    eventTitle: "First Sight at Sirjana's Room",
    eventTitleNe: 'सिर्जनाको कोठामा पहिलो झलक',
    dateDisplay: 'Before 2025/02/27',
    isApproximateDate: true,
    location: 'Kathmandu / Bhaktapur (Sirjana’s room)',
    sourceReference: 'PDF Page 1',
    importantDetails:
      'Sushil went with Amrit to Sirjana’s room to get mutton and saw Sanju for the first time. He did not speak to her then, but searched for 7–8 days afterward without finding her.',
    importantDetailsNe:
      'अमृतसँग सिर्जनाको कोठामा खसीको मासु लिन जाँदा सञ्जुलाई पहिलो पटक देखेँ। त्यतिबेला कुरा भएन, तर ७–८ दिनसम्म खोजिरहेँ।',
    relatedMediaIds: [],
    proposedChapterNumber: 1,
    category: 'First Meeting',
  },
  {
    id: 'ev-02',
    eventTitle: 'Finding Sanju on Facebook',
    eventTitleNe: 'फेसबुकमा सञ्जुलाई भेटेको दिन',
    dateDisplay: '2025-02-27',
    isApproximateDate: false,
    location: 'Facebook',
    sourceReference: 'PDF Page 1',
    importantDetails:
      'Found Sanju on Facebook, sent a friend request and message with great joy, received no reply at first, and sought Sirjana’s help.',
    importantDetailsNe:
      '२०२५/०२/२७ मा फेसबुकमा सञ्जुलाई भेटेँ, साथी बन्न अनुरोध र सन्देश पठाएँ, अनि सिर्जनाको सहयोग लिएँ।',
    relatedMediaIds: [],
    proposedChapterNumber: 1,
    category: 'First Meeting',
  },
  {
    id: 'ev-03',
    eventTitle: 'First Meeting in Thimi & Everest MOMO',
    eventTitleNe: 'ठिमीमा पहिलो भेट र एभरेष्ट म:म:',
    dateDisplay: '2025-03-08',
    isApproximateDate: false,
    location: 'Thimi (Everest MOMO)',
    sourceReference: 'PDF Page 1',
    importantDetails:
      'Sushil was working in Lalitpur and reached Thimi within 10 minutes after hearing Sirjana and Sanju were there. Walked straight into the glass door at Everest MOMO; Sirjana hid his bike key playfully. Later all three went on bike for pani puri and shared tea together for the first time.',
    importantDetailsNe:
      '२०२५/०३/०८ मा ललितपुरबाट १० मिनेटमै ठिमी पुगेर पहिलो भेट भयो। एभरेष्ट म:म: मा ऐनामा ठोकिएको रमाइलो घटना, पानीपुरी र पहिलो पटक सँगै चिया पिएको मिठो क्षण।',
    relatedMediaIds: [],
    proposedChapterNumber: 2,
    category: 'First Meeting',
  },
  {
    id: 'ev-04',
    eventTitle: 'Suryabinayak Hanuman Ji Mandir Visit',
    eventTitleNe: 'सूर्यविनायक हनुमान मन्दिर दर्शन',
    dateDisplay: '2025-04-12',
    isApproximateDate: false,
    location: 'Suryabinayak, Bhaktapur',
    sourceReference: 'PDF Page 1',
    importantDetails:
      'Visited Suryabinayak Hanuman Ji Mandir together and took photographs. Sushil offered his bike anytime she needed help.',
    importantDetailsNe:
      '२०२५/०४/१२ मा सूर्यविनायक हनुमान जीको मन्दिर गएर फोटो खिच्यौं र आवश्यक परे सधैं साथ दिने वाचा गरियो।',
    relatedMediaIds: [],
    proposedChapterNumber: 3,
    category: 'Romantic Moments',
  },
  {
    id: 'ev-05',
    eventTitle: 'Holi Meet at Koteshwor',
    eventTitleNe: 'होलीमा कोटेश्वर भेट र चिया',
    dateDisplay: 'Holi 2025',
    isApproximateDate: true,
    location: 'Koteshwor, Kathmandu',
    sourceReference: 'PDF Pages 2, 4',
    importantDetails:
      'Though outside Kathmandu for work, Sushil returned to Kathmandu just to meet Sanju at Koteshwor, picked her up, and shared tea on the way back.',
    importantDetailsNe:
      'होलीको बेला काठमाडौँ बाहिर भए पनि सञ्जुलाई भेट्न कोटेश्वर आएर सँगै चिया पिएको रमाइलो पल।',
    relatedMediaIds: [],
    proposedChapterNumber: 6,
    category: 'Festivals',
  },
  {
    id: 'ev-06',
    eventTitle: 'Full Moon Night & Tiger Rumor in the Village',
    eventTitleNe: 'पूर्णिमाको रात र गाउँको सम्झना',
    dateDisplay: 'Spring 2025 (Full Moon Night)',
    isApproximateDate: true,
    location: 'Sushil’s Village',
    sourceReference: 'PDF Pages 2, 4',
    importantDetails:
      'Sirjana and Sanju visited Sushil’s village on a full moon night. Rumors of a tiger scared them while cutting grass; later they missed the bus and walked down together.',
    importantDetailsNe:
      'सिर्जना र सञ्जु पूर्णिमाको रात गाउँ गएको, बाघ आएको हल्लाले डराउँदै घाँस काटेको र बस छुटेर हिँड्दै तलसम्म आएको अविस्मरणीय सम्झना।',
    relatedMediaIds: [],
    proposedChapterNumber: 7,
    category: 'Travel and Adventures',
  },
  {
    id: 'ev-07',
    eventTitle: 'USA Visa Preparation at the Cooperative',
    eventTitleNe: 'अमेरिका भिसाको तयारी र कागजपत्र सहयोग',
    dateDisplay: '2025 (Visa Preparation Period)',
    isApproximateDate: true,
    location: 'Cooperative Office & Home',
    sourceReference: 'PDF Page 3',
    importantDetails:
      'Sushil typed Sanju’s documents on his cooperative office computer, verified form details, and photocopied papers from home—proud to support her dream with full trust.',
    importantDetailsNe:
      'सहकारीको कम्प्युटरमा बसेर सञ्जुका कागजपत्र टाइपिङ, फर्म र फोटोकपी गर्दै पूर्ण विश्वासका साथ उनको सपनामा साथ दिएको समय।',
    relatedMediaIds: [],
    proposedChapterNumber: 12,
    category: 'Romantic Moments',
  },
  {
    id: 'ev-08',
    eventTitle: 'USA Visa Approval & Night Aarti at Pashupatinath',
    eventTitleNe: 'भिसा स्वीकृति र पशुपतिमा रात्रि आरती',
    dateDisplay: '2025 (Visa Interview Day)',
    isApproximateDate: true,
    location: 'US Embassy & Pashupatinath Temple, Kathmandu',
    sourceReference: 'PDF Pages 4–5',
    importantDetails:
      'Waited outside during her interview; celebrated together when her USA visa was approved, then attended evening Aarti at Pashupatinath Temple.',
    importantDetailsNe:
      'भिसा अन्तर्वार्तामा सँगै बसेर भिसा लाग्दाको अपार खुसी साटेको र त्यही राति पशुपतिनाथमा सँगै आरती हेरेको पवित्र क्षण।',
    relatedMediaIds: [],
    proposedChapterNumber: 12,
    category: 'Romantic Moments',
  },
  {
    id: 'ev-09',
    eventTitle: 'Nagarkot, Gundu, Balaju & Night Rides',
    eventTitleNe: 'नगरकोट, गुन्डु, बालाजु र नाइट राइडहरू',
    dateDisplay: '2025 (Before Departure)',
    isApproximateDate: true,
    location: 'Nagarkot, Gundu, Balaju, Kamal Pokhari, Banepa, Changu, Lily Foodland',
    sourceReference: 'PDF Page 5',
    importantDetails:
      'Walked in the rain around Nagarkot, Gundu, and Balaju; went on night rides across Kamal Pokhari, Sita Pokhari, Banepa, Changu, and Subarneshwor, swimming and dining at Lily Foodland.',
    importantDetailsNe:
      'नगरकोट, गुन्डु र बालाजुमा पानीमा भिजेर हिँडेको तथा कमलपोखरी, बनेपा, चाँगु र लिली फुडल्याण्डका नाइट राइडहरू।',
    relatedMediaIds: [],
    proposedChapterNumber: 8,
    category: 'Travel and Adventures',
  },
  {
    id: 'ev-10',
    eventTitle: 'Hetauda Surprise & Birgunj Trip',
    eventTitleNe: 'हेटौँडा सरप्राइज र वीरगञ्ज यात्रा',
    dateDisplay: '2025 (Abroad Process Period)',
    isApproximateDate: true,
    location: 'Hetauda & Birgunj',
    sourceReference: 'PDF Pages 5–6',
    importantDetails:
      'Travelled to Hetauda to surprise Sanju during her abroad processing, went briefly to Birgunj in intense heat, and returned to Hetauda at night to comfort and spend time with her.',
    importantDetailsNe:
      'विदेश प्रक्रियाका बेला हेटौँडा पुगेर सरप्राइज दिएको, वीरगञ्ज घुमेको र फेरि हेटौँडा फर्केर सँगै समय बिताएको यात्रा।',
    relatedMediaIds: [],
    proposedChapterNumber: 8,
    category: 'Travel and Adventures',
  },
  {
    id: 'ev-11',
    eventTitle: 'Village 5th & 8th Revelation, Apology & Reconciliation',
    eventTitleNe: 'गाउँको ५ र ८ तारिखको पीडा, माफी र नयाँ सुरुवात',
    dateDisplay: '5th & 8th (Month unspecified in manuscript)',
    isApproximateDate: true,
    location: 'Village',
    sourceReference: 'PDF Pages 5–6',
    importantDetails:
      'Discovered painful truth on the 5th and 8th about earlier contact with an old partner; Sanju admitted her mistake and apologized, leading to forgiveness and patience.',
    importantDetailsNe:
      '५ र ८ तारिखमा पुरानो सम्बन्धबारे थाहा पाउँदा मनमा गहिरो चोट लागे पनि सञ्जुले गल्ती स्वीकार र माफी मागेपछि पुनः विश्वासको प्रयास गरिएको रात।',
    relatedMediaIds: [],
    proposedChapterNumber: 17,
    category: 'Important Conversations',
  },
  {
    id: 'ev-12',
    eventTitle: 'Lost Wallet in Kathmandu Found via TikTok',
    eventTitleNe: 'काठमाडौँमा हराएको वालेट टिकटकबाट फिर्ता',
    dateDisplay: '2025 (Before Departure)',
    isApproximateDate: true,
    location: 'Kathmandu & Jadibuti',
    sourceReference: 'PDF Pages 6–7',
    importantDetails:
      'Met in Kathmandu, laughed together, then realized Sanju’s wallet was lost; recovered it after the finder posted on TikTok.',
    importantDetailsNe:
      'काठमाडौँ भेटपछि हराएको सञ्जुको वालेट भेट्ने व्यक्तिले टिकटक बनाएर राखेपछि सुरक्षित फिर्ता पाएको रमाइलो घटना।',
    relatedMediaIds: [],
    proposedChapterNumber: 5,
    category: 'Travel and Adventures',
  },
  {
    id: 'ev-13',
    eventTitle: 'Surprise Birthday at Monk Temple Resort & Family Meeting',
    eventTitleNe: 'मङ्क टेम्पल रिसोर्टमा सरप्राइज जन्मदिन र परिवार भेट',
    dateDisplay: '2025 (Before Departure)',
    isApproximateDate: true,
    location: 'Monk Temple Resort & Kathmandu',
    sourceReference: 'PDF Page 7',
    importantDetails:
      'Planned a surprise birthday celebration at Monk Temple Resort, went shopping together, shared 24-hour memories with home-cooked food, and met Sanju’s mother and father in Kathmandu.',
    importantDetailsNe:
      'मङ्क टेम्पल रिसोर्टमा जन्मदिनको सरप्राइज, विदेश जाने सपिङ र सञ्जुका बुवा–ममीसँग काठमाडौँमा परिचय भएको विशेष क्षण।',
    relatedMediaIds: [],
    proposedChapterNumber: 9,
    category: 'Birthdays',
  },
  {
    id: 'ev-14',
    eventTitle: 'Dakshinkali, Guhyeshwari, Hanuman Chalisa & 11 PM Airport Goodbye',
    eventTitleNe: 'मन्दिर दर्शन, हनुमान चालिसा र ११ बजेको एयरपोर्ट बिदाइ',
    dateDisplay: 'Departure Day (11:00 PM Flight)',
    isApproximateDate: true,
    location: 'Dakshinkali, Guhyeshwari, Suryabinayak & Tribhuvan International Airport',
    sourceReference: 'PDF Pages 8, 22',
    importantDetails:
      'Visited Dakshinkali, Guhyeshwari, and Suryabinayak; walked extensively to find a Hanuman Chalisa booklet to gift her. Sanju gave Sushil a heartfelt letter at the airport before her 11 PM flight, while Sushil hid his tears and noticed her final call to her ex.',
    importantDetailsNe:
      'दक्षिणकाली र गुह्येश्वरी दर्शन, विमान यात्राअघि हनुमान चालिसा खोजेर दिएको पल, एयरपोर्टमा सञ्जुले दिएको चिठी र राति ११ बजेको भावुक बिदाइ।',
    relatedMediaIds: [],
    proposedChapterNumber: 13,
    category: 'Airport and Long Distance',
  },
  {
    id: 'ev-15',
    eventTitle: 'Long-Distance Struggles, Email & Malta / Loksewa Encouragement',
    eventTitleNe: 'विदेश दूरी, इमेल संवाद र माल्टा / लोकसेवाको हौसला',
    dateDisplay: 'Post-Departure 2025',
    isApproximateDate: true,
    location: 'Nepal — USA (Long Distance)',
    sourceReference: 'PDF Pages 9–11, 20–21',
    importantDetails:
      'Navigated misunderstandings, unblocking pain, an honest email from Sushil, and Sanju’s encouraging reply "All the best, You can do it ❤️" while Sushil awaited Malta interview and Loksewa results.',
    importantDetailsNe:
      'दूरीपछिका कठिन संवाद, इमेलमा व्यक्त भावना र माल्टा अन्तर्वार्ता तथा लोकसेवा नतिजा पर्खिरहँदा सञ्जुले दिएको हौसला।',
    relatedMediaIds: [],
    proposedChapterNumber: 14,
    category: 'Airport and Long Distance',
  },
  {
    id: 'ev-16',
    eventTitle: 'Returning to Hotel Work & Owner’s Advice',
    eventTitleNe: 'होटल काममा पुनरागमन र साउजीको सल्लाह',
    dateDisplay: 'Long-Distance Period',
    isApproximateDate: true,
    location: 'Workplace Hotel, Nepal',
    sourceReference: 'PDF Page 23',
    importantDetails:
      'When the former hotel offered work again, Sushil asked Sanju first; she encouraged him ("जाउ, काम गर"), and the hotel owner reminded him not to let go of true love.',
    importantDetailsNe:
      'पुरानो होटलबाट कामको बोलावट आउँदा सञ्जुको सल्लाह लिएर काममा फर्केको र साउजीले "अब सञ्जुलाई नछोड है" भनेको पल।',
    relatedMediaIds: [],
    proposedChapterNumber: 20,
    category: 'Other Memories',
  },
  {
    id: 'ev-17',
    eventTitle: 'Motorcycle Accident & Quiet Hurt',
    eventTitleNe: 'मोटरसाइकल दुर्घटना र मनको खालीपन',
    dateDisplay: 'Long-Distance Period',
    isApproximateDate: true,
    location: 'Nepal (on the way to sister’s home)',
    sourceReference: 'PDF Pages 24–25',
    importantDetails:
      'Injured his leg in a motorcycle accident while picking up a TV sent by his brother-in-law; felt deeply lonely when her response lacked the warmth and care he hoped for.',
    importantDetailsNe:
      'दिदीको घरमा भिनाजुले पठाएको टिभी लिन जाँदा भएको बाइक दुर्घटना र चोटको बेला खोजिएको भावनात्मक साथको अभाव।',
    relatedMediaIds: [],
    proposedChapterNumber: 16,
    category: 'Important Conversations',
  },
  {
    id: 'ev-18',
    eventTitle: 'Two Wheels of One Chariot — 10-Minute Call',
    eventTitleNe: 'एउटै रथका दुई पाङ्ग्रा — १० मिनेटपछिको संवाद',
    dateDisplay: 'Long-Distance Period',
    isApproximateDate: true,
    location: 'Phone Call (Nepal — USA)',
    sourceReference: 'PDF Pages 32–34',
    importantDetails:
      'After waiting anxiously for her 10-minute callback, Sushil explained that a relationship is like a chariot with two wheels—both sides must pull equally.',
    importantDetailsNe:
      'तीन पटकको फोनपछि १० मिनेटमा आएको कलमा "हामी एउटै रथका दुई पाङ्ग्रा जस्तै हौँ" भन्दै सम्बन्ध जोगाउने गहिरो संवाद।',
    relatedMediaIds: [],
    proposedChapterNumber: 16,
    category: 'Important Conversations',
  },
  {
    id: 'ev-19',
    eventTitle: '6 AM Wake-Up Call & Gift Quality Remark',
    eventTitleNe: 'बिहान ६ बजेको फोन र उपहारप्रतिको मन दुखाइ',
    dateDisplay: 'Long-Distance Period',
    isApproximateDate: true,
    location: 'Nepal — USA',
    sourceReference: 'PDF Pages 35–38',
    importantDetails:
      'Called 12–15 times at 6 AM so she could retrieve her workplace key; later deeply hurt when humble keepsake gifts (bottle, cup, thermos) were called "not of quality", followed by her quiet "Sorry".',
    importantDetailsNe:
      'बिहान ६ बजे १२–१५ पटक फोन गरेर कामको चाबी सम्झाएको र पछि प्रेमपूर्वक दिएका साना उपहारप्रति चित्त दुखेको प्रसंग।',
    relatedMediaIds: [],
    proposedChapterNumber: 10,
    category: 'Special Gifts',
  },
  {
    id: 'ev-20',
    eventTitle: "Seven Days of Valentine's Website & Valentine's Day",
    eventTitleNe: 'भ्यालेन्टाइन सप्ताह वेबसाइट र भ्यालेन्टाइन डे',
    dateDisplay: "Valentine's Week (Feb 7–14, 2026)",
    isApproximateDate: false,
    location: 'sentwithlove.netlify.app · Nepal — USA',
    sourceReference: 'PDF Pages 29–30, 39–44',
    importantDetails:
      'Sushil hand-built a 7-page Valentine website (Rose Day through Valentine’s Day) and filmed a heartfelt video from Nepal hoping to open it together on video call, yet timing and distance turned the day into quiet heartbreak.',
    importantDetailsNe:
      'रोज डे देखि भ्यालेन्टाइन डे सम्म ७ वटा छुट्टाछुट्टै वेबपेज र भिडियो बनाएर सँगै मनाउने सपना देखेको भ्यालेन्टाइन सप्ताह।',
    relatedMediaIds: [],
    proposedChapterNumber: 15,
    category: "Valentine's Day",
  },
  {
    id: 'ev-21',
    eventTitle: '10:57 PM Decision & Final Gift Parcel',
    eventTitleNe: 'राति १०:५७ को निर्णय र अन्तिम उपहार पार्सल',
    dateDisplay: 'Post-Valentine Period (10:57 PM)',
    isApproximateDate: true,
    location: 'Nepal — USA',
    sourceReference: 'PDF Pages 45–48',
    importantDetails:
      'Received her 10:57 PM message "I have made a decision... Bye, it’s over now", followed by a thoughtful parcel gift she had sent from abroad, which Sushil accepted calmly while asking for clear conversation.',
    importantDetailsNe:
      'राति १०:५७ को "It’s over now" सन्देश र भोलिपल्ट आइपुगेको अन्तिम पार्सल उपहारको विरोधाभासी भावना।',
    relatedMediaIds: [],
    proposedChapterNumber: 18,
    category: 'Special Gifts',
  },
  {
    id: 'ev-22',
    eventTitle: 'Nepal Election News & Reconnection',
    eventTitleNe: 'नेपालको चुनाव अपडेट र पुनः संवाद',
    dateDisplay: 'Nepal Election Period',
    isApproximateDate: true,
    location: 'Nepal — USA',
    sourceReference: 'PDF Page 49',
    importantDetails:
      'Daily updates about Nepal’s election ("आज के news छ?") briefly rebuilt warmth and daily conversation between them.',
    importantDetailsNe:
      'नेपालको चुनावका समाचार साटासाट गर्दागर्दै फेरि एकपटक संवादको न्यानोपन फर्किएको समय।',
    relatedMediaIds: [],
    proposedChapterNumber: 20,
    category: 'Important Conversations',
  },
  {
    id: 'ev-23',
    eventTitle: 'Seven-Day Silence & Compiling the 55-Page Chronicle',
    eventTitleNe: 'सात दिनको मौनता र यो ५५ पृष्ठको कथा लेखन',
    dateDisplay: '2026',
    isApproximateDate: true,
    location: 'Nepal',
    sourceReference: 'PDF Pages 52–55',
    importantDetails:
      'After waiting quietly for seven days without initiating contact, Sushil gathered all memories, letters, Drive links, and honest reflections into this book—preserving the truth and respecting whatever future path both choose.',
    importantDetailsNe:
      'सात दिनको मौन प्रतीक्षापछि आफ्ना सम्पूर्ण सम्झना, भावना र इमान्दार सत्यलाई एकसाथ यो पुस्तकमा उतारेको अन्तिम अध्याय।',
    relatedMediaIds: [],
    proposedChapterNumber: 22,
    category: 'Letters',
  },
];
