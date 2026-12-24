import { getAuthHeaders, resolveApiUrl } from './apiClient';

export interface R2UploadResult {
  ok: boolean;
  url?: string;
  key?: string;
  storage?: 'r2' | 'local-preview';
  provider?: string;
  error?: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image File/Blob to Cloudflare R2 via POST /api/uploads/r2
 * and returns the public R2 URL (or local preview URL if R2 secrets are not set).
 */
export async function uploadImageToR2(
  file: File | Blob,
  folder: string = 'items'
): Promise<R2UploadResult> {
  try {
    const mimeType = (file.type || 'image/jpeg').toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return {
        ok: false,
        error: 'Only JPEG, PNG, WEBP, or GIF images are supported.',
      };
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return {
        ok: false,
        error: 'Image exceeds the 8MB upload limit. Please choose a smaller image.',
      };
    }

    const dataUrl = await fileToDataUrl(file);
    const filename = file instanceof File ? file.name : `upload-${Date.now()}.jpg`;
    return uploadDataUrlToR2(dataUrl, folder, filename);
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Could not upload image to Cloudflare R2.',
    };
  }
}

/**
 * Uploads a base64 image data URL directly to Cloudflare R2 via POST /api/uploads/r2.
 */
export async function uploadDataUrlToR2(
  dataUrl: string,
  folder: string = 'items',
  filename?: string
): Promise<R2UploadResult> {
  try {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      return { ok: false, error: 'Invalid image payload.' };
    }

    const authHeaders = await getAuthHeaders();
    const res = await fetch(resolveApiUrl('/api/uploads/r2'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        dataUrl,
        folder,
        filename: filename || `blaka-${Date.now()}.jpg`,
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok || !json?.url) {
      return {
        ok: false,
        error: json?.error || `R2 upload failed (${res.status})`,
      };
    }

    return {
      ok: true,
      url: String(json.url),
      key: json.key ? String(json.key) : undefined,
      storage: json.storage === 'r2' ? 'r2' : 'local-preview',
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Network error uploading image to Cloudflare R2.',
    };
  }
}
