export const ACCEPTED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const ACCEPTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export const MAX_OCR_DIMENSION = 4000;

export const MIN_OCR_UPSCALE_THRESHOLD = 2600;

export const MIN_MANUAL_BOX_PX = 8;

export const REDACTION_COLORS = [
  { id: 'obsidian', label: 'Solid Black', short: 'Black', hex: '#09090B' },
  { id: 'white', label: 'Solid white', short: 'White', hex: '#FFFFFF' },
  { id: 'blur', label: 'Blur', short: 'Blur', hex: 'blur' },
];

export const CATEGORY_META = {
  api_key: {
    label: 'API Key / Token',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  credential: {
    label: 'Secret / Credential',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  card: {
    label: 'Payment Card',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  gov_id: {
    label: 'ID Number',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  email: {
    label: 'Email Address',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  phone: {
    label: 'Phone Number',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  ipv4: {
    label: 'IP Address',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-600',
  },
};
