# Builds site/guide/index.html from the plugin's own in-game guide (data/help.yml), so the website and /guide
# always say the same thing. Copy the plugin's help.yml to data/help.yml and run this after changing it.
import re, html
import yaml
from common import root, page, hero, head, JOIN

topics = yaml.safe_load(open(root / 'data/help.yml'))['topics']
ORDER = ['commands', 'money', 'events', 'ranks', 'claims', 'quests', 'court', 'prestige']
ICON = {'commands': 'Start here', 'money': 'Earning', 'events': 'Daily life', 'ranks': 'Progress',
        'claims': 'Your land', 'quests': 'Story', 'court': 'Extras', 'prestige': 'Endgame'}


def plain(t):
    return re.sub(r'<[^>]+>', '', t)


def codes(t):
    """Escape, then put /commands in <code>."""
    t = html.escape(plain(t), quote=False)
    return re.sub(r'(?<![\w/])(/[a-z][a-z]*(?: (?:hand|all|list|go|start|run|vote|recall|info|history))?)', r'<code>\1</code>', t)


cards = []
for tid in ORDER:
    t = topics.get(tid)
    if not t:
        continue
    rows, notes = [], []
    for line in t['lines']:
        if ' | ' in line:
            cmd, desc = line.split(' | ', 1)
            rows.append(f'<li><code>{html.escape(cmd.strip())}</code><span>{codes(desc)}</span></li>')
        else:
            notes.append(f'<p>{codes(line)}</p>')
    cards.append(f'''        <article class="gd reveal" id="{tid}">
          <span class="gd-tag">{ICON.get(tid, '')}</span>
          <h3>{html.escape(plain(t['name']))}</h3>
          {''.join(notes)}
          {'<ul class="gd-cmds">' + ''.join(rows) + '</ul>' if rows else ''}
        </article>''')

toc = ''.join(f'<a href="#{tid}">{html.escape(plain(topics[tid]["name"]))}</a>' for tid in ORDER if tid in topics)

body = hero('portal-map', 2239, 960, 'Player guide', 'Everything you need,<br><em>in one place.</em>',
            'The same guide you get in game with /guide: every command, every system, and how to make your fortune.', pos='center 60%')
body += f'''
  <section class="section tight" id="start">
    <div class="wrap">
{head('Your first hour', 'From empty pockets to your first rank')}
      <ol class="how-steps">
        <li class="reveal"><span class="n">1</span><h3>Take the tour</h3><p>A three-minute walk around spawn that pays your first Crowns and a crate key.</p><code>/tutorial</code></li>
        <li class="reveal" style="--d:.06s"><span class="n">2</span><h3>Meet Sir Aldric</h3><p>Right-click the Captain of the Guard in the Great Hall to start the main story, The Shattered Charter.</p><code>/quests</code></li>
        <li class="reveal" style="--d:.12s"><span class="n">3</span><h3>Work, sell, rise</h3><p>Follow the signposted paths to the wheat field or the quarry, sell what you gather, and buy Farmhand.</p><code>/rankup</code></li>
      </ol>
    </div>
  </section>

  <section class="section bg-stone" id="topics">
    <div class="wrap">
{head('The guide', 'Every command, by topic')}
      <nav class="gd-toc" aria-label="Guide topics">{toc}</nav>
      <div class="gd-grid">
{chr(10).join(cards)}
      </div>
    </div>
  </section>
'''
body += JOIN
page('guide', 'Player guide', 'The Kings Reach player guide: every command and system, from your first Crowns to prestige, caravans, crime and the Steward.', body)
