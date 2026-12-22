// Kings Reach Worker: serves the site's static files and a small API.
// /api/status          live server status (Minecraft server list ping), cached for 30 seconds.
// /api/store/checkout  makes a Tebex basket for a player and returns its checkout link.
// /api/auth, /api/me, /api/link, /api/bridge, /api/leaderboard: see portal.js
import { connect } from 'cloudflare:sockets';
import { portal } from './portal.js';

const MC_HOST = '54.39.73.87';
const MC_PORT = 25569;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/status') return status(request, ctx);
    if (url.pathname === '/api/store/checkout') return checkout(request, env, url);
    if (/^\/api\/(auth|me|link|bridge|leaderboard)(\/|$)/.test(url.pathname)) return portal(request, env, url);
    const res = await env.ASSETS.fetch(request);
    return withHeaders(res, url.pathname);
  },
};

function withHeaders(res, path) {
  const h = new Headers(res.headers);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (/\.(webp|jpg|png|svg|woff2)$/.test(path)) h.set('Cache-Control', 'public, max-age=604800');
  else h.set('Cache-Control', 'no-cache');   // pages, CSS and JS: always check for a newer version
  return new Response(res.body, { status: res.status, headers: h });
}

async function status(request, ctx) {
  const cache = caches.default;
  const key = new Request('https://cache.kingsreach.internal/status');
  const hit = await cache.match(key);
  if (hit) return hit;
  let body;
  try {
    const s = await ping(MC_HOST, MC_PORT, 3000);
    body = { online: true, players: s.players?.online ?? 0, max: s.players?.max ?? 0, version: s.version?.name ?? '' };
  } catch (e) {
    body = { online: false, players: 0, max: 0 };
  }
  const res = new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// ---------- Minecraft server list ping ----------
function varint(n) { const out = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; out.push(b); } while (n); return out; }
function packet(id, payload) { const body = [...varint(id), ...payload]; return new Uint8Array([...varint(body.length), ...body]); }
function str(s) { const b = [...new TextEncoder().encode(s)]; return [...varint(b.length), ...b]; }

async function ping(host, port, timeoutMs) {
  const sock = connect({ hostname: host, port });
  const timer = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs));
  const run = (async () => {
    const w = sock.writable.getWriter();
    await w.write(packet(0x00, [...varint(767), ...str(host), (port >> 8) & 0xff, port & 0xff, ...varint(1)]));
    await w.write(packet(0x00, []));
    const r = sock.readable.getReader();
    let buf = new Uint8Array(0);
    const readVar = (b, o) => { let v = 0, s = 0, i = o; for (;;) { if (i >= b.length) return null; const x = b[i++]; v |= (x & 0x7f) << s; if (!(x & 0x80)) return [v, i]; s += 7; if (s > 35) throw new Error('bad varint'); } };
    for (;;) {
      const { value, done } = await r.read();
      if (done) throw new Error('closed');
      const n = new Uint8Array(buf.length + value.length); n.set(buf); n.set(value, buf.length); buf = n;
      const len = readVar(buf, 0); if (!len) continue;
      const [plen, p0] = len; if (buf.length < p0 + plen) continue;
      const id = readVar(buf, p0); const sl = readVar(buf, id[1]);
      const json = new TextDecoder().decode(buf.slice(sl[1], sl[1] + sl[0]));
      return JSON.parse(json);
    }
  })();
  try { return await Promise.race([run, timer]); } finally { try { sock.close(); } catch {} }
}

// ---------- store ----------
// Set TEBEX_TOKEN (the webstore's public token) and each package's ident in wrangler.jsonc vars.
// The token is public by design; no secret is needed to create a basket.
const ITEMS = { courtier: 'PKG_COURTIER', noble: 'PKG_NOBLE', regent: 'PKG_REGENT',
  feast_wardrobe: 'PKG_FEAST_WARDROBE', feast_common: 'PKG_FEAST_COMMON', feast_royal: 'PKG_FEAST_ROYAL', feast_dragon: 'PKG_FEAST_DRAGON' };
const TEBEX = 'https://headless.tebex.io/api';

async function checkout(request, env, url) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let body; try { body = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const username = String(body.username || '').trim();
  const pkg = env[ITEMS[body.item]];
  if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return json({ error: 'Enter a valid Minecraft name.' }, 400);
  if (!ITEMS[body.item]) return json({ error: 'Unknown item.' }, 400);
  if (!env.TEBEX_TOKEN || !pkg) return json({ error: 'The store opens at launch. Join the Discord to hear first.' }, 503);
  const origin = url.origin, tok = encodeURIComponent(env.TEBEX_TOKEN);
  const post = (path, data) => fetch(TEBEX + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
  try {
    const b = await post(`/accounts/${tok}/baskets`, { username, complete_url: `${origin}/store/?thanks`, cancel_url: `${origin}/store/`, complete_auto_redirect: true, custom: { item: body.item } });
    if (!b.ok) throw new Error('basket ' + b.status);
    const ident = (await b.json()).data.ident;
    let a = await post(`/baskets/${ident}/packages`, { package_id: String(pkg), quantity: 1 });
    if (a.status === 404) a = await post(`/accounts/${tok}/${ident}/packages`, { package_id: String(pkg), quantity: 1 });
    if (!a.ok) throw new Error('package ' + a.status);
    const link = (await a.json()).data?.links?.checkout;
    if (!link) throw new Error('no checkout link');
    return json({ url: link });
  } catch (e) {
    console.log('checkout failed', e.message);
    return json({ error: 'Checkout is unavailable right now. Please try again shortly.' }, 502);
  }
}
