// Kings Reach site: header, menu, copy address, live status, reveals, parallax, embers.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header background on scroll
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 24);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  const menu = $('.menu-btn');
  menu?.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
  });
  $$('.nav-links a').forEach(a => a.addEventListener('click', () => { header.classList.remove('open'); menu?.setAttribute('aria-expanded', 'false'); }));

  // toast
  const toast = $('.toast'); let tt;
  const say = (msg) => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2200); };

  // copy the server address
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    btn.classList.add('copied'); const label = $('.ip-copy span', btn); if (label) label.textContent = 'Copied';
    say('Address copied: ' + text);
    setTimeout(() => { btn.classList.remove('copied'); if (label) label.textContent = 'Copy'; }, 2000);
  }));

  // live server status
  const setStatus = (d) => {
    $$('[data-status]').forEach(el => { el.classList.toggle('online', !!d.online); el.classList.toggle('offline', !d.online); });
    const long = d.online ? `<b>${d.players}</b> ${d.players === 1 ? 'player' : 'players'} in the realm` : 'The gates are closed right now';
    $$('[data-status-text]').forEach(el => el.innerHTML = long);
    $$('[data-status-short]').forEach(el => el.textContent = d.online ? 'Online' : 'Offline');
    $$('[data-players]').forEach(el => el.textContent = d.online ? d.players : '–');
  };
  const poll = () => fetch('/api/status', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(setStatus)
    .catch(() => { $$('[data-status-text]').forEach(el => el.textContent = 'Status unavailable'); });
  poll(); setInterval(poll, 60000);

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('.reveal').forEach(el => io.observe(el));

  if (reduce) return;

  // hero parallax
  const media = $('[data-parallax]');
  if (media) {
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { const y = Math.min(scrollY, innerHeight); media.style.transform = `translate3d(0, ${y * 0.22}px, 0)`; ticking = false; });
    }, { passive: true });
  }

  // drifting embers in the hero
  const embers = $('.embers');
  if (embers) {
    const n = innerWidth < 700 ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i');
      const size = 2 + Math.random() * 2.5;
      e.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s;--dx:${(Math.random() - .5) * 160}px`;
      embers.append(e);
    }
  }
})();
