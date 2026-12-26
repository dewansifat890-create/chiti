import {
  TemplateMeta,
  ThemeMood,
  ThemePalette,
  WishData,
} from '../types/wish';

import heroDeskImg from '../assets/images/hero_wishing_desk_1798087686406.jpg';
import birthdayCardImg from '../assets/images/template_birthday_card_1798087687145.jpg';
import friendshipCardImg from '../assets/images/template_friendship_card_1798087687390.jpg';
import anniversaryCardImg from '../assets/images/template_anniversary_card_1798087688590.jpg';
import cartoonWalkImg from '../assets/images/cartoon_memory_walk_1798088385917.jpg';
import cartoonRainImg from '../assets/images/cartoon_memory_rain_1798088386272.jpg';
import cartoonTeaImg from '../assets/images/cartoon_memory_tea_1798088386640.jpg';
import cartoonSunsetImg from '../assets/images/cartoon_memory_sunset_1798088386887.jpg';
import cartoonFlowersImg from '../assets/images/cartoon_memory_flowers_1798088387439.jpg';

export const GENERATED_IMAGES = {
  heroDesk: heroDeskImg,
  birthdayCard: birthdayCardImg,
  friendshipCard: friendshipCardImg,
  anniversaryCard: anniversaryCardImg,
} as const;

export const CARTOON_GALLERY_IMAGES = {
  walk: cartoonWalkImg,
  rain: cartoonRainImg,
  tea: cartoonTeaImg,
  sunset: cartoonSunsetImg,
  flowers: cartoonFlowersImg,
} as const;

export const THEME_MOODS: Record<ThemeMood, ThemePalette> = {
  maroon_gold: {
    id: 'maroon_gold',
    label: 'সোনালি মেরুন',
    swatch: '#7D111C',
    canvasBg:
      'radial-gradient(90% 60% at 50% 25%, #FFF9F1 0%, #F9ECDB 58%, #F2DEC6 100%)',
    cardBg:
      'radial-gradient(95% 85% at 50% 20%, #FCF2DF 0%, #F5E4C3 65%, #EFD9B4 100%)',
    primary: '#6A1019',
    primarySoft: '#9E1422',
    accent: '#C88D2C',
    ink: '#3E1B16',
    muted: '#7D4B3B',
    border: '#7D1B22',
    buttonGradient: 'linear-gradient(135deg, #B91C2C 0%, #7D0E1A 100%)',
  },
  rose_blush: {
    id: 'rose_blush',
    label: 'গোলাপি রোজ',
    swatch: '#9D2C4B',
    canvasBg:
      'radial-gradient(90% 60% at 50% 25%, #FFF7F8 0%, #FBEAEF 56%, #F3D9E0 100%)',
    cardBg:
      'radial-gradient(95% 85% at 50% 20%, #FFF9FA 0%, #F9E9EE 65%, #F2DCE3 100%)',
    primary: '#7A1B37',
    primarySoft: '#B03457',
    accent: '#C57B57',
    ink: '#3F1F28',
    muted: '#7A4C58',
    border: '#9A2E4B',
    buttonGradient: 'linear-gradient(135deg, #BD3E62 0%, #7A1B37 100%)',
  },
  midnight_gold: {
    id: 'midnight_gold',
    label: 'রাতের আকাশ',
    swatch: '#1E2D45',
    canvasBg:
      'radial-gradient(90% 60% at 50% 20%, #243550 0%, #172336 60%, #101826 100%)',
    cardBg:
      'radial-gradient(95% 85% at 50% 20%, #FCF6EC 0%, #F4E8D5 68%, #EBDBC2 100%)',
    primary: '#1E2D45',
    primarySoft: '#334C72',
    accent: '#D49E3D',
    ink: '#243040',
    muted: '#5A677A',
    border: '#2B4061',
    buttonGradient: 'linear-gradient(135deg, #D49E3D 0%, #9E6E1E 100%)',
  },
  sage_cream: {
    id: 'sage_cream',
    label: 'সবুজ বাগান',
    swatch: '#2D5240',
    canvasBg:
      'radial-gradient(90% 60% at 50% 25%, #F7FAF6 0%, #E7F0E6 58%, #DAE7D9 100%)',
    cardBg:
      'radial-gradient(95% 85% at 50% 20%, #FCFDF9 0%, #EFF4EA 68%, #E4ECDE 100%)',
    primary: '#234435',
    primarySoft: '#3B6B54',
    accent: '#B87E36',
    ink: '#24342C',
    muted: '#536A5E',
    border: '#365F4B',
    buttonGradient: 'linear-gradient(135deg, #3B6B54 0%, #234435 100%)',
  },
};

