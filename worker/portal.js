// Discord sign-in, Minecraft account linking, the player portal API and the game server bridge.
//
// Secrets (set in Cloudflare, never in this repo): DISCORD_CLIENT_SECRET, SESSION_SECRET (or SESSION_KEY), BRIDGE_KEY.
// Vars (wrangler.jsonc): DISCORD_CLIENT_ID.  Database binding: DB (D1).
//
// /api/auth/discord           start Discord sign-in           /api/auth/discord/callback  finish it
// /api/auth/logout   POST     sign out                        /api/me                     who is signed in, and their player
// /api/link/confirm  POST     {code} link the signed-in user  /api/link/unlink   POST     remove the link
// /api/bridge/code   POST     (server) register a /link code  /api/bridge/stats  POST     (server) player stats
// /api/bridge/links  POST     (server) linked Discord accounts, for the bot
// /api/bridge/reset  POST     (server) {confirm:'wipe'} empty the leaderboard after a launch wipe
// /api/leaderboard            top players, for the site

const SESSION_DAYS = 30;
const enc = new TextEncoder();

const json = (o, status = 200, extra = {}) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });

export async function portal(request, env, url) {
  const p = url.pathname;
  try {
    if (p.startsWith('/api/bridge/')) return await bridge(request, env, p);
    if (p === '/api/leaderboard') return await leaderboard(env);
    if (!env.DB || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !(env.SESSION_SECRET || env.SESSION_KEY))
      return json({ error: 'The player portal opens soon.' }, 503);
    if (p === '/api/auth/discord') return start(request, env, url);
    if (p === '/api/auth/discord/callback') return await callback(request, env, url);
    if (p === '/api/auth/logout' && request.method === 'POST') return logout(request, env);
    if (p === '/api/me') return await me(request, env);
    if (p === '/api/link/confirm' && request.method === 'POST') return await confirm(request, env);
    if (p === '/api/link/unlink' && request.method === 'POST') return await unlink(request, env);
    return json({ error: 'Not found' }, 404);
  } catch (e) {
    console.log('portal error', p, e.stack || e.message);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

// ---------------------------------------------------------------- crypto helpers

const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', key, enc.encode(text));
}

function same(a, b) {   // constant-time string compare
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function cookies(request) {
  const out = {};
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

const cookie = (name, value, maxAge) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function makeSession(env, discordId) {
  const body = b64u(enc.encode(JSON.stringify({ d: discordId, e: Date.now() + SESSION_DAYS * 864e5 })));
  return body + '.' + b64u(await hmac((env.SESSION_SECRET || env.SESSION_KEY), body));
}

async function session(request, env) {
  const raw = cookies(request).kr_s;
  if (!raw || !raw.includes('.')) return null;
  const [body, sig] = raw.split('.');
  if (!same(sig, b64u(await hmac((env.SESSION_SECRET || env.SESSION_KEY), body)))) return null;
  try {
    const s = JSON.parse(new TextDecoder().decode(unb64u(body)));
    return s.e > Date.now() ? s.d : null;
  } catch { return null; }
}

// Only same-site POSTs may change anything.
function sameOrigin(request, env) {
  const o = request.headers.get('Origin');
  return !o || o === new URL(request.url).origin;
}

// ---------------------------------------------------------------- Discord sign-in

function start(request, env, url) {
  const state = b64u(crypto.getRandomValues(new Uint8Array(18)));
  const back = url.searchParams.get('code') ? `?code=${encodeURIComponent(url.searchParams.get('code'))}` : '';
  const q = new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID, response_type: 'code', scope: 'identify', prompt: 'none',
    redirect_uri: `${url.origin}/api/auth/discord/callback`, state,
  });
  return new Response(null, {
    status: 302,
    headers: [
      ['Location', `https://discord.com/oauth2/authorize?${q}`],
      ['Set-Cookie', cookie('kr_st', state, 600)],
      ['Set-Cookie', cookie('kr_back', encodeURIComponent(back), 600)],
      ['Cache-Control', 'no-store'],
    ],
  });
}

async function callback(request, env, url) {
  const c = cookies(request);
  const fail = (why) => Response.redirect(`${url.origin}/portal/?error=${encodeURIComponent(why)}`, 302);
  if (url.searchParams.get('error')) return fail('Sign-in was cancelled.');
  const state = url.searchParams.get('state'), code = url.searchParams.get('code');
  if (!state || !c.kr_st || !same(state, c.kr_st) || !code) return fail('Sign-in expired. Please try again.');

  const tok = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code', code, redirect_uri: `${url.origin}/api/auth/discord/callback`,
    }),
  });
  if (!tok.ok) return fail('Discord sign-in failed. Please try again.');
  const { access_token } = await tok.json();
  const meRes = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${access_token}` } });
  if (!meRes.ok) return fail('Could not read your Discord profile.');
  const u = await meRes.json();

  const now = Date.now();
  await env.DB.prepare(`INSERT INTO users (discord_id, username, global_name, avatar, created, last_login) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
    ON CONFLICT(discord_id) DO UPDATE SET username = ?2, global_name = ?3, avatar = ?4, last_login = ?5`)
    .bind(u.id, u.username, u.global_name || null, u.avatar || null, now).run();

  let back = '';
  try { back = decodeURIComponent(c.kr_back || ''); } catch {}
  if (!/^(\?code=[A-Z0-9]{6})?$/i.test(back)) back = '';
  return new Response(null, {
    status: 302,
    headers: [
      ['Location', `${url.origin}/portal/${back}`],
      ['Set-Cookie', cookie('kr_s', await makeSession(env, u.id), SESSION_DAYS * 86400)],
      ['Set-Cookie', cookie('kr_st', '', 0)],
      ['Set-Cookie', cookie('kr_back', '', 0)],
      ['Cache-Control', 'no-store'],
    ],
  });
}

function logout(request, env) {
  if (!sameOrigin(request, env)) return json({ error: 'Forbidden' }, 403);
  return json({ ok: true }, 200, { 'Set-Cookie': cookie('kr_s', '', 0) });
}

// ---------------------------------------------------------------- portal

async function me(request, env) {
  const id = await session(request, env);
  if (!id) return json({ signedIn: false });
  const user = await env.DB.prepare('SELECT discord_id, username, global_name, avatar, mc_uuid FROM users WHERE discord_id = ?').bind(id).first();
  if (!user) return json({ signedIn: false }, 200, { 'Set-Cookie': cookie('kr_s', '', 0) });
  let player = null;
  if (user.mc_uuid) {
    player = await env.DB.prepare('SELECT * FROM players WHERE uuid = ?').bind(user.mc_uuid).first();
    if (player) {
      try { player.titles = JSON.parse(player.titles || '[]'); } catch { player.titles = []; }
      const rank = await env.DB.prepare('SELECT COUNT(*) + 1 AS n FROM players WHERE balance > ?').bind(player.balance).first();
      player.wealthRank = rank?.n ?? null;
    }
  }
  return json({
    signedIn: true,
    discord: {
      id: user.discord_id, name: user.global_name || user.username, username: user.username,
      avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${user.discord_id}/${user.avatar}.png?size=128` : null,
    },
    linked: !!user.mc_uuid, uuid: user.mc_uuid, player,
  });
}

