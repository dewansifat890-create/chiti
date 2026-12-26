import { useCallback, useEffect, useRef, useState } from 'react';
import { ENVELOPE_ASSETS, Stage, WishEnvelope } from './components/WishEnvelope';
import { SpecialWishViewer } from './components/SpecialWishViewer';
import { TemplateGalleryHome } from './components/TemplateGalleryHome';
import { WishCustomizerStudio } from './components/WishCustomizerStudio';
import { User } from 'firebase/auth';
import {
  DEFAULT_DEMO_ANNIVERSARY_ENVELOPE_WISH,
  DEFAULT_SIFAT_ADIBA_WISH,
  createEditableWishForTemplate,
} from './data/templates';
import {
  deleteUserWishFromFirebase,
  fetchUserWishesFromFirebase,
  fetchWishFromFirebase,
  saveUserWishToFirebase,
  subscribeToAuth,
} from './lib/firebase';
import { TemplateId, WishData, isEnvelopeTemplate } from './types/wish';
import {
  decodeWishFromHash,
  deleteSavedWish,
  loadSavedWishes,
  upsertSavedWish,
} from './utils/wishLinks';
import {
  playPaperOpen,
  playRevealChime,
  playRibbonSlide,
  playWaxPop,
} from './utils/sound';

const BG_MUSIC_SRC =
  '/assets/aistudio/Koto_Kichu_Baki__Lyrics__by_Miftah_Jaman_l_______________3c532126.mp3';

type AppView = 'home' | 'studio' | 'viewer' | 'loading_link' | 'link_not_found';

function getInitialRouteState(): {
  view: AppView;
  wish: WishData;
  isShared: boolean;
  needsRemoteSlug: string;
  hashRaw: string;
} {
  if (typeof window === 'undefined') {
    return {
      view: 'home',
      wish: DEFAULT_SIFAT_ADIBA_WISH,
      isShared: false,
      needsRemoteSlug: '',
      hashRaw: '',
    };
  }
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('w')?.trim() || '';
  const hashRaw = window.location.hash.startsWith('#w=')
    ? window.location.hash.slice(3)
    : '';

  if (!slug && !hashRaw) {
    return {
      view: 'home',
      wish: DEFAULT_SIFAT_ADIBA_WISH,
      isShared: false,
      needsRemoteSlug: '',
      hashRaw: '',
    };
  }

  if (slug === DEFAULT_SIFAT_ADIBA_WISH.slug) {
    return {
      view: 'viewer',
      wish: DEFAULT_SIFAT_ADIBA_WISH,
      isShared: true,
      needsRemoteSlug: '',
      hashRaw,
    };
  }

  if (slug === DEFAULT_DEMO_ANNIVERSARY_ENVELOPE_WISH.slug) {
    return {
      view: 'viewer',
      wish: DEFAULT_DEMO_ANNIVERSARY_ENVELOPE_WISH,
      isShared: true,
      needsRemoteSlug: '',
      hashRaw,
    };
  }

  if (slug) {
    const localInstant = loadSavedWishes().find((w) => w.slug === slug);
    if (localInstant) {
      return {
        view: 'viewer',
        wish: localInstant,
        isShared: true,
        needsRemoteSlug: '',
        hashRaw,
      };
    }
  }

  if (hashRaw) {
    const decoded = decodeWishFromHash(hashRaw);
    if (decoded) {
      return {
        view: 'viewer',
        wish: decoded,
        isShared: true,
        needsRemoteSlug: '',
        hashRaw,
      };
    }
  }

  return {
    view: 'loading_link',
    wish: DEFAULT_SIFAT_ADIBA_WISH,
    isShared: true,
    needsRemoteSlug: slug,
    hashRaw,
  };
}

