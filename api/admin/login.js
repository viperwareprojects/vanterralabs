import { requireAdmin } from '../_lib/auth.js';

// Gate check for the certificate console, plus a config sanity readout so
// misconfiguration shows up before the first issue. Access is the site's
// Google admin session (ADMIN_EMAILS / admin role) — no separate password.
export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  if (!(await requireAdmin(req, res))) return;
  return res.status(200).json({ ok: true, env: { DATABASE_URL: !!process.env.DATABASE_URL } });
}
