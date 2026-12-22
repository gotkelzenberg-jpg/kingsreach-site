// Kings Reach player portal: Discord sign-in, account linking and the player's stats.
(() => {
  const root = document.getElementById('portal');
  const q = new URLSearchParams(location.search);
  const code = (q.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const err = q.get('error');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const DISCORD = '<svg fill="none" aria-hidden="true"><use href="#i-discord"/></svg>';
  const notice = err ? `<p class="p-error">${esc(err)}</p>` : '';
  const signInHref = '/api/auth/discord' + (code ? `?code=${code}` : '');

  const post = async (path, body) => {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    return { ok: r.ok, data: await r.json().catch(() => ({})) };
  };

  const steps = `
    <ol class="p-steps">
      <li><b>Sign in with Discord</b><span>We only see your Discord name and picture.</span></li>
      <li><b>Type <code>/link</code> in game</b><span>You get a one-time code and a link.</span></li>
      <li><b>Confirm it here</b><span>Your rank, Crowns and story show up within a few minutes.</span></li>
    </ol>`;

  function soon(msg) {
    root.innerHTML = `<div class="p-card center"><h2>The portal opens soon</h2><p class="muted-p">${esc(msg)}</p>${steps}
      <a class="btn btn-ghost" href="https://discord.gg/uSs4zet7ba" rel="noopener">${DISCORD}Join the Discord for news</a></div>`;
  }

  function signedOut() {
    root.innerHTML = `<div class="p-card center">${notice}
      <h2>${code ? 'Sign in to link your account' : 'Sign in'}</h2>
      <p class="muted-p">${code ? `Your code <b class="p-code">${esc(code)}</b> is ready. Sign in with Discord to finish linking.` : 'Use your Discord account. No new password needed.'}</p>
      <a class="btn btn-discord" href="${signInHref}">${DISCORD}Sign in with Discord</a>
      ${steps}</div>`;
  }

  function header(me) {
    const av = me.discord.avatar ? `<img src="${esc(me.discord.avatar)}" alt="" width="40" height="40">` : `<span class="p-av">${esc(me.discord.name[0] || '?')}</span>`;
    return `<div class="p-who">${av}<div><span class="p-sub">Signed in with Discord</span><b>${esc(me.discord.name)}</b></div>
      <button class="btn btn-ghost btn-sm" type="button" data-logout>Sign out</button></div>`;
  }

  function linkForm(me) {
    root.innerHTML = `${header(me)}<div class="p-card">${notice}
      <h2>Link your Minecraft account</h2>
      <p class="muted-p">Type <code>/link</code> on the server to get a code, then enter it below. Codes last 10 minutes.</p>
      <form class="p-link" data-link><input name="code" maxlength="6" autocomplete="one-time-code" spellcheck="false" placeholder="ABC123" value="${esc(code)}" aria-label="Link code" required>
      <button class="btn btn-gold" type="submit">Link account</button></form>
      <p class="p-msg" data-msg role="status"></p></div>`;
    const f = root.querySelector('[data-link]');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button'), msg = root.querySelector('[data-msg]');
      btn.disabled = true; msg.textContent = 'Linking…'; msg.className = 'p-msg';
      const { ok, data } = await post('/api/link/confirm', { code: f.code.value });
      if (ok) { history.replaceState(null, '', '/portal/'); load(); return; }
      msg.textContent = data.error || 'That didn’t work. Try again.'; msg.className = 'p-msg bad'; btn.disabled = false;
    });
    if (code) f.requestSubmit();
  }

  function dashboard(me) {
    const p = me.player || {};
    const name = p.name || 'Your character';
    const story = Math.min(8, p.story || 0);
    const vip = p.vip ? `<span class="p-vip p-vip-${esc(p.vip)}">${esc(p.vip[0].toUpperCase() + p.vip.slice(1))}</span>` : '';
    const prest = p.prestige ? `<span class="p-pres">★ ${p.prestige}</span>` : '';
    const titles = (p.titles || []).map((t) => `<li${t === p.title ? ' class="on"' : ''}>${esc(t)}</li>`).join('') || '<li class="none">No titles yet. Quests, events and the Wardrobe all award them.</li>';
    root.innerHTML = `${header(me)}
      <div class="p-card p-hero">
        <img class="p-skin" src="https://mc-heads.net/body/${esc(me.uuid)}/120" alt="${esc(name)}'s character" width="60" height="120" loading="lazy">
        <div class="p-id">
          <span class="p-sub">${p.title ? esc(p.title) : 'Citizen of Kings Reach'}</span>
          <h2>${esc(name)} ${prest}${vip}</h2>
          <p class="p-rank">${esc(p.rank_name || 'Peasant')}</p>
          <span class="p-updated">${p.updated && p.balance !== undefined && p.rank ? 'Updated ' + ago(p.updated) : 'Your stats appear the next time you play.'}</span>
        </div>
      </div>
      <ul class="p-stats">
        <li><b>♔ ${fmt(p.balance)}</b><span>Crowns${p.wealthRank ? ` · #${p.wealthRank} in the realm` : ''}</span></li>
        <li><b>${fmt(p.quests)}</b><span>Quests finished</span></li>
        <li><b>${fmt(p.keys)}</b><span>Crate keys waiting</span></li>
        <li><b>${fmt(p.streak)}</b><span>Day login streak</span></li>
        <li><b>${fmt(p.votes)}</b><span>Votes cast</span></li>
        <li><b>${fmt(p.bosses)}</b><span>Bosses defeated</span></li>
      </ul>
      <div class="p-card">
        <h3>The Shattered Charter</h3>
        <div class="p-bar" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${story}"><span style="width:${story / 8 * 100}%"></span></div>
        <p class="muted-p">${story >= 8 ? 'The Charter is restored. Prestige awaits.' : `${story} of 8 chapters complete.`}</p>
      </div>
      <div class="p-card"><h3>Titles</h3><ul class="chips p-titles">${titles}</ul></div>
      <p class="p-foot">Linked to <b>${esc(name)}</b>. <button type="button" class="linkish" data-unlink>Unlink</button></p>`;
    root.querySelector('[data-unlink]').addEventListener('click', async () => {
      if (!confirm('Unlink your Minecraft account from this Discord account? You can link again any time with /link.')) return;
      await post('/api/link/unlink'); load();
    });
  }

  async function load() {
    let r, me;
    try { r = await fetch('/api/me', { headers: { Accept: 'application/json' } }); me = await r.json(); }
    catch { root.innerHTML = '<div class="p-card center"><p>Could not reach the portal. Check your connection and refresh.</p></div>'; return; }
    if (r.status === 503) return soon(me.error || 'The player portal opens soon.');
    if (!me.signedIn) return signedOut();
    if (!me.linked) return linkForm(me);
    dashboard(me);
  }

  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-logout]')) { await post('/api/auth/logout'); history.replaceState(null, '', '/portal/'); load(); }
  });
  load();
})();
