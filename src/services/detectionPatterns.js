const IGNORED_SECRET_VALUES = new Set([
  'true',
  'false',
  'null',
  'none',
  'undefined',
  'hidden',
  'required',
  'optional',
  'forgot',
  'reset',
  'change',
  'enter',
  'your',
  'here',
  'empty',
  'string',
  'number',
  'boolean',
  'example',
  'placeholder',
  'default',
  'enabled',
  'disabled',
  'masked',
  'redacted',
  'password',
  'passwd',
  'secret',
  'token',
  'apikey',
  'value',
  'submit',
  'login',
  'signin',
  'create',
  'confirm',
  'update',
  'invalid',
  'expired',
]);

export function passesLuhn(digitString) {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digitString.length - 1; i >= 0; i -= 1) {
    let digit = Number(digitString[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isValidEmail(value) {
  if (!value || value.length > 254 || value.includes('..')) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || !domain.includes('.')) return false;
  if (domain.startsWith('-') || domain.endsWith('-')) return false;
  return true;
}

function isValidPhone(value) {
  const trimmed = value.trim();
  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(trimmed)) return false;
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(trimmed)) return false;
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(trimmed)) return false;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  const hasPlus = trimmed.startsWith('+');
  const hasParens = /\(\d{2,4}\)/.test(trimmed);
  const separators = (trimmed.match(/[\s.-]/g) || []).length;

  if (!hasPlus && !hasParens && separators < 1) return false;
  if (!hasPlus && !hasParens && separators === 1 && digits.length !== 10) return false;

  return true;
}

function isValidIpv4(value, _fullMatch, lineText, matchIndex) {
  if (matchIndex > 0) {
    const prev = lineText[matchIndex - 1];
    if (prev === 'v' || prev === 'V' || prev === '.') return false;
  }
  const host = value.split(':')[0].split('/')[0];
  const octets = host.split('.');
  if (octets.length !== 4) return false;
  for (const octet of octets) {
    if (octet.length > 1 && octet.startsWith('0')) return false;
    const n = Number(octet);
    if (!Number.isInteger(n) || n < 0 || n > 255) return false;
  }
  return true;
}

function isValidPaymentCard(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (!/^[3456]/.test(digits)) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  return passesLuhn(digits);
}

