import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  Database,
  get,
  getDatabase,
  limitToLast,
  orderByChild,
  push,
  query as rtdbQuery,
  ref as rtdbRef,
  remove as rtdbRemove,
  set as rtdbSet,
} from 'firebase/database';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Firestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { WishData } from '../types/wish';

export interface ReplyMessage {
  id: string;
  sender: string;
  text: string;
  createdAt: string;
  createdAtMs: number;
  synced?: boolean;
  firestoreId?: string;
  rtdbKey?: string;
}

// User-provided Firebase web app configuration (chiti-6130f) with optional VITE_FIREBASE_* env overrides
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCpXZbicsE-1k8Sb2Pan_3ovrgLu0uw7NY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'chiti-6130f.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://chiti-6130f-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'chiti-6130f',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'chiti-6130f.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '445892567846',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:445892567846:web:79dd47ab4cc4c1bbf657e7',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-HTDJCCEHZB',
};

const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedRtdb: Database | null = null;
let cachedAuth: Auth | null = null;
let analyticsInitStarted = false;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(app);
  return cachedAuth;
}

export function initFirebaseAnalytics(): void {
  if (analyticsInitStarted || typeof window === 'undefined') return;
  const app = getFirebaseApp();
  if (!app) return;
  analyticsInitStarted = true;
  window.setTimeout(() => {
    void isAnalyticsSupported()
      .then((supported) => {
        if (supported) {
          getAnalytics(app);
        }
      })
      .catch(() => {
        // Ignore analytics init failures (e.g. ad blockers or restricted browsers)
      });
  }, 2000);
}

function getDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedDb) return cachedDb;
  cachedDb = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  return cachedDb;
}

function getRtdb(): Database | null {
  const app = getFirebaseApp();
  if (!app || !firebaseConfig.databaseURL) return null;
  if (cachedRtdb) return cachedRtdb;
  cachedRtdb = getDatabase(app, firebaseConfig.databaseURL);
  return cachedRtdb;
}

export interface SaveReplyResult {
  id: string;
  firestoreId?: string;
  rtdbKey?: string;
}

export async function saveReplyToFirebase(
  sender: string,
  text: string,
  createdAt: string,
  createdAtMs: number
): Promise<SaveReplyResult | null> {
  const safeSender = sender.trim().slice(0, 28) || 'প্রিয় মানুষ';
  const safeText = text.trim().slice(0, 10000);
  if (!safeText) return null;

  const payload = {
    sender: safeSender,
    text: safeText,
    createdAt: createdAt.slice(0, 64),
    createdAtMs: Math.round(createdAtMs),
    source: 'web' as const,
  };

  const db = getDb();
  const rtdb = getRtdb();

  const tasks: [Promise<string> | null, Promise<string> | null] = [
    rtdb
      ? (async () => {
          const newRef = push(rtdbRef(rtdb, 'replies'));
          await rtdbSet(newRef, payload);
          return newRef.key || '';
        })()
      : null,
    db
      ? (async () => {
          const docRef = await addDoc(collection(db, 'replies'), payload);
          return docRef.id;
        })()
      : null,
  ];

  const [rtdbRes, fsRes] = await Promise.allSettled([
    tasks[0] ?? Promise.reject(new Error('rtdb_disabled')),
    tasks[1] ?? Promise.reject(new Error('fs_disabled')),
  ]);

  const rtdbKey =
    rtdbRes.status === 'fulfilled' && rtdbRes.value ? rtdbRes.value : undefined;
  const firestoreId =
    fsRes.status === 'fulfilled' && fsRes.value ? fsRes.value : undefined;

  if (!rtdbKey && !firestoreId) {
    return null;
  }

  return {
    id: rtdbKey || firestoreId || `${createdAtMs}`,
    rtdbKey,
    firestoreId,
  };
}

