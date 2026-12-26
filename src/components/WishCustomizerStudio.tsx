import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CloudCheck,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  PenLine,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CustomTopic,
  GalleryPhoto,
  ThemeMood,
  WishData,
  isEnvelopeTemplate,
} from '../types/wish';
import {
  CARTOON_GALLERY_IMAGES,
  createEditableWishForTemplate,
  GENERATED_IMAGES,
  THEME_MOODS,
} from '../data/templates';
import { saveWishToFirebase } from '../lib/firebase';
import { parseAndConvertDate } from '../utils/banglaDate';
import { compressAndUploadImage, isImgbbConfigured } from '../utils/imgbb';
import {
  buildShareUrl,
  encodeWishToHash,
  generateWishSlug,
} from '../utils/wishLinks';
import { SpecialWishViewer } from './SpecialWishViewer';
import { WishLetterPage } from './WishLetterPage';
import { TemplatePreviewModal } from './TemplatePreviewModal';

interface WishCustomizerStudioProps {
  initialWish: WishData;
  onBack: () => void;
  onSaved: (wish: WishData) => void;
  onOpenFullPreview: (wish: WishData) => void;
}

type EditorTab = 'basics' | 'letter' | 'photos' | 'settings';

const PRESET_COVERS = [
  { label: 'জন্মদিনের কেক', src: GENERATED_IMAGES.birthdayCard },
  { label: 'চায়ের চিঠি', src: GENERATED_IMAGES.friendshipCard },
  { label: 'রাতের লণ্ঠন', src: GENERATED_IMAGES.anniversaryCard },
  { label: 'ভালোবাসার খাম', src: '/assets/layers/cover-no-hearts.jpg' },
];

const CUSTOM_ILLUSTRATION_CHOICES: { label: string; src: string }[] = [
  { label: 'বৃষ্টিতে', src: CARTOON_GALLERY_IMAGES.rain },
  { label: 'চা-আড্ডা', src: CARTOON_GALLERY_IMAGES.tea },
  { label: 'হেঁটে চলা', src: CARTOON_GALLERY_IMAGES.walk },
  { label: 'সূর্যাস্ত', src: CARTOON_GALLERY_IMAGES.sunset },
  { label: 'ফুলের শুভেচ্ছা', src: CARTOON_GALLERY_IMAGES.flowers },
  { label: 'পোস্টবক্স', src: '/assets/layers/couple-postbox.png' },
  { label: 'একসাথে বসা', src: '/assets/layers/couple-sitting.png' },
];

type BuiltInTopicKey =
  | 'second'
  | 'fail'
  | 'third'
  | 'fourth'
  | 'ending'
  | 'sorry'
  | 'promise';

interface BuiltInTopicField {
  key: BuiltInTopicKey;
  titleKey: keyof WishData;
  paragraphsKey: keyof WishData;
  defaultTitle: string;
  placeholder: string;
}

const TOPIC_FIELDS: BuiltInTopicField[] = [
  {
    key: 'second',
    titleKey: 'secondCardTitle',
    paragraphsKey: 'secondCardParagraphs',
    defaultTitle: 'তোমার সাথে প্রথম দেখা',
    placeholder: 'প্রথম দেখার অনুভূতি বা গল্প লিখুন…',
  },
  {
    key: 'fail',
    titleKey: 'failSectionTitle',
    paragraphsKey: 'failParagraphs',
    defaultTitle: 'তিনবার ব্যর্থ হওয়া',
    placeholder: 'মনের কথা বলার চেষ্টা বা মজার স্মৃতি লিখুন…',
  },
  {
    key: 'third',
    titleKey: 'thirdCardTitle',
    paragraphsKey: 'thirdCardParagraphs',
    defaultTitle: 'তিন বছরের একতরফা অনুভূতি',
    placeholder: 'ভালো লাগার দিনগুলোর কথা লিখুন…',
  },
  {
    key: 'fourth',
    titleKey: 'fourthCardTitle',
    paragraphsKey: 'fourthCardParagraphs',
    defaultTitle: 'অবশেষে সেই বিশেষ দিন',
    placeholder: 'বিশেষ দিনটির গল্প লিখুন…',
  },
  {
    key: 'ending',
    titleKey: 'endingTitle',
    paragraphsKey: 'endingParagraphs',
    defaultTitle: 'এবার শুধু আমাদের গল্প',
    placeholder: 'শেষের সুন্দর কথাগুলো লিখুন…',
  },
  {
    key: 'sorry',
    titleKey: 'sorryTitle',
    paragraphsKey: 'sorryParagraphs',
    defaultTitle: 'সরি 🥺',
    placeholder: 'ছোটখাটো ভুলের জন্য মিষ্টি করে সরি লিখুন…',
  },
  {
    key: 'promise',
    titleKey: 'promiseTitle',
    paragraphsKey: 'promiseParagraphs',
    defaultTitle: 'তোমাকে একটা কথা দিলাম,',
    placeholder: 'একটি সুন্দর প্রতিশ্রুতি লিখুন…',
  },
];

type NotepadTarget =
  | { kind: 'primary' }
  | { kind: 'builtin'; topic: BuiltInTopicField }
  | { kind: 'custom'; id: string };

function computePairName(sender: string, recipient: string): string {
  const s = sender.trim();
  const r = recipient.trim();
  if (s && r) return `${s} ও ${r}`;
  return r || s;
}

function splitToParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

const DRAFT_STORAGE_PREFIX = 'khaam_studio_draft_v1_';

function loadTemplateDraft(templateId: WishData['templateId']): WishData | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_PREFIX + templateId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WishData | null;
    if (!parsed || typeof parsed !== 'object' || parsed.templateId !== templateId) {
      return null;
    }
    return {
      ...createEditableWishForTemplate(templateId),
      ...parsed,
      slug: '',
      galleryPhotos: Array.isArray(parsed.galleryPhotos) ? parsed.galleryPhotos : [],
      customTopics: Array.isArray(parsed.customTopics) ? parsed.customTopics : [],
      hiddenTopics: Array.isArray(parsed.hiddenTopics) ? parsed.hiddenTopics : [],
    };
  } catch {
    return null;
  }
}