function isValidCredentialValue(value) {
  if (!value || value.length < 4) return false;
  const normalized = value.toLowerCase().replace(/^["'`(<[{]+|["'`>\])}.,;]+$/g, '');
  if (normalized.length < 4) return false;
  if (IGNORED_SECRET_VALUES.has(normalized)) return false;
  if (/^[*•·xX_-]+$/.test(normalized)) return false;
  if (/^your[_-]/i.test(normalized)) return false;
  if (/^https?:\/\//i.test(normalized) && !normalized.includes('@')) return false;
  return true;
}

export const DETECTION_RULES = [
  {
    id: 'aws-access-key',
    category: 'api_key',
    priority: 100,
    reason: 'Matches an AWS access key identifier format',
    regex: /\b(?:AKIA|ASIA|AIDA|AROA)[0-9A-Z]{16}\b/g,
  },
  {
    id: 'github-token',
    category: 'api_key',
    priority: 100,
    reason: 'Matches a GitHub personal or app access token',
    regex: /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
  },
  {
    id: 'provider-secret-key',
    category: 'api_key',
    priority: 98,
    reason: 'Matches an API secret key pattern (Stripe, OpenAI, or similar)',
    regex: /\b(?:sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,})\b/g,
  },
  {
    id: 'google-api-key',
    category: 'api_key',
    priority: 98,
    reason: 'Matches a Google API key prefix and length',
    regex: /\bAIza[0-9A-Za-z_-]{30,40}\b/g,
  },
  {
    id: 'slack-token',
    category: 'api_key',
    priority: 98,
    reason: 'Matches a Slack API or bot token format',
    regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g,
  },
  {
    id: 'other-prefixed-token',
    category: 'api_key',
    priority: 95,
    reason: 'Matches a known service token prefix (npm, Hugging Face, GitLab, SendGrid)',
    regex: /\b(?:npm_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_-]{18,}|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,})\b/g,
  },
  {
    id: 'jwt-token',
    category: 'api_key',
    priority: 95,
    reason: 'Matches a Base64URL-encoded JSON Web Token (JWT)',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{6,})?\b/g,
  },
  {
    id: 'bearer-token',
    category: 'api_key',
    priority: 92,
    reason: 'Matches an Authorization Bearer access token',
    regex: /\bBearer\s+([A-Za-z0-9._~+/=-]{16,})\b/gi,
    valueGroup: 1,
  },
  {
    id: 'connection-uri',
    category: 'credential',
    priority: 96,
    reason: 'Matches a database or broker connection string containing credentials',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss|amqp|amqps):\/\/[^\s:@]+:[^\s@]+@[^\s]+/gi,
  },
  {
    id: 'private-key-header',
    category: 'credential',
    priority: 96,
    reason: 'Matches a cryptographic private key block header',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  {
    id: 'labeled-credential',
    category: 'credential',
    priority: 80,
    reason: 'Value immediately follows a password, secret, token, or API key label',
    regex: /\b(?:password|passwd|pwd|passcode|secret|client[_-]?secret|(?:api|secret|access)[\s_-]?key|apikey|access[_-]?token|auth[_-]?token|refresh[_-]?token|private[_-]?key|db[_-]?pass(?:word)?|token|pin)\s*(?:[:=])\s*["'`]?([^\s"'`,;]{4,})["'`]?/gi,
    valueGroup: 1,
    validate: isValidCredentialValue,
  },
  {
    id: 'payment-card',
    category: 'card',
    priority: 90,
    reason: 'Matches a payment card number passing Luhn checksum validation',
    regex: /\b(?:\d[ -]?){13,19}\b/g,
    validate: isValidPaymentCard,
  },
  {
    id: 'us-ssn',
    category: 'gov_id',
    priority: 88,
    reason: 'Matches a hyphenated Social Security Number format',
    regex: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  },
  {
    id: 'india-pan',
    category: 'gov_id',
    priority: 82,
    reason: 'Matches a 10-character Permanent Account Number (PAN) format',
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
  {
    id: 'email-address',
    category: 'email',
    priority: 85,
    reason: 'Matches a standard email address format',
    regex: /\b[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,10}\b/g,
    validate: isValidEmail,
  },
  {
    id: 'ipv6-address',
    category: 'ipv4',
    priority: 74,
    reason: 'Matches an IPv6 network address',
    regex: /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){2,6}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,4})?)(?![\w:])/gi,
  },
  {
    id: 'india-aadhaar',
    category: 'gov_id',
    priority: 83,
    reason: 'Matches a 12-digit ID number layout',
    regex: /(?<![\d-] ?)\b[2-9]\d{3} \d{4} \d{4}\b(?! ?\d)/g,
  },
  {
    id: 'email-misread',
    category: 'email',
    priority: 84,
    reason: 'Looks like an email address with a misread dot',
    regex: /\b[\w.+-]+@[\w-]+(?:,|\s\.|\.\s)(?:com|org|net|in|edu)\b/gi,
  },
  {
    id: 'ipv4-address',
    category: 'ipv4',
    priority: 75,
    reason: 'Matches a valid IPv4 network address',
    regex: /\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?::\d{1,5})?(?:\/\d{1,2})?\b/g,
    validate: isValidIpv4,
  },
  {
    id: 'phone-india',
    category: 'phone',
    priority: 72,
    reason: 'Matches an Indian mobile number format',
    regex: /(?<![\w.])(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\w.])/g,
  },
  {
    id: 'phone-number',
    category: 'phone',
    priority: 70,
    reason: 'Matches an international or local telephone number format',
    regex: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]?\d{3,4}\b|\+\d{1,3}[\s.-]?\d{8,12}\b/g,
    validate: isValidPhone,
  },
];

export function maskSensitiveValue(value, category) {
  if (!value) return '***';
  const text = value.trim();

  if (category === 'email') {
    const [local, domain] = text.split('@');
    if (!domain) return '***';
    const visibleLocal = local.length <= 2 ? local[0] : local.slice(0, 2);
    return `${visibleLocal}***@${domain}`;
  }

  if (category === 'ipv4') {
    const parts = text.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.***.***.${parts[3]}`;
    }
  }

  if (category === 'phone' || category === 'card') {
    const tail = text.slice(-4);
    const head = text.slice(0, Math.min(3, Math.max(0, text.length - 4)));
    return `${head}****${tail}`;
  }

  if (text.length <= 6) {
    return `${text.slice(0, 1)}***${text.slice(-1)}`;
  }

  return `${text.slice(0, 4)}***${text.slice(-3)}`;
}
