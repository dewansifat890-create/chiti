import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Camera,
  CloudCheck,
  FolderHeart,
  LogOut,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import {
  fetchUserProfilePhotoFromFirebase,
  saveUserProfilePhotoToFirebase,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  signOutAccount,
  signUpWithEmailAccount,
} from '../lib/firebase';
import { compressAndUploadImage } from '../utils/imgbb';

interface ProfileAccountPageProps {
  user: User | null;
  savedCount: number;
  onGoSavedPages: () => void;
  onStartCreate: () => void;
}

export const ProfileAccountPage: React.FC<ProfileAccountPageProps> = ({
  user,
  savedCount,
  onGoSavedPages,
  onStartCreate,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string>('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setProfilePhoto('');
      return;
    }
    const localKey = `khaam_profile_photo_${user.uid}`;
    let localFallback = '';
    try {
      localFallback = window.localStorage.getItem(localKey) || '';
    } catch {
      localFallback = '';
    }
    setProfilePhoto(localFallback || user.photoURL || '');

    void fetchUserProfilePhotoFromFirebase(user.uid).then((savedUrl) => {
      if (cancelled || !savedUrl) return;
      setProfilePhoto(savedUrl);
      try {
        window.localStorage.setItem(localKey, savedUrl);
      } catch {
        // ignore storage quota errors
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setPhotoMessage('');
    setError('');
    setPhotoUploading(true);
    try {
      const result = await compressAndUploadImage(file, 480, 90);
      setProfilePhoto(result.url);
      try {
        window.localStorage.setItem(`khaam_profile_photo_${user.uid}`, result.url);
      } catch {
        // ignore local quota error
      }
      const saved = await saveUserProfilePhotoToFirebase(
        user.uid,
        result.url,
        user.displayName || ''
      );
      setPhotoMessage(
        saved
          ? `প্রোফাইল ছবি সেভ হয়েছে (${result.sizeKb} KB)`
          : `ছবি যুক্ত হয়েছে (${result.sizeKb} KB)`
      );
      window.setTimeout(() => setPhotoMessage(''), 3500);
    } catch {
      setError('প্রোফাইল ছবি আপলোড করা যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।');
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
    }
    if (msg.includes('email-already-in-use')) {
      return 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট তৈরি করা আছে।';
    }
    if (msg.includes('weak-password')) {
      return 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।';
    }
    if (msg.includes('popup-closed-by-user')) {
      return 'লগইন উইন্ডো বন্ধ হয়ে গেছে, আবার চেষ্টা করুন।';
    }
    if (msg.includes('operation-not-allowed')) {
      return 'Firebase Console থেকে এই লগইন পদ্ধতিটি (Google / Email) চালু করুন।';
    }
    if (msg.includes('unauthorized-domain')) {
      return 'এই ডোমেইনটি Firebase Authentication > Authorized domains-এ যোগ করুন।';
    }
    return 'লগইন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('ইমেইল এবং পাসওয়ার্ড দিন।');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmailAccount(name, email, password);
      } else {
        await signInWithEmailAccount(email, password);
      }
      setPassword('');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutAccount();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-[560px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {user ? (
        <div className="rounded-[26px] bg-[#FFFDF9] border border-[#8C5B42]/18 p-6 sm:p-8 shadow-[0_18px_40px_-24px_rgba(92,24,28,0.28)]">
          <div className="flex items-center gap-4 pb-6 border-b border-[#8C5B42]/14 mb-6">
            <div className="relative shrink-0">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleProfilePhotoUpload}
                className="hidden"
              />
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={user.displayName || 'প্রোফাইল'}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#C88D2C]/55 bg-[#F5E9DA]"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#F5E9DA] text-[#6A1019] flex items-center justify-center border border-[#8C5B42]/20">
                  <UserRound className="w-7 h-7" />
                </div>
              )}
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={photoUploading}
                aria-label="প্রোফাইল ছবি পরিবর্তন করুন"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] border-2 border-[#FFFDF9] shadow-md flex items-center justify-center cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display-bn text-[26px] text-[#5B111A] leading-tight truncate">
                {user.displayName || 'স্বাগতম'}
              </h1>
              <p className="font-sans-bn text-[13.5px] text-[#6E4438] truncate">
                {user.email}
              </p>
              <p className="inline-flex items-center gap-1.5 font-sans-bn text-[12px] text-[#2D6A4F] font-medium mt-1">
                <CloudCheck className="w-3.5 h-3.5" />
                <span>
                  {photoUploading
                    ? 'প্রোফাইল ছবি আপলোড হচ্ছে…'
                    : photoMessage || 'অ্যাকাউন্টে ডেটা সংরক্ষিত হচ্ছে'}
                </span>
              </p>
            </div>
          </div>

          {error && (
            <p className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FBEAE8] text-[#9E1422] font-sans-bn text-[13px]">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="rounded-[18px] bg-[#FCF6EE] border border-[#8C5B42]/14 p-4">
              <p className="font-sans-bn text-[12px] text-[#7D4B3B]">মোট তৈরি পেজ</p>
              <p className="font-display-bn text-[30px] text-[#6A1019] leading-tight mt-0.5">
                {savedCount.toLocaleString('bn-BD')}
              </p>
            </div>
            <div className="rounded-[18px] bg-[#FCF6EE] border border-[#8C5B42]/14 p-4 flex flex-col justify-center">
              <p className="font-sans-bn text-[12px] text-[#7D4B3B] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
                <span>ক্লাউড সিঙ্ক</span>
              </p>
              <p className="font-serif-bn font-bold text-[15px] text-[#5B111A] mt-1">
                চালু আছে
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onGoSavedPages}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[14px] font-semibold cursor-pointer"
            >
              <FolderHeart className="w-4 h-4" />
              <span>আমার পেজ দেখুন</span>
            </button>
            <button
              type="button"
              onClick={onStartCreate}
              className="flex-1 py-3 px-4 rounded-full bg-[#F5E9DA] hover:bg-[#EBDBC6] text-[#5B111A] font-sans-bn text-[14px] font-semibold cursor-pointer"
            >
              নতুন পেজ বানান
            </button>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy}
            className="w-full mt-4 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full text-[#8C4B42] hover:bg-[#FBEAE8] font-sans-bn text-[13.5px] font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>লগআউট করুন</span>
          </button>
        </div>
      ) : (
        <div className="rounded-[26px] bg-[#FFFDF9] border border-[#8C5B42]/18 p-6 sm:p-8 shadow-[0_18px_40px_-24px_rgba(92,24,28,0.28)]">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full bg-[#F5E9DA] text-[#6A1019] flex items-center justify-center mx-auto mb-3 border border-[#8C5B42]/16">
              <UserRound className="w-6 h-6" />
            </div>
            <h1 className="font-display-bn text-[28px] text-[#5B111A] leading-tight mb-1">
              {mode === 'login' ? 'অ্যাকাউন্টে লগইন করুন' : 'নতুন অ্যাকাউন্ট খুলুন'}
            </h1>
            <p className="font-sans-bn text-[13.5px] text-[#6E4438]">
              লগইন করলে আপনার বানানো সব উইশিং পেজ নিরাপদে সংরক্ষিত থাকবে।
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2E6D6] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg font-sans-bn text-[13px] font-semibold transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#5B111A] shadow-sm' : 'text-[#6E4438]'
              }`}
            >
              লগইন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 rounded-lg font-sans-bn text-[13px] font-semibold transition-colors cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#5B111A] shadow-sm' : 'text-[#6E4438]'
              }`}
            >
              সাইন আপ
            </button>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="w-full py-3 px-4 rounded-full bg-white hover:bg-[#FCF7F1] border border-[#8C5B42]/24 text-[#3E1B16] font-sans-bn text-[14px] font-semibold flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-60 cursor-pointer"
          >
            <svg
              aria-hidden="true"
              className="w-[18px] h-[18px] shrink-0"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Google দিয়ে চালিয়ে যান</span>
          </button>

          <div className="flex items-center gap-3 my-5">
            <span className="flex-1 h-px bg-[#8C5B42]/18" />
            <span className="font-sans-bn text-[12px] text-[#8C5B42]">অথবা ইমেইল দিয়ে</span>
            <span className="flex-1 h-px bg-[#8C5B42]/18" />
          </div>

          {error && (
            <p className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FBEAE8] text-[#9E1422] font-sans-bn text-[13px]">
              {error}
            </p>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1">
                  আপনার নাম
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="যেমন: রাহাত"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
                />
              </div>
            )}

            <div>
              <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1">
                ইমেইল ঠিকানা
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
              />
            </div>

            <div>
              <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1">
                পাসওয়ার্ড
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষর"
                required
                minLength={6}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 py-3 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[14.5px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy
                ? 'অপেক্ষা করুন…'
                : mode === 'login'
                  ? 'লগইন করুন'
                  : 'অ্যাকাউন্ট তৈরি করুন'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
};
