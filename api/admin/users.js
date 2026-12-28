// Admin-only user management.
//   GET  → the user directory (env-listed admins merged in, marked locked)
//   POST → { email, role?, status? } creates or updates a record.
// Guard rails: you cannot edit your own record, and ADMIN_EMAILS accounts are
// locked (always admin, always active) so the lab cannot lock itself out.

import { requireAdmin, adminEmails } from '../_lib/auth.js';
import { directoryConfigured, loadUsers, saveUsers } from '../_lib/store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method === 'GET') {
    let users = null;
    try { users = await loadUsers(); } catch { return res.status(502).json({ error: 'store_unavailable' }); }
    const locked = adminEmails();
    const out = {};
    for (const email of locked)
      out[email] = { email, role: 'admin', status: 'active', locked: true, name: '', created: null, lastSeen: null };
    for (const [email, r] of Object.entries(users || {})) {
      const isLocked = locked.includes(email);
      out[email] = {
        email,
        role: isLocked ? 'admin' : (r.role === 'admin' ? 'admin' : 'client'),
        status: isLocked ? 'active' : (r.status === 'suspended' ? 'suspended' : 'active'),
        locked: isLocked,
        name: r.name || '', created: r.created || null, lastSeen: r.lastSeen || null
      };
    }
    return res.status(200).json({
      configured: directoryConfigured(),
      self: admin.email,
      users: Object.values(out).sort((a, b) => a.email.localeCompare(b.email))
    });
  }

  if (req.method === 'POST') {
    if (!directoryConfigured()) return res.status(503).json({ error: 'store_not_configured' });
    const { email, role, status } = req.body || {};
    const e = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 254) return res.status(400).json({ error: 'bad_email' });
    if (e === admin.email) return res.status(400).json({ error: 'cannot_edit_self' });
    if (adminEmails().includes(e)) return res.status(400).json({ error: 'locked_admin' });
    if (role !== undefined && role !== 'client' && role !== 'admin') return res.status(400).json({ error: 'bad_role' });
    if (status !== undefined && status !== 'active' && status !== 'suspended') return res.status(400).json({ error: 'bad_status' });

    let users;
    try { users = await loadUsers(); } catch { return res.status(502).json({ error: 'store_unavailable' }); }
    const rec = users[e] || { role: 'client', status: 'active', name: '', picture: '', created: new Date().toISOString().slice(0, 10), lastSeen: null };
    if (role !== undefined) rec.role = role;
    if (status !== undefined) rec.status = status;
    users[e] = rec;
    try { await saveUsers(users); } catch { return res.status(502).json({ error: 'store_unavailable' }); }
    return res.status(200).json({ user: { email: e, role: rec.role, status: rec.status, locked: false, name: rec.name || '', created: rec.created, lastSeen: rec.lastSeen } });
  }

  return res.status(405).json({ error: 'method_not_allowed' });
}