export async function fetchRepliesFromFirebase(): Promise<ReplyMessage[]> {
  const db = getDb();
  const rtdb = getRtdb();

  const [rtdbRes, fsRes] = await Promise.allSettled([
    rtdb
      ? get(rtdbQuery(rtdbRef(rtdb, 'replies'), orderByChild('createdAtMs'), limitToLast(100)))
      : Promise.reject(new Error('rtdb_disabled')),
    db
      ? getDocs(query(collection(db, 'replies'), orderBy('createdAtMs', 'desc'), limit(100)))
      : Promise.reject(new Error('fs_disabled')),
  ]);

  const bySignature = new Map<string, ReplyMessage>();

  if (fsRes.status === 'fulfilled') {
    fsRes.value.docs.forEach((snap) => {
      const data = snap.data();
      const sender = typeof data.sender === 'string' ? data.sender : 'প্রিয় মানুষ';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      bySignature.set(sig, {
        id: snap.id,
        sender,
        text,
        createdAt,
        createdAtMs,
        synced: true,
        firestoreId: snap.id,
      });
    });
  }

  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const val = rtdbRes.value.val() as Record<string, Record<string, unknown>>;
    Object.entries(val).forEach(([key, data]) => {
      if (!data || typeof data !== 'object') return;
      const sender = typeof data.sender === 'string' ? data.sender : 'প্রিয় মানুষ';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      const existing = bySignature.get(sig);
      if (existing) {
        existing.rtdbKey = key;
      } else {
        bySignature.set(sig, {
          id: key,
          sender,
          text,
          createdAt,
          createdAtMs,
          synced: true,
          rtdbKey: key,
        });
      }
    });
  }

  return Array.from(bySignature.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export async function deleteReplyFromFirebase(
  reply: Pick<ReplyMessage, 'id' | 'firestoreId' | 'rtdbKey'>
): Promise<boolean> {
  const db = getDb();
  const rtdb = getRtdb();
  const deletes: Promise<unknown>[] = [];

  if (rtdb && reply.rtdbKey) {
    deletes.push(rtdbRemove(rtdbRef(rtdb, `replies/${reply.rtdbKey}`)));
  }
  if (db && reply.firestoreId) {
    deletes.push(deleteDoc(doc(db, 'replies', reply.firestoreId)));
  } else if (db && !reply.rtdbKey && reply.id) {
    deletes.push(deleteDoc(doc(db, 'replies', reply.id)));
  }

  if (deletes.length === 0) return false;
  const results = await Promise.allSettled(deletes);
  return results.some((r) => r.status === 'fulfilled');
}

// Strip undefined properties so Firestore setDoc never rejects optional fields
function sanitizeForFirebase<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export interface SaveWishResult {
  ok: boolean;
  via: 'both' | 'firestore' | 'rtdb' | 'none';
  error?: string;
}

export async function saveWishToFirebase(wish: WishData): Promise<SaveWishResult> {
  if (!isFirebaseConfigured || !wish.slug) {
    return { ok: false, via: 'none', error: 'firebase_not_configured' };
  }

  const safeWish = sanitizeForFirebase<WishData>({
    ...wish,
    mainHeading: (wish.mainHeading || '').slice(0, 240),
    salutation: (wish.salutation || '').slice(0, 120),
    storyParagraphs: (wish.storyParagraphs || []).slice(0, 12),
    galleryPhotos: (wish.galleryPhotos || []).slice(0, 10),
    createdAtMs: Math.round(wish.createdAtMs || Date.now()),
    updatedAtMs: Date.now(),
  });

  const db = getDb();
  const rtdb = getRtdb();

  const [fsRes, rtdbRes] = await Promise.allSettled([
    db ? setDoc(doc(db, 'wishes', safeWish.slug), safeWish) : Promise.reject(new Error('fs_disabled')),
    rtdb ? rtdbSet(rtdbRef(rtdb, `wishes/${safeWish.slug}`), safeWish) : Promise.reject(new Error('rtdb_disabled')),
  ]);

  const fsOk = fsRes.status === 'fulfilled';
  const rtdbOk = rtdbRes.status === 'fulfilled';

  if (fsOk && rtdbOk) return { ok: true, via: 'both' };
  if (fsOk) return { ok: true, via: 'firestore' };
  if (rtdbOk) return { ok: true, via: 'rtdb' };

  const errMsg =
    (fsRes.status === 'rejected' && fsRes.reason instanceof Error && fsRes.reason.message) ||
    (rtdbRes.status === 'rejected' && rtdbRes.reason instanceof Error && rtdbRes.reason.message) ||
    'permission_denied';
  return { ok: false, via: 'none', error: errMsg };
}

const memoryWishCache = new Map<string, WishData>();

export async function fetchWishFromFirebase(slug: string): Promise<WishData | null> {
  if (!isFirebaseConfigured || !slug) return null;
  const cached = memoryWishCache.get(slug);
  if (cached) return cached;

  const db = getDb();
  const rtdb = getRtdb();

  const racers: Promise<WishData>[] = [];
  if (rtdb) {
    racers.push(
      get(rtdbRef(rtdb, `wishes/${slug}`)).then((snap) => {
        if (snap.exists()) {
          const data = snap.val() as WishData;
          if (data?.templateId) return data;
        }
        throw new Error('not_in_rtdb');
      })
    );
  }
  if (db) {
    racers.push(
      getDoc(doc(db, 'wishes', slug)).then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as WishData;
          if (data?.templateId) return data;
        }
        throw new Error('not_in_fs');
      })
    );
  }

  if (racers.length === 0) return null;

  try {
    const winner = await Promise.any(racers);
    memoryWishCache.set(slug, winner);
    return winner;
  } catch {
    return null;
  }
}

