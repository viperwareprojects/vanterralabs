import { randomBytes } from 'node:crypto';
import { db } from './_lib/db.js';

// POST { kinds: ["report","lot"] } → { report, lot }
// Allocates lab identifiers atomically: each value is INSERTed into
// allocated_ids under a primary key, so the database guarantees the same
// report or lot number can never be handed out twice (report ids are also
// checked against already-issued certificates).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L lookalikes
const rand = n => Array.from(randomBytes(n), b => ALPHABET[b % ALPHABET.length]).join('');

const gen = {
  report: () => `VTL-${rand(8)}`,
  lot: () => {
    const d = new Date();
    const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    return `VTL-${ymd}-${rand(3)}`;
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const kinds = Array.isArray(req.body?.kinds) ? req.body.kinds : ['report', 'lot'];
    if (kinds.length > 4 || kinds.some(k => !gen[k])) return res.status(400).json({ error: 'bad kinds' });
    const sql = await db();
    const out = {};
    for (const kind of kinds) {
      let value = null;
      for (let attempt = 0; attempt < 6 && value == null; attempt++) {
        const candidate = gen[kind]();
        if (kind === 'report') {
          const taken = await sql`SELECT 1 FROM reports WHERE report_id = ${candidate}`;
          if (taken.length) continue;
        }
        const ins = await sql`INSERT INTO allocated_ids (kind, value) VALUES (${kind}, ${candidate})
                              ON CONFLICT DO NOTHING RETURNING value`;
        if (ins.length) value = ins[0].value;
      }
      if (value == null) return res.status(500).json({ error: `could not allocate a unique ${kind} id` });
      out[kind] = value;
    }
    return res.status(200).json(out);
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e).slice(0, 300) });
  }
}
