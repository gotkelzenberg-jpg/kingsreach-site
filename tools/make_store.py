# Builds site/store/index.html, reusing the homepage's head, icon sprite and footer.
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
home = (root / 'site/index.html').read_text()
sprite = re.search(r'<!-- icon sprite -->.*?</svg>\n', home, re.S).group(0)
header = re.search(r'<header class="site-header".*?</header>', home, re.S).group(0)
footer = re.search(r'<footer class="site-footer">.*?</footer>', home, re.S).group(0)
fix = lambda s: re.sub(r'href="#', 'href="/#', s)
header, footer = fix(header), fix(footer)
header = header.replace('href="/#store"', 'href="/store/" aria-current="page"')
footer = footer.replace('href="/#store">VIP ranks', 'href="/store/">VIP ranks')
CK = '<svg fill="none" stroke="currentColor" stroke-width="2"><use href="#i-check"/></svg>'
def tier(cls, img, alt, crest, name, price, perks, d):
    lis = ''.join(f'<li>{CK}<span>{p}</span></li>' for p in perks)
    return f'''<article class="vip {cls} reveal" style="--d:{d}s"><img src="/img/{img}.webp" alt="{alt}" loading="lazy" width="895" height="1120">
          <div class="body"><span class="crest">{crest}</span><h3>{name}</h3>
            <p class="price"><b>${price}</b> / month</p>
            <ul>{lis}</ul>
            <div class="vip-foot"><button class="btn btn-gold buy" type="button" data-buy="{cls}">Subscribe</button><span class="note">Cancel anytime</span></div></div></article>'''
tiers = '\n        '.join([
 tier('courtier','vip-courtier','A courtier in silver-blue robes on a castle balcony at dusk','✦ Courtier','Courtier','4.99',
  ['Courtier badge and coloured name','A Wardrobe key every month','/hat, /nick, /workbench, /disposal','+2 homes','The Court Intrigue, chapters 1–2'],0),
 tier('noble','vip-noble','A noble in purple and gold robes reading in a candlelit library','✦✦ Noble','Noble','9.99',
  ['Everything in Courtier','/fly inside your own land','Two Wardrobe keys a month','Portable stonecutter, loom, grindstone and more','+4 homes','The Court Intrigue, chapters 3–4'],.08),
 tier('regent','vip-regent','A king in crimson and gold robes before an open treasury','♛ Regent','Regent','19.99',
  ['Everything in Noble','Three Wardrobe keys a month','A Royal Decree every month for the whole server','/feed, /anvil and the Regal trail','Your arrival announced, +6 homes','The Court Intrigue finale'],.16),
])
Y, N = f'<td class="y">{CK.replace("use", "use aria-label=\"Included\"",1)}</td>', '<td class="n" aria-label="Not included">–</td>'
rows = [
 ('Badge and coloured name','✦','✦✦','♛'),
 ('Wardrobe keys each month','1','2','3'),
 ('Extra homes','+2','+4','+6'),
 ('/hat, /nick, /workbench, /disposal',1,1,1),
 ('Personal time and weather',1,1,1),
 ('/fly inside your own land',0,1,1),
 ('Portable stonecutter, loom, grindstone, smithing table',0,1,1),
 ('/feed (10-minute cooldown) and /anvil',0,0,1),
 ('Royal Decree: +10% sell prices for everyone, 1 hour',0,0,1),
 ('Arrival announcement and Regal trail',0,0,1),
 ('VIP-only cosmetics in the Royal Wardrobe',1,1,1),
 ('The Court Intrigue questline','Ch. 1–2','Ch. 1–4','All 5'),
]
def cell(v):
    if v == 1: return Y
    if v == 0: return N
    return f'<td>{v}</td>'
