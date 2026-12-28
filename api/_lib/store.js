// User directory persistence. Uses the Upstash Redis REST API (what the
// Vercel Marketplace "Upstash for Redis" integration injects as
// KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_*) via plain
// fetch — no npm dependency. The whole directory lives in one JSON document,
// which is fine at this scale; move to per-user keys if it ever grows.

const kvUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const kvToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

export const directoryConfigured = () => Boolean(kvUrl() && kvToken());

const KEY = 'vtl:users';

async function cmd(arr) {
  const r = await fetch(kvUrl(), {
    method: 'POST',
    headers: { authorization: 'Bearer ' + kvToken(), 'content-type': 'application/json' },
    body: JSON.stringify(arr)
  });
  if (!r.ok) throw new Error('kv_http_' + r.status);
  const d = await r.json();
  if (d.error) throw new Error('kv_' + d.error);
  return d.result;
}

/** @returns {Promise<object|null>} email → record map, or null when no store is configured */
export async function loadUsers() {
  if (!directoryConfigured()) return null;
  const raw = await cmd(['GET', KEY]);
  if (!raw) return {};
  try { const u = JSON.parse(raw); return u && typeof u === 'object' && !Array.isArray(u) ? u : {}; }
  catch { return {}; }
}

export async function saveUsers(users) {
  await cmd(['SET', KEY, JSON.stringify(users)]);
}
