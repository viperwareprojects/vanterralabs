// Google sign-in / sign-up. The page posts the Google Identity Services ID
// token (credential); we verify it with Google's tokeninfo endpoint (which
// checks the signature server-side), confirm it was minted for OUR client id,
// then set a signed HttpOnly session cookie. First sign-in doubles as sign-up:
// there is no separate registration step with Google accounts.
//
// Required Vercel env vars: GOOGLE_CLIENT_ID, SESSION_SECRET.
// Optional: ADMIN_EMAILS (comma-separated) — those accounts get the admin role.

import { configured, createSessionToken, sessionCookie, roleFor, resolveUser } from '../_lib/auth.js';
import { loadUsers, saveUsers } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!configured()) return res.status(503).json({ error: 'not_configured' });

  const { credential } = req.body || {};
  if (!credential || typeof credential !== 'string' || credential.length > 4096)
    return res.status(400).json({ error: 'bad_credential' });

  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
    if (!r.ok) return res.status(401).json({ error: 'invalid_token' });
    const t = await r.json();

    const issOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
    if (t.aud !== process.env.GOOGLE_CLIENT_ID || !issOk || t.email_verified !== 'true' || !t.email)
      return res.status(401).json({ error: 'invalid_token' });

    const user = {
      email: String(t.email).toLowerCase(),
      name: typeof t.name === 'string' ? t.name.slice(0, 120) : '',
      picture: typeof t.picture === 'string' && /^https:\/\//.test(t.picture) ? t.picture.slice(0, 500) : ''
    };

    // Upsert into the user directory (when a KV store is configured): first
    // sign-in creates the record, later sign-ins refresh name/picture/lastSeen.
    // Suspended accounts are refused before any cookie is set.
    const envAdmin = roleFor(user.email) === 'admin';
    try {
      const users = await loadUsers();
      if (users) {
        const rec = users[user.email];
        if (rec && rec.status === 'suspended' && !envAdmin)
          return res.status(403).json({ error: 'suspended' });
        users[user.email] = {
          ...rec, // keep fields other flows own (e.g. a password hash set via /api/auth/password)
          role: envAdmin ? 'admin' : (rec && rec.role === 'admin' ? 'admin' : 'client'),
          status: rec && rec.status === 'suspended' && !envAdmin ? 'suspended' : 'active',
          name: user.name || (rec && rec.name) || '', picture: user.picture,
          created: (rec && rec.created) || new Date().toISOString().slice(0, 10),
          lastSeen: new Date().toISOString()
        };
        await saveUsers(users);
      }
    } catch { /* directory unavailable → continue stateless; roles fall back to ADMIN_EMAILS */ }

    res.setHeader('Set-Cookie', sessionCookie(createSessionToken(user)));
    const resolved = await resolveUser({ ...user, since: new Date().toISOString().slice(0, 10) });
    return res.status(200).json({ user: resolved });
  } catch {
    return res.status(502).json({ error: 'verify_failed' });
  }
}
