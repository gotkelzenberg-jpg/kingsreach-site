// Kings Reach store: remembers the player's name and sends them to Tebex checkout.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const input = $('#mc-name'), head = $('[data-head]'), msg = $('[data-who-msg]'), form = $('[data-who]');
  const valid = (n) => /^[A-Za-z0-9_]{3,16}$/.test(n);
  const store = { get() { try { return localStorage.getItem('kr-name') || ''; } catch { return ''; } },
                  set(v) { try { localStorage.setItem('kr-name', v); } catch {} } };
  const toast = $('.toast'); let tt;
  const say = (t) => { toast.textContent = t; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 3200); };

  let timer;
  const show = () => {
    const n = input.value.trim();
    form.classList.toggle('ok', valid(n));
    form.classList.remove('bad');
    msg.textContent = valid(n) ? 'Ready' : '';
    clearTimeout(timer);
    timer = setTimeout(() => { head.src = `https://mc-heads.net/avatar/${valid(n) ? encodeURIComponent(n) : 'MHF_Steve'}/64`; }, 350);
    if (valid(n)) store.set(n);
  };
  input.value = store.get(); show();
  input.addEventListener('input', show);
  form.addEventListener('submit', (e) => e.preventDefault());

  $$('[data-buy]').forEach(btn => btn.addEventListener('click', async () => {
    const name = input.value.trim();
    if (!valid(name)) {
      form.classList.add('bad'); msg.textContent = 'Enter your Minecraft name first';
      input.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => input.focus({ preventScroll: true }), 400);
      return;
    }
    const label = btn.textContent; btn.disabled = true; btn.textContent = 'Opening checkout…';
    try {
      const r = await fetch('/api/store/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: btn.dataset.buy, username: name }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) { location.href = d.url; return; }
      say(d.error || 'The store opens at launch. Join the Discord to hear first.');
    } catch { say('Could not reach the store. Try again in a moment.'); }
    btn.disabled = false; btn.textContent = label;
  }));

  // feast picker: the buy button follows the chosen crate
  const fb = $('[data-feast-buy]');
  $$('input[name="feast"]').forEach(r => r.addEventListener('change', () => {
    if (!r.checked || !fb) return;
    fb.dataset.buy = r.value; fb.textContent = `Throw a ${r.dataset.label} · $${r.dataset.price}`;
  }));
  $$('.fz-odds summary').forEach(sm => sm.addEventListener('click', e => e.stopPropagation()));

  const q = new URLSearchParams(location.search);
  if (q.get('thanks') !== null) say('Thank you! Your purchase will arrive in game shortly.');
})();
