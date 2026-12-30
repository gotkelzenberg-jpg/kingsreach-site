# Builds site/explore/index.html: the island, work areas, the Wild, trade, story, arenas, runes and events.
import yaml
from common import root, page, hero, head, JOIN, CK

ranks = yaml.safe_load(open(root / 'data/ranks.yml'))['ranks']

AREAS = [  # (rank, area, what you get)
    ('Peasant', 'Stone quarry', 'Stone and cobble'),
    ('Peasant', 'Wheat field', 'Wheat and seeds'),
    ('Peasant', 'Chicken coop & pig pen', 'Eggs, feathers, pork'),
    ('Farmhand', 'Lumber grove', 'Oak, spruce, dark oak and jungle'),
    ('Farmhand', 'Carrot & potato field', 'Root crops'),
    ('Farmhand', 'Fishing pier', 'Fish, and the odd treasure'),
    ('Craftsman', 'Clay & sand pit', 'Clay and sand'),
    ('Craftsman', 'Sugarcane stream', 'Sugarcane'),
    ('Craftsman', 'Apiary', 'Honey and honeycomb'),
    ('Merchant', 'Coal mine', 'Coal and stone'),
    ('Merchant', 'Sheep pasture', 'Wool and mutton'),
    ('Merchant', 'Melon & pumpkin patch', 'Melons and pumpkins'),
    ('Knight', 'Iron mine', 'Iron and copper'),
    ('Knight', 'Cattle field', 'Beef and leather'),
    ('Baron', 'Gold mine', 'Gold and iron'),
    ('Baron', 'Berry vineyard', 'Berries'),
    ('Lord', 'Deep mine', 'Diamond, lapis, redstone'),
    ('Lord', 'Nether wart cellar', 'Nether wart'),
    ("King's Council", 'Royal hunting grounds', 'Rare game'),
]
area_rows = '\n'.join(f'<tr><td><span class="rk">{r}</span></td><th scope="row">{a}</th><td>{g}</td></tr>' for r, a, g in AREAS)

FOLK = [
    ('Gareth the Crier', 'Market square', 'News of the realm, and your first steps'),
    ('Sir Aldric', 'The Great Hall', 'Captain of the Guard, where your story begins'),
    ('Hilda', 'The forge', 'Repairs and upgrades your tools'),
    ('Guildmistress Ysolde', "Merchants' guild", 'Runs the auction house'),
    ('Magus Thessaly', "Enchanter's Hall", 'Sells runes for your gear'),
    ('Postmaster Quill', 'Royal Post Office', 'Letters and parcels, even offline'),
    ('Father Osric', 'The ruined chapel', 'Guards the way to the Catacombs'),
    ('Sheriff Coleman', "Sheriff's office", 'Posts bounties on the Wild'),
    ('Madame Odette', 'The tailor', 'Trails, titles and finery'),
    ('Silas the Dealer', 'The Gambling Den', 'Games of chance, for Crowns'),
    ('Barnaby', 'The tavern', 'Cold ale and warm rumours'),
    ('King Edric', 'The throne room', 'Holds court, and your prestige'),
]
folk = '\n'.join(f'<li class="reveal"><b>{n}</b><span class="where">{w}</span><span>{d}</span></li>' for n, w, d in FOLK)

CHAPTERS = ['A Stranger in the Sky', 'Bread and Bones', "The Smith's Eye", 'Coin and Charter',
            'Into the Catacombs', 'The Barrow King', 'Deep Roots', 'The Crown of Kings Reach']
chapters = '\n'.join(f'<li><span class="cn">{i + 1}</span>{c}</li>' for i, c in enumerate(CHAPTERS))

RUNES = [
    ('Prospector', 'Ores sometimes drop double'), ('Vein Miner', 'Mine a whole ore vein at once'),
    ('Forgefire', 'Ores come out already smelted'), ('Lumberjack', 'Fell the whole tree at once'),
    ('Harvester', 'Reap the crops around you'), ("Angler's Luck", 'Sometimes catch two fish'),
    ('Bloodthirst', 'Heal from the damage you deal'), ('Thunderstrike', 'Call down lightning'),
    ('Stoneskin', 'Take less damage'), ('Swiftfoot', 'Move faster in these boots'),
    ('Soulbound', 'Keep the item when you die'),
]
runes = ''.join(f'<li><b>{n}</b><span>{d}</span></li>' for n, d in RUNES)

