import { db } from './_lib/db.js';

// Public file download: GET /api/certificate?id=VTL-XXXXXXXX[&type=png]
// Serves the issued PDF byte-for-byte (its SHA-256 is the published fingerprint),
// or the page-1 preview image with type=png.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });

  const id = String(req.query?.id || '').trim().toUpperCase();
  if (!/^VTL-[A-Z0-9-]{3,20}$/.test(id)) return res.status(400).json({ error: 'bad_id' });
  const png = req.query?.type === 'png';

  try {
    const sql = await db();
    const [row] = png
      ? await sql`SELECT png_data_b64 AS data FROM reports WHERE report_id = ${id}`
      : await sql`SELECT pdf_data_b64 AS data FROM reports WHERE report_id = ${id}`;
    if (!row?.data) return res.status(404).json({ error: 'not_found' });

    res.setHeader('content-type', png ? 'image/png' : 'application/pdf');
    res.setHeader('content-disposition', `inline; filename="${id}.${png ? 'png' : 'pdf'}"`);
    res.setHeader('cache-control', 'public, max-age=3600');
    return res.status(200).send(Buffer.from(row.data, 'base64'));
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e).slice(0, 300) });
  }
}
