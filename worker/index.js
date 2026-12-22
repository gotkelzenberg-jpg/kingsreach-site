// Kings Reach Worker: serves the site's static files and a small API.
// /api/status  live server status (Minecraft server list ping), cached for 30 seconds.
import { connect } from 'cloudflare:sockets';

const MC_HOST = '54.39.73.87';
const MC_PORT = 25569;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/status') return status(request, ctx);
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
  else if (/\.(css|js)$/.test(path)) h.set('Cache-Control', 'public, max-age=3600');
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
