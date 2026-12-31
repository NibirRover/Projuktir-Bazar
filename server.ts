import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import QRCode from 'qrcode';
import { GoogleGenAI } from '@google/genai';
import {
  DELIVERY_FEE,
  HERO_IMAGE,
  I18N,
  PRODUCTS,
  type Product,
} from './src/data/store.ts';

type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
type PaymentMethod = 'cod' | 'bkash' | 'nagad';
type UserRole = 'owner' | 'admin' | 'manager' | 'staff';
type AccountStatus = 'active' | 'pending' | 'suspended';

interface OrderItem {
  productId: string;
  productNameBn: string;
  productNameEn: string;
  colorId: string;
  colorLabelBn: string;
  colorLabelEn: string;
  unitPrice: number;
  qty: number;
  img: string;
}

interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

interface StoreSettings {
  promoBarBn: string;
  promoBarEn: string;
  hotline: string;
  deliveryFee: number;
  supportEmail: string;
  storeAddressBn: string;
  storeAddressEn: string;
  heroBadgeBn: string;
  heroBadgeEn: string;
  heroTitleBn: string;
  heroTitleEn: string;
  heroDescBn: string;
  heroDescEn: string;
  heroImage: string;
  chatbotEnabled: boolean;
}

interface StoreDatabase {
  products: Product[];
  orders: OrderRecord[];
  settings: StoreSettings;
  orderCounter: number;
}

interface AdminCredentialFile {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredAdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  resetRequestedAt?: string;
  resetCodeSalt?: string;
  resetCodeHash?: string;
  resetCodeExpiresAt?: string;
  resetAttempts?: number;
  tokenVersion?: number;
  totpEnabled?: boolean;
  totpSecret?: string;
  totpPendingSecret?: string;
  totpLastStep?: number;
  recoveryCodeHashes?: Array<{ salt: string; hash: string }>;
}

interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  envManaged?: boolean;
  resetRequestedAt?: string;
  hasActiveResetCode?: boolean;
  totpEnabled?: boolean;
  recoveryCodesRemaining?: number;
}

interface OwnerTwoFactorFile {
  totpEnabled: boolean;
  totpSecret?: string;
  totpPendingSecret?: string;
  totpLastStep?: number;
  recoveryCodeHashes?: Array<{ salt: string; hash: string }>;
  updatedAt: string;
}

function readCliFlag(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

const PORT = Number(readCliFlag('--port') || process.env.PORT || 3000);
const HOST = readCliFlag('--host') || process.env.HOST || '0.0.0.0';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'store-db.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const ADMIN_USERS_FILE = path.resolve(DATA_DIR, 'admin-users.json');
const OWNER_2FA_FILE = path.resolve(DATA_DIR, 'admin-owner-2fa.json');

// Verify resolved paths stay strictly within DATA_DIR
function assertInsideDataDir(filePath: string): void {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

// Session signing key (never written to files or .env.example)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokenIds = new Set<string>();

// Simple in-memory rate limiter for auth endpoints
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 12;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return false;
  }
  return entry.count >= RATE_MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(key: string): void {
  loginAttempts.delete(key);
}

// In-memory rate limiter for public chat endpoint (30 requests / 5 min / IP)
const chatRequests = new Map<string, { count: number; resetAt: number }>();
const CHAT_RATE_WINDOW_MS = 5 * 60 * 1000;
const CHAT_RATE_MAX = 30;

function checkChatRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = chatRequests.get(key);
  if (!entry || now > entry.resetAt) {
    chatRequests.set(key, { count: 1, resetAt: now + CHAT_RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= CHAT_RATE_MAX) {
    return true;
  }
  entry.count += 1;
  return false;
}

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

function normalizeOrderId(raw: string): string {
  return toAsciiDigits(raw)
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '');
}

function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '****';
  return `${digits.slice(0, 3)}**-****${digits.slice(-2)}`;
}

function maskCustomerName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'Customer';
  const parts = trimmed.split(/\s+/);
  return parts
    .map((part) => {
      if (part.length <= 2) return `${part[0]}*`;
      return `${part.slice(0, 2)}${'*'.repeat(Math.min(part.length - 2, 4))}`;
    })
    .join(' ');
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  { bn: string; en: string; descBn: string; descEn: string }
> = {
  pending: {
    bn: 'অপেক্ষমাণ',
    en: 'Pending',
    descBn: 'আপনার অর্ডারটি পাওয়া গেছে এবং শিগগিরই যাচাই করে নিশ্চিত করা হবে।',
    descEn: 'Your order has been received and will be confirmed shortly.',
  },
  confirmed: {
    bn: 'নিশ্চিত',
    en: 'Confirmed',
    descBn: 'অর্ডারটি নিশ্চিত হয়েছে এবং ডেলিভারির জন্য প্যাকিং চলছে।',
    descEn: 'Your order is confirmed and being packed for dispatch.',
  },
  shipped: {
    bn: 'পথে আছে',
    en: 'Shipped',
    descBn: 'পণ্যটি কুরিয়ারে হস্তান্তর করা হয়েছে এবং আপনার ঠিকানার পথে রয়েছে।',
    descEn: 'Your parcel has been handed over to the courier and is on the way.',
  },
  delivered: {
    bn: 'ডেলিভারড',
    en: 'Delivered',
    descBn: 'অর্ডারটি সফলভাবে ডেলিভারি সম্পন্ন হয়েছে।',
    descEn: 'Your order has been delivered successfully.',
  },
  cancelled: {
    bn: 'বাতিল',
    en: 'Cancelled',
    descBn: 'এই অর্ডারটি বাতিল করা হয়েছে। বিস্তারিত জানতে সাপোর্ট হটলাইনে যোগাযোগ করুন।',
    descEn: 'This order was cancelled. Contact our hotline for details.',
  },
};

const PAYMENT_LABELS: Record<PaymentMethod, { bn: string; en: string }> = {
  cod: { bn: 'ক্যাশ অন ডেলিভারি (COD)', en: 'Cash on Delivery (COD)' },
  bkash: { bn: 'বিকাশ (bKash)', en: 'bKash' },
  nagad: { bn: 'নগদ (Nagad)', en: 'Nagad' },
};

interface PublicOrderSummary {
  id: string;
  status: OrderStatus;
  statusLabelBn: string;
  statusLabelEn: string;
  statusDescBn: string;
  statusDescEn: string;
  createdAt: string;
  paymentMethod: PaymentMethod;
  paymentLabelBn: string;
  paymentLabelEn: string;
  maskedCustomer: string;
  maskedPhone: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: Array<{
    productId: string;
    productNameBn: string;
    productNameEn: string;
    colorLabelBn: string;
    colorLabelEn: string;
    qty: number;
    unitPrice: number;
  }>;
}

function toPublicOrderSummary(order: OrderRecord): PublicOrderSummary {
  const statusMeta = ORDER_STATUS_META[order.status];
  const paymentMeta = PAYMENT_LABELS[order.paymentMethod];
  return {
    id: order.id,
    status: order.status,
    statusLabelBn: statusMeta.bn,
    statusLabelEn: statusMeta.en,
    statusDescBn: statusMeta.descBn,
    statusDescEn: statusMeta.descEn,
    createdAt: order.createdAt,
    paymentMethod: order.paymentMethod,
    paymentLabelBn: paymentMeta.bn,
    paymentLabelEn: paymentMeta.en,
    maskedCustomer: maskCustomerName(order.customerName),
    maskedPhone: maskPhoneNumber(order.phone),
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    items: order.items.map((it) => ({
      productId: it.productId,
      productNameBn: it.productNameBn,
      productNameEn: it.productNameEn,
      colorLabelBn: it.colorLabelBn,
      colorLabelEn: it.colorLabelEn,
      qty: it.qty,
      unitPrice: it.unitPrice,
    })),
  };
}

function formatProductForTool(p: Product) {
  return {
    id: p.id,
    category: p.category,
    sku: p.sku,
    brandTag: p.brandTag,
    nameBn: p.bn.mobileName,
    nameEn: p.en.mobileName,
    priceBdt: p.price,
    oldPriceBdt: p.oldPrice,
    inStock: p.inStock,
    rating: p.rating,
    reviewCount: p.reviewCount,
    colors: p.colors.map((c) => ({ bn: c.bn, en: c.en })),
    summaryBn: p.bn.summary,
    summaryEn: p.en.summary,
    specs: p.specs.map((s) => `${s.label.en} (${s.label.bn}): ${s.value}`),
  };
}

let cachedGeminiClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedGeminiClient || cachedGeminiClient.apiKey !== apiKey) {
    cachedGeminiClient = {
      apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return cachedGeminiClient.client;
}

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const resolvedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, resolvedSalt, 64).toString('hex');
  return { salt: resolvedSalt, hash: derived };
}

function safeCompareText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyScrypt(password: string, salt: string, storedHex: string): boolean {
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHex, 'hex');
    if (candidate.length !== stored.length) return false;
    return crypto.timingSafeEqual(candidate, stored);
  } catch {
    return false;
  }
}