ARENAS = [
    ('The Catacombs', 'Knight', 'feat-bosses', 'Five waves of the restless dead in the crypt beneath the ruined chapel, south of town.', 'Up to 4 players', '♔ 700 and a Wooden Crate key'),
    ('The Barrow', 'Baron', 'lost', 'Six waves inside the Barrow King’s burial mound, ringed by standing stones in the south-west: strays, wither skeletons, a ravager.', 'Up to 4 players', '♔ 1,000 and a Royal Chest key'),
    ("Dragon's Keep", "King's Council", 'feat-bosses', 'A burnt fortress on the island’s highest peak. Fight through blazes and wither skeletons, then face Vorthax’s champion.', 'Up to 5 players', '♔ 3,000 and a Dragon Hoard key'),
]
arenas = '\n'.join(f'''        <article class="feature reveal" style="--d:{i * .06:.2f}s">
          <div class="body"><span class="tag">{rk} and up</span><h3>{n}</h3><p>{d}</p><ul class="mini"><li>{p}</li><li>Finish: {rw}</li></ul></div></article>'''
                   for i, (n, rk, img, d, p, rw) in enumerate(ARENAS))

body = hero('share', 2016, 1134, 'The realm', 'An island<br><em>above the clouds.</em>',
            'Kings Reach floats because of the Royal Charter, and the Charter is broken. Here is everything waiting for you on the island and in the Wild below.',
            pos='center 45%')

