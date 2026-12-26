import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, X } from 'lucide-react';
import { WishData, isEnvelopeTemplate } from '../types/wish';
import { Stage, WishEnvelope } from './WishEnvelope';
import { WishLetterPage } from './WishLetterPage';
import { SpecialWishViewer } from './SpecialWishViewer';
import {
  playPaperOpen,
  playRevealChime,
  playRibbonSlide,
  playWaxPop,
} from '../utils/sound';

const BG_MUSIC_SRC =
  '/assets/aistudio/Koto_Kichu_Baki__Lyrics__by_Miftah_Jaman_l_______________3c532126.mp3';

interface TemplatePreviewModalProps {
  wish: WishData | null;
  mode?: 'interactive' | 'studio_live';
  onClose: () => void;
  onCustomize?: (wish: WishData) => void;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  wish,
  mode = 'interactive',
  onClose,
  onCustomize,
}) => {
  const [stage, setStage] = useState<Stage>('idle');
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const fadeRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (fadeRef.current !== null) {
      window.clearInterval(fadeRef.current);
      fadeRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    clearTimers();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
  }, [clearTimers]);

  // Reset stage whenever modal opens with a new template
  useEffect(() => {
    if (!wish) {
      stopAudio();
      setStage('idle');
      return;
    }
    setStage('idle');
    setMuted(false);
    return () => {
      stopAudio();
    };
  }, [wish, stopAudio]);

  // Lock background page scroll strictly while the preview popup is open
  useEffect(() => {
    if (!wish || typeof document === 'undefined') return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [wish, onClose, stopAudio]);

  const startMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeRef.current !== null) window.clearInterval(fadeRef.current);
    audio.loop = true;
    audio.currentTime = 0;
    audio.volume = 0.08;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setIsPlaying(true);
        let vol = 0.08;
        fadeRef.current = window.setInterval(() => {
          vol = Math.min(0.75, vol + 0.08);
          audio.volume = vol;
          if (vol >= 0.75 && fadeRef.current !== null) {
            window.clearInterval(fadeRef.current);
            fadeRef.current = null;
          }
        }, 120);
      }).catch(() => setIsPlaying(false));
    }
  }, []);

  const handleOpenEnvelope = useCallback(() => {
    if (stage !== 'idle') return;
    clearTimers();
    if (!muted) startMusic();

    setStage('ribbons');
    playRibbonSlide(muted);

    const tSeal = window.setTimeout(() => {
      setStage('seal');
      playWaxPop(muted);
    }, 1380);
    const tFlap = window.setTimeout(() => {
      setStage('flap');
      playPaperOpen(muted);
    }, 2280);
    const tReveal = window.setTimeout(() => {
      setStage('reveal');
      playRevealChime(muted);
    }, 3650);
    const tOpened = window.setTimeout(() => {
      setStage('opened');
    }, 4550);
    timersRef.current = [tSeal, tFlap, tReveal, tOpened];
  }, [stage, muted, clearTimers, startMusic]);

  const handleReplay = useCallback(() => {
    stopAudio();
    setStage('idle');
  }, [stopAudio]);

  const handleTogglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.volume = 0.75;
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

  const handleClose = () => {
    stopAudio();
    onClose();
  };

  if (!wish || typeof document === 'undefined') return null;

  const isInteractiveEnvelope =
    mode === 'interactive' && isEnvelopeTemplate(wish.templateId);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${wish.mainHeading} প্রিভিউ`}
      onClick={handleClose}
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-[#250A0E]/62 backdrop-blur-sm overscroll-none"
    >
      {/* Audio player for interactive home envelope preview */}
      {isInteractiveEnvelope && (
        <audio
          ref={audioRef}
          src={BG_MUSIC_SRC}
          loop
          preload="none"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Ornate Frame (stops propagation so outside clicks close modal cleanly) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center w-[92vw] max-w-[392px] animate-[composer-rise_260ms_cubic-bezier(0.22,1.12,0.36,1)_forwards]"
      >
        {/* Outer Decorative Double Border Frame */}
        <div
          className="relative w-full h-[80dvh] max-h-[730px] rounded-[32px] p-[6px] shadow-[0_34px_72px_-18px_rgba(34,8,12,0.68)]"
          style={{
            background:
              'linear-gradient(155deg, #D9A74A 0%, #8C1B26 24%, #F2D79A 50%, #7D111C 76%, #C88D2C 100%)',
          }}
        >
          {/* Decorative Left Side Beaded Accent Rail */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-[3px] top-1/2 -translate-y-1/2 flex flex-col items-center gap-2"
          >
            <span className="w-[5px] h-[5px] rounded-full bg-[#F5D68E] shadow-sm" />
            <span className="w-[4px] h-[28px] rounded-full bg-gradient-to-b from-[#F5D68E] via-[#FFF6DC] to-[#C88D2C]" />
            <span className="w-[6px] h-[6px] rotate-45 bg-[#FFF0C6] border border-[#8C1B26]" />
            <span className="w-[4px] h-[28px] rounded-full bg-gradient-to-b from-[#C88D2C] via-[#FFF6DC] to-[#F5D68E]" />
            <span className="w-[5px] h-[5px] rounded-full bg-[#F5D68E] shadow-sm" />
          </span>

          {/* Decorative Right Side Beaded Accent Rail */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-[3px] top-1/2 -translate-y-1/2 flex flex-col items-center gap-2"
          >
            <span className="w-[5px] h-[5px] rounded-full bg-[#F5D68E] shadow-sm" />
            <span className="w-[4px] h-[28px] rounded-full bg-gradient-to-b from-[#F5D68E] via-[#FFF6DC] to-[#C88D2C]" />
            <span className="w-[6px] h-[6px] rotate-45 bg-[#FFF0C6] border border-[#8C1B26]" />
            <span className="w-[4px] h-[28px] rounded-full bg-gradient-to-b from-[#C88D2C] via-[#FFF6DC] to-[#F5D68E]" />
            <span className="w-[5px] h-[5px] rounded-full bg-[#F5D68E] shadow-sm" />
          </span>

          {/* Inner Ornamental Frame */}
          <div className="relative w-full h-full rounded-[26px] bg-[#FCF2E4] p-[3px] overflow-hidden">
            {/* Discreet floating Close button only when cover/studio is shown (letter header already has X in opened stage) */}
            {(!isInteractiveEnvelope || stage === 'idle') && (
              <button
                type="button"
                onClick={handleClose}
                aria-label="বন্ধ করুন"
                className="absolute top-2.5 right-2.5 z-50 w-8 h-8 rounded-full bg-[#FFFDF9]/92 hover:bg-white text-[#6A1019] border border-[#C88D2C]/45 shadow-md flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <div
              className="relative w-full h-full rounded-[23px] overflow-hidden border border-[#C88D2C]/35 no-scrollbar bg-[#FCF2E4]"
              style={{ containerType: 'size' }}
            >
              {mode === 'interactive' ? (
                isEnvelopeTemplate(wish.templateId) ? (
                  <WishEnvelope
                    stage={stage}
                    onOpen={handleOpenEnvelope}
                    onClose={stage === 'opened' ? handleClose : handleReplay}
                    muted={muted}
                    onToggleMute={() => setMuted((prev) => !prev)}
                    isPlaying={isPlaying}
                    onTogglePlayPause={handleTogglePlayPause}
                    imagesReady={true}
                    wishData={wish}
                    showThinScrollbar={true}
                  />
                ) : (
                  <SpecialWishViewer
                    wish={wish}
                    isPreview={false}
                    embedded={true}
                    showThinScrollbar={true}
                    onClose={handleClose}
                    muted={muted}
                  />
                )
              ) : isEnvelopeTemplate(wish.templateId) ? (
                <WishLetterPage wishData={wish} isPreview showThinScrollbar />
              ) : (
                <SpecialWishViewer wish={wish} isPreview embedded showThinScrollbar />
              )}
            </div>
          </div>
        </div>

        {/* Action bar beneath popup */}
        <div className="mt-3 flex items-center gap-2.5">
          {onCustomize && (
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onCustomize(wish);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[13.5px] font-semibold shadow-lg border border-[#E5B85B]/40 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>এটি কাস্টমাইজ করুন</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2.5 rounded-full bg-[#FFFDF9]/95 hover:bg-white text-[#5B111A] font-sans-bn text-[13px] font-medium shadow-md cursor-pointer"
          >
            বন্ধ
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
