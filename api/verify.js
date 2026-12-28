import { db, publicReport } from './_lib/db.js';

// Public lookup: GET /api/verify?id=VTL-XXXXXXXX
// Returns the stored report. Files are served by /api/certificate.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });

  const id = String(req.query?.id || '').trim().toUpperCase();
  if (!/^VTL-[A-Z0-9-]{3,20}$/.test(id)) return res.status(400).json({ error: 'bad_id' });

  try {
    const sql = await db();
    const [row] = await sql`SELECT report_id, panel, results, sha256, status, superseded_by, supersedes, created_at,
      kind, reseller_name, reseller_lot FROM reports WHERE report_id = ${id}`;
    if (!row) return res.status(404).json({ error: 'not_found' });

    res.setHeader('cache-control', 'public, max-age=0, s-maxage=30');
    return res.status(200).json({ report: publicReport(row) });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e).slice(0, 300) });
  }
}