body += f'''
  <nav class="jump wrap reveal" aria-label="On this page">
    <a href="#town">The town</a><a href="#work">Work areas</a><a href="#wild">The Wild</a><a href="#trade">Trade</a><a href="#story">Story</a><a href="#arenas">Arenas</a><a href="#runes">Runes</a><a href="#events">Events</a>
  </nav>

  <section class="section tight" id="town">
    <div class="wrap">
{head('The town', 'Meet the townsfolk', 'Spawn is a working medieval town around the castle. Its people sell, buy, teach and send you on your way.')}
      <ul class="folk">
{folk}
      </ul>
    </div>
  </section>

  <section class="section bg-stone" id="work">
    <div class="wrap">
      <div class="split">
        <div class="reveal">
{head('Work areas', 'Twenty places to earn', 'Every area refills on its own, so there is always work. New ones open as you rank up, and signposted paths lead to each one from the crossroads by the lake.', center=False)}
          <img class="framed" src="/img/feat-work-sm.webp" alt="A player mining ore in a torch-lit quarry" loading="lazy" width="720" height="405">
        </div>
        <div class="table-wrap reveal" style="--d:.08s">
          <table class="areas"><thead><tr><th scope="col">Rank</th><th scope="col">Area</th><th scope="col">Yields</th></tr></thead><tbody>
{area_rows}
          </tbody></table>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="wild">
    <div class="wrap">
      <div class="split rev">
        <img class="framed crop reveal" src="/img/rise-peasant-sm.webp" alt="A peasant in a straw hat harvesting wheat at dawn" loading="lazy" width="720" height="405">
        <div class="reveal" style="--d:.08s">
{head('The Wild', 'Claim your land', 'Below the island lies the Wild: open land to settle, build and make your own.', center=False)}
          <ul class="ticks">
            <li>{CK}<span>Start with <b>500 claim blocks</b>, earn more every hour you play, and get a bonus with every rank (up to <b>+3,000</b> on the Council).</span></li>
            <li>{CK}<span>Buy extra claim blocks for <b>♔ 5</b> each.</span></li>
            <li>{CK}<span>Claim with a golden shovel. Trust friends to build, open chests or use doors.</span></li>
            <li>{CK}<span>Set homes to come back fast: 1 as a Peasant, up to 10 on the Council.</span></li>
          </ul>
          <p class="cmds"><code>/wild</code><code>/claimslist</code><code>/trust</code><code>/sethome</code></p>
        </div>
      </div>
    </div>
  </section>

  <section class="section bg-stone" id="trade">
    <div class="wrap">
{head('Trade', 'A market that runs on Crowns')}
      <div class="cards4">
        <div class="card reveal"><h3>The Royal Market</h3><p>Sell anything you gather, any time. Higher ranks get better prices, up to +15%.</p><code>/sell all</code></div>
        <div class="card reveal" style="--d:.05s"><h3>The shop directory</h3><p>Advertise the chest shops on your land, from a Notice at Craftsman to a Royal Herald at Baron, and anyone can browse and jump straight to your shop.</p><code>/shops</code></div>
        <div class="card reveal" style="--d:.1s"><h3>Auction house</h3><p>List items for every player to bid on, run by the Merchants’ guild.</p><code>/ah</code></div>
        <div class="card reveal" style="--d:.15s"><h3>Contracts & bounties</h3><p>Fill delivery contracts from Merchant and hunt bounties from Knight for extra pay.</p><code>/contracts</code></div>
      </div>
    </div>
  </section>

  <section class="section" id="story">
    <div class="wrap">
      <div class="split">
        <div class="reveal">
{head('The story', 'The Shattered Charter', 'Long ago the dragon Vorthax tore the Royal Charter apart, and ever since the island has been slowly crumbling into the void. As you climb the ranks, you gather its pieces.', center=False)}
          <ol class="chapters">
{chapters}
          </ol>
        </div>
        <div class="reveal" style="--d:.08s">
          <img class="framed" src="/img/feat-quests-sm.webp" alt="A knight handing a glowing scroll to a young adventurer" loading="lazy" width="720" height="405">
          <ul class="ticks">
            <li>{CK}<span><b>Side quests</b> from the townsfolk: look for the <b>!</b> over their heads.</span></li>
            <li>{CK}<span><b>Three daily tasks</b> every day for Crowns and keys.</span></li>
            <li>{CK}<span><b>The Court Intrigue</b>, a five-chapter plot inside the castle walls for members of the Royal Court.</span></li>
            <li>{CK}<span>Finish the Charter to unlock <b>prestige</b> and the next storyline.</span></li>
          </ul>
          <p class="cmds"><code>/quests</code><code>/tutorial</code></p>
        </div>
      </div>
    </div>
  </section>

  <section class="section bg-stone" id="arenas">
    <div class="wrap">
{head('Arenas', 'Raids beneath the realm', 'Team up and fight wave after wave. Dying inside keeps your items, and every kill pays.')}
      <img class="framed banner reveal" src="/img/feat-bosses.webp" alt="A dragon on a ruined black keep in a storm, facing a lone knight" loading="lazy" width="1344" height="756">
      <div class="features three">
{arenas}
      </div>
    </div>
  </section>

  <section class="section" id="runes">
    <div class="wrap">
{head('Runes', 'Magic for your tools and armour', 'Magus Thessaly sells runes that add new powers to your gear. Find more in crates and the vote shop.')}
      <ul class="runes reveal">{runes}</ul>
    </div>
  </section>

  <section class="section bg-stone" id="events">
    <div class="wrap">
      <div class="split rev">
        <img class="framed reveal" src="/img/feat-events-sm.webp" alt="Two knights jousting in front of a cheering crowd" loading="lazy" width="720" height="405">
        <div class="reveal" style="--d:.08s">
{head('Events', 'Something on every day', '', center=False)}
          <ul class="ticks">
            <li>{CK}<span><b>Fishing tournaments</b> daily at noon and 5 pm Central. Top three anglers win Crowns and keys.</span></li>
            <li>{CK}<span><b>Jousting at the lists</b> every evening at 6 pm Central, for Knights and above.</span></li>
            <li>{CK}<span><b>The Gambling Den</b>: try your luck with Silas, if you dare.</span></li>
            <li>{CK}<span><b>Daily rewards</b> for logging in, and keys for voting for the server.</span></li>
            <li>{CK}<span><b>King of the Hill</b> every night at 7 pm Central at the King&rsquo;s Seat or the Broken Crown, two ruined strongholds in the Wild. Gear is evened out, so skill wins.</span></li>
          </ul>
          <p class="cmds"><code>/koth</code><code>/joust</code><code>/daily</code><code>/vote</code></p>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="law">
    <div class="wrap">
      <div class="split">
        <img class="framed reveal" src="/img/feat-economy-sm.webp" alt="A busy medieval market square" loading="lazy" width="720" height="405">
        <div class="reveal" style="--d:.08s">
{head('Law and trade', 'A realm that answers back', 'Prices move, crimes have consequences, and the people choose who runs the kingdom.', center=False)}
          <ul class="ticks">
            <li>{CK}<span><b>A living market.</b> Flood it with wheat and wheat gets cheaper for everyone. Each day the crier calls out goods in short supply that pay extra.</span></li>
            <li>{CK}<span><b>Merchant caravans.</b> Lead a pack mule through the Wild to a trading post for a fat profit. Everyone hears you leave, and bandits can take the lot.</span></li>
            <li>{CK}<span><b>Crime and justice.</b> Spawn is safe. In the Wild, murder and caravan raids make you wanted: the Crown puts a bounty on your head, and the town guards will drag you to the cells.</span></li>
            <li>{CK}<span><b>The Steward of the Realm.</b> An elected player sets the market tax and issues decrees, and can be recalled if they rule badly. Elections open as the realm grows.</span></li>
          </ul>
          <p class="cmds"><code>/caravan</code><code>/wanted</code><code>/market</code><code>/steward</code></p>
        </div>
      </div>
    </div>
  </section>

{JOIN}'''

page('explore', 'Explore the realm', 'Everything in Kings Reach: the town and its people, twenty work areas, land claims in the Wild, the Royal Market, the Shattered Charter story, arenas, runes and events.', body)
