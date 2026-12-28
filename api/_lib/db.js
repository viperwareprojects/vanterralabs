// Neon (Vercel Postgres) over HTTP — no pooling needed in serverless.
import { neon } from '@neondatabase/serverless';

let schemaReady = null;

export async function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured');
  const sql = neon(url);
  if (!schemaReady) schemaReady = ensureSchema(sql).catch(e => { schemaReady = null; throw e; });
  await schemaReady;
  return sql;
}

async function ensureSchema(sql) {
  /* reseller_* are public (the reseller's own branding on a white-label COA);
     source_* are the private manufacturer mapping (admin-only, never returned
     by the public lookup). The issued PDF and its page-1 image live in the row. */
  await sql`
    CREATE TABLE IF NOT EXISTS reports (
      report_id         text PRIMARY KEY,
      panel             text NOT NULL,
      results           jsonb NOT NULL,
      sha256            text NOT NULL,
      status            text NOT NULL DEFAULT 'valid',
      superseded_by     text,
      supersedes        text,
      pdf_data_b64      text NOT NULL,
      png_data_b64      text NOT NULL,
      kind              text NOT NULL DEFAULT 'standard',
      reseller_name     text,
      reseller_lot      text,
      source_report_id  text,
      source_lot        text,
      created_at        timestamptz NOT NULL DEFAULT now()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS allocated_ids (
      kind       text NOT NULL,
      value      text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (kind, value)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS requests (
      id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name           text,
      email          text,
      items          jsonb,
      summary        text,
      created_at     timestamptz NOT NULL DEFAULT now()
    )`;
}

/** Columns safe to return to clients: no raw file payloads, and never
    source_report_id / source_lot — the manufacturer stays private. */
export const REPORT_COLS = [
  'report_id', 'panel', 'results', 'sha256', 'status', 'superseded_by', 'supersedes',
  'created_at', 'kind', 'reseller_name', 'reseller_lot',
];

export function publicReport(row) {
  if (!row) return null;
  const out = {};
  for (const c of REPORT_COLS) out[c] = row[c] ?? null;
  return out;
}
