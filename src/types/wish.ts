export type TemplateId =
  | 'envelope_love'
  | 'envelope_anniversary'
  | 'birthday_candle'
  | 'friendship_tea'
  | 'anniversary_lantern';

export function isEnvelopeTemplate(templateId?: TemplateId | null): boolean {
  return templateId === 'envelope_love' || templateId === 'envelope_anniversary';
}

export type TemplateCategory = 'all' | 'love' | 'birthday' | 'anniversary' | 'wishes';

export type ThemeMood =
  | 'maroon_gold'
  | 'rose_blush'
  | 'midnight_gold'
  | 'sage_cream';

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  pos?: 'object-top' | 'object-center';
  sizeKb?: number;
  hostedOnImgbb?: boolean;
}

export interface CustomTopic {
  id: string;
  title: string;
  body: string;
  illustration?: string;
}

export interface WishData {
  slug: string;
  templateId: TemplateId;
  themeMood: ThemeMood;
  createdAtMs: number;
  updatedAtMs?: number;
  ownerUid?: string;

  // Identity & Header
  occasionName?: string;
  headerTitle: string;
  mainHeading: string;
  pairName: string;
  recipientName: string;
  senderName: string;
  rawDateInput?: string;
  dateText: string;
  banglaDateText: string;
  subtitle?: string;

  // Visuals
  heroImage?: string;
  musicTitle?: string;

  // Primary Letter (used by all templates)
  salutation: string;
  storyParagraphs: string[];

  // Optional Extra Sections (used primarily by envelope_love & rich pages)
  firstBoardTitle?: string;
  secondCardTitle?: string;
  secondCardParagraphs?: string[];
  failSectionTitle?: string;
  failParagraphs?: string[];
  thirdCardTitle?: string;
  thirdCardParagraphs?: string[];
  fourthCardTitle?: string;
  fourthCardParagraphs?: string[];
  hideQuote?: boolean;
  quoteAuthor?: string;
  quoteText?: string;
  endingTitle?: string;
  endingParagraphs?: string[];
  sorryTitle?: string;
  sorryParagraphs?: string[];
  promiseTitle?: string;
  promiseParagraphs?: string[];
  hiddenTopics?: string[];
  customTopics?: CustomTopic[];

  // Gallery
  galleryTitle: string;
  galleryPhotos: GalleryPhoto[];

  // Closing & Reply Box
  closingSignature: string;
  closingTagline: string;
  authorNoteTop?: string;
  authorNoteBottom?: string;
  replyPromptTitle: string;
  replyPromptSub: string;
  enableReplyBox: boolean;
}

export interface TemplateMeta {
  id: TemplateId;
  category: Exclude<TemplateCategory, 'all'>;
  categoryLabel: string;
  title: string;
  tagline: string;
  description: string;
  previewImage: string;
  durationLabel: string;
  isOriginal?: boolean;
}

export interface ThemePalette {
  id: ThemeMood;
  label: string;
  swatch: string;
  canvasBg: string;
  cardBg: string;
  primary: string;
  primarySoft: string;
  accent: string;
  ink: string;
  muted: string;
  border: string;
  buttonGradient: string;
}
