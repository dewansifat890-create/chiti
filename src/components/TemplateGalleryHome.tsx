import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Cake,
  CalendarHeart,
  Eye,
  Feather,
  Heart,
  Pencil,
  Plus,
} from 'lucide-react';
import { TemplateCategory, TemplateId, WishData } from '../types/wish';
import {
  WISH_TEMPLATES,
  createDefaultWishForTemplate,
} from '../data/templates';
import { FloatingDock, MainDockRoute } from './FloatingDock';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import { HelpCenterPage } from './HelpCenterPage';
import { MySavedPagesView } from './MySavedPagesView';
import { ProfileAccountPage } from './ProfileAccountPage';

interface TemplateGalleryHomeProps {
  user: User | null;
  savedWishes: WishData[];
  onCreateNew: (templateId: TemplateId) => void;
  onOpenSavedWish: (wish: WishData) => void;
  onEditSavedWish: (wish: WishData) => void;
  onDeleteSavedWish: (slug: string) => void;
}

const FILTER_TABS: {
  id: TemplateCategory;
  label: string;
  Icon?: React.FC<{ className?: string }>;
}[] = [
  { id: 'all', label: 'সবগুলো' },
  { id: 'love', label: 'ভালোবাসা', Icon: Heart },
  { id: 'anniversary', label: 'অ্যানিভার্সারি', Icon: CalendarHeart },
  { id: 'birthday', label: 'জন্মদিন', Icon: Cake },
  { id: 'wishes', label: 'বন্ধু ও চিঠি', Icon: Feather },
];

