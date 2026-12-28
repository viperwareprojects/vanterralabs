import { db } from './_lib/db.js';

// POST — save a quote request from the submit page.
// Body: { name, email, items, summary }
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  try {
    const { name, email, items, summary } = req.body || {};
    const n = String(name || '').trim().slice(0, 200);
    const e = String(email || '').trim().slice(0, 200);
    if (!n) return res.status(400).json({ error: 'name is required' });
    if (!/.+@.+\..+/.test(e)) return res.status(400).json({ error: 'a valid email is required' });

    if (items != null && (!Array.isArray(items) || JSON.stringify(items).length > 50_000))
      return res.status(400).json({ error: 'items must be a reasonable JSON array' });
    const sum = summary != null ? String(summary).slice(0, 10_000) : null;

    const sql = await db();
    const rows = await sql`INSERT INTO requests (name, email, items, summary)
      VALUES (${n}, ${e}, ${items ? JSON.stringify(items) : null}::jsonb, ${sum})
      RETURNING id, created_at`;
    return res.status(201).json({ ok: true, id: String(rows[0].id) });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e).slice(0, 300) });
  }
}