function saveTemplateDraft(wish: WishData): void {
  try {
    const payload: WishData = { ...wish, slug: '' };
    window.localStorage.setItem(
      DRAFT_STORAGE_PREFIX + wish.templateId,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private-mode errors cleanly
  }
}

function clearTemplateDraft(templateId: WishData['templateId']): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_PREFIX + templateId);
  } catch {
    // ignore
  }
}

export const WishCustomizerStudio: React.FC<WishCustomizerStudioProps> = ({
  initialWish,
  onBack,
  onSaved,
  onOpenFullPreview,
}) => {
  const isEnvelope = isEnvelopeTemplate(initialWish.templateId);
  const maxGalleryPhotos = isEnvelope ? 5 : 8;
  const isDraftMode = !initialWish.slug;

  const [wish, setWish] = useState<WishData>(() => {
    if (isDraftMode) {
      const savedDraft = loadTemplateDraft(initialWish.templateId);
      if (savedDraft) return savedDraft;
    }
    return {
      ...initialWish,
      occasionName:
        initialWish.occasionName ||
        (initialWish.templateId === 'birthday_candle'
          ? 'শুভ জন্মদিন'
          : initialWish.templateId === 'friendship_tea'
            ? 'প্রিয় বন্ধুর চিঠি'
            : initialWish.templateId === 'anniversary_lantern' ||
                initialWish.templateId === 'envelope_anniversary'
              ? 'শুভ বিবাহ বার্ষিকী'
              : 'ভালোবাসার ১০০ দিন'),
      rawDateInput: initialWish.rawDateInput || '20.12.2026',
    };
  });
  const latestWishRef = useRef<WishData>(wish);
  latestWishRef.current = wish;

  // Auto-save per-template draft (including uploaded photos & custom topics)
  useEffect(() => {
    if (!isDraftMode) return;
    const timer = window.setTimeout(() => {
      saveTemplateDraft(wish);
    }, 250);
    return () => {
      window.clearTimeout(timer);
    };
  }, [wish, isDraftMode]);

  // Flush the latest draft on unmount (e.g. clicking Back right after editing)
  useEffect(() => {
    if (!isDraftMode) return;
    return () => {
      saveTemplateDraft(latestWishRef.current);
    };
  }, [isDraftMode]);

  const [tab, setTab] = useState<EditorTab>('basics');
  const [showLivePreviewPopup, setShowLivePreviewPopup] = useState(false);
  const [notepadTarget, setNotepadTarget] = useState<NotepadTarget | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftIllustration, setDraftIllustration] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [headingError, setHeadingError] = useState('');

  // Share link modal state
  const [shareModal, setShareModal] = useState<{
    url: string;
    cloudSynced: boolean;
    hasInlinePhotos: boolean;
    slug: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const heroFileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  const autoPairName = useMemo(
    () => computePairName(wish.senderName, wish.recipientName) || wish.pairName,
    [wish.senderName, wish.recipientName, wish.pairName]
  );

  // Sync live preview with safe defaults for optional fields
  const previewWish = useMemo<WishData>(() => {
    const header = wish.headerTitle.trim() || 'প্রিয় মানুষের জন্য';
    const pair = computePairName(wish.senderName, wish.recipientName) || wish.pairName || 'নাম লিখুন';
    const occasion = wish.occasionName?.trim() || 'বিশেষ দিনের শুভেচ্ছা';
    const taglineParts = [occasion, wish.dateText.trim()].filter(Boolean);
    return {
      ...wish,
      headerTitle: header,
      pairName: pair,
      closingSignature: pair,
      closingTagline: taglineParts.join(' • '),
    };
  }, [wish]);

  const updateField = <K extends keyof WishData>(key: K, value: WishData[K]) => {
    setWish((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetDraft = () => {
    clearTemplateDraft(wish.templateId);
    const fresh = createEditableWishForTemplate(wish.templateId);
    latestWishRef.current = fresh;
    setWish(fresh);
    setHeadingError('');
    setUploadError('');
    setUploadStatus('');
    setNotepadTarget(null);
  };

  const handleNameChange = (field: 'recipientName' | 'senderName', value: string) => {
    setWish((prev) => {
      const nextSender = field === 'senderName' ? value : prev.senderName;
      const nextRecipient = field === 'recipientName' ? value : prev.recipientName;
      const combined = computePairName(nextSender, nextRecipient);
      const occasion = prev.occasionName?.trim() || 'বিশেষ দিনের শুভেচ্ছা';
      return {
        ...prev,
        [field]: value,
        pairName: combined,
        closingSignature: combined,
        closingTagline: [occasion, prev.dateText.trim()].filter(Boolean).join(' • '),
      };
    });
  };

  const handleOccasionChange = (value: string) => {
    setWish((prev) => ({
      ...prev,
      occasionName: value,
      closingTagline: [value.trim() || 'বিশেষ দিনের শুভেচ্ছা', prev.dateText.trim()]
        .filter(Boolean)
        .join(' • '),
    }));
  };

  const handleDateInputChange = (raw: string) => {
    const parsed = parseAndConvertDate(raw);
    setWish((prev) => {
      const nextDateText = parsed ? parsed.banglaDateFormatted : raw;
      const nextBanglaCal = parsed ? parsed.banglaCalendarFormatted : prev.banglaDateText;
      const occasion = prev.occasionName?.trim() || 'বিশেষ দিনের শুভেচ্ছা';
      return {
        ...prev,
        rawDateInput: raw,
        dateText: nextDateText,
        banglaDateText: nextBanglaCal,
        closingTagline: [occasion, nextDateText.trim()].filter(Boolean).join(' • '),
      };
    });
  };

  const activeTopics = useMemo(
    () => (isEnvelope ? TOPIC_FIELDS : TOPIC_FIELDS.filter((t) => t.key === 'ending')),
    [isEnvelope]
  );

  const hiddenTopicSet = useMemo(
    () => new Set(wish.hiddenTopics || []),
    [wish.hiddenTopics]
  );

  const openPrimaryNotepad = () => {
    setDraftTitle(wish.salutation || 'প্রিয়,');
    setDraftBody((wish.storyParagraphs || []).join('\n\n'));
    setDraftIllustration('');
    setNotepadTarget({ kind: 'primary' });
  };

  const openBuiltinNotepad = (topic: BuiltInTopicField) => {
    const rawTitle = wish[topic.titleKey];
    const rawParas = wish[topic.paragraphsKey];
    setDraftTitle(typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle : topic.defaultTitle);
    setDraftBody(Array.isArray(rawParas) ? rawParas.join('\n\n') : '');
    setDraftIllustration('');
    setNotepadTarget({ kind: 'builtin', topic });
  };

  const openCustomNotepad = (topic: CustomTopic) => {
    setDraftTitle(topic.title);
    setDraftBody(topic.body);
    setDraftIllustration(topic.illustration || CUSTOM_ILLUSTRATION_CHOICES[0].src);
    setNotepadTarget({ kind: 'custom', id: topic.id });
  };

  const handleAddCustomTopic = () => {
    const existingCount = (wish.customTopics || []).length;
    const illustration =
      CUSTOM_ILLUSTRATION_CHOICES[existingCount % CUSTOM_ILLUSTRATION_CHOICES.length].src;
    const newTopic: CustomTopic = {
      id: `topic-${Date.now()}`,
      title: `আমাদের নতুন গল্প ${existingCount > 0 ? existingCount + 1 : ''}`.trim(),
      body: '',
      illustration,
    };
    setWish((prev) => ({
      ...prev,
      customTopics: [...(prev.customTopics || []), newTopic],
    }));
    openCustomNotepad(newTopic);
  };

  const handleSaveNotepad = () => {
    if (!notepadTarget) return;
    if (notepadTarget.kind === 'primary') {
      const paras = splitToParagraphs(draftBody);
      setWish((prev) => ({
        ...prev,
        salutation: draftTitle.trim() || 'প্রিয়,',
        storyParagraphs: paras.length > 0 ? paras : [''],
      }));
    } else if (notepadTarget.kind === 'builtin') {
      const { titleKey, paragraphsKey, defaultTitle } = notepadTarget.topic;
      const paras = splitToParagraphs(draftBody);
      setWish((prev) => ({
        ...prev,
        [titleKey]: draftTitle.trim() || defaultTitle,
        [paragraphsKey]: paras,
      }));
    } else {
      setWish((prev) => ({
        ...prev,
        customTopics: (prev.customTopics || []).map((t) =>
          t.id === notepadTarget.id
            ? {
                ...t,
                title: draftTitle.trim() || 'নতুন টপিক',
                body: draftBody,
                illustration: draftIllustration || undefined,
              }
            : t
        ),
      }));
    }
    setNotepadTarget(null);
  };

  const handleHideBuiltinTopic = (key: BuiltInTopicKey) => {
    setWish((prev) => {
      const current = prev.hiddenTopics || [];
      if (current.includes(key)) return prev;
      return { ...prev, hiddenTopics: [...current, key] };
    });
  };

  const handleRestoreBuiltinTopic = (key: BuiltInTopicKey) => {
    setWish((prev) => ({
      ...prev,
      hiddenTopics: (prev.hiddenTopics || []).filter((k) => k !== key),
    }));
  };

  const handleDeleteCustomTopic = (id: string) => {
    setWish((prev) => ({
      ...prev,
      customTopics: (prev.customTopics || []).filter((t) => t.id !== id),
    }));
  };

  const handleDeleteQuote = () => {
    setWish((prev) => ({
      ...prev,
      hideQuote: true,
      quoteAuthor: '',
      quoteText: '',
    }));
  };

  const handleRestoreQuote = () => {
    setWish((prev) => ({
      ...prev,
      hideQuote: false,
      quoteAuthor: 'হুমায়ূন ফরীদি বলেছেন,',
      quoteText:
        '“কাউকে ভালোবাসলে এখনই বলে দাও। তাকে হারানোর আগেই তোমার মনের কথাটা তাকে তুমি বলে ফেলো, এখনই বলো।”',
    }));
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadStatus('');
    setUploading(true);
    try {
      const result = await compressAndUploadImage(file, 960, 180);
      updateField('heroImage', result.url);
      setUploadStatus(
        result.hostedOnImgbb
          ? `কভার ছবি ImgBB-তে যুক্ত হয়েছে (${result.sizeKb} KB)`
          : `কভার ছবি দ্রুত KB-তে কমপ্রেস হয়েছে (${result.sizeKb} KB)`
      );
    } catch {
      setUploadError('ছবিটি প্রসেস করা যায়নি। অনুগ্রহ করে অন্য ছবি চেষ্টা করুন।');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const remaining = Math.max(0, maxGalleryPhotos - wish.galleryPhotos.length);
    const files = Array.from(e.target.files || []).slice(0, remaining);
    if (files.length === 0) return;
    setUploadError('');
    setUploadStatus('');
    setUploading(true);
    try {
      const results = await Promise.all(
        files.map(async (file, i) => {
          const res = await compressAndUploadImage(file, 880, 155);
          const photo: GalleryPhoto = {
            id: `img-${Date.now()}-${i}`,
            src: res.url,
            alt: autoPairName || 'প্রিয় স্মৃতি',
            pos: 'object-center',
            sizeKb: res.sizeKb,
            hostedOnImgbb: res.hostedOnImgbb,
          };
          return photo;
        })
      );
      setWish((prev) => ({
        ...prev,
        galleryPhotos: [...prev.galleryPhotos, ...results].slice(0, maxGalleryPhotos),
      }));
      const totalKb = results.reduce((sum, p) => sum + (p.sizeKb || 0), 0);
      const allImgbb = results.every((p) => p.hostedOnImgbb);
      setUploadStatus(
        allImgbb
          ? `${results.length}টি ছবি ImgBB-তে আপলোড হয়েছে (মোট ${totalKb} KB)`
          : `${results.length}টি ছবি দ্রুত কমপ্রেস হয়েছে (মোট ${totalKb} KB)`
      );
    } catch {
      setUploadError('ছবি আপলোড করতে সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePhotoCaptionChange = (id: string, alt: string) => {
    setWish((prev) => ({
      ...prev,
      galleryPhotos: prev.galleryPhotos.map((p) => (p.id === id ? { ...p, alt } : p)),
    }));
  };

  const handleRemovePhoto = (id: string) => {
    setWish((prev) => ({
      ...prev,
      galleryPhotos: prev.galleryPhotos.filter((p) => p.id !== id),
    }));
  };

  const handlePublish = async () => {
    if (saving) return;

    if (!wish.mainHeading.trim()) {
      setTab('basics');
      setHeadingError('লিংক তৈরি করতে মূল শুভেচ্ছার শিরোনাম অবশ্যই লিখুন অথবা নিচের অটো বাটন চাপুন।');
      return;
    }
    setHeadingError('');

    setSaving(true);
    try {
      const prefix =
        wish.templateId === 'birthday_candle'
          ? 'bday'
          : wish.templateId === 'friendship_tea'
            ? 'frnd'
            : wish.templateId === 'anniversary_lantern' ||
                wish.templateId === 'envelope_anniversary'
              ? 'anniv'
              : 'love';
      const slug = wish.slug || generateWishSlug(prefix);
      const finalHeader = wish.headerTitle.trim() || 'প্রিয় মানুষের জন্য';
      const finalPair =
        computePairName(wish.senderName, wish.recipientName) || wish.pairName || 'প্রিয় মানুষ';
      const finalOccasion = wish.occasionName?.trim() || 'বিশেষ দিনের শুভেচ্ছা';
      const finalWish: WishData = {
        ...wish,
        slug,
        occasionName: finalOccasion,
        headerTitle: finalHeader,
        mainHeading: wish.mainHeading.trim(),
        pairName: finalPair,
        closingSignature: finalPair,
        closingTagline: [finalOccasion, wish.dateText.trim()].filter(Boolean).join(' • '),
        createdAtMs: wish.createdAtMs || Date.now(),
        updatedAtMs: Date.now(),
      };

      setWish(finalWish);
      onSaved(finalWish);

      const cloudRes = await saveWishToFirebase(finalWish);
      const fallbackHash = cloudRes.ok ? undefined : encodeWishToHash(finalWish) || undefined;
      const url = buildShareUrl(slug, fallbackHash);
      const hasInlinePhotos = Boolean(
        finalWish.heroImage?.startsWith('data:') ||
          finalWish.galleryPhotos.some((p) => p.src.startsWith('data:'))
      );

      setShareModal({
        url,
        cloudSynced: cloudRes.ok,
        hasInlinePhotos,
        slug,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyModalUrl = async () => {
    if (!shareModal) return;
    try {
      await navigator.clipboard.writeText(shareModal.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore clipboard refusal
    }
  };

  const whatsappHref = useMemo(() => {
    if (!shareModal) return '#';
    const text = `তোমার জন্য একটা বিশেষ উইশিং পেজ বানিয়েছি:\n${shareModal.url}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [shareModal]);

  const parsedDatePreview = useMemo(
    () => parseAndConvertDate(wish.rawDateInput || ''),
    [wish.rawDateInput]
  );

  return (
    <div className="min-h-[100dvh] h-[100dvh] w-full flex flex-col bg-[#F8EFE3] text-[#3E1B16] overflow-hidden">
      {/* Compact Studio Top Bar */}
      <header className="shrink-0 h-[62px] px-4 sm:px-6 bg-[#FCF6EE] border-b border-[#8C5B42]/16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-sans-bn text-[14px] font-medium text-[#5B111A] hover:opacity-75 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>গ্যালারি</span>
        </button>

        {/* Live Studio Preview Popup Trigger */}
        <button
          type="button"
          onClick={() => setShowLivePreviewPopup(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3E5D3] hover:bg-[#EBD7BE] text-[#5B111A] font-sans-bn text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>প্রিভিউ</span>
        </button>

        <button
          type="button"
          onClick={handlePublish}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[13px] font-semibold disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
          <span>{saving ? 'তৈরি হচ্ছে…' : 'লিংক নিন'}</span>
        </button>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left Editor Panel */}
        <section className="lg:col-span-5 xl:col-span-5 h-full flex flex-col bg-[#FFFDF9] border-r border-[#8C5B42]/14 overflow-hidden">
          {/* Editor Tabs */}
          <div className="shrink-0 flex items-center gap-1 px-4 pt-3 pb-2 border-b border-[#8C5B42]/12 overflow-x-auto no-scrollbar">
            {[
              { id: 'basics' as const, label: 'মূল তথ্য' },
              { id: 'letter' as const, label: 'চিঠি ও লেখা' },
              { id: 'photos' as const, label: 'ছবি ও গ্যালারি' },
              { id: 'settings' as const, label: 'অন্যান্য' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-2 rounded-lg font-sans-bn text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6A1019] text-[#FFF8F0]'
                      : 'text-[#6E4438] hover:bg-[#F5E9DA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {isDraftMode && (
              <button
                type="button"
                onClick={handleResetDraft}
                title="এই টেম্পলেটের ড্রাফট রিসেট করুন"
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-sans-bn text-[12px] font-medium text-[#8C5B42] hover:text-[#6A1019] hover:bg-[#F5E9DA] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>রিসেট</span>
              </button>
            )}
          </div>

          {/* Scrollable Form Fields */}
          <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-5 space-y-5">
            {tab === 'basics' && (
              <>
                {/* Template Occasion Name (replaces template picker) */}
                <div>
                  <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                    টেম্পলেটের নাম (কী উপলক্ষে?)
                  </label>
                  <input
                    type="text"
                    value={wish.occasionName || ''}
                    onChange={(e) => handleOccasionChange(e.target.value)}
                    placeholder="যেমন: ভালোবাসার ১০০ দিন / অ্যানিভার্সারি / জন্মদিন"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-serif-bn text-[14.5px] focus:outline-none focus:border-[#6A1019]"
                  />
                </div>

                {!isEnvelope && (
                  <div>
                    <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-2">
                      রঙের থিম
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(THEME_MOODS) as ThemeMood[]).map((moodKey) => {
                        const mood = THEME_MOODS[moodKey];
                        const active = wish.themeMood === moodKey;
                        return (
                          <button
                            key={moodKey}
                            type="button"
                            onClick={() => updateField('themeMood', moodKey)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border font-sans-bn text-[13px] cursor-pointer ${
                              active
                                ? 'border-[#6A1019] bg-[#FDF3E8] font-semibold text-[#5B111A]'
                                : 'border-[#8C5B42]/18 bg-white text-[#6E4438]'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full shrink-0"
                              style={{ backgroundColor: mood.swatch }}
                            />
                            <span>{mood.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Optional Header Title */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                      উপরের শিরোনাম (Header)
                    </label>
                    <span className="font-sans-bn text-[11.5px] text-[#8C5B42]">
                      অপশনাল
                    </span>
                  </div>
                  <input
                    type="text"
                    value={wish.headerTitle}
                    onChange={(e) => updateField('headerTitle', e.target.value)}
                    placeholder="প্রিয় মানুষের জন্য"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-serif-bn text-[14.5px] focus:outline-none focus:border-[#6A1019]"
                  />
                  <p className="font-sans-bn text-[11.5px] text-[#8C5B42] mt-1">
                    খালি রাখলে অটোমেটিক “প্রিয় মানুষের জন্য” লেখা থাকবে।
                  </p>
                </div>

                {/* Required Main Greeting Title with Auto-fill chip */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                      মূল শুভেচ্ছার শিরোনাম
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setHeadingError('');
                        updateField(
                          'mainHeading',
                          wish.occasionName?.trim()
                            ? `${wish.occasionName.trim()}`
                            : wish.templateId === 'envelope_anniversary'
                              ? 'শুভ বিবাহ বার্ষিকী'
                              : 'ভালোবাসার ১০০ দিনের শুভেচ্ছা'
                        );
                      }}
                      className="inline-flex items-center gap-1 font-sans-bn text-[11.5px] font-semibold text-[#6A1019] hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>অটো বসান</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={wish.mainHeading}
                    onChange={(e) => {
                      setHeadingError('');
                      updateField('mainHeading', e.target.value);
                    }}
                    placeholder="যেমন: হ্যাপি অ্যানিভার্সারি / ১০০ দিনের শুভেচ্ছা"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-white border font-serif-bn text-[14.5px] focus:outline-none ${
                      headingError
                        ? 'border-[#B91C2C]'
                        : 'border-[#8C5B42]/24 focus:border-[#6A1019]'
                    }`}
                  />
                  {headingError ? (
                    <p className="font-sans-bn text-[12px] text-[#B91C2C] mt-1">
                      {headingError}
                    </p>
                  ) : (
                    <p className="font-sans-bn text-[11.5px] text-[#8C5B42] mt-1">
                      লিংক তৈরি করতে এই শিরোনামটি থাকা জরুরি।
                    </p>
                  )}
                </div>

                {/* Names -> Auto combined preview */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                        যার জন্য (নাম)
                      </label>
                      <input
                        type="text"
                        value={wish.recipientName}
                        onChange={(e) => handleNameChange('recipientName', e.target.value)}
                        placeholder="তানহা / নুসরাত"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
                      />
                    </div>
                    <div>
                      <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                        আপনার নাম
                      </label>
                      <input
                        type="text"
                        value={wish.senderName}
                        onChange={(e) => handleNameChange('senderName', e.target.value)}
                        placeholder="রাহাত / তাহমিদ"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#FCF6EE] border border-[#8C5B42]/16 px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-sans-bn text-[12px] text-[#7D4B3B]">
                      কার্ডে একসাথে যেভাবে দেখাবে:
                    </span>
                    <span className="font-serif-bn font-bold text-[14px] text-[#6A1019] truncate">
                      {autoPairName || 'নাম লিখলে অটো যুক্ত হবে'}
                    </span>
                  </div>
                </div>

                {/* Smart Auto-Converting English -> Bangla & Bangabda Date */}
                <div className="space-y-2.5 pt-1">
                  <label className="flex items-center gap-1.5 font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                    <Calendar className="w-4 h-4 text-[#8C5B42]" />
                    <span>তারিখ (ইংরেজি বা ডট ফরম্যাটে লিখুন)</span>
                  </label>
                  <input
                    type="text"
                    value={wish.rawDateInput || ''}
                    onChange={(e) => handleDateInputChange(e.target.value)}
                    placeholder="20.12.2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-mono text-[14.5px] focus:outline-none focus:border-[#6A1019]"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#FCF6EE] border border-[#8C5B42]/14 px-3 py-2">
                      <p className="font-sans-bn text-[11px] text-[#8C5B42]">বাংলায় তারিখ</p>
                      <p className="font-serif-bn font-semibold text-[13.5px] text-[#5B111A] mt-0.5 truncate">
                        {parsedDatePreview?.banglaDateFormatted || wish.dateText || '২০ ডিসেম্বর ২০২৬'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FCF6EE] border border-[#8C5B42]/14 px-3 py-2">
                      <p className="font-sans-bn text-[11px] text-[#8C5B42]">বাংলা সন (অটো)</p>
                      <p className="font-serif-bn font-semibold text-[13.5px] text-[#5B111A] mt-0.5 truncate">
                        {parsedDatePreview?.banglaCalendarFormatted || wish.banglaDateText || '৫ পৌষ ১৪৩৩'}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === 'letter' && (
              <>
                <p className="font-sans-bn text-[12.5px] text-[#7D4B3B] leading-relaxed">
                  যেকোনো টপিকে ট্যাপ করলে বড় নোটপ্যাড পেজ খুলে যাবে—সেখানে সহজেই শিরোনাম ও লেখা সাজাতে পারবেন।
                </p>

                {/* Primary Salutation + Letter Notepad Card */}
                <button
                  type="button"
                  onClick={openPrimaryNotepad}
                  className="w-full text-left rounded-[18px] p-4 bg-[#FCF6EE] border border-[#8C5B42]/20 hover:border-[#6A1019]/45 transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-full shrink-0 bg-[#6A1019] text-[#FFF8F0] flex items-center justify-center mt-0.5">
                    <PenLine className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif-bn font-bold text-[15px] text-[#5B111A] truncate">
                      {wish.salutation || 'প্রিয়,'} — মূল চিঠি
                    </p>
                    <p className="font-letter-bn text-[13px] text-[#6E4438] line-clamp-2 mt-0.5 leading-relaxed">
                      {(wish.storyParagraphs || []).filter(Boolean).join(' ') ||
                        'ট্যাপ করে আপনার মূল চিঠিটি লিখুন…'}
                    </p>
                  </div>
                </button>

                {/* Built-in Editable / Deletable Topics */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-sans-bn text-[12.5px] font-semibold text-[#7D4B3B]">
                      টপিকসমূহ
                    </p>
                    <span className="font-sans-bn text-[11.5px] text-[#8C5B42]">
                      ট্যাপ করে এডিট বা মুছে দিন
                    </span>
                  </div>

                  {activeTopics
                    .filter((topic) => !hiddenTopicSet.has(topic.key))
                    .map((topic) => {
                      const rawTitle = wish[topic.titleKey];
                      const title =
                        typeof rawTitle === 'string' && rawTitle.trim()
                          ? rawTitle
                          : topic.defaultTitle;
                      const rawParas = wish[topic.paragraphsKey];
                      const previewText = Array.isArray(rawParas)
                        ? rawParas.filter(Boolean).join(' ')
                        : '';
                      return (
                        <div
                          key={topic.key}
                          className="rounded-[16px] p-3 bg-white border border-[#8C5B42]/18 hover:border-[#6A1019]/40 transition-colors flex items-center gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => openBuiltinNotepad(topic)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p className="font-serif-bn font-bold text-[14.5px] text-[#5B111A] truncate">
                              {title}
                            </p>
                            <p className="font-letter-bn text-[12.5px] text-[#7D4B3B] line-clamp-1 mt-0.5">
                              {previewText || topic.placeholder}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleHideBuiltinTopic(topic.key)}
                            aria-label={`${title} মুছে ফেলুন`}
                            className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[#8C4B42] hover:bg-[#FBEAE8] hover:text-[#9E1422] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}

                  {/* Restore Deleted Built-in Topics */}
                  {activeTopics.some((t) => hiddenTopicSet.has(t.key)) && (
                    <div className="rounded-xl bg-[#FCF6EE]/80 border border-dashed border-[#8C5B42]/28 p-3 space-y-2">
                      <p className="font-sans-bn text-[11.5px] font-medium text-[#7D4B3B]">
                        মুছে ফেলা টপিক (চাইলে ফিরিয়ে আনুন):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeTopics
                          .filter((t) => hiddenTopicSet.has(t.key))
                          .map((t) => (
                            <button
                              key={t.key}
                              type="button"
                              onClick={() => handleRestoreBuiltinTopic(t.key)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#8C5B42]/22 font-sans-bn text-[12px] text-[#5B111A] hover:border-[#6A1019] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{String(wish[t.titleKey] || t.defaultTitle)}</span>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* User-Added Custom Topics with Animated Illustration */}
                {(wish.customTopics || []).length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <p className="font-sans-bn text-[12.5px] font-semibold text-[#7D4B3B]">
                      আপনার যোগ করা নতুন টপিক
                    </p>
                    {(wish.customTopics || []).map((topic) => (
                      <div
                        key={topic.id}
                        className="rounded-[16px] p-2.5 bg-white border border-[#8C5B42]/18 hover:border-[#6A1019]/40 transition-colors flex items-center gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => openCustomNotepad(topic)}
                          className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                        >
                          {topic.illustration && (
                            <img
                              src={topic.illustration}
                              alt=""
                              className="w-11 h-11 rounded-xl object-cover shrink-0 bg-[#F3E5D3]"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-serif-bn font-bold text-[14.5px] text-[#5B111A] truncate">
                              {topic.title || 'নতুন টপিক'}
                            </p>
                            <p className="font-letter-bn text-[12.5px] text-[#7D4B3B] line-clamp-1">
                              {topic.body.trim() || 'ট্যাপ করে নোটপ্যাডে লিখুন…'}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTopic(topic.id)}
                          aria-label={`${topic.title} মুছে ফেলুন`}
                          className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[#8C4B42] hover:bg-[#FBEAE8] hover:text-[#9E1422] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Custom Topic Button */}
                <button
                  type="button"
                  onClick={handleAddCustomTopic}
                  className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-[#6A1019]/35 bg-[#FDF5EC] hover:bg-[#F8EBDC] text-[#6A1019] font-sans-bn text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন টপিক যোগ করুন</span>
                </button>

                {/* Special Quote Section with Delete Icon */}
                <div className="pt-2 border-t border-[#8C5B42]/14">
                  {wish.hideQuote ? (
                    <div className="rounded-xl bg-[#FCF6EE] border border-dashed border-[#8C5B42]/28 px-4 py-3 flex items-center justify-between gap-2">
                      <span className="font-sans-bn text-[13px] text-[#7D4B3B]">
                        বিশেষ উক্তিটি মুছে ফেলা হয়েছে
                      </span>
                      <button
                        type="button"
                        onClick={handleRestoreQuote}
                        className="inline-flex items-center gap-1 font-sans-bn text-[12.5px] font-semibold text-[#6A1019] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>আবার যোগ করুন</span>
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-[18px] p-4 bg-[#FCF6EE] border border-[#8C5B42]/18 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                          বিশেষ উক্তি বা দোয়া
                        </span>
                        <button
                          type="button"
                          onClick={handleDeleteQuote}
                          aria-label="বিশেষ উক্তি মুছে ফেলুন"
                          className="w-8 h-8 rounded-full flex items-center justify-center bg-white border border-[#8C5B42]/20 text-[#9E1422] hover:bg-[#FBEAE8] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-sans-bn text-[12px] font-medium text-[#6E4438]">
                            বক্তার নাম (যেমন: হুমায়ূন ফরীদি বলেছেন,)
                          </label>
                          <span className="font-sans-bn text-[11px] text-[#8C5B42]">
                            অপশনাল
                          </span>
                        </div>
                        <input
                          type="text"
                          value={wish.quoteAuthor || ''}
                          onChange={(e) => updateField('quoteAuthor', e.target.value)}
                          placeholder="হুমায়ূন ফরীদি বলেছেন,"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#8C5B42]/22 font-sans-bn text-[13.5px] focus:outline-none focus:border-[#6A1019]"
                        />
                      </div>

                      <div>
                        <label className="block font-sans-bn text-[12px] font-medium text-[#6E4438] mb-1">
                          উক্তি
                        </label>
                        <textarea
                          rows={2}
                          value={wish.quoteText || ''}
                          onChange={(e) => updateField('quoteText', e.target.value)}
                          placeholder="আপনার প্রিয় কোনো উক্তি লিখুন…"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#8C5B42]/22 font-serif-bn text-[13.5px] focus:outline-none focus:border-[#6A1019]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Auto-filled Closing Signature Notice */}
                <div className="rounded-xl bg-[#F5E9DA]/70 border border-[#8C5B42]/14 px-4 py-3 space-y-0.5">
                  <p className="font-sans-bn text-[11.5px] text-[#8C5B42]">
                    শেষের স্বাক্ষর ও লাইন (মূল তথ্য থেকে অটোমেটিক যুক্ত)
                  </p>
                  <p className="font-serif-bn font-bold text-[14.5px] text-[#5B111A]">
                    {previewWish.closingSignature}
                  </p>
                  <p className="font-sans-bn text-[12px] text-[#6E4438]">
                    {previewWish.closingTagline}
                  </p>
                </div>
              </>
            )}

            {tab === 'photos' && (
              <>
                {uploadError && (
                  <p className="font-sans-bn text-[13px] text-[#9E1422] bg-[#FBEAE8] px-3.5 py-2 rounded-xl">
                    {uploadError}
                  </p>
                )}

                {uploadStatus && (
                  <p className="font-sans-bn text-[12.5px] text-[#2D6A4F] bg-[#EAF4EE] px-3.5 py-2 rounded-xl">
                    {uploadStatus}
                  </p>
                )}

                {!isImgbbConfigured && (
                  <p className="font-sans-bn text-[12px] text-[#7D4B3B] bg-[#FCF6EE] border border-[#C88D2C]/28 px-3.5 py-2.5 rounded-xl leading-relaxed">
                    আপলোড করা প্রতিটি ছবি স্বয়ংক্রিয়ভাবে দ্রুত KB সাইজে ছোট হয়ে যুক্ত হবে। ImgBB API চালু হলে সরাসরি ক্লাউডে দ্রুত হোস্ট হবে।
                  </p>
                )}

                {!isEnvelope && (
                  <div className="space-y-3 pb-4 border-b border-[#8C5B42]/12">
                    <div className="flex items-center justify-between">
                      <label className="font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                        মূল কভার ছবি
                      </label>
                      <input
                        ref={heroFileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeroUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => heroFileRef.current?.click()}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[12px] font-semibold cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? 'প্রসেস হচ্ছে…' : 'নিজের ছবি দিন'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {PRESET_COVERS.map((img) => (
                        <button
                          key={img.src}
                          type="button"
                          onClick={() => updateField('heroImage', img.src)}
                          className={`aspect-[3/4] rounded-lg overflow-hidden border-2 cursor-pointer ${
                            wish.heroImage === img.src
                              ? 'border-[#6A1019]'
                              : 'border-transparent opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={img.src}
                            alt={img.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3.5">
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => galleryFileRef.current?.click()}
                    disabled={uploading || wish.galleryPhotos.length >= maxGalleryPhotos}
                    className="w-full rounded-[20px] border-2 border-dashed border-[#6A1019]/35 bg-[#FDF5EC] hover:bg-[#F8EBDC] disabled:opacity-50 px-5 py-7 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span className="w-12 h-12 rounded-full bg-[#6A1019] text-[#FFF8F0] flex items-center justify-center shadow-sm">
                      <Plus className="w-6 h-6" />
                    </span>
                    <span className="font-serif-bn font-bold text-[16px] text-[#5B111A]">
                      {uploading ? 'ছবি ছোট করে যুক্ত হচ্ছে…' : 'ছবি যোগ করুন'}
                    </span>
                    <span className="font-sans-bn text-[12px] text-[#7D4B3B]">
                      সর্বোচ্চ {maxGalleryPhotos}টি ছবি ({wish.galleryPhotos.length}/{maxGalleryPhotos})
                    </span>
                  </button>

                  {wish.galleryPhotos.length === 0 ? (
                    <p className="text-center font-sans-bn text-[12.5px] text-[#8C5B42] pt-1">
                      উপরের + বাটনে ট্যাপ করে গ্যালারি থেকে ছবি বাছাই করুন।
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {wish.galleryPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="flex items-center gap-3 p-2 rounded-xl bg-[#FCF6EE] border border-[#8C5B42]/14"
                        >
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            className="w-12 h-14 rounded-lg object-cover shrink-0 bg-[#EADCC9]"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <input
                              type="text"
                              value={photo.alt}
                              onChange={(e) => handlePhotoCaptionChange(photo.id, e.target.value)}
                              placeholder="ছবির ছোট্ট ক্যাপশন"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#8C5B42]/18 font-sans-bn text-[13px] focus:outline-none focus:border-[#6A1019]"
                            />
                            {photo.sizeKb && (
                              <p className="font-sans-bn text-[11px] text-[#7D4B3B]">
                                {photo.sizeKb} KB{photo.hostedOnImgbb ? ' · ImgBB' : ''}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(photo.id)}
                            aria-label="ছবি সরান"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C4B42] hover:text-[#9E1422] shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'settings' && (
              <div className="space-y-4">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FCF6EE] border border-[#8C5B42]/16 cursor-pointer">
                  <div>
                    <p className="font-serif-bn font-bold text-[14.5px] text-[#5B111A]">
                      উত্তর / কমেন্ট বক্স চালু রাখুন
                    </p>
                    <p className="font-sans-bn text-[12px] text-[#7D4B3B]">
                      প্রাপক নিচের বক্সে লিখে ফিরতি বার্তা পাঠাতে পারবেন।
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={wish.enableReplyBox}
                    onChange={(e) => updateField('enableReplyBox', e.target.checked)}
                    className="w-5 h-5 accent-[#6A1019] shrink-0"
                  />
                </label>

                <div>
                  <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                    কমেন্ট বক্সের শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={wish.replyPromptTitle}
                    onChange={(e) => updateField('replyPromptTitle', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
                  />
                </div>

                <div>
                  <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                    গ্যালারির শিরোনাম
                  </label>
                  <input
                    type="text"
                    value={wish.galleryTitle}
                    onChange={(e) => updateField('galleryTitle', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => onOpenFullPreview(previewWish)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[14px] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>সম্পূর্ণ পেজ চালিয়ে দেখুন</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Live Mobile Preview Stage (Desktop) */}
        <section className="hidden lg:flex lg:col-span-7 xl:col-span-7 h-full items-center justify-center p-4 sm:p-6 overflow-hidden ambient-canvas">
          <div
            className="relative w-full max-w-[390px] h-full max-h-[780px] rounded-[34px] overflow-hidden shadow-[0_28px_70px_-24px_rgba(78,18,24,0.42),0_0_0_1px_rgba(255,255,255,0.8)] bg-[#FCF2E4]"
            style={{ containerType: 'size' }}
          >
            {isEnvelopeTemplate(previewWish.templateId) ? (
              <WishLetterPage wishData={previewWish} isPreview />
            ) : (
              <SpecialWishViewer wish={previewWish} isPreview embedded />
            )}
          </div>
        </section>
      </div>

      {/* Auto-Generated Share Link Modal */}
      {shareModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setShareModal(null)}
              className="absolute inset-0 bg-[#26080E]/50 backdrop-blur-sm cursor-pointer"
            />
            <div className="relative z-10 w-full max-w-[460px] rounded-[26px] bg-[#FFFDF9] p-6 shadow-2xl border border-[#8C5B42]/18">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display-bn text-[26px] text-[#5B111A] leading-tight">
                    আপনার লিংক তৈরি হয়েছে
                  </h2>
                  <p className="font-sans-bn text-[13px] text-[#6E4438] mt-1 flex items-center gap-1.5">
                    <CloudCheck className="w-4 h-4 text-[#2D6A4F]" />
                    <span>
                      {shareModal.cloudSynced
                        ? 'ক্লাউডে সংরক্ষিত — যেকোনো ডিভাইসের Chrome-এ কাজ করবে'
                        : 'কম্প্যাক্ট লিংক প্রস্তুত — কপি করে শেয়ার করুন'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareModal(null)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F5E9DA] text-[#5B111A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-[#F8EFE3] border border-[#8C5B42]/20 p-3 mb-4 break-all font-mono text-[12px] text-[#4E231C] select-all max-h-[84px] overflow-y-auto">
                {shareModal.url}
              </div>

              {!shareModal.cloudSynced && shareModal.hasInlinePhotos && (
                <p className="font-sans-bn text-[12.5px] text-[#8C2932] bg-[#FBEAE8] rounded-xl px-3.5 py-2.5 mb-4 leading-relaxed">
                  অন্য ডিভাইসে আপলোড করা ছবিগুলো দেখানোর জন্য আপনার Firebase-এ আপডেট করা রুলস (firestore.rules) ডিপ্লয় করে নিন অথবা ImgBB ব্যবহার করুন।
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                <button
                  type="button"
                  onClick={handleCopyModalUrl}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[14px] font-semibold cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>লিংক কপি করুন</span>
                    </>
                  )}
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[14px] font-semibold"
                >
                  <Share2 className="w-4 h-4" />
                  <span>WhatsApp-এ পাঠান</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShareModal(null);
                  onOpenFullPreview(previewWish);
                }}
                className="w-full py-2.5 rounded-full font-sans-bn text-[13.5px] font-semibold text-[#6A1019] hover:bg-[#F8EFE3] transition-colors cursor-pointer"
              >
                এখনই সম্পূর্ণ পেজ খুলে দেখুন
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Screen Notepad Topic Editor Overlay */}
      {notepadTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[150] flex flex-col bg-[#FBF4E9] text-[#3E1B16]">
            <header className="shrink-0 h-[62px] px-4 sm:px-6 bg-[#FFFDF9] border-b border-[#8C5B42]/16 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setNotepadTarget(null)}
                className="inline-flex items-center gap-1.5 font-sans-bn text-[13.5px] font-medium text-[#6E4438] hover:text-[#5B111A] cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>বাতিল</span>
              </button>

              <span className="font-serif-bn font-bold text-[15px] text-[#5B111A] truncate">
                {notepadTarget.kind === 'primary'
                  ? 'মূল চিঠি নোটপ্যাড'
                  : 'টপিক নোটপ্যাড'}
              </span>

              <button
                type="button"
                onClick={handleSaveNotepad}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[13px] font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>সেভ করে ফিরে যান</span>
              </button>
            </header>

            <div className="flex-1 overflow-y-auto no-scrollbar px-4 sm:px-6 py-5">
              <div className="max-w-[680px] mx-auto space-y-4 h-full flex flex-col">
                <div>
                  <label className="block font-sans-bn text-[12px] font-semibold text-[#7D4B3B] mb-1.5">
                    {notepadTarget.kind === 'primary'
                      ? 'সম্বোধন (যেমন: প্রিয়,)'
                      : 'টপিকের নাম / শিরোনাম'}
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder={
                      notepadTarget.kind === 'primary'
                        ? 'প্রিয়,'
                        : 'টপিকের সুন্দর একটি নাম লিখুন…'
                    }
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-[#8C5B42]/24 font-serif-bn font-bold text-[17px] text-[#5B111A] focus:outline-none focus:border-[#6A1019]"
                  />
                </div>

                {notepadTarget.kind === 'custom' && (
                  <div>
                    <label className="block font-sans-bn text-[12px] font-semibold text-[#7D4B3B] mb-2">
                      টপিকের সাথে মানানসই ছবি বেছে নিন
                    </label>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {CUSTOM_ILLUSTRATION_CHOICES.map((item) => {
                        const selected = draftIllustration === item.src;
                        return (
                          <button
                            key={item.src}
                            type="button"
                            onClick={() => setDraftIllustration(item.src)}
                            className={`shrink-0 flex flex-col items-center gap-1 p-1.5 rounded-xl border-2 transition-all cursor-pointer ${
                              selected
                                ? 'border-[#6A1019] bg-white'
                                : 'border-transparent bg-[#F4E7D7]/70 opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={item.src}
                              alt={item.label}
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                            <span className="font-sans-bn text-[10.5px] text-[#5B111A]">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex-1 flex flex-col min-h-[300px]">
                  <label className="block font-sans-bn text-[12px] font-semibold text-[#7D4B3B] mb-1.5">
                    মন খুলে লিখুন (এন্টার চাপলে নতুন প্যারা হবে)
                  </label>
                  <textarea
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    placeholder="এখানে যত ইচ্ছা লিখুন…"
                    autoFocus
                    className="flex-1 w-full min-h-[300px] resize-none rounded-2xl bg-[#FFFDF9] border border-[#8C5B42]/24 px-4 py-4 font-letter-bn text-[16px] leading-[1.9] text-[#3E1B16] shadow-inner focus:outline-none focus:border-[#6A1019]"
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Live Studio Preview Popup */}
      <TemplatePreviewModal
        wish={showLivePreviewPopup ? previewWish : null}
        mode="studio_live"
        onClose={() => setShowLivePreviewPopup(false)}
      />
    </div>
  );
};
