import { paint } from './paint';
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from '../constants/config';

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No image file was provided.' };
  }

  const lowerName = (file.name || '').toLowerCase();
  const hasValidMime = ACCEPTED_MIME_TYPES.includes(file.type);
  const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: 'Unsupported format. Please choose a PNG, JPG, JPEG, or WebP image.',
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'This file appears to be empty.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 25 MB limit. Please choose a smaller screenshot or image.',
    };
  }

  return { valid: true, error: null };
}

export function revokeUrlSafely(url) {
  if (typeof url === 'string' && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore already-revoked object URLs.
    }
  }
}

export async function loadImageAsset(file) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = new Image();
    img.decoding = 'async';

    await new Promise((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode this image file.'));
      img.src = objectUrl;
    });

    if (typeof img.decode === 'function') {
      try {
        await img.decode();
      } catch {
        // onload already succeeded.
      }
    }

    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error('The image has invalid dimensions.');
    }

    if (img.naturalWidth * img.naturalHeight > 40e6) {
      throw new Error('This image is over 40 megapixels. Resize or crop it first.');
    }

    return {
      fileName: file.name || 'screenshot.png',
      fileType: file.type || 'image/png',
      fileSize: file.size,
      objectUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      imgElement: img,
    };
  } catch (err) {
    revokeUrlSafely(objectUrl);
    throw err;
  }
}

function canvasToBlob(canvas, type = 'image/png', quality = 0.95) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to render image data in browser canvas.'));
        return;
      }
      resolve(blob);
    }, type, quality);
  });
}

export async function prepareOcrInput(imgElement) {
  const srcWidth = imgElement.naturalWidth;
  const srcHeight = imgElement.naturalHeight;
  // Upscale small text, but keep the OCR image under about 7 megapixels.
  const scale = Math.min(2, Math.sqrt(7e6 / (srcWidth * srcHeight)));

  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Unable to initialize browser 2D canvas for OCR preparation.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imgElement, 0, 0, targetWidth, targetHeight);

  const blob = await canvasToBlob(canvas, 'image/png');

  return {
    blob,
    scaleX: targetWidth / srcWidth,
    scaleY: targetHeight / srcHeight,
  };
}

export function buildRedactedFileName(originalName) {
  const base = (originalName || 'image')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return `${base || 'image'}-hushly-redacted.png`;
}

export async function renderRedactedPng(imgElement, boxes, fillColor, originalName, opacity = 1, type = 'image/png', strength = 50) {
  const width = imgElement.naturalWidth;
  const height = imgElement.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize browser 2D canvas for redaction export.');
  }

  if (type === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF'; // JPEG has no transparency
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(imgElement, 0, 0, width, height);

  for (const box of boxes) paint(ctx, box, fillColor || '#09090B', opacity, strength);

  const blob = await canvasToBlob(canvas, type); // high quality for JPG and WebP
  canvas.width = 0; // release pixel memory
  const objectUrl = URL.createObjectURL(blob);

  return {
    blob,
    objectUrl,
    size: blob.size,
    width,
    height,
    type: blob.type, // browsers without an encoder fall back to PNG
    fileName: buildRedactedFileName(originalName).replace(/png$/, blob.type.split('/')[1].replace('jpeg', 'jpg')),
  };
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
