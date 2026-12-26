import React from 'react';
import { FolderHeart, HelpCircle, LayoutGrid, UserRound } from 'lucide-react';

export type MainDockRoute = 'home' | 'help' | 'saved' | 'profile';

interface FloatingDockProps {
  active: MainDockRoute;
  onNavigate: (route: MainDockRoute) => void;
  hasUser?: boolean;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  active,
  onNavigate,
  hasUser = false,
}) => {
  const items: {
    id: MainDockRoute;
    label: string;
    Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'home', label: 'টেম্পলেট', Icon: LayoutGrid },
    { id: 'help', label: 'হেল্প সেন্টার', Icon: HelpCircle },
    { id: 'saved', label: 'আমার পেজ', Icon: FolderHeart },
    { id: 'profile', label: 'প্রোফাইল', Icon: UserRound },
  ];

  return (
    <nav
      aria-label="মোবাইল নিচের মেনু"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-2.5 py-2 rounded-full border border-white/80 shadow-[0_14px_34px_-12px_rgba(92,24,28,0.34),inset_0_1px_0_rgba(255,255,255,0.95)] flex items-center gap-2"
      style={{
        background:
          'linear-gradient(180deg, rgba(255,253,249,0.88) 0%, rgba(250,240,228,0.78) 100%)',
        backdropFilter: 'blur(20px) saturate(165%)',
        WebkitBackdropFilter: 'blur(20px) saturate(165%)',
      }}
    >
      {items.map(({ id, label, Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-100 active:scale-95 cursor-pointer ${
              isActive
                ? 'bg-[#6A1019] text-[#FFF8F0] shadow-[0_6px_16px_-6px_rgba(106,16,25,0.55)]'
                : 'text-[#5B111A] hover:bg-[#F3E6D6]/80'
            }`}
          >
            <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.9} />
            {id === 'profile' && hasUser && !isActive && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#2D6A4F] ring-2 ring-[#FFFDF9]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
};