export default function App() {
  const [initialRoute] = useState(getInitialRouteState);
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [activeWish, setActiveWish] = useState<WishData>(initialRoute.wish);
  const [studioWish, setStudioWish] = useState<WishData>(() =>
    createEditableWishForTemplate('envelope_love')
  );
  const [savedWishes, setSavedWishes] = useState<WishData[]>(() => loadSavedWishes());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSharedRecipient, setIsSharedRecipient] = useState(initialRoute.isShared);

  // Envelope animation & audio state (shared by both 3D envelope templates)
  const [stage, setStage] = useState<Stage>('idle');
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [imagesReady, setImagesReady] = useState(true);
  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const clearSequenceTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const stopBackgroundMusic = useCallback(() => {
    clearFadeTimer();
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
  }, [clearFadeTimer]);

  // Preload essential envelope layers quietly in background (never blocks initial paint)
  useEffect(() => {
    const essential = [
      ENVELOPE_ASSETS.coverNoHearts,
      ENVELOPE_ASSETS.cleanCover,
      ENVELOPE_ASSETS.envelopeFlap,
      ENVELOPE_ASSETS.ribbonLeft,
      ENVELOPE_ASSETS.ribbonRight,
      ENVELOPE_ASSETS.waxSeal,
    ];
    essential.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });

    setImagesReady(true);
    return () => {
      clearSequenceTimers();
      clearFadeTimer();
    };
  }, [clearSequenceTimers, clearFadeTimer]);

  // Fetch remote shared wish ONLY when not already resolved synchronously on Frame 0
  useEffect(() => {
    const { needsRemoteSlug, hashRaw } = initialRoute;
    if (!needsRemoteSlug) return;

    let cancelled = false;
    void (async () => {
      const remote = await fetchWishFromFirebase(needsRemoteSlug);
      if (!cancelled && remote) {
        upsertSavedWish(remote);
        setActiveWish(remote);
        setStage('idle');
        setView('viewer');
        return;
      }

      if (hashRaw) {
        const decoded = decodeWishFromHash(hashRaw);
        if (!cancelled && decoded) {
          setActiveWish(decoded);
          setStage('idle');
          setView('viewer');
          return;
        }
      }

      if (!cancelled) {
        setView('link_not_found');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialRoute]);

  // Listen to Firebase Auth state and sync account-saved wishes
  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setCurrentUser(user);
      if (!user) {
        setSavedWishes(loadSavedWishes());
        return;
      }
      void fetchUserWishesFromFirebase(user.uid).then((cloudWishes) => {
        if (cloudWishes.length === 0) return;
        const local = loadSavedWishes();
        const bySlug = new Map<string, WishData>();
        [...cloudWishes, ...local].forEach((item) => {
          if (item?.slug && !bySlug.has(item.slug)) bySlug.set(item.slug, item);
        });
        setSavedWishes(
          Array.from(bySlug.values()).sort(
            (a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0)
          )
        );
      });
    });
    return () => unsubscribe();
  }, []);

  const startBackgroundMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearFadeTimer();
    audio.loop = true;
    audio.currentTime = 0;
    audio.volume = 0.08;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          let vol = 0.08;
          fadeTimerRef.current = window.setInterval(() => {
            vol = Math.min(0.78, vol + 0.07);
            audio.volume = vol;
            if (vol >= 0.78) clearFadeTimer();
          }, 120);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      audio.volume = 0.78;
      setIsPlaying(true);
    }
  }, [clearFadeTimer]);

  const handleOpenEnvelope = useCallback(() => {
    if (stage !== 'idle') return;
    clearSequenceTimers();
    startBackgroundMusic();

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
  }, [stage, muted, clearSequenceTimers, startBackgroundMusic]);

  const handleReplayEnvelope = useCallback(() => {
    clearSequenceTimers();
    stopBackgroundMusic();
    setStage('idle');
  }, [clearSequenceTimers, stopBackgroundMusic]);

  const handleTogglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearFadeTimer();
    if (audio.paused) {
      audio.volume = 0.78;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => setIsPlaying(false));
      }
    } else {
      audio.pause();
    }
  }, [clearFadeTimer]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleGoHome = useCallback(() => {
    clearSequenceTimers();
    stopBackgroundMusic();
    setStage('idle');
    setIsSharedRecipient(false);
    if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setView('home');
  }, [clearSequenceTimers, stopBackgroundMusic]);

  const handleOpenWishInViewer = useCallback(
    (wish: WishData) => {
      clearSequenceTimers();
      stopBackgroundMusic();
      setActiveWish(wish);
      setStage('idle');
      setView('viewer');
    },
    [clearSequenceTimers, stopBackgroundMusic]
  );

  const handleCreateNew = useCallback((templateId: TemplateId) => {
    setStudioWish(createEditableWishForTemplate(templateId));
    setView('studio');
  }, []);

  const handleSaveWish = useCallback(
    (wish: WishData) => {
      setSavedWishes(upsertSavedWish(wish));
      if (currentUser?.uid) {
        void saveUserWishToFirebase(currentUser.uid, wish);
      }
    },
    [currentUser]
  );

  const handleDeleteWish = useCallback(
    (slug: string) => {
      setSavedWishes(deleteSavedWish(slug));
      if (currentUser?.uid) {
        void deleteUserWishFromFirebase(currentUser.uid, slug);
      }
    },
    [currentUser]
  );

  const handleEditSavedWish = useCallback((wish: WishData) => {
    setStudioWish(wish);
    setView('studio');
  }, []);

  if (view === 'loading_link') {
    return (
      <main
        aria-busy="true"
        className="ambient-canvas min-h-[100dvh] w-full flex items-center justify-center"
      />
    );
  }

  if (view === 'link_not_found') {
    return (
      <main className="ambient-canvas min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display-bn text-[30px] text-[#6A1019] mb-2">
          উইশিং পেজটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="font-sans-bn text-[14.5px] text-[#5F3A31] max-w-[360px] mb-6 leading-relaxed">
          লিংকটি অসম্পূর্ণ হতে পারে অথবা এখনো ক্লাউডে সংরক্ষণ করা হয়নি। আপনি চাইলে নিজেই নতুন উইশিং পেজ তৈরি করতে পারেন।
        </p>
        <button
          type="button"
          onClick={handleGoHome}
          className="px-6 py-3 rounded-full bg-[#6A1019] text-[#FFF8F0] font-sans-bn text-[14px] font-semibold cursor-pointer"
        >
          হোম পেজে যান
        </button>
      </main>
    );
  }

  if (view === 'studio') {
    return (
      <WishCustomizerStudio
        initialWish={studioWish}
        onBack={handleGoHome}
        onSaved={handleSaveWish}
        onOpenFullPreview={handleOpenWishInViewer}
      />
    );
  }

  if (view === 'viewer') {
    if (isEnvelopeTemplate(activeWish.templateId)) {
      return (
        <main className="ambient-canvas relative min-h-[100dvh] w-full flex items-center justify-center overflow-hidden">
          <audio
            ref={audioRef}
            src={BG_MUSIC_SRC}
            loop
            preload="none"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              const audio = audioRef.current;
              if (!audio) return;
              audio.currentTime = 0;
              audio.play().catch(() => setIsPlaying(false));
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none fixed -top-28 -left-24 w-[420px] h-[420px] rounded-full opacity-55 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(242,193,182,0.75) 0%, transparent 70%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed -bottom-32 -right-24 w-[480px] h-[480px] rounded-full opacity-50 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(226,178,108,0.68) 0%, transparent 70%)',
            }}
          />

          {!isSharedRecipient && stage === 'idle' && (
            <button
              type="button"
              onClick={handleGoHome}
              className="fixed top-4 left-4 z-50 px-4 py-2 rounded-full bg-white/85 backdrop-blur-md border border-[#8C5B42]/20 text-[#5B111A] font-sans-bn text-[13px] font-semibold shadow-sm hover:bg-white cursor-pointer"
            >
              ← গ্যালারি
            </button>
          )}

          <div className="relative z-10 w-full flex items-center justify-center min-h-[100dvh] sm:py-4">
            <section
              aria-label={activeWish.mainHeading}
              className="relative flex items-center justify-center w-full max-w-[430px] h-[100dvh] sm:h-[94dvh] sm:max-h-[860px] mx-auto overflow-hidden sm:rounded-[34px] sm:shadow-[0_28px_72px_-24px_rgba(78,18,24,0.38),0_0_0_1px_rgba(255,255,255,0.75)] bg-[#FCF2E4]"
              style={{ containerType: 'size' }}
            >
              <WishEnvelope
                stage={stage}
                onOpen={handleOpenEnvelope}
                onClose={handleReplayEnvelope}
                muted={muted}
                onToggleMute={handleToggleMute}
                isPlaying={isPlaying}
                onTogglePlayPause={handleTogglePlayPause}
                imagesReady={imagesReady}
                wishData={activeWish}
              />
            </section>
          </div>
        </main>
      );
    }

    return (
      <SpecialWishViewer
        wish={activeWish}
        onClose={handleGoHome}
        muted={muted}
      />
    );
  }

  return (
    <TemplateGalleryHome
      user={currentUser}
      savedWishes={savedWishes}
      onCreateNew={handleCreateNew}
      onOpenSavedWish={handleOpenWishInViewer}
      onEditSavedWish={handleEditSavedWish}
      onDeleteSavedWish={handleDeleteWish}
    />
  );
}
