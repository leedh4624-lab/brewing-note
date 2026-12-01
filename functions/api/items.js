/**
 * Brewing Note 동기화 API (Cloudflare Pages Functions)
 *
 *   GET  /api/items              → 내 데이터 전체 { items: [{ key, kind, item }] }
 *   POST /api/items { set, del } → 항목 저장 / 삭제
 *
 * 저장소: D1 데이터베이스 (Pages 설정 → 바인딩에서 변수 이름 DB 로 연결)
 * 잠금: 비밀번호. 요청 헤더 x-brew-key 가 Pages 설정의 SYNC_PASSWORD 와 같아야 읽고 쓸 수 있음.
 */

const KINDS = new Set(['beans', 'recipes', 'journals']);
const MAX_OPS = 100;
const MAX_ITEM_BYTES = 200_000;
const OWNER = 'me';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/* 비밀번호 비교: 두 값을 해시해서 길이와 상관없이 같은 시간에 비교 */
async function passwordOk(given, expected) {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(given)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

let tableReady = false;
async function ensureTable(DB) {
  if (tableReady) return;
  await DB.prepare(
    `CREATE TABLE IF NOT EXISTS items (
       owner   TEXT NOT NULL,
       key     TEXT NOT NULL,
       kind    TEXT NOT NULL,
       item    TEXT NOT NULL,
       updated INTEGER NOT NULL,
       PRIMARY KEY (owner, key)
     )`,
  ).run();
  tableReady = true;
}

export async function onRequest({ request, env }) {
  if (!env.SYNC_PASSWORD) return json({ error: 'SYNC_PASSWORD 변수가 설정되지 않았어요 (Pages 설정 → 변수)' }, 500);
  if (!env.DB) return json({ error: 'D1 데이터베이스가 연결되지 않았어요 (Pages 설정 → 바인딩, 이름 DB)' }, 500);

  const given = request.headers.get('x-brew-key') || '';
  if (!given || !(await passwordOk(given, String(env.SYNC_PASSWORD)))) {
    await new Promise((r) => setTimeout(r, 400)); // 비밀번호 마구 넣어보기 늦추기
    return json({ error: '비밀번호가 필요해요' }, 401);
  }

  await ensureTable(env.DB);

  if (request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT key, kind, item FROM items WHERE owner = ?').bind(OWNER).all();
    const items = [];
    for (const r of results || []) {
      try { items.push({ key: r.key, kind: r.kind, item: JSON.parse(r.item) }); } catch { /* 깨진 행은 건너뜀 */ }
    }
    return json({ items });
  }

  if (request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return json({ error: '잘못된 요청이에요' }, 400); }
    const sets = Array.isArray(body?.set) ? body.set : [];
    const dels = Array.isArray(body?.del) ? body.del : [];
    if (sets.length + dels.length > MAX_OPS) return json({ error: `한 번에 ${MAX_OPS}개까지 저장할 수 있어요` }, 400);

    const validKey = (k) => typeof k === 'string' && k.length > 0 && k.length <= 200;
    const now = Date.now();
    const stmts = [];
    for (const s of sets) {
      if (!validKey(s?.key) || !KINDS.has(s?.kind) || !s.item || typeof s.item !== 'object') {
        return json({ error: '잘못된 항목이 있어요' }, 400);
      }
      const text = JSON.stringify(s.item);
      if (text.length > MAX_ITEM_BYTES) return json({ error: '항목 하나가 너무 커요' }, 400);
      stmts.push(
        env.DB.prepare(
          `INSERT INTO items (owner, key, kind, item, updated) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(owner, key) DO UPDATE SET kind = excluded.kind, item = excluded.item, updated = excluded.updated`,
        ).bind(OWNER, s.key, s.kind, text, now),
      );
    }
    for (const k of dels) {
      if (!validKey(k)) return json({ error: '잘못된 삭제 요청이에요' }, 400);
      stmts.push(env.DB.prepare('DELETE FROM items WHERE owner = ? AND key = ?').bind(OWNER, k));
    }
    if (stmts.length) await env.DB.batch(stmts);
    return json({ ok: true });
  }

  return json({ error: '지원하지 않는 요청이에요' }, 405);
}
