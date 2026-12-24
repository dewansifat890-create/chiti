import { WishData } from '../types/wish';

const SAVED_WISHES_KEY = 'khaam_saved_wishes_v1';

export function generateWishSlug(prefix = 'w'): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let rand = '';
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(7);
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      rand += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 7; i += 1) {
      rand += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `${prefix}-${rand}`;
}

export function buildShareUrl(slug: string, fallbackHash?: string): string {
  if (typeof window === 'undefined') return `/?w=${encodeURIComponent(slug)}`;
  const base = `${window.location.origin}${window.location.pathname}`;
  if (fallbackHash) {
    return `${base}?w=${encodeURIComponent(slug)}#w=${fallbackHash}`;
  }
  return `${base}?w=${encodeURIComponent(slug)}`;
}

// URL-safe base64 encoding for lightweight self-contained fallback links (strips large data URLs)
export function encodeWishToHash(wish: WishData): string | null {
  try {
    const compact: WishData = {
      ...wish,
      heroImage:
        wish.heroImage && wish.heroImage.startsWith('data:')
          ? undefined
          : wish.heroImage,
      galleryPhotos: wish.galleryPhotos
        .filter((p) => !p.src.startsWith('data:'))
        .slice(0, 6),
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    // Keep hash sane for Chrome/WhatsApp sharing
    if (base64.length > 9000) return null;
    return base64;
  } catch {
    return null;
  }
}

export function decodeWishFromHash(hashValue: string): WishData | null {
  try {
    const normalized = hashValue.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<WishData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.templateId) {
      return null;
    }
    return parsed as WishData;
  } catch {
    return null;
  }
}

export function loadSavedWishes(): WishData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_WISHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WishData =>
        Boolean(item && typeof item === 'object' && typeof item.slug === 'string' && item.templateId)
    );
  } catch {
    return [];
  }
}

export function upsertSavedWish(wish: WishData): WishData[] {
  const existing = loadSavedWishes();
  const next = [
    wish,
    ...existing.filter((item) => item.slug !== wish.slug),
  ].slice(0, 20);
  try {
    window.localStorage.setItem(SAVED_WISHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues when large images are present
    try {
      const lighter = next.map((item) =>
        item.slug === wish.slug
          ? {
              ...item,
              heroImage: item.heroImage?.startsWith('data:') ? undefined : item.heroImage,
              galleryPhotos: item.galleryPhotos.filter((p) => !p.src.startsWith('data:')),
            }
          : item
      );
      window.localStorage.setItem(SAVED_WISHES_KEY, JSON.stringify(lighter));
    } catch {
      // swallow gracefully
    }
  }
  return next;
}

export function deleteSavedWish(slug: string): WishData[] {
  const next = loadSavedWishes().filter((item) => item.slug !== slug);
  try {
    window.localStorage.setItem(SAVED_WISHES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// Client-side image compression so user-uploaded photos fit comfortably in Firestore/RTDB
export function compressImageFile(
  file: File,
  maxDimension = 760,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবি পড়া যায়নি'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('ছবি লোড করা যায়নি'));
      img.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width || 1, img.height || 1)
        );
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const out = canvas.toDataURL('image/jpeg', quality);
        resolve(out);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
