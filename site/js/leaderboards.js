// Kings Reach leaderboards: tabs over the boards from /api/leaderboard.
(() => {
  const root = document.getElementById('board');
  const tabs = [...document.querySelectorAll('.lb-tabs [data-board]')];
  const desc = document.querySelector('[data-desc]');
  const foot = document.querySelector('[data-foot]');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
  const rankLine = (p) => `${esc(p.rank_name || 'Peasant')}${p.prestige ? ` · ★ ${p.prestige}` : ''}`;

  // value: the big number on the right. sub: the line under the name.
  const BOARDS = {
    wealth: { desc: 'Crowns in hand. Spend wisely, or slip down the ledger.', value: (p) => `♔ ${fmt(p.balance)}`, sub: rankLine },
    rank:   { desc: 'Prestige first, then rank, then wealth to break ties.', value: (p) => esc(p.rank_name || 'Peasant'), sub: (p) => (p.prestige ? `★ Prestige ${p.prestige}` : 'No prestige yet') },
    quests: { desc: 'Quests finished across the board, from errands to the Court Intrigue.', value: (p) => fmt(p.quests), sub: rankLine },
    story:  { desc: 'Progress through The Shattered Charter. Prestige counts as a finished story.', value: (p) => (p.prestige ? `★ ${p.prestige}` : `${Math.min(8, p.story || 0)} / 8`), sub: (p) => (p.prestige ? 'Charter restored' : 'chapters') },
    bosses: { desc: 'World bosses brought down.', value: (p) => fmt(p.bosses), sub: rankLine },
    votes:  { desc: 'Votes cast for the server. Every vote pays out at the vote shop.', value: (p) => fmt(p.votes), sub: (p) => plural(p.streak || 0, 'day streak', 'day streak') },
    streak: { desc: 'Days in a row with a login reward claimed.', value: (p) => `${fmt(p.streak)} d`, sub: rankLine },
  };
  // Which field must be above zero for a player to appear on a board.
  const FIELD = { wealth: 'balance', quests: 'quests', bosses: 'bosses', votes: 'votes', streak: 'streak' };

  let data = null;
  let current = (location.hash.slice(1) in BOARDS) ? location.hash.slice(1) : 'wealth';

  const head = (p, size) => `<img class="lb-head" src="https://mc-heads.net/avatar/${esc(p.uuid)}/${size}" alt="" width="${size}" height="${size}" loading="lazy">`;
  const vip = (p) => (p.vip ? `<span class="p-vip p-vip-${esc(p.vip)}">${esc(p.vip[0].toUpperCase() + p.vip.slice(1))}</span>` : '');

  function render() {
    const b = BOARDS[current];
    desc.textContent = b.desc;
    tabs.forEach((t) => {
      const on = t.dataset.board === current;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (on) root.setAttribute('aria-labelledby', t.id);
    });
    if (!data) return;
    let rows = (data.boards && data.boards[current]) || [];
    if (FIELD[current]) rows = rows.filter((p) => Number(p[FIELD[current]]) > 0);
    if (current === 'story') rows = rows.filter((p) => p.prestige || p.story);
    if (!rows.length) {
      root.innerHTML = `<div class="p-card center lb-empty"><h3>No one has claimed this board yet</h3><p class="muted-p">Be the first. Join at <b>play.kingsreach.net</b> and make your mark.</p></div>`;
      return;
    }
    const podium = rows.slice(0, 3).map((p, i) => `
      <li class="lb-pod lb-pod-${i + 1}">
        <span class="lb-place">${['1st', '2nd', '3rd'][i]}</span>
        ${head(p, 64)}
        <b class="lb-name">${esc(p.name)}</b>${vip(p)}
        <span class="lb-title">${esc(p.title || '')}</span>
        <span class="lb-val">${b.value(p)}</span>
        <span class="lb-sub">${b.sub(p)}</span>
      </li>`).join('');
    const list = rows.slice(3).map((p, i) => `
      <li class="lb-row">
        <span class="lb-num">${i + 4}</span>${head(p, 32)}
        <span class="lb-who"><b class="lb-name">${esc(p.name)}</b>${vip(p)}<span class="lb-sub">${b.sub(p)}</span></span>
        <span class="lb-val">${b.value(p)}</span>
      </li>`).join('');
    root.innerHTML = `<ol class="lb-podium lb-n${Math.min(3, rows.length)}">${podium}</ol>${list ? `<ol class="lb-list">${list}</ol>` : ''}`;
  }

  function select(k, focus) {
    current = k;
    history.replaceState(null, '', k === 'wealth' ? location.pathname : `#${k}`);
    render();
    if (focus) tabs.find((t) => t.dataset.board === k).focus();
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t.dataset.board));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length].dataset.board, true); }
    });
  });

  async function load() {
    render();
    try {
      const r = await fetch('/api/leaderboard', { headers: { Accept: 'application/json' } });
      data = await r.json();
    } catch {
      root.innerHTML = '<div class="p-card center"><p>Could not load the leaderboards. Check your connection and refresh.</p></div>';
      return;
    }
    foot.textContent = data.players ? `${plural(data.players, 'player', 'players')} on record · updated ${ago(data.updated)}` : '';
    render();
  }
  load();
})();
