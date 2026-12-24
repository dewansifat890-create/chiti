// Fast client-side KB compressor + ImgBB upload helper.
// Uses VITE_IMGBB_API_KEY when provided in environment variables.
// When ImgBB is not yet configured, falls back seamlessly to a lightweight KB-compressed data URL.

export interface CompressedUploadResult {
  url: string;
  sizeKb: number;
  hostedOnImgbb: boolean;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function estimateDataUrlKb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.max(1, Math.round((base64Len * 3) / 4 / 1024));
}

async function decodeImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width || 1,
        height: bitmap.height || 1,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement for formats/browsers where createImageBitmap fails
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ছবি পড়া যায়নি'));
    };
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || 1,
        height: img.naturalHeight || 1,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.src = objectUrl;
  });
}

export async function fastCompressToKb(
  file: File,
  maxDimension = 960,
  targetMaxKb = 175
): Promise<{ dataUrl: string; sizeKb: number }> {
  const decoded = await decodeImageSource(file);
  try {
    const longest = Math.max(decoded.width, decoded.height);
    const scale = Math.min(1, maxDimension / longest);
    let width = Math.max(1, Math.round(decoded.width * scale));
    let height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('ক্যানভাস তৈরি করা যায়নি');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(decoded.source, 0, 0, width, height);

    // Choose an aggressive initial quality for multi-megabyte photos for instant KB sizing
    const rawMb = file.size / (1024 * 1024);
    let quality = rawMb > 4 ? 0.66 : rawMb > 1.5 ? 0.74 : 0.8;
    let out = canvas.toDataURL('image/jpeg', quality);
    let kb = estimateDataUrlKb(out);

    while (kb > targetMaxKb && quality > 0.38) {
      quality -= 0.14;
      out = canvas.toDataURL('image/jpeg', Math.max(0.35, quality));
      kb = estimateDataUrlKb(out);
    }

    if (kb > targetMaxKb && Math.max(width, height) > 640) {
      const factor = Math.min(0.76, Math.sqrt(targetMaxKb / kb));
      width = Math.max(1, Math.round(width * factor));
      height = Math.max(1, Math.round(height * factor));
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(decoded.source, 0, 0, width, height);
      out = canvas.toDataURL('image/jpeg', 0.68);
      kb = estimateDataUrlKb(out);
    }

    return { dataUrl: out, sizeKb: kb };
  } finally {
    decoded.cleanup();
  }
}

export async function compressAndUploadImage(
  file: File,
  maxDimension = 960,
  targetMaxKb = 175
): Promise<CompressedUploadResult> {
  const { dataUrl, sizeKb } = await fastCompressToKb(file, maxDimension, targetMaxKb);
  const apiKey = (import.meta.env.VITE_IMGBB_API_KEY || '').trim();

  if (!apiKey) {
    return {
      url: dataUrl,
      sizeKb,
      hostedOnImgbb: false,
    };
  }

  try {
    const formData = new FormData();
    formData.append('image', dataUrlToBlob(dataUrl), `${Date.now()}.jpg`);

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error('imgbb_failed');
    }

    const json = (await response.json()) as {
      success?: boolean;
      data?: { url?: string; display_url?: string };
    };

    const uploadedUrl = json?.data?.display_url || json?.data?.url;
    if (!json?.success || !uploadedUrl) {
      throw new Error('imgbb_invalid_response');
    }

    return {
      url: uploadedUrl,
      sizeKb,
      hostedOnImgbb: true,
    };
  } catch {
    // Keep fast compressed preview usable even if ImgBB is temporarily unreachable
    return {
      url: dataUrl,
      sizeKb,
      hostedOnImgbb: false,
    };
  }
}

export const isImgbbConfigured = Boolean(
  (import.meta.env.VITE_IMGBB_API_KEY || '').trim()
);