export const WISH_TEMPLATES: TemplateMeta[] = [
  {
    id: 'envelope_love',
    category: 'love',
    categoryLabel: 'ভালোবাসা',
    title: 'ভালোবাসার ১০০ দিন',
    tagline: 'মোমের সিলের খাম',
    description:
      'লাল মোমের সিল খুলে ৩ডি খাম থেকে বেরিয়ে আসবে গল্প, গোপন চিঠি, কার্টুন গ্যালারি ও কমেন্ট বক্স।',
    previewImage: '/assets/layers/cover-no-hearts.jpg',
    durationLabel: 'ডেমো খাম',
    isOriginal: true,
  },
  {
    id: 'envelope_anniversary',
    category: 'anniversary',
    categoryLabel: 'অ্যানিভার্সারি',
    title: 'শুভ বিবাহ বার্ষিকী',
    tagline: 'মোমের সিলের খাম',
    description:
      'একই ৩ডি মোমের সিলের খাম—শুভ বিবাহ বার্ষিকী মার্কি, চিঠি, স্মৃতির গ্যালারি ও কমেন্ট বক্সসহ সাজানো।',
    previewImage: '/assets/layers/cover-no-hearts.jpg',
    durationLabel: 'ডেমো খাম',
    isOriginal: true,
  },
  {
    id: 'birthday_candle',
    category: 'birthday',
    categoryLabel: 'জন্মদিন',
    title: 'শুভ জন্মদিন',
    tagline: 'মোমবাতি নেভানো কার্ড',
    description:
      'জ্বলন্ত মোমবাতিতে ট্যাপ করে উইশ করার মুহূর্ত, জন্মদিনের চিঠি ও স্মৃতির ছবি।',
    previewImage: GENERATED_IMAGES.birthdayCard,
    durationLabel: 'কেক কার্ড',
  },
  {
    id: 'friendship_tea',
    category: 'wishes',
    categoryLabel: 'বন্ধু ও চিঠি',
    title: 'প্রিয় বন্ধুকে চিঠি',
    tagline: 'চায়ের আড্ডার চিঠি',
    description:
      'প্রিয় বন্ধু বা কাছের মানুষের জন্য আন্তরিক চিঠি, উক্তি ও ছবির পাতা।',
    previewImage: GENERATED_IMAGES.friendshipCard,
    durationLabel: 'হাতের চিঠি',
  },
  {
    id: 'anniversary_lantern',
    category: 'anniversary',
    categoryLabel: 'অ্যানিভার্সারি',
    title: 'শুভ বিবাহ বার্ষিকী',
    tagline: 'আলোকিত লণ্ঠন কার্ড',
    description:
      'বিবাহ বার্ষিকী বা বিশেষ একসাথে পথ চলার দিনকে মনে রাখার ছন্দময় চিঠি ও অ্যালবাম।',
    previewImage: GENERATED_IMAGES.anniversaryCard,
    durationLabel: 'বার্ষিকী কার্ড',
  },
];