trows = '\n'.join(f'<tr><th scope="row">{r[0]}</th>{"".join(cell(v) for v in r[1:])}</tr>' for r in rows)
faq = [
 ('How do I get my perks?', 'Enter your Minecraft name, pay through Tebex and your perks arrive in game automatically, usually within a minute. If you are offline they wait until you next join.'),
 ('Can I cancel?', 'Yes, at any time from the receipt Tebex emails you. Your perks stay until the end of the month you paid for, then switch off. Your homes, builds, Crowns and anything you earned in game stay yours.'),
 ('Can I change tier?', 'Yes. Cancel your current subscription and start the new one, or ask on Discord and staff will help.'),
 ('Does VIP make me stronger?', 'No. Ranks, Crowns, gear and prices are earned by playing. VIP gives looks, convenience and story, and the Royal Decree helps the whole server equally.'),
 ('Need help with a purchase?', 'Email support@kingsreach.net with your Minecraft name and the receipt number from Tebex, and we will sort it out. You can also ask in the Discord.'),
 ('Who handles payment?', 'Tebex, a payment platform used by thousands of game servers. Kings Reach never sees your card details. Questions about a charge go to Tebex support, linked on your receipt.'),
 ('Is this store run by Mojang?', 'No. Kings Reach is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.'),
]
import yaml
crates = yaml.safe_load(open(root / 'data/crates.yml'))['crates']
extra = yaml.safe_load(open(root / 'data/kits.yml')).get('crate-prizes', {})
def plain(t): return re.sub(r'<[^>]+>', '', t)
FEASTS = [
 ('wardrobe', 'Wardrobe Feast', '2.99', 'Cosmetics only: trails, titles and banners.', 'wardrobe'),
 ('common',   'Common Feast',   '1.99', 'Building blocks, food, tools and a chance at a Royal key.', 'common'),
 ('royal',    'Royal Feast',    '4.99', 'Crowns, diamonds, runes and permanent kits.', 'royal'),
 ('dragon',   'Dragon Feast',   '9.99', 'The rarest hoard: big Crown purses, netherite and more.', 'dragon'),
]
def odds(cid):
    prizes = list(crates[cid]['prizes']) + list(extra.get(cid, []))
    tot = sum(p['weight'] for p in prizes)
    rows = sorted(prizes, key=lambda p: -p['weight'])
    return ''.join(f'<li><span>{plain(p["name"])}</span><b>{p["weight"] * 100 / tot:.1f}%</b></li>' for p in rows)
feasts = '\n        '.join(
    f'''<label class="fz fz-{cid} reveal" style="--d:{i * .06:.2f}s"><input type="radio" name="feast" value="feast_{cid}" data-label="{name}" data-price="{price}"{' checked' if i == 0 else ''}>
          <span class="fz-top"><b>{name}</b><span class="fz-price">${price}</span></span>
          <span class="fz-text">{blurb}</span>
          <details class="fz-odds"><summary>Prizes and odds</summary><ul>{odds(cid)}</ul></details></label>'''
    for i, (cid, name, price, blurb, _) in enumerate(FEASTS))