function readOwnerTwoFactor(): OwnerTwoFactorFile {
  assertInsideDataDir(OWNER_2FA_FILE);
  if (!fs.existsSync(OWNER_2FA_FILE)) {
    return { totpEnabled: false, updatedAt: new Date().toISOString() };
  }
  try {
    const raw = fs.readFileSync(OWNER_2FA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<OwnerTwoFactorFile>;
    return {
      totpEnabled: Boolean(parsed.totpEnabled && typeof parsed.totpSecret === 'string'),
      totpSecret: typeof parsed.totpSecret === 'string' ? parsed.totpSecret : undefined,
      totpPendingSecret:
        typeof parsed.totpPendingSecret === 'string' ? parsed.totpPendingSecret : undefined,
      totpLastStep: typeof parsed.totpLastStep === 'number' ? parsed.totpLastStep : undefined,
      recoveryCodeHashes: Array.isArray(parsed.recoveryCodeHashes)
        ? parsed.recoveryCodeHashes
        : [],
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return { totpEnabled: false, updatedAt: new Date().toISOString() };
  }
}

function writeOwnerTwoFactor(data: OwnerTwoFactorFile): void {
  ensureDataDir();
  assertInsideDataDir(OWNER_2FA_FILE);
  const tmpFile = path.resolve(DATA_DIR, `admin-owner-2fa.${crypto.randomUUID()}.tmp`);
  assertInsideDataDir(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, OWNER_2FA_FILE);
}

// ── Server-Verified SVG CAPTCHA (Single-Use, 5 min TTL) ──────────────────
const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
const captchaChallenges = new Map<string, { answerHash: string; expiresAt: number }>();

function pruneChallenges(): void {
  const now = Date.now();
  for (const [key, val] of captchaChallenges.entries()) {
    if (now > val.expiresAt) captchaChallenges.delete(key);
  }
  while (captchaChallenges.size > 500) {
    const oldest = captchaChallenges.keys().next().value;
    if (!oldest) break;
    captchaChallenges.delete(oldest);
  }
}

function createCaptchaChallenge(): { captchaId: string; svgDataUrl: string } {
  pruneChallenges();
  const captchaId = crypto.randomUUID();
  const bytes = crypto.randomBytes(5);
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += CAPTCHA_ALPHABET[bytes[i] % CAPTCHA_ALPHABET.length];
  }
  const answerHash = crypto
    .createHash('sha256')
    .update(`${captchaId}:${code}`)
    .digest('hex');
  captchaChallenges.set(captchaId, { answerHash, expiresAt: Date.now() + CAPTCHA_TTL_MS });

  // Render distorted SVG image (served as data URI for <img> — never plaintext JSON)
  const noiseBytes = crypto.randomBytes(24);
  const palette = ['#9B2F00', '#006A63', '#2B3A67', '#59413A', '#1E293B'];
  const linePaths: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    const y1 = 8 + (noiseBytes[i] % 38);
    const y2 = 8 + (noiseBytes[i + 4] % 38);
    const cx = 50 + (noiseBytes[i + 8] % 80);
    const cy = 5 + (noiseBytes[i + 12] % 44);
    const col = i % 2 === 0 ? '#D4A89A' : '#99C2BD';
    linePaths.push(
      `<path d="M 0 ${y1} Q ${cx} ${cy} 180 ${y2}" fill="none" stroke="${col}" stroke-width="1.6" opacity="0.65"/>`,
    );
  }
  const dots: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    const dx = (noiseBytes[i % noiseBytes.length] * (i + 3)) % 176 + 2;
    const dy = (noiseBytes[(i + 7) % noiseBytes.length] * (i + 5)) % 48 + 3;
    dots.push(`<circle cx="${dx}" cy="${dy}" r="1.3" fill="#B89184" opacity="0.55"/>`);
  }
  const chars = code
    .split('')
    .map((ch, idx) => {
      const x = 22 + idx * 32 + ((noiseBytes[idx] % 7) - 3);
      const y = 35 + ((noiseBytes[idx + 5] % 9) - 4);
      const rot = (noiseBytes[idx + 10] % 34) - 17;
      const color = palette[(noiseBytes[idx + 15] + idx) % palette.length];
      return `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-family="monospace, sans-serif" font-size="26" font-weight="700" fill="${color}">${ch}</text>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="54" viewBox="0 0 180 54"><rect width="180" height="54" rx="6" fill="#F9EFEA"/>${linePaths.join('')}${dots.join('')}${chars}</svg>`;
  const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
  return { captchaId, svgDataUrl };
}

function consumeCaptcha(captchaId: unknown, answer: unknown): boolean {
  if (typeof captchaId !== 'string' || typeof answer !== 'string') return false;
  const entry = captchaChallenges.get(captchaId);
  // Single-use: always delete on first verification attempt
  captchaChallenges.delete(captchaId);
  if (!entry || Date.now() > entry.expiresAt) return false;
  const normalized = answer.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (normalized.length !== 5) return false;
  const candidateHash = crypto
    .createHash('sha256')
    .update(`${captchaId}:${normalized}`)
    .digest('hex');
  return safeCompareText(candidateHash, entry.answerHash);
}

// ── RFC 6238 TOTP (Google Authenticator / Authy compatible) ──────────────
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i += 1) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

function computeTotpAtStep(secretBase32: string, step: number): string {
  const key = base32Decode(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeUInt32BE(Math.floor(step / 0x100000000), 0);
  counter.writeUInt32BE(step >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(
  secretBase32: string,
  codeInput: string,
  lastUsedStep?: number,
): number | null {
  const digits = codeInput.replace(/\D/g, '');
  if (digits.length !== 6) return null;
  const currentStep = Math.floor(Date.now() / 30_000);
  for (const delta of [-1, 0, 1]) {
    const step = currentStep + delta;
    if (lastUsedStep !== undefined && step <= lastUsedStep) continue;
    const expected = computeTotpAtStep(secretBase32, step);
    if (safeCompareText(digits, expected)) return step;
  }
  return null;
}

function generateRecoveryCodes(): {
  plain: string[];
  hashed: Array<{ salt: string; hash: string }>;
} {
  const plain: string[] = [];
  const hashed: Array<{ salt: string; hash: string }> = [];
  for (let i = 0; i < 6; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plain.push(formatted);
    hashed.push(hashResetCode(raw));
  }
  return { plain, hashed };
}

function consumeRecoveryCode(
  hashes: Array<{ salt: string; hash: string }> | undefined,
  codeInput: string,
): { matched: boolean; remaining: Array<{ salt: string; hash: string }> } {
  if (!hashes || hashes.length === 0) return { matched: false, remaining: [] };
  const normalized = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (normalized.length < 6) return { matched: false, remaining: hashes };
  const idx = hashes.findIndex((entry) =>
    safeCompareText(hashResetCode(normalized, entry.salt).hash, entry.hash),
  );
  if (idx === -1) return { matched: false, remaining: hashes };
  const next = [...hashes];
  next.splice(idx, 1);
  return { matched: true, remaining: next };
}

// Short-lived single-use 2FA login challenge map
const OTP_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const otpChallenges = new Map<string, { userId: string; expiresAt: number; attempts: number }>();

function getEnvOwnerUser(): { email: string; password: string; publicProfile: AdminUserPublic } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim() ?? '';
  if (!envPass) return null;
  const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'diunahid@gmail.com').toLowerCase();
  const nowIso = new Date().toISOString();
  const owner2fa = readOwnerTwoFactor();
  return {
    email: envEmail,
    password: envPass,
    publicProfile: {
      id: 'env-owner',
      name: envEmail.split('@')[0] || 'Owner',
      email: envEmail,
      role: 'owner',
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
      envManaged: true,
      totpEnabled: owner2fa.totpEnabled,
      recoveryCodesRemaining: owner2fa.recoveryCodeHashes?.length ?? 0,
    },
  };
}

function readLegacyAdmin(): AdminCredentialFile | null {
  assertInsideDataDir(ADMIN_AUTH_FILE);
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminCredentialFile>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        email: parsed.email.toLowerCase(),
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

function readUsers(): StoredAdminUser[] {
  assertInsideDataDir(ADMIN_USERS_FILE);
  if (!fs.existsSync(ADMIN_USERS_FILE)) {
    // Seamlessly migrate legacy single-admin file if present
    const legacy = readLegacyAdmin();
    if (legacy) {
      const migrated: StoredAdminUser = {
        id: 'owner-1',
        name: legacy.email.split('@')[0] || 'Store Owner',
        email: legacy.email,
        role: 'owner',
        status: 'active',
        salt: legacy.salt,
        hash: legacy.hash,
        createdAt: legacy.updatedAt,
        updatedAt: legacy.updatedAt,
      };
      writeUsers([migrated]);
      return [migrated];
    }
    return [];
  }
  try {
    const raw = fs.readFileSync(ADMIN_USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (u): u is StoredAdminUser =>
          u &&
          typeof u.id === 'string' &&
          typeof u.email === 'string' &&
          typeof u.salt === 'string' &&
          typeof u.hash === 'string',
      );
    }
  } catch {
    return [];
  }
  return [];
}

function writeUsers(users: StoredAdminUser[]): void {
  ensureDataDir();
  assertInsideDataDir(ADMIN_USERS_FILE);
  const tmpFile = path.resolve(DATA_DIR, `admin-users.${crypto.randomUUID()}.tmp`);
  assertInsideDataDir(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, ADMIN_USERS_FILE);
}

function hasValidResetCode(user: StoredAdminUser): boolean {
  if (!user.resetCodeHash || !user.resetCodeSalt || !user.resetCodeExpiresAt) return false;
  const expiresMs = Date.parse(user.resetCodeExpiresAt);
  return Number.isFinite(expiresMs) && expiresMs > Date.now() && (user.resetAttempts ?? 0) < 5;
}

function generateResetCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function hashResetCode(code: string, salt?: string): { salt: string; hash: string } {
  const resolvedSalt = salt || crypto.randomBytes(16).toString('hex');
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const hash = crypto
    .createHash('sha256')
    .update(`${resolvedSalt}:${normalized}`)
    .digest('hex');
  return { salt: resolvedSalt, hash };
}

function toPublicUser(user: StoredAdminUser): AdminUserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
    envManaged: false,
    resetRequestedAt: user.resetRequestedAt,
    hasActiveResetCode: hasValidResetCode(user),
    totpEnabled: Boolean(user.totpEnabled && user.totpSecret),
    recoveryCodesRemaining: user.recoveryCodeHashes?.length ?? 0,
  };
}

interface TokenPayload {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  jti: string;
  exp: number;
  tv?: number;
}