export const DEFAULT_DEMO_LOVE_WISH: WishData = {
  slug: 'rahat-tanha-demo',
  templateId: 'envelope_love',
  themeMood: 'maroon_gold',
  createdAtMs: 1766188800000,
  occasionName: 'ভালোবাসার ১০০ দিন',
  headerTitle: 'প্রিয় মানুষের জন্য',
  mainHeading: 'ভালোবাসার ১০০ দিনের শুভেচ্ছা',
  pairName: 'রাহাত ও তানহা',
  recipientName: 'তানহা',
  senderName: 'রাহাত',
  rawDateInput: '20.12.2026',
  dateText: '২০ ডিসেম্বর ২০২৬',
  banglaDateText: '৫ পৌষ ১৪৩৩',
  subtitle: 'ভালোবাসার একশো দিনের শুভেচ্ছা',
  heroImage: '/assets/layers/couple-walking.webp',
  musicTitle: 'কত কিছু বাকি',
  salutation: 'প্রিয়,',
  firstBoardTitle: 'গল্পটা যেখান থেকে শুরু',
  storyParagraphs: [
    'আমাদের গল্পটা শুরু হয়েছিল একদম সাধারণ এক বিকেলে। ছোট্ট একটা আলাপ যে এতটা সুন্দর সম্পর্কে বদলে যাবে, আগে কখনো ভাবিনি। ✨',
    'তোমার হাসি, সহজ সরল কথা আর একটুখানি খোঁজ নেওয়া—সব মিলিয়ে দিনগুলো হঠাৎ করেই রঙিন হয়ে উঠল। 🥹',
    'প্রতিদিন নতুন করে বুঝি, কাছের মানুষ পাশে থাকলে পৃথিবীটা কতটা শান্ত আর সুন্দর মনে হয়। ❤️',
  ],
  secondCardTitle: 'তোমার সাথে প্রথম দেখা',
  secondCardParagraphs: [
    'প্রথম দেখার সেই মুহূর্তটার কথা আজও মনে আছে। হালকা বাতাস, চায়ের কাপ আর একটুখানি লজ্জা! ✨',
    'সেদিন কথা কম হয়েছিল ঠিকই, কিন্তু মনটা ভরে গিয়েছিল অদ্ভুত এক শান্তিতে।',
    'আজও যখন সেই বিকেলের কথা ভাবি, অজান্তেই মুখে হাসি চলে আসে। ❤️',
  ],
  failSectionTitle: 'তিনবার ব্যর্থ হওয়া',
  failParagraphs: [
    'মনের কথা বলার জন্য কয়েকবার চেষ্টা করেও সাহস হয়ে ওঠেনি… 😔',
    '১ম বার: ঠিক করেছিলাম সামনাসামনি বলবো, কিন্তু চোখে চোখ পড়তেই সব কথা ভুলে গেলাম! 🥺',
    '২য় বার: লম্বা একটা মেসেজ লিখেও শেষ মুহূর্তে আর সেন্ড করতে পারিনি—যদি তুমি অন্য কিছু ভাবো, সেই ভয়ে।',
    '৩য় বার: অবশেষে ছোট্ট করে বলার সাহস করলাম—আর সেটাই ছিল সবচেয়ে সুন্দর সিদ্ধান্ত। 🥹❤️',
  ],
  thirdCardTitle: 'তিন বছরের একতরফা অনুভূতি',
  thirdCardParagraphs: [
    'কিছু ভালো লাগা চুপচাপ মনের কোণে জমে থাকে। সময়ের সাথে সাথে সেটা আরও গভীর হয়ে ওঠে। 🥹',
    'দূরে থেকেও কারো ভালো থাকাটা নিজের আনন্দের কারণ হয়ে দাঁড়ায়—এই অনুভূতিটা সত্যিই আলাদা। ✨',
    'সবশেষে সেই না বলা কথাগুলোই আজ সবচেয়ে সুন্দর গল্প হয়ে আছে। ❤️',
  ],
  fourthCardTitle: 'অবশেষে সেই বিশেষ দিন',
  fourthCardParagraphs: [
    'অনেক দ্বিধা কাটিয়ে একদিন মনে হলো, না বললে হয়তো সারা জীবন আফসোস থেকেই যাবে। ঠিক তখনই একটা প্রিয় কথা মনে পড়ল… 💭',
    'মন খুলে সব কথা জানিয়ে দিলাম—একটু ভয়, একটু আশা নিয়ে অপেক্ষা করছিলাম। ✨',
    'তারপর তুমি যখন হাসিমুখে হ্যাঁ বললে, সেই মুহূর্তটাই হয়ে থাকল জীবনের সবচেয়ে প্রিয় স্মৃতি! ❤️🥹',
  ],
  quoteAuthor: 'হুমায়ূন ফরীদি বলেছেন,',
  quoteText:
    '“কাউকে ভালোবাসলে এখনই বলে দাও। তাকে হারানোর আগেই তোমার মনের কথাটা তাকে তুমি বলে ফেলো, এখনই বলো।”',
  endingTitle: 'এবার শুধু আমাদের গল্প',
  endingParagraphs: [
    'এখন তুমি শুধু ভালো লাগা নও, তুমি আমার সবচেয়ে আপন মানুষ। প্রতিটি ছোট মুহূর্ত আজ একসাথে সাজিয়ে রাখার মতো।',
    'কি, থাকবে না আমার পাশে?',
    'এখান থেকেই আমাদের নতুন অধ্যায়—হাসি, শান্তি আর একসাথে পথ চলার গল্প।',
  ],
  sorryTitle: 'সরি 🥺',
  sorryParagraphs: [
    'মাঝে মাঝে ছোটখাটো ভুলে রাগিয়ে দিই বা অভিমান বাড়াই—সরি।',
    'আসলে প্রিয় মানুষটার কাছেই তো একটু বেশি বাচ্চামি আর আবদার করা হয়।',
    'রাগ ভুলে সবসময় এভাবেই পাশে থেকো। ❤️',
  ],
  promiseTitle: 'তোমাকে একটা কথা দিলাম,',
  promiseParagraphs: [
    'ভালো সময় হোক বা কঠিন সময়—সবসময় সম্মান, বিশ্বাস আর ভালোবাসা নিয়ে তোমার পাশে থাকবো।',
    'ছোট ছোট যত্ন আর আন্তরিকতা দিয়ে প্রতিটা দিন সুন্দর করার চেষ্টা করবো—এটা কথা দেওয়া থাকলো। ❤️',
  ],
  galleryTitle: 'আমাদের প্রিয় মুহূর্ত',
  galleryPhotos: [
    {
      id: 'c1',
      src: CARTOON_GALLERY_IMAGES.walk,
      alt: 'একসাথে হাঁটার বিকেল',
      pos: 'object-center',
    },
    {
      id: 'c2',
      src: CARTOON_GALLERY_IMAGES.rain,
      alt: 'বৃষ্টির দিনে ছাতা শেয়ার',
      pos: 'object-center',
    },
    {
      id: 'c3',
      src: CARTOON_GALLERY_IMAGES.tea,
      alt: 'সন্ধ্যার চায়ের আড্ডা',
      pos: 'object-center',
    },
    {
      id: 'c4',
      src: CARTOON_GALLERY_IMAGES.flowers,
      alt: 'সরিষা ক্ষেতে ফুল',
      pos: 'object-center',
    },
    {
      id: 'c5',
      src: CARTOON_GALLERY_IMAGES.sunset,
      alt: 'নদীর ধারে সূর্যাস্ত',
      pos: 'object-center',
    },
  ],
  closingSignature: 'রাহাত ও তানহা',
  closingTagline: 'ভালোবাসার ১০০ দিন • ২০ ডিসেম্বর ২০২৬',
  authorNoteTop: 'উপরের সব ছবিগুলো সুন্দর ডেমো কার্টুন হিসেবে সাজানো।',
  authorNoteBottom:
    'আপনি চাইলে নিজের নাম, লেখা ও ছবি বসিয়ে খুব সহজেই এমন পেজ বানিয়ে নিতে পারবেন।',
  replyPromptTitle: 'তোমার মনের কথা তুমি বলতে পারো',
  replyPromptSub: 'নিচের বক্সে লিখে পাঠিয়ে দাও।',
  enableReplyBox: true,
};