async function confirm(request, env) {
  if (!sameOrigin(request, env)) return json({ error: 'Forbidden' }, 403);
  const id = await session(request, env);
  if (!id) return json({ error: 'Please sign in first.' }, 401);
  let body = {};
  try { body = await request.json(); } catch {}
  const code = String(body.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'That code doesn’t look right. It’s 6 letters and numbers.' }, 400);
  const row = await env.DB.prepare('SELECT * FROM link_codes WHERE code = ?').bind(code).first();
  if (!row || row.expires < Date.now()) return json({ error: 'That code has expired or was already used. Type /link in game for a new one.' }, 400);
  const taken = await env.DB.prepare('SELECT discord_id FROM users WHERE mc_uuid = ? AND discord_id != ?').bind(row.uuid, id).first();
  await env.DB.batch([
    ...(taken ? [env.DB.prepare('UPDATE users SET mc_uuid = NULL WHERE discord_id = ?').bind(taken.discord_id)] : []),
    env.DB.prepare('UPDATE users SET mc_uuid = ? WHERE discord_id = ?').bind(row.uuid, id),
    env.DB.prepare('DELETE FROM link_codes WHERE code = ? OR expires < ?').bind(code, Date.now()),
    env.DB.prepare(`INSERT INTO players (uuid, name, updated) VALUES (?1, ?2, ?3) ON CONFLICT(uuid) DO UPDATE SET name = ?2`).bind(row.uuid, row.name, Date.now()),
  ]);
  return json({ ok: true, name: row.name });
}

async function unlink(request, env) {
  if (!sameOrigin(request, env)) return json({ error: 'Forbidden' }, 403);
  const id = await session(request, env);
  if (!id) return json({ error: 'Please sign in first.' }, 401);
  await env.DB.prepare('UPDATE users SET mc_uuid = NULL WHERE discord_id = ?').bind(id).run();
  return json({ ok: true });
}

// Each board: the column ranked, then tie-breakers. Only whitelisted SQL goes in here.
const BOARDS = {
  wealth: 'balance DESC',
  rank:   'prestige DESC, rank_index DESC, balance DESC',
  quests: 'quests DESC, balance DESC',
  story:  'prestige DESC, story DESC, quests DESC',
  bosses: 'bosses DESC, prestige DESC',
  votes:  'votes DESC, streak DESC',
  streak: 'streak DESC, votes DESC',
};

