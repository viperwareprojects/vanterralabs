import { randomBytes, createHash } from 'node:crypto';
import { requireAdmin } from '../_lib/auth.js';
import { db, publicReport } from '../_lib/db.js';

// Report IDs: random, non-sequential, unambiguous alphabet (no 0/O/1/I/L).
const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newReportId() {
  const bytes = randomBytes(8);
  let s = '';
  for (const b of bytes) s += ID_ALPHABET[b % ID_ALPHABET.length];
  return `VTL-${s}`;
}

class BadInput extends Error {}

function b64ToBuffer(s, label, maxBytes) {
  if (typeof s !== 'string' || !s) throw new BadInput(`${label} is required`);
  const buf = Buffer.from(s.replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) throw new BadInput(`${label} is empty`);
  if (buf.length > maxBytes) throw new BadInput(`${label} is too large (${buf.length} bytes; max ${maxBytes})`);
  return buf;
}

// POST — issue a certificate. The PDF, its page-1 image and the results are
// stored in Postgres; the PDF's SHA-256 is what the verify page checks against.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!(await requireAdmin(req, res))) return;

  try {
    const { panel, results, pdfBase64, pngBase64 } = req.body || {};
    const kind = req.body?.kind === 'provisioned' ? 'provisioned' : 'standard';
    const field = k => (kind === 'provisioned' ? String(req.body?.[k] || '').trim() : null);
    const resellerName = field('reseller_name');
    const resellerLot = field('reseller_lot');
    const sourceReportId = field('source_report_id')?.toUpperCase() ?? null;
    const sourceLot = field('source_lot');
    const supersedes = req.body?.supersedes ? String(req.body.supersedes).trim().toUpperCase() : null;

    // --- validate ---
    if (typeof panel !== 'string' || !panel.trim() || panel.length > 60)
      throw new BadInput('panel is required (max 60 chars)');
    if (results == null || typeof results !== 'object')
      throw new BadInput('results must be a JSON object or array');
    if (JSON.stringify(results).length > 100_000)
      throw new BadInput('results JSON too large (max 100 KB)');

    const pdf = b64ToBuffer(pdfBase64, 'PDF', 3_000_000);
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new BadInput('file does not look like a PDF');
    const png = b64ToBuffer(pngBase64, 'PNG', 2_000_000);
    if (png.length < 4 || png.readUInt32BE(0) !== 0x89504e47)
      throw new BadInput('preview image does not look like a PNG');

    // A caller may bring a pre-allocated report id (lab console / /api/allocate);
    // otherwise one is generated. The primary key makes duplicates impossible.
    const requested = req.body?.report_id ? String(req.body.report_id).trim().toUpperCase() : null;
    if (requested && !/^VTL-[A-Z0-9-]{4,20}$/.test(requested))
      throw new BadInput('report_id must look like VTL-XXXXXXXX');

    const sql = await db();

    if (supersedes) {
      const [old] = await sql`SELECT report_id, status FROM reports WHERE report_id = ${supersedes}`;
      if (!old) throw new BadInput(`supersedes: report ${supersedes} not found`);
      if (old.status !== 'valid') throw new BadInput(`supersedes: report ${old.report_id} is ${old.status}, not valid`);
    }

    if (kind === 'provisioned') {
      if (!resellerName || !resellerLot)
        throw new BadInput('provisioned: reseller_name and reseller_lot are required');
      if (!sourceReportId)
        throw new BadInput('provisioned: source_report_id is required (the real test this derives from)');
      const [src] = await sql`SELECT report_id FROM reports WHERE report_id = ${sourceReportId}`;
      if (!src) throw new BadInput(`provisioned: source report ${sourceReportId} not found — it must be a real test in the system`);
    }

    const sha256 = createHash('sha256').update(pdf).digest('hex');

    for (let attempt = 0; ; attempt++) {
      const reportId = requested || newReportId();
      const insert = sql`INSERT INTO reports
        (report_id, panel, results, sha256, status, supersedes, pdf_data_b64, png_data_b64,
         kind, reseller_name, reseller_lot, source_report_id, source_lot)
        VALUES (${reportId}, ${panel.trim()}, ${JSON.stringify(results)}::jsonb, ${sha256}, 'valid', ${supersedes},
                ${pdf.toString('base64')}, ${png.toString('base64')},
                ${kind}, ${resellerName}, ${resellerLot}, ${sourceReportId}, ${sourceLot})
        RETURNING *`;
      // Issue + supersede commit together, so there is never a half-issued report.
      const steps = [insert];
      if (supersedes) steps.push(sql`UPDATE reports SET status = 'superseded', superseded_by = ${reportId}
        WHERE report_id = ${supersedes} AND status = 'valid'`);
      try {
        const [rows] = await sql.transaction(steps);
        return res.status(200).json({ ok: true, report: publicReport(rows[0]) });
      } catch (e) {
        if (!/duplicate key/i.test(String(e.message))) throw e;
        if (requested) return res.status(409).json({ error: `report id ${requested} is already used` });
        if (attempt === 2) throw e;
      }
    }
  } catch (e) {
    return res.status(e instanceof BadInput ? 400 : 500).json({ error: String(e?.message || e).slice(0, 500) });
  }
}