// Keep alias so any existing import continues to compile cleanly
export const DEFAULT_SIFAT_ADIBA_WISH = DEFAULT_DEMO_LOVE_WISH;

export const DEFAULT_DEMO_ANNIVERSARY_ENVELOPE_WISH: WishData = {
  ...DEFAULT_DEMO_LOVE_WISH,
  slug: 'arif-mehjabin-anniversary-demo',
  templateId: 'envelope_anniversary',
  occasionName: 'শুভ বিবাহ বার্ষিকী',
  headerTitle: 'শুভ বিবাহ বার্ষিকী',
  mainHeading: 'শুভ বিবাহ বার্ষিকী',
  pairName: 'আরিফ ও মেহজাবিন',
  recipientName: 'মেহজাবিন',
  senderName: 'আরিফ',
  subtitle: 'শুভ বিবাহ বার্ষিকী — একসাথে পথ চলার সুন্দর গল্প',
  salutation: 'প্রিয় জীবনসঙ্গী,',
  storyParagraphs: [
    'আমাদের একসাথে পথ চলার প্রতিটি দিন আজও ঠিক প্রথম দিনের মতোই সুন্দর আর আপন মনে হয়। ✨',
    'তোমার ধৈর্য, হাসি আর ছোট ছোট যত্নগুলো সংসারটিকে সত্যিকারের শান্তির নীড় করে তুলেছে। 🥹',
    'আগামী সবগুলো বছর এভাবেই একে অপরের হাত ধরে ভালোবাসা ও সম্মানে কাটাতে চাই—শুভ বিবাহ বার্ষিকী। ❤️',
  ],
  closingSignature: 'আরিফ ও মেহজাবিন',
  closingTagline: 'শুভ বিবাহ বার্ষিকী • ২০ ডিসেম্বর ২০২৬',
};