export async function saveWishReplyToFirebase(
  slug: string,
  sender: string,
  text: string,
  createdAt: string,
  createdAtMs: number
): Promise<SaveReplyResult | null> {
  if (!slug || slug === 'rahat-tanha-demo') {
    return saveReplyToFirebase(sender, text, createdAt, createdAtMs);
  }
  const safeSender = sender.trim().slice(0, 28) || 'প্রিয় মানুষ';
  const safeText = text.trim().slice(0, 10000);
  if (!safeText) return null;

  const payload = {
    sender: safeSender,
    text: safeText,
    createdAt: createdAt.slice(0, 64),
    createdAtMs: Math.round(createdAtMs),
    source: 'web' as const,
  };

  const db = getDb();
  const rtdb = getRtdb();

  const [rtdbRes, fsRes] = await Promise.allSettled([
    rtdb
      ? (async () => {
          const newRef = push(rtdbRef(rtdb, `wishReplies/${slug}`));
          await rtdbSet(newRef, payload);
          return newRef.key || '';
        })()
      : Promise.reject(new Error('rtdb_disabled')),
    db
      ? (async () => {
          const docRef = await addDoc(collection(db, 'wishes', slug, 'replies'), payload);
          return docRef.id;
        })()
      : Promise.reject(new Error('fs_disabled')),
  ]);

  const rtdbKey =
    rtdbRes.status === 'fulfilled' && rtdbRes.value ? rtdbRes.value : undefined;
  const firestoreId =
    fsRes.status === 'fulfilled' && fsRes.value ? fsRes.value : undefined;

  if (!rtdbKey && !firestoreId) return null;
  return {
    id: rtdbKey || firestoreId || `${createdAtMs}`,
    rtdbKey,
    firestoreId,
  };
}