export const TemplateGalleryHome: React.FC<TemplateGalleryHomeProps> = ({
  user,
  savedWishes,
  onCreateNew,
  onOpenSavedWish,
  onEditSavedWish,
  onDeleteSavedWish,
}) => {
  const [route, setRoute] = useState<MainDockRoute>('home');
  const [filter, setFilter] = useState<TemplateCategory>('all');
  const [previewWish, setPreviewWish] = useState<WishData | null>(null);

  const visibleTemplates = useMemo(() => {
    if (filter === 'all') return WISH_TEMPLATES;
    return WISH_TEMPLATES.filter((t) => t.category === filter);
  }, [filter]);

  const handleOpenPopupPreview = (templateId: TemplateId) => {
    setPreviewWish(createDefaultWishForTemplate(templateId));
  };

  const handleNavigate = (next: MainDockRoute) => {
    setRoute(next);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FCF6EE] text-[#3E1B16] pb-24 md:pb-0 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#FCF6EE]/92 backdrop-blur-md border-b border-[#8C5B42]/14">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 h-[64px] sm:h-[68px] flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display-bn text-[26px] sm:text-[28px] leading-none text-[#6A1019] whitespace-nowrap shrink-0 cursor-pointer"
          >
            খাম
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-7 font-sans-bn text-[14.5px] font-medium text-[#5A3229]"
          >
            {(
              [
                { id: 'home', label: 'টেম্পলেট' },
                { id: 'help', label: 'হেল্প সেন্টার' },
                { id: 'saved', label: 'আমার পেজ' },
                { id: 'profile', label: user ? 'প্রোফাইল' : 'লগইন' },
              ] as { id: MainDockRoute; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === item.id
                    ? 'text-[#6A1019] font-semibold'
                    : 'hover:text-[#6A1019]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary action — Temporarily locked (keep icon & style as-is) */}
          <button
            type="button"
            disabled
            aria-disabled="true"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#6A1019]/75 text-[#FFF8F0]/90 font-sans-bn text-[12.5px] sm:text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-not-allowed shadow-[0_8px_18px_-10px_rgba(106,16,25,0.4)]"
            title="শীঘ্রই চালু হবে"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={2.4} />
            <span>নতুন উইশিং পেজ বানান</span>
          </button>
        </div>
      </header>

      <div className="flex-1">
        {route === 'help' ? (
          <HelpCenterPage
            userEmail={user?.email || ''}
            userName={user?.displayName || ''}
          />
        ) : route === 'saved' ? (
          <MySavedPagesView
            savedWishes={savedWishes}
            isLoggedIn={Boolean(user)}
            onGoProfile={() => handleNavigate('profile')}
            onCreateNew={() => handleNavigate('home')}
            onOpenSavedWish={onOpenSavedWish}
            onEditSavedWish={onEditSavedWish}
            onDeleteSavedWish={onDeleteSavedWish}
          />
        ) : route === 'profile' ? (
          <ProfileAccountPage
            user={user}
            savedCount={savedWishes.length}
            onGoSavedPages={() => handleNavigate('saved')}
            onStartCreate={() => handleNavigate('home')}
          />
        ) : (
          <main id="top" className="max-w-[1160px] mx-auto px-4 sm:px-8">
            {/* Glass-Effect Category Filter Tabs + Compact 2-Column Templates */}
            <section id="templates" className="pt-5 sm:pt-8 pb-10">
              {/* Frosted Glass Filter Chips */}
              <div
                role="tablist"
                aria-label="টেম্পলেট ফিল্টার"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5 sm:mb-7"
              >
                {FILTER_TABS.map(({ id, label, Icon }) => {
                  const active = filter === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full font-sans-bn text-[12.5px] sm:text-[13.5px] font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'text-[#FFF8F0] border-[#6A1019]/70 shadow-[0_10px_22px_-10px_rgba(106,16,25,0.6),inset_0_1px_0_rgba(255,255,255,0.32)]'
                          : 'text-[#5B111A] border-white/85 hover:border-[#C88D2C]/45 shadow-[0_8px_20px_-14px_rgba(92,24,28,0.28),inset_0_1px_0_rgba(255,255,255,0.94)]'
                      }`}
                      style={{
                        background: active
                          ? 'linear-gradient(135deg, rgba(140,22,36,0.94) 0%, rgba(106,16,25,0.96) 100%)'
                          : 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,248,238,0.42) 100%)',
                        backdropFilter: 'blur(18px) saturate(165%)',
                        WebkitBackdropFilter: 'blur(18px) saturate(165%)',
                      }}
                    >
                      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {visibleTemplates.map((tpl) => (
                  <article
                    key={tpl.id}
                    className="group flex flex-col p-2.5 sm:p-3 rounded-[18px] sm:rounded-[20px] bg-[#FFFDF9] border border-[#8C5B42]/16 transition-shadow hover:shadow-[0_14px_30px_-20px_rgba(92,24,28,0.28)]"
                  >
                    {/* Crisp Portrait Thumbnail */}
                    <button
                      type="button"
                      onClick={() => handleOpenPopupPreview(tpl.id)}
                      className="relative w-full aspect-[4/5] rounded-[13px] sm:rounded-[14px] overflow-hidden bg-[#F5E7D5] border border-[#8C5B42]/12 mb-2.5 sm:mb-3 cursor-pointer"
                    >
                      <img
                        src={tpl.previewImage}
                        alt={tpl.title}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        fetchPriority="high"
                        decoding="sync"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      {tpl.id === 'envelope_anniversary' && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-[4%] top-[5.2%] h-[8.5%] rounded-full flex items-center justify-center px-1"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(252,244,230,0.96) 0%, #FCF4E6 18%, #FCF4E6 82%, rgba(252,244,230,0.96) 100%)',
                          }}
                        >
                          <span className="font-display-bn text-[#6A0E19] text-[10px] sm:text-[12.5px] leading-none truncate">
                            শুভ বিবাহ বার্ষিকী
                          </span>
                        </div>
                      )}
                      {(tpl.id === 'envelope_love' || tpl.id === 'envelope_anniversary') && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-[14%] top-[48.5%] h-[13.5%] rounded-full flex items-center justify-center px-1"
                          style={{
                            background:
                              'radial-gradient(closest-side, #FAF1E2 82%, rgba(250, 241, 226, 0.94) 93%, rgba(250, 241, 226, 0) 100%)',
                          }}
                        >
                          <span className="font-serif-bn font-bold text-[#6A0E19] text-[10.5px] sm:text-[13px] leading-none truncate">
                            {tpl.id === 'envelope_anniversary' ? 'আরিফ ও মেহজাবিন' : 'রাহাত ও তানহা'}
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Compact Card Body */}
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div className="mb-2.5">
                        <p className="inline-flex items-center gap-1 font-sans-bn text-[11px] sm:text-[11.5px] text-[#8C5B42] mb-0.5 truncate max-w-full">
                          {tpl.id === 'envelope_love' && (
                            <Heart className="w-3 h-3 text-[#B91C2C] fill-[#B91C2C] shrink-0" />
                          )}
                          {tpl.id === 'envelope_anniversary' && (
                            <CalendarHeart className="w-3 h-3 text-[#9E1422] shrink-0" />
                          )}
                          <span className="truncate">{tpl.categoryLabel}</span>
                        </p>
                        <h2 className="font-display-bn text-[17px] sm:text-[20px] leading-[1.22] text-[#5B111A] line-clamp-1">
                          {tpl.title}
                        </h2>
                        <p className="hidden sm:block font-serif-bn text-[12.5px] leading-[1.55] text-[#664137] mt-1 line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onCreateNew(tpl.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[11.5px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Pencil className="w-3 h-3 shrink-0" />
                          <span>কাস্টম</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPopupPreview(tpl.id)}
                          aria-label="প্রিভিউ দেখুন"
                          className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-2 rounded-full bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">প্রিভিউ</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </main>
        )}
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-[#8C5B42]/14 bg-[#F7EEE2]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
          <span className="font-display-bn text-[22px] text-[#6A1019]">খাম</span>
          <p className="font-sans-bn text-[13px] text-[#7D4B3B] text-center">
            নিজের ভালোবাসা ও শুভেচ্ছা পাঠানোর সহজ ডিজিটাল খাম
          </p>
          <button
            type="button"
            onClick={() => handleNavigate('help')}
            className="font-sans-bn text-[13px] font-medium text-[#6A1019] hover:underline cursor-pointer"
          >
            হেল্প সেন্টার
          </button>
        </div>
      </footer>

      {/* Full Interactive Home Preview Popup (wax seal, music, animations, scrolling) */}
      <TemplatePreviewModal
        wish={previewWish}
        mode="interactive"
        onClose={() => setPreviewWish(null)}
        onCustomize={(wish) => {
          setPreviewWish(null);
          onCreateNew(wish.templateId);
        }}
      />

      {/* Floating 4-Icon Mobile Bottom Navigation Capsule */}
      <FloatingDock
        active={route}
        onNavigate={handleNavigate}
        hasUser={Boolean(user)}
      />
    </div>
  );
};
