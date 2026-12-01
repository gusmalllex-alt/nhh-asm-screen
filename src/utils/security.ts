/**
 * OWASP Top 10 Security Utilities
 * - A02: Cryptographic Failures (Web Crypto SHA-256, CSPRNG IDs)
 * - A03: Injection (Input sanitization, Spreadsheet/CSV Formula Injection protection)
 * - A07: Identification & Authentication Failures (Brute-force lockout, expiring session token)
 * - A08: Data Integrity (Safe JSON parsing & schema validation)
 * - A10: SSRF Prevention (Strict Google Apps Script URL allowlist)
 */

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Strip control characters, trim, and enforce max length.
 */
export function sanitizeTextInput(input: unknown, maxLength = 120): string {
  if (typeof input !== 'string') return '';
  return input.replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLength);
}

/**
 * Prevent Spreadsheet / CSV Formula Injection (CWE-1236).
 * Prefixes values starting with =, +, -, @, tab, or CR with a single quote.
 */
export function sanitizeForSpreadsheet(input: unknown, maxLength = 250): string {
  const clean = sanitizeTextInput(input, maxLength);
  if (!clean) return '';
  if (FORMULA_PREFIX_RE.test(clean)) {
    return `'${clean}`;
  }
  return clean;
}

/**
 * Sanitize Thai phone number: digits only, max 10 characters.
 */
export function sanitizePhoneNumber(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.replace(/\D/g, '').slice(0, 10);
}

/**
 * Validate YYYY-MM-DD date string.
 */
export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Generate a cryptographically strong ID using Web Crypto API.
 */
export function generateSecureId(prefix = 'scr'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${prefix}_${Date.now()}_${hex}`;
  }
  return `${prefix}_${Date.now()}`;
}

/**
 * Compute SHA-256 hex digest using Web Crypto API.
 */
export async function sha256Hex(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Constant-time string comparison to reduce timing side-channels.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Enforce strict allowlist for Google Apps Script URLs (A10: SSRF protection).
 */
export function isAllowedGoogleScriptUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/s/')
    );
  } catch {
    return false;
  }
}

/**
 * Safe JSON parser with prototype-pollution key stripping.
 */
export function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    });
    return parsed as T;
  } catch {
    return null;
  }
}

// --- Admin Authentication & Brute-Force Protection (A07) ---

const SESSION_KEY = 'nhh_admin_session_v2';
const LOCKOUT_KEY = 'nhh_admin_lockout';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_FAILED_ATTEMPTS = 5;
const BASE_LOCKOUT_MS = 60 * 1000; // 60 seconds

interface AdminSession {
  user: string;
  expiresAt: number;
  nonce: string;
}

interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

export function createAdminSession(username: string): void {
  if (typeof window === 'undefined') return;
  const session: AdminSession = {
    user: sanitizeTextInput(username, 40),
    expiresAt: Date.now() + SESSION_TTL_MS,
    nonce: generateSecureId('sess'),
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  clearLoginAttempts();
}

export function isAdminSessionValid(): boolean {
  if (typeof window === 'undefined') return false;
  const session = safeJsonParse<AdminSession>(sessionStorage.getItem(SESSION_KEY));
  if (!session || typeof session.expiresAt !== 'number' || !session.nonce) {
    return false;
  }
  if (Date.now() > session.expiresAt) {
    clearAdminSession();
    return false;
  }
  return true;
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem('nhh_admin_auth');
}

export function getLoginLockoutRemainingMs(): number {
  if (typeof window === 'undefined') return 0;
  const state = safeJsonParse<LockoutState>(sessionStorage.getItem(LOCKOUT_KEY));
  if (!state || !state.lockedUntil) return 0;
  const remaining = state.lockedUntil - Date.now();
  return remaining > 0 ? remaining : 0;
}

export function recordFailedLoginAttempt(): { locked: boolean; remainingMs: number; attemptsLeft: number } {
  if (typeof window === 'undefined') {
    return { locked: false, remainingMs: 0, attemptsLeft: MAX_FAILED_ATTEMPTS };
  }
  const current = safeJsonParse<LockoutState>(sessionStorage.getItem(LOCKOUT_KEY)) ?? {
    attempts: 0,
    lockedUntil: 0,
  };
  const nextAttempts = current.attempts + 1;
  if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
    const multiplier = Math.pow(2, Math.max(0, nextAttempts - MAX_FAILED_ATTEMPTS));
    const lockoutMs = Math.min(BASE_LOCKOUT_MS * multiplier, 15 * 60 * 1000);
    const lockedUntil = Date.now() + lockoutMs;
    sessionStorage.setItem(
      LOCKOUT_KEY,
      JSON.stringify({ attempts: nextAttempts, lockedUntil })
    );
    return { locked: true, remainingMs: lockoutMs, attemptsLeft: 0 };
  }
  sessionStorage.setItem(
    LOCKOUT_KEY,
    JSON.stringify({ attempts: nextAttempts, lockedUntil: 0 })
  );
  return {
    locked: false,
    remainingMs: 0,
    attemptsLeft: MAX_FAILED_ATTEMPTS - nextAttempts,
  };
}

export function clearLoginAttempts(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(LOCKOUT_KEY);
}

// --- PDPA Data Masking & Privacy Helpers ---

/**
 * Mask personal name for PDPA display (e.g. "สมชาย" -> "สม***")
 */
export function maskName(name?: string): string {
  const clean = sanitizeTextInput(name, 80);
  if (!clean) return '-';
  if (clean.length <= 2) return `${clean[0]}*`;
  return `${clean.slice(0, 2)}${'*'.repeat(Math.min(4, clean.length - 2))}`;
}

/**
 * Mask Thai phone number (e.g. "0812345678" -> "081-xxx-5678")
 */
export function maskPhone(phone?: string): string {
  const digits = sanitizePhoneNumber(phone);
  if (!digits) return '-';
  if (digits.length < 7) return '***';
  return `${digits.slice(0, 3)}-xxx-${digits.slice(-4)}`;
}

/**
 * Mask house number for PDPA display (e.g. "123/4" -> "***")
 */
export function maskAddressNo(addressNo?: string): string {
  const clean = sanitizeTextInput(addressNo, 30);
  if (!clean) return '-';
  return '***';
}

