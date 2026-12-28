// Shared session + role helpers for the auth endpoints. Not exposed as a route
// (Vercel ignores underscore-prefixed paths inside /api).
//
// Sessions are a compact HMAC-SHA256-signed token in an HttpOnly cookie:
//   base64url(JSON payload) + "." + base64url(hmac(payload))
// The role is never stored in the token — it is recomputed from ADMIN_EMAILS on
// every request, so promoting/demoting an email takes effect immediately.

import crypto from 'node:crypto';
import { loadUsers, directoryConfigured } from './store.js';

const COOKIE = 'vtl_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const secret = () => process.env.SESSION_SECRET || '';

export const configured = () => Boolean(process.env.GOOGLE_CLIENT_ID && secret());
export const sessionConfigured = () => Boolean(secret());

// --- password hashing (scrypt, per-user random salt) ---
// Stored in the user directory as "scrypt:<salt b64url>:<hash b64url>".

const SCRYPT = { N: 16384, r: 8, p: 1 };
const scrypt = (password, salt) => new Promise((resolve, reject) =>
  crypto.scrypt(password, salt, 32, SCRYPT, (err, key) => err ? reject(err) : resolve(key)));

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return 'scrypt:' + salt.toString('base64url') + ':' + key.toString('base64url');
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, saltB64, hashB64] = stored.split(':');
  if (scheme !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expect = Buffer.from(hashB64, 'base64url');
  const key = await scrypt(password, Buffer.from(saltB64, 'base64url'));
  return key.length === expect.length && crypto.timingSafeEqual(key, expect);
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
}

export function roleFor(email) {
  return adminEmails().includes(String(email || '').toLowerCase()) ? 'admin' : 'client';
}

export function createSessionToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    e: user.email, n: user.name || '', p: user.picture || '', iat: now, exp: now + MAX_AGE
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}

export function readSession(req) {
  if (!secret()) return null;
  const pair = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  if (!pair) return null;
  const token = pair.slice(COOKIE.length + 1);
  const dot = token.lastIndexOf('.');
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const sig = Buffer.from(token.slice(dot + 1));
  const expect = Buffer.from(crypto.createHmac('sha256', secret()).update(payload).digest('base64url'));
  if (sig.length !== expect.length || !crypto.timingSafeEqual(sig, expect)) return null;
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
  if (!data || typeof data.e !== 'string' || !data.e || typeof data.exp !== 'number') return null;
  if (data.exp < Date.now() / 1000) return null;
  return {
    email: data.e,
    name: typeof data.n === 'string' ? data.n : '',
    picture: typeof data.p === 'string' ? data.p : '',
    since: new Date((data.iat || 0) * 1000).toISOString().slice(0, 10),
    role: roleFor(data.e)
  };
}

/**
 * Overlay the user-directory record on the cookie identity to get the
 * effective role ("user type": client|admin) and access level
 * (active|suspended). ADMIN_EMAILS always wins: those accounts are admin and
 * cannot be suspended or demoted, so the lab can never lock itself out.
 */
export async function resolveUser(sessionUser) {
  if (!sessionUser) return null;
  const envAdmin = adminEmails().includes(sessionUser.email);
  let rec = null;
  if (directoryConfigured()) {
    try { rec = (await loadUsers())[sessionUser.email] || null; }
    catch { rec = null; } // store down → fall back to env-derived role
  }
  return {
    ...sessionUser,
    role: envAdmin || (rec && rec.role === 'admin') ? 'admin' : 'client',
    status: !envAdmin && rec && rec.status === 'suspended' ? 'suspended' : 'active',
    locked: envAdmin
  };
}

/** Gate an admin API: returns the resolved admin user, or sends 401/403 and returns null. */
export async function requireAdmin(req, res) {
  const user = await resolveUser(readSession(req));
  if (!user || user.status === 'suspended') { res.status(401).json({ error: 'signed_out' }); return null; }
  if (user.role !== 'admin') { res.status(403).json({ error: 'forbidden' }); return null; }
  return user;
}

export function sessionCookie(token) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}
