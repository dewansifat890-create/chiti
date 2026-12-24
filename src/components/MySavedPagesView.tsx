import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FolderHeart,
  Trash2,
} from 'lucide-react';
import { WishData } from '../types/wish';
import { WISH_TEMPLATES } from '../data/templates';
import { buildShareUrl, encodeWishToHash } from '../utils/wishLinks';

interface MySavedPagesViewProps {
  savedWishes: WishData[];
  isLoggedIn: boolean;
  onGoProfile: () => void;
  onCreateNew: () => void;
  onOpenSavedWish: (wish: WishData) => void;
  onEditSavedWish?: (wish: WishData) => void;
  onDeleteSavedWish: (slug: string) => void;
}

export const MySavedPagesView: React.FC<MySavedPagesViewProps> = ({
  savedWishes,
  isLoggedIn,
  onGoProfile,
  onCreateNew,
  onOpenSavedWish,
  onDeleteSavedWish,
}) => {
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const getWishShareUrl = (wish: WishData) => {
    const hash = encodeWishToHash(wish) || undefined;
    return buildShareUrl(wish.slug, hash);
  };

  const handleCopyLink = async (wish: WishData) => {
    const url = getWishShareUrl(wish);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(wish.slug);
      window.setTimeout(() => setCopiedSlug(null), 2200);
    } catch {
      // ignore clipboard refusal
    }
  };

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-[#8C5B42] font-sans-bn text-[13px] font-medium mb-2">
            <FolderHeart className="w-4 h-4" />
            <span>সংরক্ষিত তালিকা</span>
          </div>
          <h1
            className="font-display-bn text-[#5B111A] leading-[1.2] mb-1.5"
            style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.6rem)' }}
          >
            আমার তৈরি পেজ
          </h1>
          <p className="font-sans-bn text-[14px] text-[#6E4438]">
            {isLoggedIn
              ? 'আপনার অ্যাকাউন্টের সাথে সব তৈরি পেজ সংরক্ষিত আছে—নিচের লিংক কপি করে শেয়ার করুন।'
              : 'লগইন করলে যেকোনো ডিভাইস থেকেও আপনার তৈরি পেজগুলো ফিরে পাবেন।'}
          </p>
        </div>

        {!isLoggedIn && (
          <button
            type="button"
            onClick={onGoProfile}
            className="self-start sm:self-auto px-4 py-2 rounded-full bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[13px] font-semibold whitespace-nowrap cursor-pointer"
          >
            লগইন করে সেভ রাখুন
          </button>
        )}
      </div>

      {savedWishes.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#8C5B42]/28 bg-[#FFFDF9]/80 px-6 py-14 text-center">
          <FolderHeart className="w-10 h-10 text-[#C88D2C] mx-auto mb-3 opacity-80" />
          <p className="font-serif-bn text-[17px] text-[#5B111A] mb-2">
            এখনো কোনো উইশিং পেজ তৈরি করেননি
          </p>
          <p className="font-sans-bn text-[13.5px] text-[#7D4B3B] mb-6 max-w-[360px] mx-auto">
            নিজের নাম, তারিখ, চিঠি ও ছবি দিয়ে প্রথম উইশিং পেজ তৈরি করলেই এখানে জমা হবে।
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[14px] font-semibold cursor-pointer"
          >
            <span>প্রথম পেজ বানান</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {savedWishes.map((wish) => {
            const tpl = WISH_TEMPLATES.find((t) => t.id === wish.templateId);
            const isCopied = copiedSlug === wish.slug;
            const shareUrl = getWishShareUrl(wish);
            const coverSrc = wish.heroImage || tpl?.previewImage || '';
            return (
              <article
                key={wish.slug}
                className="rounded-[20px] p-3.5 bg-[#FFFDF9] border border-[#8C5B42]/16 flex flex-col gap-3 shadow-[0_8px_24px_-18px_rgba(92,24,28,0.22)]"
              >
                {/* Top: Finished Page Card (tap to view; no re-edit allowed) */}
                <button
                  type="button"
                  onClick={() => onOpenSavedWish(wish)}
                  className="w-full text-left flex items-center gap-3 group cursor-pointer"
                >
                  {coverSrc && (
                    <div className="w-16 h-20 rounded-[12px] overflow-hidden shrink-0 bg-[#F3E5D3] border border-[#8C5B42]/12">
                      <img
                        src={coverSrc}
                        alt={wish.mainHeading}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-sans-bn text-[11px] text-[#8C5B42] mb-0.5 truncate">
                      {wish.occasionName || tpl?.title || 'উইশিং পেজ'}
                    </p>
                    <h2 className="font-serif-bn font-bold text-[15.5px] text-[#5B111A] leading-snug truncate">
                      {wish.mainHeading}
                    </h2>
                    <p className="font-sans-bn text-[12.5px] text-[#6E4438] truncate">
                      {wish.pairName || wish.recipientName}
                    </p>
                    {wish.dateText && (
                      <p className="font-sans-bn text-[11px] text-[#9A6A56] mt-0.5 truncate">
                        {wish.dateText}
                      </p>
                    )}
                    <span className="inline-flex items-center gap-1 mt-1 font-sans-bn text-[11.5px] font-semibold text-[#6A1019] group-hover:underline">
                      <ExternalLink className="w-3 h-3" />
                      <span>পেজটি খুলুন</span>
                    </span>
                  </div>
                </button>

                {/* Bottom: Shareable Link + Copy (Read-only, cannot customize again) */}
                <div className="pt-2.5 border-t border-[#8C5B42]/12 flex items-center gap-2">
                  <div className="flex-1 min-w-0 rounded-xl bg-[#F8EFE3] border border-[#8C5B42]/18 px-3 py-2 font-mono text-[11.5px] text-[#4E231C] truncate select-all">
                    {shareUrl}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyLink(wish)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[12px] font-semibold shrink-0 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>কপি!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSavedWish(wish.slug)}
                    aria-label="মুছে ফেলুন"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8C4B42] hover:bg-[#FBEAE8] hover:text-[#9E1422] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