export async function fetchWishRepliesFromFirebase(slug: string): Promise<ReplyMessage[]> {
  if (!slug || slug === 'rahat-tanha-demo') {
    return fetchRepliesFromFirebase();
  }
  const db = getDb();
  const rtdb = getRtdb();

  const [rtdbRes, fsRes] = await Promise.allSettled([
    rtdb
      ? get(rtdbQuery(rtdbRef(rtdb, `wishReplies/${slug}`), orderByChild('createdAtMs'), limitToLast(100)))
      : Promise.reject(new Error('rtdb_disabled')),
    db
      ? getDocs(query(collection(db, 'wishes', slug, 'replies'), orderBy('createdAtMs', 'desc'), limit(100)))
      : Promise.reject(new Error('fs_disabled')),
  ]);

  const bySignature = new Map<string, ReplyMessage>();

  if (fsRes.status === 'fulfilled') {
    fsRes.value.docs.forEach((snap) => {
      const data = snap.data();
      const sender = typeof data.sender === 'string' ? data.sender : 'প্রিয় মানুষ';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      bySignature.set(sig, {
        id: snap.id,
        sender,
        text,
        createdAt,
        createdAtMs,
        synced: true,
        firestoreId: snap.id,
      });
    });
  }

  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const val = rtdbRes.value.val() as Record<string, Record<string, unknown>>;
    Object.entries(val).forEach(([key, data]) => {
      if (!data || typeof data !== 'object') return;
      const sender = typeof data.sender === 'string' ? data.sender : 'প্রিয় মানুষ';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      const existing = bySignature.get(sig);
      if (existing) {
        existing.rtdbKey = key;
      } else {
        bySignature.set(sig, {
          id: key,
          sender,
          text,
          createdAt,
          createdAtMs,
          synced: true,
          rtdbKey: key,
        });
      }
    });
  }

  return Array.from(bySignature.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

// =========================================================
// Firebase Authentication & Per-User Saved Wishes Helpers
// =========================================================

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAccount(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth কনফিগার করা হয়নি');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithEmailAccount(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth কনফিগার করা হয়নি');
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmailAccount(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth কনফিগার করা হয়নি');
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim().slice(0, 48) });
  }
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function saveUserWishToFirebase(uid: string, wish: WishData): Promise<boolean> {
  if (!isFirebaseConfigured || !uid || !wish.slug) return false;
  const safeWish = sanitizeForFirebase<WishData>({
    ...wish,
    ownerUid: uid,
    updatedAtMs: Date.now(),
  });
  const db = getDb();
  const rtdb = getRtdb();
  const [fsRes, rtdbRes] = await Promise.allSettled([
    db ? setDoc(doc(db, 'users', uid, 'wishes', safeWish.slug), safeWish) : Promise.reject(new Error('fs_disabled')),
    rtdb ? rtdbSet(rtdbRef(rtdb, `userWishes/${uid}/${safeWish.slug}`), safeWish) : Promise.reject(new Error('rtdb_disabled')),
  ]);
  return fsRes.status === 'fulfilled' || rtdbRes.status === 'fulfilled';
}

export async function fetchUserWishesFromFirebase(uid: string): Promise<WishData[]> {
  if (!isFirebaseConfigured || !uid) return [];
  const db = getDb();
  const rtdb = getRtdb();
  const [fsRes, rtdbRes] = await Promise.allSettled([
    db
      ? getDocs(query(collection(db, 'users', uid, 'wishes'), orderBy('updatedAtMs', 'desc'), limit(40)))
      : Promise.reject(new Error('fs_disabled')),
    rtdb ? get(rtdbRef(rtdb, `userWishes/${uid}`)) : Promise.reject(new Error('rtdb_disabled')),
  ]);

  const bySlug = new Map<string, WishData>();
  if (fsRes.status === 'fulfilled') {
    fsRes.value.docs.forEach((snap) => {
      const data = snap.data() as WishData;
      if (data?.slug && data?.templateId) bySlug.set(data.slug, data);
    });
  }
  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const val = rtdbRes.value.val() as Record<string, WishData>;
    Object.values(val).forEach((data) => {
      if (data?.slug && data?.templateId && !bySlug.has(data.slug)) {
        bySlug.set(data.slug, data);
      }
    });
  }
  return Array.from(bySlug.values()).sort(
    (a, b) => (b.updatedAtMs || b.createdAtMs || 0) - (a.updatedAtMs || a.createdAtMs || 0)
  );
}