faqh = '\n'.join(f'<details class="qa reveal"><summary>{q}</summary><p>{a}</p></details>' for q, a in faq)
head = home.split('<body>')[0]
head = re.sub(r'<title>.*?</title>', '<title>Store · Kings Reach</title>', head)
head = re.sub(r'<meta name="description" content=".*?">', '<meta name="description" content="Support Kings Reach with a monthly Royal Court subscription or treat the whole realm to a Royal Feast. Looks, convenience and story, never an unfair edge.">', head)
head = re.sub(r'<link rel="preload".*?\n', '', head)
head = head.replace('<meta property="og:title" content="Kings Reach · Rise from nothing. Build your kingdom.">', '<meta property="og:title" content="The Royal Treasury · Kings Reach">')
page = f'''{head}<body class="page-store">
<a class="skip" href="#main">Skip to content</a>
{sprite}
{header}

<main id="main">
  <section class="page-hero" aria-labelledby="store-title">
    <div class="page-hero-media"><img src="/img/feat-cosmetics.webp" alt="" width="1344" height="756" fetchpriority="high"></div>
    <div class="wrap page-hero-inner">
      <span class="eyebrow reveal">The Royal Treasury</span>
      <h1 id="store-title" class="reveal" style="--d:.08s">Support the realm</h1>
      <p class="lead reveal" style="--d:.16s">Join the Royal Court each month or throw a feast for everyone online. Every purchase keeps Kings Reach running, and none of it buys an unfair edge.</p>
      <form class="who reveal" style="--d:.24s" data-who novalidate>
        <label for="mc-name">Buying for</label>
        <div class="who-row">
          <img class="who-head" src="https://mc-heads.net/avatar/MHF_Steve/64" alt="" width="40" height="40" data-head>
          <input id="mc-name" name="name" autocomplete="nickname" spellcheck="false" maxlength="16" placeholder="Your Minecraft name" pattern="[A-Za-z0-9_]{{3,16}}" required>
          <span class="who-ok" aria-live="polite" data-who-msg></span>
        </div>
        <p class="who-hint">Java Edition name, exactly as you use it in game.</p>
      </form>
    </div>
  </section>

  <section class="section" id="court">
    <div class="wrap">
      <div class="section-head center reveal">
        <span class="eyebrow centered">Monthly subscription</span>
        <h2>The Royal Court</h2>
        <p class="lead">Three ranks of the court, billed monthly. Cancel whenever you like and keep everything you have built.</p>
      </div>
      <div class="vip-grid">
        {tiers}
      </div>
    </div>
  </section>

  <section class="section bg-stone tight" id="compare">
    <div class="wrap">
      <div class="section-head center reveal"><span class="eyebrow centered">Side by side</span><h2>Compare the court</h2></div>
      <div class="compare reveal">
        <table>
          <thead><tr><th scope="col"><span class="sr">Perk</span></th><th scope="col" class="c-courtier">Courtier<small>$4.99</small></th><th scope="col" class="c-noble">Noble<small>$9.99</small></th><th scope="col" class="c-regent">Regent<small>$19.99</small></th></tr></thead>
          <tbody>
{trows}
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="section" id="feast">
    <div class="wrap">
      <article class="feast reveal">
        <img src="/img/community-tavern.webp" alt="Players raising mugs around a table in a lantern-lit tavern" loading="lazy" width="1344" height="756">
        <div class="feast-body">
          <span class="eyebrow">A gift to the realm</span>
          <h2>Throw a Feast for the Realm</h2>
          <p>Pick a crate. You get a key, and <b>so does every player in the realm</b>. Anyone offline finds theirs waiting in the Royal Post, and the whole server hears whose table they are eating at.</p>
          <ul>
            <li>{CK}<span>A key for you and every registered player</span></li>
            <li>{CK}<span>Your name announced in game and on Discord</span></li>
            <li>{CK}<span>The permanent <b>Feastgiver</b> title for you</span></li>
          </ul>
        </div>
      </article>
      <fieldset class="feasts" aria-label="Choose a feast">
        {feasts}
      </fieldset>
      <div class="feast-buy reveal">
        <button class="btn btn-gold buy" type="button" data-buy="feast_wardrobe" data-feast-buy>Throw a Wardrobe Feast · $2.99</button>
        <span class="note">One-time purchase. Every player gets the same key at the same moment.</span>
      </div>
    </div>
  </section>

  <section class="section bg-stone" id="faq">
    <div class="wrap narrow">
      <div class="section-head center reveal"><span class="eyebrow centered">Before you buy</span><h2>Questions</h2></div>
      {faqh}
      <p class="fair reveal">Ranks, Crowns and gear are always earned in game. Nothing sold here helps you win a fight or skip the climb.</p>
    </div>
  </section>
</main>

{footer}

<div class="toast" role="status" aria-live="polite"></div>
<script src="/js/site.js" defer></script>
<script src="/js/store.js" defer></script>
</body>
</html>
'''
out = root / 'site/store/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page)
print('wrote', out, len(page))
