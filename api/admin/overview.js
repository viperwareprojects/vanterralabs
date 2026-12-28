// Admin-only operations snapshot. This is the server-side role gate: the
// /admin page is public HTML, but everything it shows comes from here, and
// this returns 401/403 unless the resolved role is admin.

import { requireAdmin, adminEmails } from '../_lib/auth.js';
import { directoryConfigured, loadUsers } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  res.setHeader('Cache-Control', 'no-store');

  const user = await requireAdmin(req, res);
  if (!user) return;

  let directoryUsers = null;
  if (directoryConfigured()) {
    try { directoryUsers = Object.keys(await loadUsers()).length; } catch { directoryUsers = null; }
  }

  return res.status(200).json({
    operator: { email: user.email, name: user.name, since: user.since },
    adminsConfigured: adminEmails().length,
    screeningConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    directory: { configured: directoryConfigured(), users: directoryUsers },
    // Portal backend not built yet — these go live when requests/COAs get a datastore.
    queues: { requests: null, screenings: null, certificates: null },
    generatedAt: new Date().toISOString()
  });
}