export async function deleteUserWishFromFirebase(uid: string, slug: string): Promise<boolean> {
  if (!isFirebaseConfigured || !uid || !slug) return false;
  const db = getDb();
  const rtdb = getRtdb();
  const [fsRes, rtdbRes] = await Promise.allSettled([
    db ? deleteDoc(doc(db, 'users', uid, 'wishes', slug)) : Promise.reject(new Error('fs_disabled')),
    rtdb ? rtdbRemove(rtdbRef(rtdb, `userWishes/${uid}/${slug}`)) : Promise.reject(new Error('rtdb_disabled')),
  ]);
  return fsRes.status === 'fulfilled' || rtdbRes.status === 'fulfilled';
}

export async function saveUserProfilePhotoToFirebase(
  uid: string,
  photoURL: string,
  displayName?: string
): Promise<boolean> {
  if (!isFirebaseConfigured || !uid || !photoURL) return false;
  const payload = sanitizeForFirebase({
    uid,
    photoURL,
    displayName: (displayName || '').trim().slice(0, 60),
    updatedAtMs: Date.now(),
  });

  const db = getDb();
  const rtdb = getRtdb();
  const auth = getFirebaseAuth();

  const tasks: Promise<unknown>[] = [];
  if (db) {
    tasks.push(setDoc(doc(db, 'users', uid), payload, { merge: true }));
  }
  if (rtdb) {
    tasks.push(rtdbSet(rtdbRef(rtdb, `userProfiles/${uid}`), payload));
  }
  // Only write https:// URLs to Auth photoURL to avoid Auth length limit errors
  if (auth?.currentUser && auth.currentUser.uid === uid && photoURL.startsWith('https://')) {
    tasks.push(updateProfile(auth.currentUser, { photoURL }).catch(() => undefined));
  }

  if (tasks.length === 0) return false;
  const results = await Promise.allSettled(tasks);
  return results.some((r) => r.status === 'fulfilled');
}

export async function fetchUserProfilePhotoFromFirebase(uid: string): Promise<string> {
  if (!isFirebaseConfigured || !uid) return '';
  const db = getDb();
  const rtdb = getRtdb();

  const [fsRes, rtdbRes] = await Promise.allSettled([
    db ? getDoc(doc(db, 'users', uid)) : Promise.reject(new Error('fs_disabled')),
    rtdb ? get(rtdbRef(rtdb, `userProfiles/${uid}`)) : Promise.reject(new Error('rtdb_disabled')),
  ]);

  if (fsRes.status === 'fulfilled' && fsRes.value.exists()) {
    const data = fsRes.value.data();
    if (typeof data?.photoURL === 'string' && data.photoURL.trim()) {
      return data.photoURL.trim();
    }
  }
  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const data = rtdbRes.value.val() as { photoURL?: unknown };
    if (typeof data?.photoURL === 'string' && data.photoURL.trim()) {
      return data.photoURL.trim();
    }
  }
  return '';
}

// =========================================================
// Help Center Support Requests (Gmail + Details -> Admin)
// =========================================================

export interface HelpRequestItem {
  id: string;
  email: string;
  name: string;
  message: string;
  createdAt: string;
  createdAtMs: number;
  firestoreId?: string;
  rtdbKey?: string;
}