function issueSessionToken(user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tokenVersion?: number;
}): string {
  const payload: TokenPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    jti: crypto.randomUUID(),
    exp: Date.now() + SESSION_TTL_MS,
    tv: user.tokenVersion ?? 0,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!safeCompareText(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (
      !payload ||
      typeof payload.userId !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.exp < Date.now()) return null;
    if (revokedTokenIds.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function resolveLiveUserFromToken(token: string): AdminUserPublic | null {
  const payload = verifySessionToken(token);
  if (!payload) return null;

  if (payload.userId === 'env-owner') {
    const envOwner = getEnvOwnerUser();
    if (!envOwner) return null;
    return envOwner.publicProfile;
  }

  const users = readUsers();
  const found = users.find((u) => u.id === payload.userId);
  if (!found || found.status !== 'active') return null;
  if ((found.tokenVersion ?? 0) !== (payload.tv ?? 0)) return null;
  return toPublicUser(found);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

function buildSeedDatabase(): StoreDatabase {
  const now = Date.now();
  const day = 86_400_000;
  const byId = new Map(PRODUCTS.map((p) => [p.id, p]));

  const makeItem = (id: string, colorIdx: number, qty: number): OrderItem => {
    const p = byId.get(id)!;
    const c = p.colors[colorIdx] ?? p.colors[0];
    return {
      productId: p.id,
      productNameBn: p.bn.mobileName,
      productNameEn: p.en.mobileName,
      colorId: c.id,
      colorLabelBn: c.bn,
      colorLabelEn: c.en,
      unitPrice: p.price,
      qty,
      img: p.img,
    };
  };

  const rawOrders: Array<{
    id: string;
    daysAgo: number;
    customerName: string;
    phone: string;
    address: string;
    paymentMethod: PaymentMethod;
    status: OrderStatus;
    items: OrderItem[];
  }> = [
    {
      id: 'PRJ-2026-480',
      daysAgo: 0,
      customerName: 'তানভীর আহমেদ',
      phone: '01712-445588',
      address: 'বাসা ১২, রোড ৫, ধানমন্ডি, ঢাকা',
      paymentMethod: 'bkash',
      status: 'pending',
      items: [makeItem('xm5', 0, 1)],
    },
    {
      id: 'PRJ-2026-479',
      daysAgo: 1,
      customerName: 'নুসরাত জাহান',
      phone: '01819-332211',
      address: 'নাসিরাবাদ হাউজিং, চট্টগ্রাম',
      paymentMethod: 'cod',
      status: 'confirmed',
      items: [makeItem('macbook', 0, 1)],
    },
    {
      id: 'PRJ-2026-478',
      daysAgo: 2,
      customerName: 'রাফিউজ্জামান',
      phone: '01911-778899',
      address: 'বনানী রোড ১১, ঢাকা ১২১৩',
      paymentMethod: 'nagad',
      status: 'shipped',
      items: [makeItem('k2pro', 1, 1), makeItem('eara', 0, 1)],
    },
    {
      id: 'PRJ-2026-477',
      daysAgo: 4,
      customerName: 'সাকিব হাসান',
      phone: '01670-991122',
      address: 'জিন্দাবাজার, সিলেট',
      paymentMethod: 'cod',
      status: 'delivered',
      items: [makeItem('s24u', 0, 1)],
    },
    {
      id: 'PRJ-2026-476',
      daysAgo: 5,
      customerName: 'ফারজানা আক্তার',
      phone: '01755-604422',
      address: 'উত্তরা সেক্টর ৭, ঢাকা',
      paymentMethod: 'bkash',
      status: 'delivered',
      items: [makeItem('watch2', 2, 2)],
    },
    {
      id: 'PRJ-2026-475',
      daysAgo: 6,
      customerName: 'কামরুল ইসলাম',
      phone: '01844-112233',
      address: 'মিরপুর ১০, ঢাকা ১২১৬',
      paymentMethod: 'cod',
      status: 'cancelled',
      items: [makeItem('eara', 1, 1)],
    },
  ];

  const orders: OrderRecord[] = rawOrders.map((entry) => {
    const subtotal = entry.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    return {
      id: entry.id,
      createdAt: new Date(now - entry.daysAgo * day).toISOString(),
      customerName: entry.customerName,
      phone: entry.phone,
      address: entry.address,
      paymentMethod: entry.paymentMethod,
      status: entry.status,
      items: entry.items,
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total: subtotal + DELIVERY_FEE,
    };
  });

  return {
    products: PRODUCTS.map((p) => ({ ...p })),
    orders,
    settings: defaultSettings(),
    orderCounter: 481,
  };
}

function defaultSettings(): StoreSettings {
  return {
    promoBarBn: I18N.bn.promoBar,
    promoBarEn: I18N.en.promoBar,
    hotline: '09612-800900',
    deliveryFee: DELIVERY_FEE,
    supportEmail: 'support@projukti.bd',
    storeAddressBn: 'বনানী, ঢাকা ১২১৩',
    storeAddressEn: 'Banani, Dhaka 1213',
    heroBadgeBn: I18N.bn.heroBadge,
    heroBadgeEn: I18N.en.heroBadge,
    heroTitleBn: I18N.bn.heroTitle,
    heroTitleEn: I18N.en.heroTitle,
    heroDescBn: I18N.bn.heroDesc,
    heroDescEn: I18N.en.heroDesc,
    heroImage: HERO_IMAGE,
    chatbotEnabled: true,
  };
}

function normalizeSettings(raw: Partial<StoreSettings> | undefined): StoreSettings {
  const base = defaultSettings();
  if (!raw) return base;
  return {
    promoBarBn: typeof raw.promoBarBn === 'string' && raw.promoBarBn.trim() ? raw.promoBarBn : base.promoBarBn,
    promoBarEn: typeof raw.promoBarEn === 'string' && raw.promoBarEn.trim() ? raw.promoBarEn : base.promoBarEn,
    hotline: typeof raw.hotline === 'string' && raw.hotline.trim() ? raw.hotline : base.hotline,
    deliveryFee: Number.isFinite(Number(raw.deliveryFee)) ? Math.round(Number(raw.deliveryFee)) : base.deliveryFee,
    supportEmail: typeof raw.supportEmail === 'string' && raw.supportEmail.trim() ? raw.supportEmail : base.supportEmail,
    storeAddressBn: typeof raw.storeAddressBn === 'string' && raw.storeAddressBn.trim() ? raw.storeAddressBn : base.storeAddressBn,
    storeAddressEn: typeof raw.storeAddressEn === 'string' && raw.storeAddressEn.trim() ? raw.storeAddressEn : base.storeAddressEn,
    heroBadgeBn: typeof raw.heroBadgeBn === 'string' && raw.heroBadgeBn.trim() ? raw.heroBadgeBn : base.heroBadgeBn,
    heroBadgeEn: typeof raw.heroBadgeEn === 'string' && raw.heroBadgeEn.trim() ? raw.heroBadgeEn : base.heroBadgeEn,
    heroTitleBn: typeof raw.heroTitleBn === 'string' && raw.heroTitleBn.trim() ? raw.heroTitleBn : base.heroTitleBn,
    heroTitleEn: typeof raw.heroTitleEn === 'string' && raw.heroTitleEn.trim() ? raw.heroTitleEn : base.heroTitleEn,
    heroDescBn: typeof raw.heroDescBn === 'string' && raw.heroDescBn.trim() ? raw.heroDescBn : base.heroDescBn,
    heroDescEn: typeof raw.heroDescEn === 'string' && raw.heroDescEn.trim() ? raw.heroDescEn : base.heroDescEn,
    heroImage: typeof raw.heroImage === 'string' && isSafeUrl(raw.heroImage) ? raw.heroImage : base.heroImage,
    chatbotEnabled: typeof raw.chatbotEnabled === 'boolean' ? raw.chatbotEnabled : base.chatbotEnabled,
  };
}

function readDb(): StoreDatabase {
  assertInsideDataDir(DB_FILE);
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedDatabase();
    writeDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreDatabase;
    if (Array.isArray(parsed.products) && Array.isArray(parsed.orders) && parsed.settings) {
      return {
        ...parsed,
        settings: normalizeSettings(parsed.settings),
      };
    }
  } catch {
    // Re-seed if file was corrupted
  }
  const seed = buildSeedDatabase();
  writeDb(seed);
  return seed;
}

function writeDb(db: StoreDatabase): void {
  ensureDataDir();
  assertInsideDataDir(DB_FILE);
  const tmpFile = path.resolve(DATA_DIR, `store-db.${crypto.randomUUID()}.tmp`);
  assertInsideDataDir(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

interface AuthenticatedRequest extends Request {
  adminUser?: AdminUserPublic;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = resolveLiveUserFromToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid, expired, or suspended session' });
    return;
  }
  req.adminUser = user;
  next();
}

function requireRole(allowedRoles: UserRole[]) {
  const allowedSet = new Set<UserRole>(allowedRoles);
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    requireAuth(req, res, () => {
      if (!req.adminUser || !allowedSet.has(req.adminUser.role)) {
        res.status(403).json({ error: 'You do not have permission to perform this action' });
        return;
      }
      next();
    });
  };
}

const VALID_CATEGORIES = new Set(['audio', 'laptops', 'phones', 'wearables', 'accessories']);
const VALID_STATUSES = new Set<OrderStatus>(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']);
const VALID_PAYMENTS = new Set<PaymentMethod>(['cod', 'bkash', 'nagad']);
const VALID_ASSIGNABLE_ROLES = new Set<UserRole>(['admin', 'manager', 'staff']);
const VALID_ACCOUNT_STATUSES = new Set<AccountStatus>(['active', 'pending', 'suspended']);

const CATEGORY_BREADCRUMBS: Record<string, { bn: string; en: string }> = {
  audio: { bn: 'অডিও ও হেডফোন', en: 'Audio & Headphones' },
  laptops: { bn: 'ল্যাপটপ', en: 'Laptops' },
  phones: { bn: 'স্মার্টফোন', en: 'Smartphones' },
  wearables: { bn: 'স্মার্টওয়াচ', en: 'Wearables' },
  accessories: { bn: 'অ্যাক্সেসরিজ', en: 'Accessories' },
};

function sanitizeProductInput(body: Record<string, unknown>, existing?: Product): Product | string {
  const categoryRaw = cleanString(body.category, 32);
  if (!VALID_CATEGORIES.has(categoryRaw)) return 'Invalid product category';
  const category = categoryRaw as Product['category'];

  const nameBn = cleanString(body.nameBn, 140);
  const nameEn = cleanString(body.nameEn, 140);
  if (!nameBn && !nameEn) return 'Product name is required';

  const price = Math.round(Number(body.price));
  const oldPriceRaw = body.oldPrice !== undefined ? Math.round(Number(body.oldPrice)) : price;
  if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) {
    return 'Valid product price is required';
  }
  const oldPrice = Number.isFinite(oldPriceRaw) && oldPriceRaw >= price ? oldPriceRaw : price;

  const imgInput = cleanString(body.img, 1000);
  if (!isSafeUrl(imgInput)) {
    return 'Valid http(s) product image URL is required';
  }

  const sku = cleanString(body.sku, 40) || existing?.sku || `PRJ-${Date.now().toString(36).toUpperCase()}`;
  const brandTag = cleanString(body.brandTag, 60) || existing?.brandTag || 'Projukti Official';
  const shortBn = cleanString(body.shortBn, 140) || existing?.bn.short || 'অফিশিয়াল ওয়ারেন্টিসহ অরিজিনাল পণ্য';
  const shortEn = cleanString(body.shortEn, 140) || existing?.en.short || 'Authentic device with official warranty';
  const summaryBn = cleanString(body.summaryBn, 600) || existing?.bn.summary || shortBn;
  const summaryEn = cleanString(body.summaryEn, 600) || existing?.en.summary || shortEn;
  const inStock = typeof body.inStock === 'boolean' ? body.inStock : existing?.inStock ?? true;

  const idBase = existing?.id || cleanString(body.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, '');
  const id = idBase || `item-${crypto.randomBytes(3).toString('hex')}`;

  const rawColors = Array.isArray(body.colors) ? body.colors : existing?.colors;
  const colors =
    rawColors && rawColors.length > 0
      ? rawColors
          .slice(0, 6)
          .map((c, idx) => {
            const obj = c as Record<string, unknown>;
            const bn = cleanString(obj?.bn, 40);
            const en = cleanString(obj?.en, 40);
            const cid = cleanString(obj?.id, 40) || `variant-${idx + 1}`;
            return { id: cid, bn: bn || en || 'স্ট্যান্ডার্ড', en: en || bn || 'Standard' };
          })
      : [{ id: 'standard', bn: 'স্ট্যান্ডার্ড', en: 'Standard' }];

  const rawSpecs = Array.isArray(body.specs) ? body.specs : existing?.specs;
  const specs =
    rawSpecs && rawSpecs.length > 0
      ? rawSpecs
          .slice(0, 12)
          .map((s) => {
            const obj = s as Record<string, unknown>;
            const lbl = (obj?.label ?? {}) as Record<string, unknown>;
            return {
              label: {
                bn: cleanString(lbl.bn, 60) || cleanString(lbl.en, 60) || 'বৈশিষ্ট্য',
                en: cleanString(lbl.en, 60) || cleanString(lbl.bn, 60) || 'Feature',
              },
              value: cleanString(obj?.value, 120) || 'Official',
            };
          })
      : [
          { label: { bn: 'ওয়ারেন্টি', en: 'Warranty' }, value: '12 Months Official' },
          { label: { bn: 'ডেলিভারি', en: 'Delivery' }, value: '24h Dhaka / 48h Nationwide' },
        ];

  const finalNameBn = nameBn || nameEn;
  const finalNameEn = nameEn || nameBn;

  return {
    id,
    category,
    sku,
    brandTag,
    price,
    oldPrice,
    inStock,
    rating: existing?.rating || '4.8',
    reviewCount: existing?.reviewCount ?? 1,
    img: imgInput,
    fallbackImg: existing?.fallbackImg,
    gallery:
      existing && existing.img === imgInput
        ? existing.gallery
        : [
            { src: imgInput, alt: finalNameEn },
            ...(existing?.gallery.slice(1) ?? []),
          ],
    colors,
    bn: {
      name: finalNameBn,
      mobileName: finalNameBn,
      short: shortBn,
      mobileShort: shortBn,
      breadcrumbCat: CATEGORY_BREADCRUMBS[category].bn,
      desc: summaryBn,
      summary: summaryBn,
    },
    en: {
      name: finalNameEn,
      mobileName: finalNameEn,
      short: shortEn,
      mobileShort: shortEn,
      breadcrumbCat: CATEGORY_BREADCRUMBS[category].en,
      desc: summaryEn,
      summary: summaryEn,
    },
    specs,
    reviews: existing?.reviews ?? [
      {
        author: { bn: 'যাচাইকৃত ক্রেতা, ঢাকা', en: 'Verified Buyer, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'অরিজিনাল প্রোডাক্ট ও দ্রুত ডেলিভারি পেয়েছি।',
          en: 'Authentic unit delivered quickly and well packaged.',
        },
      },
    ],
  };
}

function buildAdminAnalytics(db: StoreDatabase) {
  const validOrders = db.orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const deliveredOrders = db.orders.filter((o) => o.status === 'delivered').length;
  const pendingOrders = db.orders.filter((o) => o.status === 'pending').length;
  const inStockCount = db.products.filter((p) => p.inStock).length;
  const outOfStockCount = db.products.length - inStockCount;

  // Build 7-day sales trend
  const dayBuckets = new Map<string, { dateKey: string; label: string; revenue: number; orders: number }>();
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dayBuckets.set(key, { dateKey: key, label, revenue: 0, orders: 0 });
  }
  for (const order of validOrders) {
    const key = order.createdAt.slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (bucket) {
      bucket.revenue += order.total;
      bucket.orders += 1;
    }
  }

  // Category revenue breakdown
  const productCatMap = new Map(db.products.map((p) => [p.id, p.category]));
  const catTotals = new Map<string, number>();
  for (const order of validOrders) {
    for (const item of order.items) {
      const cat = productCatMap.get(item.productId) || 'other';
      catTotals.set(cat, (catTotals.get(cat) ?? 0) + item.unitPrice * item.qty);
    }
  }
  const categoryBreakdown = Array.from(catTotals.entries())
    .map(([category, revenue]) => ({ category, revenue }))
    .sort((a, b) => b.revenue - a.revenue);

  // Customers aggregated from orders
  const customerMap = new Map<
    string,
    {
      phone: string;
      name: string;
      address: string;
      totalOrders: number;
      totalSpent: number;
      lastOrderAt: string;
    }
  >();
  for (const order of db.orders) {
    const key = order.phone.replace(/\s+/g, '');
    const existing = customerMap.get(key);
    const spend = order.status === 'cancelled' ? 0 : order.total;
    if (!existing) {
      customerMap.set(key, {
        phone: order.phone,
        name: order.customerName,
        address: order.address,
        totalOrders: 1,
        totalSpent: spend,
        lastOrderAt: order.createdAt,
      });
    } else {
      existing.totalOrders += 1;
      existing.totalSpent += spend;
      if (order.createdAt > existing.lastOrderAt) {
        existing.lastOrderAt = order.createdAt;
        existing.name = order.customerName;
        existing.address = order.address;
      }
    }
  }
  const customers = Array.from(customerMap.values()).sort((a, b) => b.totalSpent - a.totalSpent);

  return {
    kpis: {
      totalRevenue,
      totalOrders: db.orders.length,
      pendingOrders,
      deliveredOrders,
      totalProducts: db.products.length,
      inStockCount,
      outOfStockCount,
      totalCustomers: customers.length,
    },
    salesSeries: Array.from(dayBuckets.values()),
    categoryBreakdown,
    customers,
  };
}

async function startServer() {
  // Ensure database exists at boot
  readDb();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Minimal security headers (no X-Frame-Options so iframe preview works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ── Public Storefront API ────────────────────────────────────────────────
  app.get('/api/storefront', (_req, res) => {
    const db = readDb();
    res.json({
      products: db.products,
      settings: db.settings,
    });
  });

  // ── Public Auto-Reply Support Chatbot API (Gemini Interactions API) ──────
  app.post('/api/chat', async (req, res) => {
    const clientKey = req.ip || 'unknown';
    if (checkChatRateLimit(clientKey)) {
      res.status(429).json({
        error: 'অনেক বেশি মেসেজ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন। (Too many messages, please try again shortly.)',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = cleanString(body.message, 1000);
    const lang: 'bn' | 'en' = body.lang === 'en' ? 'en' : 'bn';

    if (!message) {
      res.status(400).json({
        error: lang === 'bn' ? 'অনুগ্রহ করে একটি মেসেজ লিখুন।' : 'Please enter a message.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          lang === 'bn'
            ? 'চ্যাটবট সেবাটি বর্তমানে কনফিগার করা নেই। অ্যাডমিন Settings → Secrets এ GEMINI_API_KEY সেট করুন।'
            : 'Chat service is not configured yet. Set GEMINI_API_KEY in Settings → Secrets.',
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory = rawHistory
      .slice(-8)
      .map((entry) => {
        const obj = entry as Record<string, unknown>;
        const role = obj?.role === 'assistant' ? 'assistant' : 'user';
        const text = cleanString(obj?.text, 800);
        return text ? { role, text } : null;
      })
      .filter((entry): entry is { role: 'user' | 'assistant'; text: string } => Boolean(entry));

    const db = readDb();
    if (!db.settings.chatbotEnabled) {
      res.status(503).json({
        error:
          lang === 'bn'
            ? 'চ্যাট সাপোর্ট বর্তমানে সাময়িকভাবে বন্ধ আছে। অনুগ্রহ করে আমাদের হটলাইনে যোগাযোগ করুন।'
            : 'Support chat is currently paused. Please reach us via our hotline.',
      });
      return;
    }
    const normalizedMsg = toAsciiDigits(message);
    const catalogOverview = db.products
      .map(
        (p) =>
          `- id="${p.id}" | ${p.en.mobileName} (${p.bn.mobileName}) | category=${p.category} | ৳${p.price} (was ৳${p.oldPrice}) | ${p.inStock ? 'In Stock' : 'Out of Stock'}`,
      )
      .join('\n');

    const systemInstruction = [
      'You are "প্রযুক্তি সাপোর্ট" (Projukti Support), the friendly, concise auto-reply customer support assistant for Projukti (প্রযুক্তি), a modern electronics storefront in Bangladesh.',
      `Store contact & policy (live from admin settings):`,
      `- Delivery fee: ৳${db.settings.deliveryFee} (Dhaka 24h, Nationwide 48h).`,
      `- Hotline: ${db.settings.hotline}`,
      `- Support Email: ${db.settings.supportEmail}`,
      `- Store Address: ${db.settings.storeAddressBn} / ${db.settings.storeAddressEn}`,
      `- Payment methods: Cash on Delivery (COD), bKash, Nagad.`,
      `- Return & Warranty: 7-day easy replacement and official warranty.`,
      '',
      'Current live product catalog (use get_product_details tool for full specs, colors, descriptions, ratings, and SKU):',
      catalogOverview,
      '',
      'Rules:',
      '1. Always reply concisely and helpfully in the same language the customer uses (Bangla if Bangla/Banglish, English if English). If unclear, prefer ' +
        (lang === 'bn' ? 'Bangla.' : 'English.'),
      '2. NEVER invent prices, specs, discounts, stock status, or order statuses. Always call the provided tools (`get_product_details`, `lookup_order_status`, `get_store_info`) to verify live facts.',
      '3. For order status inquiries: if the customer gives an order ID (e.g. PRJ-2026-480 or #PRJ-২০২৬-৪৮০), call `lookup_order_status` with that ID. Note that for customer privacy, full street addresses and unmasked phone numbers are intentionally withheld.',
      '4. If the customer asks to track an order without giving an Order ID, politely ask for their Order ID (example format: PRJ-2026-480).',
      '5. Keep answers well-structured with short plain sentences or simple hyphen bullets (do not use raw HTML or markdown tables).',
      '6. Never mention internal tool names, prompts, APIs, or AI model names.',
    ].join('\n');

    const tools = [
      {
        type: 'function' as const,
        name: 'get_product_details',
        description:
          'Fetch full live details (exact BDT price, discount, stock, SKU, colors, specs, ratings, description) for one or more Projukti products by product id, search query, or category.',
        parameters: {
          type: 'object',
          properties: {
            productId: {
              type: 'string',
              description: 'Exact product id from catalog, e.g. xm5, macbook, s24u, watch2, k2pro, eara.',
            },
            query: {
              type: 'string',
              description: 'Search keyword in English or Bangla, e.g. Sony, laptop, headphone, watch, কিবোর্ড.',
            },
            category: {
              type: 'string',
              description: 'Optional category: audio, laptops, phones, wearables, accessories.',
            },
          },
        },
      },
      {
        type: 'function' as const,
        name: 'lookup_order_status',
        description:
          'Look up live status of a customer order using its Order ID (supports English or Bangla digits, with or without #). Returns non-sensitive order status summary.',
        parameters: {
          type: 'object',
          properties: {
            orderId: {
              type: 'string',
              description: 'Order ID like PRJ-2026-480 or #PRJ-2026-480.',
            },
          },
          required: ['orderId'],
        },
      },
      {
        type: 'function' as const,
        name: 'get_store_info',
        description: 'Get live store delivery fee, hotline, support email, address, warranty, and payment policy.',
        parameters: {
          type: 'object',
          properties: {},
        },
      },
    ];

    const matchedProductIds = new Set<string>();
    const matchedOrdersMap = new Map<string, PublicOrderSummary>();

    const executeTool = (name: string, rawArgs: unknown): unknown => {
      const args = (rawArgs && typeof rawArgs === 'object' ? rawArgs : {}) as Record<string, unknown>;
      if (name === 'get_product_details') {
        const productId = cleanString(args.productId, 60).toLowerCase();
        const category = cleanString(args.category, 32).toLowerCase();
        const query = cleanString(args.query, 80).toLowerCase();

        let matches = db.products;
        if (productId) {
          const exact = db.products.filter((p) => p.id.toLowerCase() === productId);
          matches = exact.length > 0 ? exact : matches;
        }
        if (category && VALID_CATEGORIES.has(category)) {
          matches = matches.filter((p) => p.category === category);
        }
        if (query) {
          const qTokens = query.split(/\s+/).filter(Boolean);
          const filtered = matches.filter((p) => {
            const haystack = [
              p.id,
              p.sku,
              p.brandTag,
              p.category,
              p.bn.name,
              p.bn.mobileName,
              p.bn.short,
              p.en.name,
              p.en.mobileName,
              p.en.short,
            ]
              .join(' ')
              .toLowerCase();
            return qTokens.some((tok) => haystack.includes(tok));
          });
          if (filtered.length > 0) matches = filtered;
          else if (!productId && !category) matches = [];
        }

        const limited = matches.slice(0, 4);
        for (const p of limited) matchedProductIds.add(p.id);
        return {
          count: limited.length,
          products: limited.map(formatProductForTool),
        };
      }

      if (name === 'lookup_order_status') {
        const orderIdInput = cleanString(args.orderId, 40);
        const targetId = normalizeOrderId(orderIdInput);
        if (!targetId) {
          return { found: false, message: 'Order ID is required (example: PRJ-2026-480).' };
        }
        const order = db.orders.find((o) => normalizeOrderId(o.id) === targetId);
        if (!order) {
          return {
            found: false,
            orderId: targetId,
            message: 'No order found with this Order ID. Please double-check the ID format (e.g., PRJ-2026-480).',
          };
        }
        const summary = toPublicOrderSummary(order);
        matchedOrdersMap.set(summary.id, summary);
        return {
          found: true,
          order: summary,
          privacyNote: 'Full street address and unmasked phone number are hidden for customer privacy.',
        };
      }

      if (name === 'get_store_info') {
        return {
          deliveryFeeBdt: db.settings.deliveryFee,
          deliveryTimeline: 'Dhaka 24 hours, Nationwide 48 hours',
          hotline: db.settings.hotline,
          supportEmail: db.settings.supportEmail,
          storeAddressBn: db.settings.storeAddressBn,
          storeAddressEn: db.settings.storeAddressEn,
          paymentMethods: ['Cash on Delivery (COD)', 'bKash', 'Nagad'],
          warranty: 'Official brand warranty with 7-day easy replacement policy',
        };
      }

      return { error: `Unknown tool: ${name}` };
    };

    // Build stateless turn history using Interactions API format
    const turnInput: Array<Record<string, unknown>> = [];
    for (const h of safeHistory) {
      if (h.role === 'user') {
        turnInput.push({ type: 'user_input', content: [{ type: 'text', text: h.text }] });
      } else {
        turnInput.push({ type: 'model_output', content: [{ type: 'text', text: h.text }] });
      }
    }
    turnInput.push({ type: 'user_input', content: [{ type: 'text', text: normalizedMsg }] });

    const geminiClient = getGeminiClient(apiKey);

    try {
      const runningInput: Array<Record<string, unknown>> = [...turnInput];
      let replyText = '';

      for (let round = 0; round < 3; round += 1) {
        const interaction = await geminiClient.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: runningInput as never,
          tools,
          store: false,
          generation_config: { thinking_level: 'low' },
        });

        const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
        const functionCalls = steps.filter((s) => s.type === 'function_call');

        if (functionCalls.length === 0) {
          replyText = (interaction.output_text ?? '').trim();
          break;
        }

        const resultSteps = functionCalls.map((call) => {
          const callName = typeof call.name === 'string' ? call.name : '';
          const callId = typeof call.id === 'string' ? call.id : '';
          const output = executeTool(callName, call.arguments);
          return {
            type: 'function_result',
            call_id: callId,
            name: callName,
            result: JSON.stringify(output),
          };
        });

        runningInput.push(...steps, ...resultSteps);
        if (round === 2 && interaction.output_text) {
          replyText = interaction.output_text.trim();
        }
      }

      if (!replyText) {
        replyText =
          lang === 'bn'
            ? 'দুঃখিত, এই মুহূর্তে উত্তর তৈরি করা যায়নি। অনুগ্রহ করে প্রশ্নটি আরেকটু পরিষ্কার করে লিখুন।'
            : 'Sorry, I could not generate a response right now. Please try rephrasing your question.';
      }

      res.json({
        reply: replyText,
        recommendedProductIds: Array.from(matchedProductIds).slice(0, 4),
        matchedOrders: Array.from(matchedOrdersMap.values()).slice(0, 3),
      });
    } catch (err: unknown) {
      const statusCandidate =
        err && typeof err === 'object' && 'status' in err ? Number((err as { status?: unknown }).status) : 500;
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Gemini chat error:', statusCandidate, errMsg);

      const isKeyError =
        statusCandidate === 400 ||
        statusCandidate === 401 ||
        statusCandidate === 403 ||
        /API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED|api key/i.test(errMsg);
      const isQuotaError = statusCandidate === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(errMsg);

      if (isKeyError) {
        res.status(403).json({
          error:
            lang === 'bn'
              ? 'GEMINI_API_KEY সঠিক নয় বা অনুমতি নেই। অনুগ্রহ করে Settings → Secrets চেক করুন।'
              : 'GEMINI_API_KEY is invalid or lacks permission. Please check Settings → Secrets.',
        });
        return;
      }
      if (isQuotaError) {
        res.status(429).json({
          error:
            lang === 'bn'
              ? 'চ্যাটবটের কোটা/লিমিট সাময়িকভাবে শেষ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
              : 'Chat service quota temporarily reached. Please try again in a moment.',
        });
        return;
      }

      res.status(502).json({
        error:
          lang === 'bn'
            ? 'চ্যাটবট সার্ভারে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।'
            : 'Unable to reach the chat service right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = cleanString(body.customerName, 120);
    const phone = cleanString(body.phone, 32);
    const address = cleanString(body.address, 300);
    const paymentRaw = cleanString(body.paymentMethod, 16) as PaymentMethod;

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Customer name is required' });
      return;
    }
    if (!phone || phone.length < 7) {
      res.status(400).json({ error: 'Valid phone number is required' });
      return;
    }
    if (!address || address.length < 5) {
      res.status(400).json({ error: 'Delivery address is required' });
      return;
    }
    if (!VALID_PAYMENTS.has(paymentRaw)) {
      res.status(400).json({ error: 'Invalid payment method' });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
      res.status(400).json({ error: 'Cart items are required' });
      return;
    }

    const db = readDb();
    const orderItems: OrderItem[] = [];
    for (const rawItem of body.items) {
      const itemObj = rawItem as Record<string, unknown>;
      const productId = cleanString(itemObj.productId, 60);
      const colorId = cleanString(itemObj.colorId, 60);
      const qty = Math.round(Number(itemObj.qty));
      if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 20) {
        res.status(400).json({ error: 'Invalid cart item quantity' });
        return;
      }
      const product = db.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: 'Product no longer exists' });
        return;
      }
      if (!product.inStock) {
        res.status(400).json({ error: `${product.en.mobileName} is currently out of stock` });
        return;
      }
      const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
      orderItems.push({
        productId: product.id,
        productNameBn: product.bn.mobileName,
        productNameEn: product.en.mobileName,
        colorId: color.id,
        colorLabelBn: color.bn,
        colorLabelEn: color.en,
        unitPrice: product.price,
        qty,
        img: product.img,
      });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const deliveryFee = db.settings.deliveryFee;
    const orderId = `PRJ-2026-${db.orderCounter}`;
    db.orderCounter += 1;

    const newOrder: OrderRecord = {
      id: orderId,
      createdAt: new Date().toISOString(),
      customerName,
      phone,
      address,
      paymentMethod: paymentRaw,
      status: 'pending',
      items: orderItems,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
    };

    db.orders.unshift(newOrder);
    writeDb(db);

    res.status(201).json({ order: newOrder });
  });

  // ── Admin Auth, CAPTCHA, OTP & Registration API ──────────────────────────
  app.get('/api/admin/auth/captcha', (_req, res) => {
    const challenge = createCaptchaChallenge();
    res.setHeader('Cache-Control', 'no-store');
    res.json(challenge);
  });

  app.get('/api/admin/auth/status', (req: AuthenticatedRequest, res) => {
    const envOwner = getEnvOwnerUser();
    const users = readUsers();
    const envManaged = Boolean(envOwner);
    const hasOwner = envManaged || users.some((u) => u.role === 'owner' || u.role === 'admin');
    const setupRequired = !hasOwner && users.length === 0;

    const token = extractBearerToken(req);
    const liveUser = token ? resolveLiveUserFromToken(token) : null;

    res.json({
      setupRequired,
      envManaged,
      authenticated: Boolean(liveUser),
      userId: liveUser?.id ?? null,
      name: liveUser?.name ?? null,
      email: liveUser?.email ?? null,
      role: liveUser?.role ?? null,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    if (getEnvOwnerUser()) {
      res.status(403).json({ error: 'Owner account is already configured via environment variables' });
      return;
    }
    const existingUsers = readUsers();
    if (existingUsers.length > 0) {
      res.status(403).json({ error: 'Owner account has already been claimed. Please sign in or register.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const name = cleanString(body.name, 80) || 'Store Owner';
    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : password;

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }

    const nowIso = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    const ownerUser: StoredAdminUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: 'owner',
      status: 'active',
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    };
    writeUsers([ownerUser]);

    const token = issueSessionToken(ownerUser);
    res.status(201).json({
      token,
      user: toPublicUser(ownerUser),
    });
  });

  app.post('/api/admin/auth/register', (req, res) => {
    const clientKey = `reg:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many registration requests. Please try again later.' });
      return;
    }

    const envOwner = getEnvOwnerUser();
    const users = readUsers();
    if (!envOwner && users.length === 0) {
      res.status(409).json({ error: 'Initial owner setup must be completed before registration.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!consumeCaptcha(body.captchaId, body.captchaAnswer)) {
      res.status(400).json({ error: 'Invalid or expired security captcha. Please try again.' });
      return;
    }

    const name = cleanString(body.name, 80);
    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : password;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name is required (min 2 characters)' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }
    if ((envOwner && safeCompareText(email, envOwner.email)) || users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    recordFailedAttempt(clientKey);
    const nowIso = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    // Self-registered accounts always start as pending staff until an Owner/Admin approves access
    const newUser: StoredAdminUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: 'staff',
      status: 'pending',
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    users.unshift(newUser);
    writeUsers(users);

    res.status(201).json({
      pendingApproval: true,
      user: toPublicUser(newUser),
      message: 'Registration submitted. An administrator must approve your account before sign-in.',
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const clientKey = `login:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many failed attempts. Please try again later.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!consumeCaptcha(body.captchaId, body.captchaAnswer)) {
      res.status(400).json({ error: 'Invalid or expired security captcha. Please try again.' });
      return;
    }

    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const envOwner = getEnvOwnerUser();
    if (envOwner && safeCompareText(email, envOwner.email)) {
      const passOk = safeCompareText(password, envOwner.password);
      if (!passOk) {
        recordFailedAttempt(clientKey);
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      clearAttempts(clientKey);
      const owner2fa = readOwnerTwoFactor();
      if (owner2fa.totpEnabled && owner2fa.totpSecret) {
        const otpChallengeId = crypto.randomUUID();
        otpChallenges.set(otpChallengeId, {
          userId: 'env-owner',
          expiresAt: Date.now() + OTP_CHALLENGE_TTL_MS,
          attempts: 0,
        });
        res.json({
          otpRequired: true,
          otpChallengeId,
          email: envOwner.publicProfile.email,
        });
        return;
      }
      const token = issueSessionToken({
        id: envOwner.publicProfile.id,
        name: envOwner.publicProfile.name,
        email: envOwner.publicProfile.email,
        role: envOwner.publicProfile.role,
      });
      res.json({ token, user: envOwner.publicProfile });
      return;
    }

    const users = readUsers();
    if (!envOwner && users.length === 0) {
      res.status(409).json({ error: 'Owner setup required before signing in' });
      return;
    }

    const user = users.find((u) => safeCompareText(email, u.email));
    if (!user || !verifyScrypt(password, user.salt, user.hash)) {
      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (user.status === 'pending') {
      res.status(403).json({
        error: 'Your account is pending approval by an administrator.',
      });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({
        error: 'Your account has been suspended. Please contact the store owner.',
      });
      return;
    }

    clearAttempts(clientKey);

    if (user.totpEnabled && user.totpSecret) {
      const otpChallengeId = crypto.randomUUID();
      otpChallenges.set(otpChallengeId, {
        userId: user.id,
        expiresAt: Date.now() + OTP_CHALLENGE_TTL_MS,
        attempts: 0,
      });
      res.json({
        otpRequired: true,
        otpChallengeId,
        email: user.email,
      });
      return;
    }

    user.lastLoginAt = new Date().toISOString();
    writeUsers(users);

    const token = issueSessionToken(user);
    res.json({ token, user: toPublicUser(user) });
  });

  // Step 2: Verify 6-digit Authenticator OTP (or single-use recovery code)
  app.post('/api/admin/auth/verify-otp', (req, res) => {
    const clientKey = `otp:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many OTP attempts. Please try again later.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const otpChallengeId = cleanString(body.otpChallengeId, 80);
    const code = cleanString(body.code, 32);

    const challenge = otpChallenges.get(otpChallengeId);
    if (!challenge || Date.now() > challenge.expiresAt) {
      otpChallenges.delete(otpChallengeId);
      res.status(401).json({ error: 'OTP session expired. Please sign in again.' });
      return;
    }

    if (challenge.userId === 'env-owner') {
      const envOwner = getEnvOwnerUser();
      const owner2fa = readOwnerTwoFactor();
      if (!envOwner || !owner2fa.totpEnabled || !owner2fa.totpSecret) {
        otpChallenges.delete(otpChallengeId);
        res.status(401).json({ error: '2FA configuration unavailable.' });
        return;
      }

      const matchedStep = verifyTotpCode(owner2fa.totpSecret, code, owner2fa.totpLastStep);
      let recoveryMatched = false;
      if (matchedStep !== null) {
        owner2fa.totpLastStep = matchedStep;
        owner2fa.updatedAt = new Date().toISOString();
        writeOwnerTwoFactor(owner2fa);
      } else {
        const rec = consumeRecoveryCode(owner2fa.recoveryCodeHashes, code);
        if (rec.matched) {
          recoveryMatched = true;
          owner2fa.recoveryCodeHashes = rec.remaining;
          owner2fa.updatedAt = new Date().toISOString();
          writeOwnerTwoFactor(owner2fa);
        }
      }

      if (matchedStep === null && !recoveryMatched) {
        challenge.attempts += 1;
        recordFailedAttempt(clientKey);
        if (challenge.attempts >= 5) {
          otpChallenges.delete(otpChallengeId);
          res.status(401).json({ error: 'Too many invalid OTP codes. Please sign in again.' });
          return;
        }
        res.status(401).json({ error: 'Invalid OTP or recovery code' });
        return;
      }

      otpChallenges.delete(otpChallengeId);
      clearAttempts(clientKey);
      const updatedEnvOwner = getEnvOwnerUser()!;
      const token = issueSessionToken({
        id: updatedEnvOwner.publicProfile.id,
        name: updatedEnvOwner.publicProfile.name,
        email: updatedEnvOwner.publicProfile.email,
        role: updatedEnvOwner.publicProfile.role,
      });
      res.json({ token, user: updatedEnvOwner.publicProfile });
      return;
    }

    const users = readUsers();
    const user = users.find((u) => u.id === challenge.userId);
    if (!user || user.status !== 'active' || !user.totpEnabled || !user.totpSecret) {
      otpChallenges.delete(otpChallengeId);
      res.status(401).json({ error: 'Account unavailable. Please sign in again.' });
      return;
    }

    const matchedStep = verifyTotpCode(user.totpSecret, code, user.totpLastStep);
    let recoveryMatched = false;
    if (matchedStep !== null) {
      user.totpLastStep = matchedStep;
    } else {
      const rec = consumeRecoveryCode(user.recoveryCodeHashes, code);
      if (rec.matched) {
        recoveryMatched = true;
        user.recoveryCodeHashes = rec.remaining;
      }
    }

    if (matchedStep === null && !recoveryMatched) {
      challenge.attempts += 1;
      recordFailedAttempt(clientKey);
      if (challenge.attempts >= 5) {
        otpChallenges.delete(otpChallengeId);
        res.status(401).json({ error: 'Too many invalid OTP codes. Please sign in again.' });
        return;
      }
      res.status(401).json({ error: 'Invalid OTP or recovery code' });
      return;
    }

    otpChallenges.delete(otpChallengeId);
    clearAttempts(clientKey);
    user.lastLoginAt = new Date().toISOString();
    user.updatedAt = user.lastLoginAt;
    writeUsers(users);
    const token = issueSessionToken(user);
    res.json({ token, user: toPublicUser(user) });
  });

  // ── Authenticated 2FA OTP Setup / Enable / Disable ───────────────────────
  app.post('/api/admin/auth/2fa/setup', requireAuth, async (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const secret = generateTotpSecret();
    const issuer = 'Projukti Admin';
    const label = `${issuer}:${actor.email}`;
    const otpauthUrl = `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

    if (actor.id === 'env-owner') {
      const current = readOwnerTwoFactor();
      current.totpPendingSecret = secret;
      current.updatedAt = new Date().toISOString();
      writeOwnerTwoFactor(current);
    } else {
      const users = readUsers();
      const target = users.find((u) => u.id === actor.id);
      if (!target) {
        res.status(404).json({ error: 'Account not found' });
        return;
      }
      target.totpPendingSecret = secret;
      target.updatedAt = new Date().toISOString();
      writeUsers(users);
    }

    const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
      margin: 1,
      width: 200,
      color: { dark: '#1A110F', light: '#FFFFFF' },
    });
    res.json({ secret, qrDataUrl });
  });

  app.post('/api/admin/auth/2fa/enable', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const code = cleanString((req.body as Record<string, unknown>)?.code, 16);

    if (actor.id === 'env-owner') {
      const current = readOwnerTwoFactor();
      if (!current.totpPendingSecret) {
        res.status(400).json({ error: 'Start 2FA setup first' });
        return;
      }
      const matchedStep = verifyTotpCode(current.totpPendingSecret, code);
      if (matchedStep === null) {
        res.status(400).json({ error: 'Invalid 6-digit OTP code. Please check your authenticator app.' });
        return;
      }
      const recovery = generateRecoveryCodes();
      current.totpEnabled = true;
      current.totpSecret = current.totpPendingSecret;
      current.totpPendingSecret = undefined;
      current.totpLastStep = matchedStep;
      current.recoveryCodeHashes = recovery.hashed;
      current.updatedAt = new Date().toISOString();
      writeOwnerTwoFactor(current);
      res.json({
        ok: true,
        recoveryCodes: recovery.plain,
        user: getEnvOwnerUser()!.publicProfile,
      });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => u.id === actor.id);
    if (!target || !target.totpPendingSecret) {
      res.status(400).json({ error: 'Start 2FA setup first' });
      return;
    }
    const matchedStep = verifyTotpCode(target.totpPendingSecret, code);
    if (matchedStep === null) {
      res.status(400).json({ error: 'Invalid 6-digit OTP code. Please check your authenticator app.' });
      return;
    }
    const recovery = generateRecoveryCodes();
    target.totpEnabled = true;
    target.totpSecret = target.totpPendingSecret;
    target.totpPendingSecret = undefined;
    target.totpLastStep = matchedStep;
    target.recoveryCodeHashes = recovery.hashed;
    target.updatedAt = new Date().toISOString();
    writeUsers(users);
    res.json({
      ok: true,
      recoveryCodes: recovery.plain,
      user: toPublicUser(target),
    });
  });

  app.post('/api/admin/auth/2fa/disable', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const code = cleanString((req.body as Record<string, unknown>)?.code, 32);

    if (actor.id === 'env-owner') {
      const current = readOwnerTwoFactor();
      if (!current.totpEnabled || !current.totpSecret) {
        res.json({ ok: true, user: getEnvOwnerUser()!.publicProfile });
        return;
      }
      const stepOk = verifyTotpCode(current.totpSecret, code, current.totpLastStep) !== null;
      const recOk = consumeRecoveryCode(current.recoveryCodeHashes, code).matched;
      if (!stepOk && !recOk) {
        res.status(400).json({ error: 'Enter a valid 6-digit OTP or recovery code to disable 2FA.' });
        return;
      }
      writeOwnerTwoFactor({ totpEnabled: false, updatedAt: new Date().toISOString() });
      res.json({ ok: true, user: getEnvOwnerUser()!.publicProfile });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => u.id === actor.id);
    if (!target) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    if (!target.totpEnabled || !target.totpSecret) {
      res.json({ ok: true, user: toPublicUser(target) });
      return;
    }
    const stepOk = verifyTotpCode(target.totpSecret, code, target.totpLastStep) !== null;
    const recOk = consumeRecoveryCode(target.recoveryCodeHashes, code).matched;
    if (!stepOk && !recOk) {
      res.status(400).json({ error: 'Enter a valid 6-digit OTP or recovery code to disable 2FA.' });
      return;
    }
    target.totpEnabled = false;
    target.totpSecret = undefined;
    target.totpPendingSecret = undefined;
    target.totpLastStep = undefined;
    target.recoveryCodeHashes = [];
    target.updatedAt = new Date().toISOString();
    writeUsers(users);
    res.json({ ok: true, user: toPublicUser(target) });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    const payload = token ? verifySessionToken(token) : null;
    if (payload) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
    const currentUser = req.adminUser!;
    if (currentUser.id === 'env-owner') {
      res.status(403).json({
        error: 'Password is managed by environment settings (ADMIN_PASSWORD). Update it in Settings → Secrets.',
      });
      return;
    }
    const users = readUsers();
    const stored = users.find((u) => u.id === currentUser.id);
    if (!stored) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!verifyScrypt(currentPassword, stored.salt, stored.hash)) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    stored.salt = salt;
    stored.hash = hash;
    stored.resetRequestedAt = undefined;
    stored.resetCodeSalt = undefined;
    stored.resetCodeHash = undefined;
    stored.resetCodeExpiresAt = undefined;
    stored.resetAttempts = 0;
    stored.updatedAt = new Date().toISOString();
    writeUsers(users);
    res.json({ ok: true });
  });

  // Public forgot-password request (never reveals whether email exists)
  app.post('/api/admin/auth/forgot-password', (req, res) => {
    const clientKey = `forgot:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (!consumeCaptcha(body.captchaId, body.captchaAnswer)) {
      res.status(400).json({ error: 'Invalid or expired security captcha. Please try again.' });
      return;
    }
    const email = cleanString(body.email, 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required' });
      return;
    }

    recordFailedAttempt(clientKey);

    const envOwner = getEnvOwnerUser();
    const isEnvOwner = Boolean(envOwner && safeCompareText(email, envOwner.email));
    if (!isEnvOwner) {
      const users = readUsers();
      const target = users.find((u) => safeCompareText(email, u.email));
      if (target) {
        target.resetRequestedAt = new Date().toISOString();
        target.updatedAt = new Date().toISOString();
        writeUsers(users);
      }
    }

    res.json({
      ok: true,
      message:
        'If an account exists for this email, a reset request has been sent to the store administrator.',
    });
  });

  // Public reset-password verification using single-use expiring code issued by Owner/Admin
  app.post('/api/admin/auth/reset-password', (req, res) => {
    const clientKey = `reset:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({ error: 'Too many reset attempts. Please try again later.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = cleanString(body.email, 160).toLowerCase();
    const code = cleanString(body.code, 32).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : newPassword;

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required' });
      return;
    }
    if (!code || code.length < 6) {
      res.status(400).json({ error: 'Valid reset code is required' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => safeCompareText(email, u.email));
    if (!target || !hasValidResetCode(target)) {
      recordFailedAttempt(clientKey);
      res.status(400).json({ error: 'Invalid or expired reset code' });
      return;
    }

    const candidateHash = hashResetCode(code, target.resetCodeSalt!).hash;
    if (!safeCompareText(candidateHash, target.resetCodeHash!)) {
      target.resetAttempts = (target.resetAttempts ?? 0) + 1;
      if (target.resetAttempts >= 5) {
        // Burn code after 5 failed attempts to block brute force
        target.resetCodeSalt = undefined;
        target.resetCodeHash = undefined;
        target.resetCodeExpiresAt = undefined;
      }
      target.updatedAt = new Date().toISOString();
      writeUsers(users);
      recordFailedAttempt(clientKey);
      res.status(400).json({ error: 'Invalid or expired reset code' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    target.salt = salt;
    target.hash = hash;
    target.resetRequestedAt = undefined;
    target.resetCodeSalt = undefined;
    target.resetCodeHash = undefined;
    target.resetCodeExpiresAt = undefined;
    target.resetAttempts = 0;
    target.tokenVersion = (target.tokenVersion ?? 0) + 1;
    target.updatedAt = new Date().toISOString();
    writeUsers(users);
    clearAttempts(clientKey);

    res.json({ ok: true });
  });

  // ── Protected Team & Access Control API (Owner / Admin only) ─────────────
  app.get('/api/admin/users', requireRole(['owner', 'admin']), (_req, res) => {
    const envOwner = getEnvOwnerUser();
    const users = readUsers().map(toPublicUser);
    res.json({
      users: envOwner ? [envOwner.publicProfile, ...users] : users,
    });
  });

  app.post('/api/admin/users', requireRole(['owner', 'admin']), (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = cleanString(body.name, 80);
    const email = cleanString(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const roleRaw = cleanString(body.role, 24) as UserRole;
    const statusRaw = (cleanString(body.status, 24) || 'active') as AccountStatus;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Name is required (min 2 characters)' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters' });
      return;
    }
    if (!VALID_ASSIGNABLE_ROLES.has(roleRaw)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }
    if (roleRaw === 'admin' && actor.role !== 'owner') {
      res.status(403).json({ error: 'Only the store owner can assign the Admin role' });
      return;
    }
    if (!VALID_ACCOUNT_STATUSES.has(statusRaw)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const envOwner = getEnvOwnerUser();
    const users = readUsers();
    if ((envOwner && safeCompareText(email, envOwner.email)) || users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const nowIso = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    const newUser: StoredAdminUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: roleRaw,
      status: statusRaw,
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    users.unshift(newUser);
    writeUsers(users);
    res.status(201).json({ user: toPublicUser(newUser) });
  });

  app.patch('/api/admin/users/:id', requireRole(['owner', 'admin']), (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const targetId = req.params.id;
    if (targetId === 'env-owner') {
      res.status(403).json({ error: 'Environment owner account cannot be modified here' });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.role === 'owner' && actor.role !== 'owner') {
      res.status(403).json({ error: 'Only the owner can edit the owner account' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.name !== undefined) {
      const name = cleanString(body.name, 80);
      if (name.length >= 2) target.name = name;
    }
    if (body.role !== undefined) {
      const roleRaw = cleanString(body.role, 24) as UserRole;
      if (target.id === actor.id && roleRaw !== target.role) {
        res.status(400).json({ error: 'You cannot change your own role' });
        return;
      }
      if (target.role === 'owner' && roleRaw !== 'owner') {
        res.status(400).json({ error: 'Owner role cannot be downgraded' });
        return;
      }
      if (!VALID_ASSIGNABLE_ROLES.has(roleRaw)) {
        res.status(400).json({ error: 'Invalid role' });
        return;
      }
      if ((roleRaw === 'admin' || target.role === 'admin') && actor.role !== 'owner') {
        res.status(403).json({ error: 'Only the store owner can manage Admin roles' });
        return;
      }
      target.role = roleRaw;
    }
    if (body.status !== undefined) {
      const statusRaw = cleanString(body.status, 24) as AccountStatus;
      if (target.id === actor.id && statusRaw !== 'active') {
        res.status(400).json({ error: 'You cannot suspend or deactivate your own account' });
        return;
      }
      if (target.role === 'owner' && statusRaw !== 'active') {
        res.status(400).json({ error: 'Owner account cannot be suspended' });
        return;
      }
      if (!VALID_ACCOUNT_STATUSES.has(statusRaw)) {
        res.status(400).json({ error: 'Invalid account status' });
        return;
      }
      target.status = statusRaw;
    }

    target.updatedAt = new Date().toISOString();
    writeUsers(users);
    res.json({ user: toPublicUser(target) });
  });

  app.delete('/api/admin/users/:id', requireRole(['owner', 'admin']), (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const targetId = req.params.id;
    if (targetId === 'env-owner') {
      res.status(403).json({ error: 'Environment owner account cannot be deleted' });
      return;
    }
    if (targetId === actor.id) {
      res.status(400).json({ error: 'You cannot delete your own account' });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.role === 'owner') {
      res.status(403).json({ error: 'Owner account cannot be deleted' });
      return;
    }
    if (target.role === 'admin' && actor.role !== 'owner') {
      res.status(403).json({ error: 'Only the store owner can delete Admin accounts' });
      return;
    }

    writeUsers(users.filter((u) => u.id !== targetId));
    res.json({ ok: true });
  });

  // Generate single-use 15-minute password reset code for a team member (Owner / Admin only)
  app.post('/api/admin/users/:id/reset-code', requireRole(['owner', 'admin']), (req: AuthenticatedRequest, res) => {
    const actor = req.adminUser!;
    const targetId = req.params.id;
    if (targetId === 'env-owner') {
      res.status(403).json({
        error: 'Environment owner password must be updated via ADMIN_PASSWORD in Settings → Secrets.',
      });
      return;
    }

    const users = readUsers();
    const target = users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (target.role === 'owner' && actor.role !== 'owner') {
      res.status(403).json({ error: 'Only the store owner can reset the owner account password' });
      return;
    }
    if (target.role === 'admin' && actor.role !== 'owner') {
      res.status(403).json({ error: 'Only the store owner can reset an Admin password' });
      return;
    }

    const code = generateResetCode();
    const { salt, hash } = hashResetCode(code);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    target.resetCodeSalt = salt;
    target.resetCodeHash = hash;
    target.resetCodeExpiresAt = expiresAt;
    target.resetAttempts = 0;
    target.updatedAt = new Date().toISOString();
    writeUsers(users);

    res.json({
      code,
      expiresAt,
      user: toPublicUser(target),
    });
  });

  // ── Protected Admin Data API (Role-Based Access Enforced) ────────────────
  app.get('/api/admin/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = readDb();
    const currentUser = req.adminUser!;
    const canSeeTeam = currentUser.role === 'owner' || currentUser.role === 'admin';
    const allUsers = canSeeTeam ? readUsers() : [];
    const pendingUsersCount = canSeeTeam
      ? allUsers.filter((u) => u.status === 'pending').length
      : 0;
    const resetRequestsCount = canSeeTeam
      ? allUsers.filter((u) => Boolean(u.resetRequestedAt)).length
      : 0;
    const analytics = buildAdminAnalytics(db);
    // Staff only see order overview; customers PII table is for manager/admin/owner
    const safeCustomers = currentUser.role === 'staff' ? [] : analytics.customers;
    res.json({
      products: db.products,
      orders: db.orders,
      settings: db.settings,
      analytics: {
        ...analytics,
        customers: safeCustomers,
      },
      currentUser,
      pendingUsersCount,
      resetRequestsCount,
    });
  });

  app.post('/api/admin/products', requireRole(['owner', 'admin', 'manager']), (req, res) => {
    const result = sanitizeProductInput((req.body ?? {}) as Record<string, unknown>);
    if (typeof result === 'string') {
      res.status(400).json({ error: result });
      return;
    }
    const db = readDb();
    if (db.products.some((p) => p.id === result.id)) {
      result.id = `${result.id}-${crypto.randomBytes(2).toString('hex')}`;
    }
    db.products.unshift(result);
    writeDb(db);
    res.status(201).json({ product: result });
  });

  app.put('/api/admin/products/:id', requireRole(['owner', 'admin', 'manager']), (req, res) => {
    const db = readDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const result = sanitizeProductInput((req.body ?? {}) as Record<string, unknown>, db.products[idx]);
    if (typeof result === 'string') {
      res.status(400).json({ error: result });
      return;
    }
    db.products[idx] = result;
    writeDb(db);
    res.json({ product: result });
  });

  app.patch('/api/admin/products/:id/stock', requireRole(['owner', 'admin', 'manager']), (req, res) => {
    const db = readDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    product.inStock = typeof body.inStock === 'boolean' ? body.inStock : !product.inStock;
    writeDb(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireRole(['owner', 'admin']), (req, res) => {
    const db = readDb();
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== req.params.id);
    if (db.products.length === before) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  app.patch('/api/admin/orders/:id/status', requireRole(['owner', 'admin', 'manager', 'staff']), (req, res) => {
    const body = req.body as Record<string, unknown>;
    const status = cleanString(body.status, 24) as OrderStatus;
    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid order status' });
      return;
    }
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    order.status = status;
    writeDb(db);
    res.json({ order });
  });

  app.delete('/api/admin/orders/:id', requireRole(['owner', 'admin']), (req, res) => {
    const db = readDb();
    const before = db.orders.length;
    db.orders = db.orders.filter((o) => o.id !== req.params.id);
    if (db.orders.length === before) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireRole(['owner', 'admin']), (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const db = readDb();
    const deliveryFee = Math.round(Number(body.deliveryFee));
    if (!Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 5000) {
      res.status(400).json({ error: 'Delivery fee must be between 0 and 5000' });
      return;
    }
    const supportEmail = cleanString(body.supportEmail, 160);
    if (!isValidEmail(supportEmail)) {
      res.status(400).json({ error: 'Valid support email is required' });
      return;
    }
    const heroImageRaw = cleanString(body.heroImage, 1000);
    if (heroImageRaw && !isSafeUrl(heroImageRaw)) {
      res.status(400).json({ error: 'Valid http(s) hero banner URL is required' });
      return;
    }

    db.settings = {
      promoBarBn: cleanString(body.promoBarBn, 200) || db.settings.promoBarBn,
      promoBarEn: cleanString(body.promoBarEn, 200) || db.settings.promoBarEn,
      hotline: cleanString(body.hotline, 40) || db.settings.hotline,
      deliveryFee,
      supportEmail,
      storeAddressBn: cleanString(body.storeAddressBn, 160) || db.settings.storeAddressBn,
      storeAddressEn: cleanString(body.storeAddressEn, 160) || db.settings.storeAddressEn,
      heroBadgeBn: cleanString(body.heroBadgeBn, 80) || db.settings.heroBadgeBn,
      heroBadgeEn: cleanString(body.heroBadgeEn, 80) || db.settings.heroBadgeEn,
      heroTitleBn: cleanString(body.heroTitleBn, 160) || db.settings.heroTitleBn,
      heroTitleEn: cleanString(body.heroTitleEn, 160) || db.settings.heroTitleEn,
      heroDescBn: cleanString(body.heroDescBn, 360) || db.settings.heroDescBn,
      heroDescEn: cleanString(body.heroDescEn, 360) || db.settings.heroDescEn,
      heroImage: heroImageRaw || db.settings.heroImage,
      chatbotEnabled:
        typeof body.chatbotEnabled === 'boolean' ? body.chatbotEnabled : db.settings.chatbotEnabled,
    };
    writeDb(db);
    res.json({ settings: db.settings });
  });

  // ── Vite Dev Middleware / Production Static Serving ──────────────────────
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrEnabled = process.env.DISABLE_HMR !== 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled,
        ws: hmrEnabled ? undefined : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Projukti server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