async function leaderboard(env) {
  const empty = { boards: Object.fromEntries(Object.keys(BOARDS).map((k) => [k, []])), players: 0, updated: 0 };
  if (!env.DB) return json(empty);
  const cols = 'name, uuid, balance, rank_name, rank_index, prestige, vip, title, quests, story, bosses, votes, streak';
  const keys = Object.keys(BOARDS);
  const res = await env.DB.batch([
    ...keys.map((k) => env.DB.prepare(`SELECT ${cols} FROM players WHERE name <> '' ORDER BY ${BOARDS[k]}, name LIMIT 25`)),
    env.DB.prepare("SELECT COUNT(*) AS n, MAX(updated) AS u FROM players WHERE name <> ''"),
  ]);
  const boards = Object.fromEntries(keys.map((k, i) => [k, res[i].results]));
  const meta = res[keys.length].results[0] || {};
  // Old clients read wealth/ranks at the top level.
  return json({ boards, players: meta.n || 0, updated: meta.u || 0, wealth: boards.wealth.slice(0, 10), ranks: boards.rank.slice(0, 10) },
    200, { 'Cache-Control': 'public, max-age=60' });
}

// ---------------------------------------------------------------- game server bridge

async function bridge(request, env, p) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!env.BRIDGE_KEY || !env.DB) return json({ error: 'Bridge not set up' }, 503);
  const ts = request.headers.get('X-KR-Time') || '', sig = request.headers.get('X-KR-Sig') || '';
  const text = await request.text();
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return json({ error: 'Stale request' }, 401);
  if (!same(sig, hex(await hmac(env.BRIDGE_KEY, `${ts}.${text}`)))) return json({ error: 'Bad signature' }, 401);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'Bad JSON' }, 400); }

  if (p === '/api/bridge/code') {
    const code = String(body.code || '').toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code) || !/^[0-9a-f-]{36}$/i.test(body.uuid || '')) return json({ error: 'Bad code' }, 400);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM link_codes WHERE uuid = ? OR expires < ?').bind(body.uuid, Date.now()),
      env.DB.prepare('INSERT OR REPLACE INTO link_codes (code, uuid, name, expires) VALUES (?, ?, ?, ?)')
        .bind(code, body.uuid, String(body.name || '').slice(0, 16), Date.now() + 10 * 60 * 1000),
    ]);
    return json({ ok: true });
  }

  if (p === '/api/bridge/stats') {
    const rows = Array.isArray(body.players) ? body.players.slice(0, 200) : [];
    const now = Date.now();
    const n = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);
    const s = (v, max = 64) => String(v ?? '').slice(0, max);
    const stmts = rows.filter((r) => /^[0-9a-f-]{36}$/i.test(r.uuid || '')).map((r) =>
      env.DB.prepare(`INSERT INTO players (uuid, name, rank, rank_name, rank_index, prestige, balance, vip, title, titles, story, quests, keys, votes, streak, bosses, updated)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)
        ON CONFLICT(uuid) DO UPDATE SET name=?2, rank=?3, rank_name=?4, rank_index=?5, prestige=?6, balance=?7, vip=?8, title=?9, titles=?10,
          story=?11, quests=?12, keys=?13, votes=?14, streak=?15, bosses=?16, updated=?17`)
        .bind(r.uuid, s(r.name, 16), s(r.rank), s(r.rankName), n(r.rankIndex), n(r.prestige), n(r.balance), s(r.vip), s(r.title, 80),
          JSON.stringify((Array.isArray(r.titles) ? r.titles : []).slice(0, 60).map((t) => s(t, 80))),
          n(r.story), n(r.quests), n(r.keys), n(r.votes), n(r.streak), n(r.bosses), now));
    if (stmts.length) await env.DB.batch(stmts);
    return json({ ok: true, saved: stmts.length });
  }

  if (p === '/api/bridge/reset') {
    // Launch wipe on the server: empty the leaderboard. Accounts and Discord links stay.
    if (body.confirm !== 'wipe') return json({ error: 'Missing confirm' }, 400);
    await env.DB.prepare('DELETE FROM players').run();
    return json({ ok: true });
  }

  if (p === '/api/bridge/links') {
    // Linked accounts for the in-game Discord bot: who gets rewards from chat games and giveaways.
    const res = await env.DB.prepare('SELECT u.discord_id AS d, u.mc_uuid AS u, COALESCE(p.name, \'\') AS n FROM users u LEFT JOIN players p ON p.uuid = u.mc_uuid WHERE u.mc_uuid IS NOT NULL').all();
    return json({ ok: true, links: res.results || [] });
  }

  return json({ error: 'Not found' }, 404);
}
