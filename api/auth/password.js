// Email + password sign-in and sign-up, alongside Google sign-in.
// POST { action: "signup"|"signin", email, password, name? }
//
// Password accounts live in the same KV user directory as Google accounts
// (the hash goes in the record's `pass` field, which no read API ever
// returns), so this endpoint requires both SESSION_SECRET and a configured
// store. Hashing is scrypt with a per-user salt (see _lib/auth.js).
//
// Security notes:
// - Emails here are NOT verified (we don't send mail yet). Because the role
//   system elevates ADMIN_EMAILS automatically, password auth is refused
//   outright for those addresses — lab staff must use Google, otherwise
//   anyone could register a staff email and walk straight into /admin.
// - An email that already signed in with Google can't be claimed with a
//   password for the same reason: without verification that would be an
//   account takeover. (Signing in with Google on a password account is fine —
//   Google proves ownership of the email.)
// - Failed sign-ins are counted in the user record: after 8 misses the
//   account is throttled for 15 minutes.

import {
  sessionConfigured, createSessionToken, sessionCookie, adminEmails,
  resolveUser, hashPassword, verifyPassword
} from '../_lib/auth.js';
import { directoryConfigured, loadUsers, saveUsers } from '../_lib/store.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 200;
const FAIL_LIMIT = 8;
const FAIL_WINDOW_MS = 15 * 60 * 1000;

const today = () => new Date().toISOString().slice(0, 10);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!sessionConfigured() || !directoryConfigured())
    return res.status(503).json({ error: 'not_configured' });

  const { action, email: rawEmail, password, name: rawName } = req.body || {};
  const email = String(rawEmail || '').trim().toLowerCase();
  if (action !== 'signup' && action !== 'signin') return res.status(400).json({ error: 'bad_action' });
  if (!EMAIL_RE.test(email) || email.length > 254) return res.status(400).json({ error: 'bad_email' });
  if (typeof password !== 'string' || password.length > MAX_PASSWORD)
    return res.status(400).json({ error: 'bad_password' });
  if (password.length < MIN_PASSWORD)
    // on signin a too-short password can never match, so don't leak which rule tripped
    return action === 'signup'
      ? res.status(400).json({ error: 'weak_password' })
      : res.status(401).json({ error: 'invalid_credentials' });
  if (adminEmails().includes(email)) return res.status(403).json({ error: 'admin_google_only' });

  let users;
  try { users = await loadUsers(); } catch { return res.status(502).json({ error: 'store_unavailable' }); }
  const rec = users[email];

  if (action === 'signup') {
    if (rec) {
      if (rec.pass) return res.status(409).json({ error: 'account_exists' });
      if (rec.role === 'admin') return res.status(403).json({ error: 'admin_google_only' });
      if (rec.status === 'suspended') return res.status(403).json({ error: 'suspended' });
      if (rec.lastSeen) return res.status(409).json({ error: 'google_account' });
      // otherwise: a record an admin pre-added that never signed in — claim it
    }
    const name = typeof rawName === 'string' ? rawName.trim().slice(0, 120) : '';
    users[email] = {
      ...(rec || {}),
      role: 'client',
      status: 'active',
      name: name || (rec && rec.name) || '',
      picture: (rec && rec.picture) || '',
      created: (rec && rec.created) || today(),
      lastSeen: new Date().toISOString(),
      pass: await hashPassword(password)
    };
    try { await saveUsers(users); } catch { return res.status(502).json({ error: 'store_unavailable' }); }
    return respondSignedIn(res, email, users[email]);
  }

  // --- signin ---
  if (!rec || !rec.pass) {
    // burn a hash anyway so unknown emails take as long as wrong passwords
    await verifyPassword(password, 'scrypt:AAAAAAAAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    return res.status(401).json({ error: 'invalid_credentials' });
  }

  const fail = rec.pwFail && typeof rec.pwFail.n === 'number' ? rec.pwFail : null;
  const inWindow = fail && Date.now() - (fail.t || 0) < FAIL_WINDOW_MS;
  if (fail && inWindow && fail.n >= FAIL_LIMIT)
    return res.status(429).json({ error: 'too_many_attempts' });

  if (!(await verifyPassword(password, rec.pass))) {
    rec.pwFail = { n: inWindow ? fail.n + 1 : 1, t: Date.now() };
    try { await saveUsers(users); } catch { /* throttle bookkeeping is best-effort */ }
    return res.status(401).json({ error: 'invalid_credentials' });
  }

  if (rec.status === 'suspended') return res.status(403).json({ error: 'suspended' });

  delete rec.pwFail;
  rec.lastSeen = new Date().toISOString();
  try { await saveUsers(users); } catch { /* lastSeen update is best-effort */ }
  return respondSignedIn(res, email, rec);
}

async function respondSignedIn(res, email, rec) {
  const user = { email, name: rec.name || '', picture: rec.picture || '' };
  res.setHeader('Set-Cookie', sessionCookie(createSessionToken(user)));
  const resolved = await resolveUser({ ...user, since: rec.created || today() });
  return res.status(200).json({ user: resolved });
}
