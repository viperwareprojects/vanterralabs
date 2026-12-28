import { requireAdmin } from '../_lib/auth.js';
import { db, publicReport } from '../_lib/db.js';

// GET — recent reports for the admin table (no raw file payloads).
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  if (!(await requireAdmin(req, res))) return;
  try {
    const sql = await db();
    const rows = await sql`SELECT report_id, panel, results, sha256, status, superseded_by, supersedes, created_at,
      kind, reseller_name, reseller_lot, source_report_id, source_lot FROM reports ORDER BY created_at DESC LIMIT 200`;
    // Admin-only view: attach the private manufacturer mapping (never exposed by /api/verify).
    const reports = rows.map(r => ({
      ...publicReport(r),
      source_report_id: r.source_report_id ?? null,
      source_lot: r.source_lot ?? null,
    }));
    return res.status(200).json({ reports });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e).slice(0, 300) });
  }
}
