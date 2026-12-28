// Who am I? Returns the current session (if any) with the effective role and
// access level from the user directory, plus whether Google sign-in is
// configured and the public client id the page needs to render the button.

import { configured, sessionConfigured, readSession, resolveUser } from '../_lib/auth.js';
import { directoryConfigured } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  res.setHeader('Cache-Control', 'no-store');
  const user = await resolveUser(readSession(req));
  return res.status(200).json({
    configured: configured(),
    clientId: process.env.GOOGLE_CLIENT_ID || null,
    // email+password auth needs a session secret and the KV user directory
    passwordAuth: sessionConfigured() && directoryConfigured(),
    // a suspended account reads as signed out, with a flag so pages can say why
    user: user && user.status !== 'suspended' ? user : null,
    suspended: Boolean(user && user.status === 'suspended')
  });
}