export function createDefaultWishForTemplate(templateId: WishData['templateId']): WishData {
  const now = Date.now();
  if (templateId === 'envelope_love') {
    return {
      ...DEFAULT_DEMO_LOVE_WISH,
      slug: '',
      createdAtMs: now,
    };
  }

  if (templateId === 'envelope_anniversary') {
    return {
      ...DEFAULT_DEMO_ANNIVERSARY_ENVELOPE_WISH,
      slug: '',
      createdAtMs: now,
    };
  }

  if (templateId === 'birthday_candle') {
    return {
      slug: '',
      templateId: 'birthday_candle',
      themeMood: 'maroon_gold',
      createdAtMs: now,
      headerTitle: 'শুভ জন্মদিন',
      mainHeading: 'শুভ জন্মদিন, প্রিয় তানহা',
      pairName: 'তানহা',
      recipientName: 'তানহা',
      senderName: 'রাহাত',
      dateText: '২৫ ডিসেম্বর ২০২৬',
      banglaDateText: '১০ পৌষ ১৪৩৩',
      subtitle: 'তোমার জীবনের আরেকটি সুন্দর বছরের শুরু',
      heroImage: GENERATED_IMAGES.birthdayCard,
      salutation: 'প্রিয় তানহা,',
      storyParagraphs: [
        'তোমার জন্মদিনে মন থেকে অনেক অনেক শুভেচ্ছা আর ভালোবাসা। তুমি সবসময় হাসিখুশি থাকো ও সুস্থ থাকো।',
        'আজকের দিনটা যেন আনন্দে আর প্রিয় মানুষদের ভালোবাসায় ভরে ওঠে।',
        'মোমবাতি নিভিয়ে মনে মনে একটা সুন্দর ইচ্ছে করো—সব ভালো স্বপ্ন পূরণ হোক।',
      ],
      quoteAuthor: 'তোমার জন্য একটা দোয়া',
      quoteText: '“প্রতিটি নতুন বছর যেন তোমার জীবনে আরও শান্তি, আলো আর ভালোবাসা নিয়ে আসে।”',
      endingTitle: 'অনেক ভালো থেকো',
      endingParagraphs: [
        'জন্মদিনের অনেক ভালোবাসা রইল। কেক কাটা যেন মিস না হয়!',
      ],
      galleryTitle: 'প্রিয় কিছু মুহূর্ত',
      galleryPhotos: [
        {
          id: 'b-1',
          src: CARTOON_GALLERY_IMAGES.flowers,
          alt: 'ফুলের শুভেচ্ছা',
          pos: 'object-center',
        },
        {
          id: 'b-2',
          src: CARTOON_GALLERY_IMAGES.tea,
          alt: 'চায়ের আড্ডা',
          pos: 'object-center',
        },
      ],
      closingSignature: 'ইতি, রাহাত',
      closingTagline: 'শুভ জন্মদিন • ২৫ ডিসেম্বর ২০২৬',
      replyPromptTitle: 'ফিরতি শুভেচ্ছা বা মনের কথা',
      replyPromptSub: 'কেমন লাগলো কার্ডটা? নিচে লিখে পাঠিয়ে দাও।',
      enableReplyBox: true,
    };
  }

  if (templateId === 'friendship_tea') {
    return {
      slug: '',
      templateId: 'friendship_tea',
      themeMood: 'sage_cream',
      createdAtMs: now,
      headerTitle: 'প্রিয় বন্ধুর চিঠি',
      mainHeading: 'এক কাপ চা আর অনেকটা কৃতজ্ঞতা',
      pairName: 'রাফি ও সাকিব',
      recipientName: 'সাকিব',
      senderName: 'রাফি',
      dateText: '১৫ জানুয়ারি ২০২৭',
      banglaDateText: '১ মাঘ ১৪৩৩',
      subtitle: 'ভালো সময়ের চেয়ে কঠিন সময়ে পাশে থাকার জন্য ধন্যবাদ',
      heroImage: GENERATED_IMAGES.friendshipCard,
      salutation: 'দোস্ত সাকিব,',
      storyParagraphs: [
        'অনেকদিন হলো একসাথে চা খাওয়া হয় না, অথচ মনে হয় এই তো সেদিনের কথা। আড্ডাগুলো খুব মিস করি।',
        'তোর মতো সত্যিকারের বন্ধু পাশে থাকলে কঠিন সময়গুলোও সহজ মনে হয়।',
        'ভালো থাকিস সবসময়—পরের ছুটিতে মাটির ভাঁড়ে চা পাকা!',
      ],
      quoteAuthor: 'মনে রাখার মতো কথা',
      quoteText: '“সত্যিকারের বন্ধুত্ব মানে বহুদিন পর কথা হলেও কিছু না বদলানো।”',
      endingTitle: 'শিগগিরই দেখা হচ্ছে',
      endingParagraphs: [
        'ব্যস্ততার মাঝেও নিজের খেয়াল রাখিস!',
      ],
      galleryTitle: 'আমাদের আড্ডার স্মৃতি',
      galleryPhotos: [
        {
          id: 'f-1',
          src: CARTOON_GALLERY_IMAGES.tea,
          alt: 'চায়ের আড্ডা',
          pos: 'object-center',
        },
        {
          id: 'f-2',
          src: CARTOON_GALLERY_IMAGES.walk,
          alt: 'একসাথে ঘোরা',
          pos: 'object-center',
        },
      ],
      closingSignature: 'তোর বন্ধু, রাফি',
      closingTagline: 'বন্ধুত্বের চিঠি • ১৫ জানুয়ারি ২০২৭',
      replyPromptTitle: 'কিছু বলার আছে?',
      replyPromptSub: 'নিচে ছোট্ট করে উত্তর লিখে পাঠা।',
      enableReplyBox: true,
    };
  }

  return {
    slug: '',
    templateId: 'anniversary_lantern',
    themeMood: 'midnight_gold',
    createdAtMs: now,
    occasionName: 'শুভ বিবাহ বার্ষিকী',
    headerTitle: 'শুভ বিবাহ বার্ষিকী',
    mainHeading: 'শুভ বিবাহ বার্ষিকী',
    pairName: 'আরিফ ও মেহজাবিন',
    recipientName: 'মেহজাবিন',
    senderName: 'আরিফ',
    dateText: '১০ মার্চ ২০২৭',
    banglaDateText: '২৬ ফাল্গুন ১৪৩৩',
    subtitle: 'তোমার পাশে প্রতিটি সন্ধ্যা আরও উজ্জ্বল',
    heroImage: GENERATED_IMAGES.anniversaryCard,
    salutation: 'প্রিয় মেহজাবিন,',
    storyParagraphs: [
      'সময়ের সাথে সাথে অনেক কিছু বদলে যায়, কিন্তু ভালোবাসা আর শ্রদ্ধা প্রতিদিন আরও গভীর হয়।',
      'তোমার ধৈর্য আর ছোট ছোট যত্নগুলো জীবনকে অনেক সুন্দর করে তুলেছে।',
      'আগামী সবগুলো বছর এভাবেই একে অপরের হাত ধরে কাটাতে চাই।',
    ],
    quoteAuthor: 'আমাদের প্রতিজ্ঞা',
    quoteText: '“আলো নিভে গেলেও যেন আমাদের বিশ্বাস আর হাতের বাঁধন কখনো আলগা না হয়।”',
    endingTitle: 'চিরকাল একসাথে',
    endingParagraphs: [
      'বিশেষ দিনের অনেক শুভেচ্ছা ও ভালোবাসা।',
    ],
    galleryTitle: 'আমাদের সোনালি দিন',
    galleryPhotos: [
      {
        id: 'a-1',
        src: CARTOON_GALLERY_IMAGES.sunset,
        alt: 'নদীর ধারে সন্ধ্যা',
        pos: 'object-center',
      },
      {
        id: 'a-2',
        src: CARTOON_GALLERY_IMAGES.rain,
        alt: 'বৃষ্টির বিকেল',
        pos: 'object-center',
      },
    ],
    closingSignature: 'আরিফ ও মেহজাবিন',
    closingTagline: 'শুভ বিবাহ বার্ষিকী • ১০ মার্চ ২০২৭',
    replyPromptTitle: 'তোমার অনুভূতি লিখো',
    replyPromptSub: 'নিচের বক্সে ছোট্ট একটা বার্তা পাঠিয়ে দাও।',
    enableReplyBox: true,
  };
}

// Editable starter for Customizer Studio: keeps gallery empty so demo photos are never auto-saved
export function createEditableWishForTemplate(templateId: WishData['templateId']): WishData {
  const base = createDefaultWishForTemplate(templateId);
  const occasion =
    templateId === 'envelope_love'
      ? 'ভালোবাসার ১০০ দিন'
      : templateId === 'envelope_anniversary'
        ? 'শুভ বিবাহ বার্ষিকী'
        : templateId === 'birthday_candle'
          ? 'শুভ জন্মদিন'
          : templateId === 'friendship_tea'
            ? 'প্রিয় বন্ধুর চিঠি'
            : 'শুভ বিবাহ বার্ষিকী';
  return {
    ...base,
    slug: '',
    occasionName: occasion,
    headerTitle: base.headerTitle || 'প্রিয় মানুষের জন্য',
    rawDateInput: '20.12.2026',
    dateText: '২০ ডিসেম্বর ২০২৬',
    banglaDateText: '৫ পৌষ ১৪৩৩',
    galleryPhotos: [],
    hideQuote: false,
  };
}