export async function saveHelpRequestToFirebase(
  email: string,
  name: string,
  message: string
): Promise<{ ok: boolean; item: HelpRequestItem }> {
  const createdAtMs = Date.now();
  const createdAt = new Date(createdAtMs).toLocaleString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const payload = {
    email: email.trim().slice(0, 120),
    name: (name.trim() || 'ব্যবহারকারী').slice(0, 60),
    message: message.trim().slice(0, 4000),
    createdAt,
    createdAtMs,
    source: 'web' as const,
  };

  const db = getDb();
  const rtdb = getRtdb();

  const [fsRes, rtdbRes] = await Promise.allSettled([
    db
      ? (async () => {
          const ref = await addDoc(collection(db, 'helpRequests'), payload);
          return ref.id;
        })()
      : Promise.reject(new Error('fs_disabled')),
    rtdb
      ? (async () => {
          const newRef = push(rtdbRef(rtdb, 'helpRequests'));
          await rtdbSet(newRef, payload);
          return newRef.key || '';
        })()
      : Promise.reject(new Error('rtdb_disabled')),
  ]);

  const firestoreId = fsRes.status === 'fulfilled' ? fsRes.value : undefined;
  const rtdbKey = rtdbRes.status === 'fulfilled' && rtdbRes.value ? rtdbRes.value : undefined;

  return {
    ok: Boolean(firestoreId || rtdbKey),
    item: {
      id: firestoreId || rtdbKey || String(createdAtMs),
      email: payload.email,
      name: payload.name,
      message: payload.message,
      createdAt,
      createdAtMs,
      firestoreId,
      rtdbKey,
    },
  };
}

export async function fetchHelpRequestsFromFirebase(): Promise<HelpRequestItem[]> {
  const db = getDb();
  const rtdb = getRtdb();

  const [fsRes, rtdbRes] = await Promise.allSettled([
    db
      ? getDocs(query(collection(db, 'helpRequests'), orderBy('createdAtMs', 'desc'), limit(100)))
      : Promise.reject(new Error('fs_disabled')),
    rtdb
      ? get(rtdbQuery(rtdbRef(rtdb, 'helpRequests'), orderByChild('createdAtMs'), limitToLast(100)))
      : Promise.reject(new Error('rtdb_disabled')),
  ]);

  const bySig = new Map<string, HelpRequestItem>();
  if (fsRes.status === 'fulfilled') {
    fsRes.value.docs.forEach((snap) => {
      const d = snap.data();
      const email = typeof d.email === 'string' ? d.email : '';
      const name = typeof d.name === 'string' ? d.name : 'ব্যবহারকারী';
      const message = typeof d.message === 'string' ? d.message : '';
      const createdAt = typeof d.createdAt === 'string' ? d.createdAt : '';
      const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
      const sig = `${createdAtMs}|${email}|${message}`;
      bySig.set(sig, {
        id: snap.id,
        email,
        name,
        message,
        createdAt,
        createdAtMs,
        firestoreId: snap.id,
      });
    });
  }
  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const val = rtdbRes.value.val() as Record<string, Record<string, unknown>>;
    Object.entries(val).forEach(([key, d]) => {
      if (!d || typeof d !== 'object') return;
      const email = typeof d.email === 'string' ? d.email : '';
      const name = typeof d.name === 'string' ? d.name : 'ব্যবহারকারী';
      const message = typeof d.message === 'string' ? d.message : '';
      const createdAt = typeof d.createdAt === 'string' ? d.createdAt : '';
      const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;
      const sig = `${createdAtMs}|${email}|${message}`;
      const existing = bySig.get(sig);
      if (existing) {
        existing.rtdbKey = key;
      } else {
        bySig.set(sig, {
          id: key,
          email,
          name,
          message,
          createdAt,
          createdAtMs,
          rtdbKey: key,
        });
      }
    });
  }

  return Array.from(bySig.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export async function deleteHelpRequestFromFirebase(
  item: Pick<HelpRequestItem, 'id' | 'firestoreId' | 'rtdbKey'>
): Promise<boolean> {
  const db = getDb();
  const rtdb = getRtdb();
  const deletes: Promise<unknown>[] = [];
  if (rtdb && item.rtdbKey) {
    deletes.push(rtdbRemove(rtdbRef(rtdb, `helpRequests/${item.rtdbKey}`)));
  }
  if (db && item.firestoreId) {
    deletes.push(deleteDoc(doc(db, 'helpRequests', item.firestoreId)));
  } else if (db && !item.rtdbKey && item.id) {
    deletes.push(deleteDoc(doc(db, 'helpRequests', item.id)));
  }
  if (deletes.length === 0) return false;
  const results = await Promise.allSettled(deletes);
  return results.some((r) => r.status === 'fulfilled');
}


