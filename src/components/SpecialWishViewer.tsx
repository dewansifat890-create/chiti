import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  Heart,
  PenLine,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { WishData } from '../types/wish';
import { THEME_MOODS } from '../data/templates';
import {
  ReplyMessage,
  isFirebaseConfigured,
  saveWishReplyToFirebase,
} from '../lib/firebase';
import { playPaperOpen, playRevealChime, playWaxPop } from '../utils/sound';

interface SpecialWishViewerProps {
  wish: WishData;
  onClose?: () => void;
  muted?: boolean;
  isPreview?: boolean;
  embedded?: boolean;
  showThinScrollbar?: boolean;
}

interface ConfettiSeed {
  id: number;
  dx: string;
  dy: string;
  rot: string;
  color: string;
  size: number;
  delay: string;
}

export const SpecialWishViewer: React.FC<SpecialWishViewerProps> = ({
  wish,
  onClose,
  muted = false,
  isPreview = false,
  embedded = false,
  showThinScrollbar = false,
}) => {
  const palette = THEME_MOODS[wish.themeMood] || THEME_MOODS.maroon_gold;
  const isBirthday = wish.templateId === 'birthday_candle';
  const isMidnight = wish.themeMood === 'midnight_gold';

  const [opened, setOpened] = useState(isPreview);
  const [candlesLit, setCandlesLit] = useState(true);
  const [heroImgError, setHeroImgError] = useState(false);

  // Reply box state
  const storageKey = `khaam_replies_${wish.slug || wish.templateId}`;
  const [composerOpen, setComposerOpen] = useState(false);
  const [replySender, setReplySender] = useState(wish.recipientName || '');
  const [replyDraft, setReplyDraft] = useState('');
  const [sentToast, setSentToast] = useState(false);
  const [replies, setReplies] = useState<ReplyMessage[]>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as ReplyMessage[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setHeroImgError(false);
  }, [wish.heroImage]);

  useEffect(() => {
    if (isPreview) {
      setOpened(true);
      setCandlesLit(true);
    }
  }, [isPreview]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(replies));
    } catch {
      // ignore storage errors
    }
  }, [replies, storageKey]);

  const confetti = useMemo<ConfettiSeed[]>(() => {
    const colors = [palette.accent, palette.primarySoft, '#EAB35C', '#D95D67', '#F6DFB1'];
    return Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      const dist = 68 + (i % 4) * 28;
      return {
        id: i,
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist - 34}px`,
        rot: `${(i % 2 === 0 ? 1 : -1) * (110 + (i % 5) * 40)}deg`,
        color: colors[i % colors.length],
        size: i % 3 === 0 ? 9 : 6,
        delay: `${(i % 5) * 40}ms`,
      };
    });
  }, [palette.accent, palette.primarySoft]);

  const handleOpenCard = () => {
    if (isBirthday) {
      setCandlesLit(false);
      playRevealChime(muted);
    } else {
      playPaperOpen(muted);
    }
    setOpened(true);
  };

  const handleReplay = () => {
    playWaxPop(muted);
    setOpened(false);
    setCandlesLit(true);
  };

  const handleSubmitReply = () => {
    const trimmed = replyDraft.trim();
    if (!trimmed) return;
    const nowMs = Date.now();
    const safeSender = replySender.trim().slice(0, 28) || wish.recipientName || 'প্রিয় মানুষ';
    const createdAt = new Date(nowMs).toLocaleString('bn-BD', {
      day: 'numeric',
      month: 'long',
      hour: 'numeric',
      minute: '2-digit',
    });
    const newReply: ReplyMessage = {
      id: `${nowMs}`,
      sender: safeSender,
      text: trimmed,
      createdAt,
      createdAtMs: nowMs,
      synced: false,
    };
    setReplies((prev) => [newReply, ...prev]);
    setReplyDraft('');
    setComposerOpen(false);
    setSentToast(true);
    playRevealChime(muted);
    window.setTimeout(() => setSentToast(false), 3200);

    if (isFirebaseConfigured && wish.slug) {
      void saveWishReplyToFirebase(wish.slug, safeSender, trimmed, createdAt, nowMs).catch(() => {
        // Keep local reply safely saved
      });
    }
  };

  const headerTextColor = isMidnight ? '#FDF4E3' : palette.primary;
  const subTextColor = isMidnight ? 'rgba(253,244,227,0.78)' : palette.muted;

  const content = (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col"
      style={{ background: palette.canvasBg }}
    >
      {/* Floating top header bar */}
      <div className="shrink-0 z-30 px-3.5 pt-3 pb-2">
        <header
          className="flex items-center justify-between gap-2 h-[44px] pl-4 pr-1.5 rounded-full"
          style={{
            background: isMidnight
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(255, 252, 248, 0.72)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: isMidnight
              ? '1px solid rgba(255, 255, 255, 0.22)'
              : '1px solid rgba(255, 255, 255, 0.85)',
          }}
        >
          <span
            className="font-serif-bn font-semibold text-[14.5px] truncate"
            style={{ color: headerTextColor }}
          >
            {wish.headerTitle || wish.mainHeading}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            {opened && !isPreview && (
              <button
                type="button"
                onClick={handleReplay}
                aria-label="আবার প্রথম থেকে দেখুন"
                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  background: isMidnight ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.65)',
                  color: headerTextColor,
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onClose && !isPreview && (
              <button
                type="button"
                onClick={onClose}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  background: isMidnight ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.65)',
                  color: headerTextColor,
                }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>
      </div>

      {/* Scrollable Inner Card Canvas */}
      <div
        className={`flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-12 ${
          isPreview || showThinScrollbar ? 'preview-thin-scrollbar' : 'no-scrollbar'
        }`}
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {/* Cover / Interactive Opening View */}
        {!opened ? (
          <div className="min-h-full flex flex-col items-center justify-center py-6 text-center">
            <p
              className="font-sans-bn text-[12px] tracking-[0.08em] mb-2"
              style={{ color: subTextColor }}
            >
              {wish.dateText}
              {wish.banglaDateText ? ` · ${wish.banglaDateText}` : ''}
            </p>

            <h1
              className="font-display-bn leading-[1.2] mb-5 px-2"
              style={{
                fontSize: 'clamp(1.75rem, 7cqw, 2.35rem)',
                color: headerTextColor,
                textWrap: 'balance',
              }}
            >
              {wish.mainHeading}
            </h1>

            {/* Framed Cover Artwork */}
            <div
              className="relative w-[82%] max-w-[290px] aspect-[3/4] rounded-[24px] overflow-hidden p-2 mb-6"
              style={{
                background: palette.cardBg,
                border: `1.5px solid ${isMidnight ? 'rgba(212,158,61,0.48)' : 'rgba(125,27,34,0.22)'}`,
                boxShadow: '0 24px 52px -22px rgba(48, 18, 16, 0.35)',
              }}
            >
              <div className="relative w-full h-full rounded-[16px] overflow-hidden bg-[#F5E7D3]">
                {wish.heroImage && !heroImgError ? (
                  <img
                    src={wish.heroImage}
                    alt={wish.mainHeading}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
                    style={{ background: palette.cardBg, color: palette.primary }}
                  >
                    <Heart className="w-10 h-10 mb-3 opacity-65" />
                    <span className="font-display-bn text-2xl">{wish.pairName}</span>
                  </div>
                )}

                {isBirthday && candlesLit && (
                  <div className="absolute inset-x-0 bottom-3 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D1418]/70 text-[#FFF4DC] text-[12px] font-sans-bn backdrop-blur-sm">
                      <Flame className="w-3.5 h-3.5 text-[#F6BD5C]" />
                      মোমবাতি নিভিয়ে চিঠি খোলো
                    </span>
                  </div>
                )}
              </div>
            </div>

            {wish.subtitle && (
              <p
                className="font-serif-bn text-[13.5px] leading-relaxed mb-6 max-w-[290px]"
                style={{ color: subTextColor }}
              >
                {wish.subtitle}
              </p>
            )}

            <button
              type="button"
              onClick={handleOpenCard}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-sans-bn font-semibold text-[15px] text-[#FFF8F0] shadow-[0_14px_30px_-10px_rgba(78,18,24,0.45)] active:scale-[0.96] transition-transform cursor-pointer"
              style={{ background: palette.buttonGradient }}
            >
              {isBirthday ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>উইশ করে খুলে দেখুন</span>
                </>
              ) : (
                <>
                  <Heart className="w-4 h-4 fill-current" />
                  <span>চিঠিটি খুলে পড়ুন</span>
                </>
              )}
            </button>
          </div>
        ) : (
          /* Opened Full Keepsake Letter View */
          <div className="relative pt-3 pb-10 flex flex-col items-center">
            {/* Confetti burst when birthday candles are blown out */}
            {isBirthday && !candlesLit && !isPreview && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed left-1/2 top-[28%] z-50 w-0 h-0"
              >
                {confetti.map((p) => (
                  <span
                    key={p.id}
                    className="petal-particle absolute block rounded-full"
                    style={
                      {
                        '--dx': p.dx,
                        '--dy': p.dy,
                        '--rot': p.rot,
                        '--s': '1',
                        '--delay': p.delay,
                        '--dur': '1100ms',
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.color,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Hero Portrait & Title */}
            <div className="w-full text-center mb-5">
              <div
                className="mx-auto w-[72%] max-w-[248px] aspect-[3/4] rounded-[22px] overflow-hidden p-1.5 mb-5"
                style={{
                  background: palette.cardBg,
                  border: `1.5px solid ${isMidnight ? 'rgba(212,158,61,0.5)' : 'rgba(125,27,34,0.22)'}`,
                  boxShadow: '0 20px 44px -22px rgba(48, 18, 16, 0.34)',
                }}
              >
                <div className="w-full h-full rounded-[15px] overflow-hidden bg-[#F5E7D3]">
                  {wish.heroImage && !heroImgError ? (
                    <img
                      src={wish.heroImage}
                      alt={wish.mainHeading}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-5 text-center"
                      style={{ background: palette.cardBg, color: palette.primary }}
                    >
                      <Heart className="w-9 h-9 mb-2 opacity-65" />
                      <span className="font-display-bn text-xl">{wish.pairName}</span>
                    </div>
                  )}
                </div>
              </div>

              <h1
                className="font-display-bn leading-[1.22] mb-2"
                style={{
                  fontSize: 'clamp(1.65rem, 6.8cqw, 2.2rem)',
                  color: headerTextColor,
                  textWrap: 'balance',
                }}
              >
                {wish.mainHeading}
              </h1>

              {wish.pairName && (
                <p
                  className="font-serif-bn font-bold text-[18px] mb-2"
                  style={{ color: headerTextColor }}
                >
                  {wish.pairName}
                </p>
              )}

              <p
                className="font-sans-bn text-[12.5px] font-medium"
                style={{ color: subTextColor }}
              >
                {wish.dateText}
                {wish.banglaDateText ? ` · ${wish.banglaDateText}` : ''}
              </p>
            </div>

            {/* Stitched Letter Card */}
            <article
              className="w-full rounded-[24px] p-2.5 mb-7"
              style={{
                background: palette.cardBg,
                border: `1.5px solid ${isMidnight ? 'rgba(212,158,61,0.55)' : '#4A2820'}`,
                boxShadow: '0 20px 44px -22px rgba(48, 18, 16, 0.28)',
              }}
            >
              <div
                className="w-full rounded-[16px] px-5 py-6 space-y-4"
                style={{ border: `1.5px dashed ${palette.border}` }}
              >
                <p
                  className="font-display-bn text-[24px] leading-snug"
                  style={{ color: palette.primary }}
                >
                  {wish.salutation}
                </p>

                <div
                  className="font-letter-bn text-[15px] leading-[1.9] space-y-3.5 text-left"
                  style={{ color: palette.ink }}
                >
                  {wish.storyParagraphs.filter(Boolean).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                {!wish.hideQuote && wish.quoteText && (
                  <blockquote
                    className="my-4 px-4 py-4 rounded-[16px] text-center"
                    style={{
                      background: 'rgba(255, 255, 255, 0.56)',
                      border: `1px solid ${palette.border}28`,
                    }}
                  >
                    {wish.quoteAuthor && (
                      <p
                        className="font-sans-bn text-[12px] font-semibold mb-1.5"
                        style={{ color: palette.primarySoft }}
                      >
                        {wish.quoteAuthor}
                      </p>
                    )}
                    <p
                      className="font-serif-bn font-semibold text-[15px] leading-[1.72]"
                      style={{ color: palette.primary }}
                    >
                      {wish.quoteText}
                    </p>
                  </blockquote>
                )}

                {wish.endingTitle && !wish.hiddenTopics?.includes('ending') && (
                  <div className="pt-2 text-center space-y-2">
                    <h2
                      className="font-display-bn text-[22px]"
                      style={{ color: palette.primarySoft }}
                    >
                      {wish.endingTitle}
                    </h2>
                    {(wish.endingParagraphs || []).filter(Boolean).map((p, i) => (
                      <p
                        key={i}
                        className="font-serif-bn text-[14.5px] leading-[1.8]"
                        style={{ color: palette.ink }}
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-black/10 text-center">
                  <p
                    className="font-display-bn text-[21px]"
                    style={{ color: palette.primary }}
                  >
                    {wish.closingSignature}
                  </p>
                  {wish.closingTagline && (
                    <p
                      className="font-sans-bn text-[12px] mt-1"
                      style={{ color: palette.muted }}
                    >
                      {wish.closingTagline}
                    </p>
                  )}
                </div>
              </div>
            </article>

            {/* User-Added Custom Topics */}
            {(wish.customTopics || [])
              .filter((topic) => topic.title.trim() || topic.body.trim())
              .map((topic) => (
                <section
                  key={topic.id}
                  aria-label={topic.title || 'নতুন টপিক'}
                  className="w-full mb-7 flex flex-col items-center"
                >
                  {topic.illustration && (
                    <div className="w-[58%] max-w-[216px] mb-3 pointer-events-none select-none">
                      <img
                        src={topic.illustration}
                        alt={topic.title || 'স্মৃতির ছবি'}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-auto rounded-[18px] object-cover shadow-[0_14px_28px_-14px_rgba(48,18,16,0.34)] portrait-gentle-float"
                      />
                    </div>
                  )}

                  <article
                    className="w-full rounded-[24px] p-2.5"
                    style={{
                      background: palette.cardBg,
                      border: `1.5px solid ${isMidnight ? 'rgba(212,158,61,0.55)' : '#4A2820'}`,
                      boxShadow: '0 20px 44px -22px rgba(48, 18, 16, 0.28)',
                    }}
                  >
                    <div
                      className="w-full rounded-[16px] px-5 py-5 space-y-3"
                      style={{ border: `1.5px dashed ${palette.border}` }}
                    >
                      {topic.title.trim() && (
                        <h3
                          className="font-display-bn text-[22px] text-center leading-snug"
                          style={{ color: palette.primary }}
                        >
                          {topic.title}
                        </h3>
                      )}
                      <div
                        className="font-letter-bn text-[15px] leading-[1.88] space-y-3 text-left"
                        style={{ color: palette.ink }}
                      >
                        {topic.body
                          .split(/\n+/)
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((para, pIdx) => (
                            <p key={pIdx}>{para}</p>
                          ))}
                      </div>
                    </div>
                  </article>
                </section>
              ))}

            {/* Polaroid Memory Photo Gallery */}
            {wish.galleryPhotos && wish.galleryPhotos.length > 0 && (
              <section className="w-full mb-8">
                <div className="flex items-center justify-center gap-3 mb-5">
                  <span
                    className="flex-1 h-px"
                    style={{ background: isMidnight ? 'rgba(255,255,255,0.22)' : 'rgba(125,27,34,0.24)' }}
                  />
                  <h2
                    className="font-display-bn text-[20px] whitespace-nowrap"
                    style={{ color: headerTextColor }}
                  >
                    {wish.galleryTitle || 'প্রিয় কিছু মুহূর্ত'}
                  </h2>
                  <span
                    className="flex-1 h-px"
                    style={{ background: isMidnight ? 'rgba(255,255,255,0.22)' : 'rgba(125,27,34,0.24)' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  {wish.galleryPhotos.map((photo, idx) => (
                    <figure
                      key={photo.id || idx}
                      className={`bg-[#FFFDF8] p-1.5 pb-3.5 rounded-[14px] shadow-[0_12px_24px_-14px_rgba(48,18,16,0.34)] ${
                        idx % 2 === 1 ? 'mt-3' : ''
                      }`}
                      style={{
                        transform: `rotate(${idx % 2 === 0 ? '-2deg' : '2deg'})`,
                        border: '1px solid rgba(120, 82, 58, 0.16)',
                      }}
                    >
                      <div className="w-full aspect-[4/5] rounded-[9px] overflow-hidden bg-[#F4E6D2]">
                        <img
                          src={photo.src}
                          alt={photo.alt || 'স্মৃতির ছবি'}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover ${photo.pos || 'object-center'}`}
                        />
                      </div>
                      {photo.alt && (
                        <figcaption className="font-sans-bn text-[11px] text-center text-[#5A3429] mt-2 px-1 truncate">
                          {photo.alt}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Optional Reply Box */}
            {wish.enableReplyBox && (
              <div className="w-full text-center pt-2">
                <h3
                  className="font-display-bn text-[22px] mb-1"
                  style={{ color: headerTextColor }}
                >
                  {wish.replyPromptTitle || 'তোমার মনের কথা লেখো'}
                </h3>
                <p
                  className="font-sans-bn text-[12.5px] mb-4"
                  style={{ color: subTextColor }}
                >
                  {wish.replyPromptSub || 'নিচে লিখে পাঠিয়ে দাও।'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    if (!isPreview) setComposerOpen(true);
                  }}
                  className={`w-full rounded-[20px] p-4 text-left flex items-center gap-3 transition-transform ${
                    isPreview ? 'cursor-default opacity-90' : 'active:scale-[0.98] cursor-pointer'
                  }`}
                  style={{
                    background: 'rgba(255, 252, 248, 0.88)',
                    border: '1px solid rgba(255, 255, 255, 0.92)',
                    boxShadow: '0 14px 32px -18px rgba(48, 18, 16, 0.3)',
                  }}
                >
                  <span
                    className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[#FFF8F0]"
                    style={{ background: palette.buttonGradient }}
                  >
                    <PenLine className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="font-serif-bn font-bold text-[14.5px] truncate"
                      style={{ color: palette.primary }}
                    >
                      এখানে লিখে উত্তর পাঠাও…
                    </p>
                    <p className="font-sans-bn text-[12px] text-[#7D4B3B]">
                      {replies.length > 0
                        ? `${replies.length.toLocaleString('bn-BD')}টি বার্তা পাঠানো হয়েছে`
                        : 'ছোট্ট একটা শুভেচ্ছা বা অনুভূতি লিখে দাও'}
                    </p>
                  </div>
                  <Send className="w-4 h-4 shrink-0" style={{ color: palette.primary }} />
                </button>

                {sentToast && (
                  <p
                    role="status"
                    className="mt-3 font-sans-bn text-[13px] font-semibold"
                    style={{ color: headerTextColor }}
                  >
                    তোমার বার্তাটি পাঠানো হয়েছে!
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reply Composer Modal */}
      {composerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <button
              type="button"
              aria-label="বন্ধ করুন"
              onClick={() => setComposerOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px] cursor-pointer"
            />
            <div className="relative z-10 w-full max-w-[420px] rounded-t-[26px] sm:rounded-[26px] bg-[#FFFBF5] p-5 shadow-2xl border border-white">
              <div className="flex items-center justify-between mb-3">
                <span className="font-display-bn text-[20px]" style={{ color: palette.primary }}>
                  তোমার উত্তর লেখো
                </span>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F4E6D6] text-[#5B111A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={replySender}
                onChange={(e) => setReplySender(e.target.value.slice(0, 28))}
                placeholder="তোমার নাম"
                className="w-full mb-3 px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/22 font-sans-bn text-[14px] text-[#3E1B16] focus:outline-none focus:border-[#7D1B22]"
              />
              <textarea
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value.slice(0, 3000))}
                rows={4}
                placeholder="মন খুলে কিছু লিখে পাঠাও…"
                className="w-full resize-none rounded-xl px-3.5 py-3 bg-white border border-[#8C5B42]/22 font-letter-bn text-[15px] leading-[1.7] text-[#3E1B16] focus:outline-none focus:border-[#7D1B22]"
              />
              <div className="flex justify-end mt-3">
                <button
                  type="button"
                  onClick={handleSubmitReply}
                  disabled={!replyDraft.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-sans-bn font-semibold text-[14px] text-[#FFF8F0] disabled:opacity-45 cursor-pointer"
                  style={{ background: palette.buttonGradient }}
                >
                  <span>পাঠিয়ে দাও</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );

  if (embedded) return content;

  return (
    <main className="ambient-canvas relative min-h-[100dvh] w-full flex items-center justify-center overflow-hidden">
      <div className="relative z-10 w-full flex items-center justify-center min-h-[100dvh] sm:py-4">
        <section
          aria-label={wish.mainHeading}
          className="relative w-full max-w-[430px] h-[100dvh] sm:h-[94dvh] sm:max-h-[860px] mx-auto overflow-hidden sm:rounded-[34px] sm:shadow-[0_28px_72px_-24px_rgba(78,18,24,0.38),0_0_0_1px_rgba(255,255,255,0.75)]"
          style={{ containerType: 'size' }}
        >
          {content}
        </section>
      </div>
    </main>
  );
};
