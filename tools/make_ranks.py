# Builds site/ranks/index.html from the plugin's rank ladder (data/ranks.yml).
import yaml, re
from common import root, page, hero, head, EMBLEMS, JOIN

ranks = yaml.safe_load(open(root / 'data/ranks.yml'))['ranks']
ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
BLURB = {
    'peasant': 'Everyone arrives with empty pockets. Break stone, bring in the wheat and sell your first goods at the Royal Market.',
    'farmhand': 'The forest and the sea open up. Fell timber in the lumber grove, cast a line off the pier and claim more land in the Wild.',
    'craftsman': 'Set up shop. Open chest shops on your land, advertise them in the shop directory and have Hilda forge better tools.',
    'merchant': 'Trade in bulk. Work the coal mine, fill contracts, take out Banner adverts for your shop and lead caravans through the Wild.',
    'knight': 'Take up the sword. Raid the Catacombs, hunt wanted criminals for their bounties and ride in the jousts.',
    'baron': 'Gold and glory. Mine gold, follow treasure maps into the resource world and brave the Barrow.',
    'lord': 'The deep mine opens its diamonds, lapis and redstone, and royal treasure maps send you after the richest hoards.',
    'kings_council': 'Hunt the royal grounds, face Vorthax’s champion in the Dragon’s Keep, and when you’re ready, prestige into a new story.',
}


def plain(t):
    return re.sub(r'<[^>]+>', '', t)


rows, total = [], 0
for i, (rid, r) in enumerate(ranks.items()):
    total += r['price']
    bonus = round((r['sell-bonus'] - 1) * 100)
    unlocks = [u for u in r['unlocks'] if not u.startswith('+')]
    chips = ''.join(f'<li>{u}</li>' for u in unlocks)
    price = 'Free' if r['price'] == 0 else f'♔ {r["price"]:,}'
    meta = f'<span class="rr-bonus">+{bonus}% sell prices</span>' if bonus else '<span class="rr-bonus muted">Base prices</span>'
    so_far = f'<span class="rr-total">♔ {total:,} total to here</span>' if total else ''
    rows.append(f'''        <article class="rr reveal" id="{rid.replace('_', '-')}">
          <div class="rr-emblem">{EMBLEMS[i]}</div>
          <div class="rr-body">
            <div class="rr-top"><span class="rr-tier">Rank {ROMAN[i]}</span><h3>{plain(r['display'])}</h3><span class="rr-price">{price}</span></div>
            <p>{BLURB[rid]}</p>
            <ul class="chips">{chips}</ul>
            <div class="rr-meta">{meta}{so_far}</div>
          </div>
        </article>''')

body = hero('portal-map', 2239, 960, 'Rank progression', 'Eight ranks.<br><em>One crown.</em>',
            'Every rank is bought with Crowns you earn by working the land and trading. None of it is for sale in the store. Each rank opens new places to work, better pay and more of the story.',
            pos='center 60%')

body += f'''
  <section class="section tight" id="how">
    <div class="wrap">
{head('How it works', 'Earn, sell, rise')}
      <ol class="how-steps">
        <li class="reveal"><span class="n">1</span><h3>Work the land</h3><p>Mine, farm, chop and fish in the work areas around spawn. They refill on their own, so there is always more.</p><code>/warp</code></li>
        <li class="reveal" style="--d:.06s"><span class="n">2</span><h3>Sell for Crowns</h3><p>Sell to the Royal Market, or trade with other players through chest shops, the shop directory and the auction house.</p><code>/sell all</code></li>
        <li class="reveal" style="--d:.12s"><span class="n">3</span><h3>Buy your next rank</h3><p>When your purse is heavy enough, rank up. New areas open at once and the market pays you more.</p><code>/rankup</code></li>
      </ol>
    </div>
  </section>

  <section class="section bg-stone" id="ladder">
    <div class="wrap narrow">
{head('The ladder', 'From Peasant to the King’s Council', f'The whole climb costs ♔ {total:,}. Here is everything each rank opens.')}
      <div class="rr-list">
{chr(10).join(rows)}
      </div>
    </div>
  </section>

  <section class="section" id="prestige">
    <div class="wrap">
      <div class="split">
        <div class="reveal">
          <span class="eyebrow">After the crown</span>
          <h2>Prestige</h2>
          <p class="lead">Reach the King’s Council and finish the Shattered Charter, and you can start the climb again with a new chapter of the story ahead of you.</p>
          <p class="muted-p">The ceremony takes place in the throne room before King Edric. You go back to Peasant, but you keep your Crowns, items, builds, homes, claims, cosmetics and titles.</p>
        </div>
        <ul class="stats reveal" style="--d:.08s">
          <li><b>♔ 1,500,000</b><span>to prestige the first time, then 25% more each time</span></li>
          <li><b>★ I, II, III…</b><span>a permanent badge before your name in chat and tab</span></li>
          <li><b>+2%</b><span>sell prices for every prestige, up to +10%</span></li>
          <li><b>+25%</b><span>on every rank’s price each time you climb again</span></li>
        </ul>
      </div>
    </div>
  </section>

{JOIN}'''

page('ranks', 'Ranks', 'The eight ranks of Kings Reach, from Peasant to the King’s Council: what each costs, what it unlocks, and how prestige works.', body)
