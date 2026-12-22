# Builds site/updates/index.html (What's new) from data/updates.yml.
import html
import yaml
from common import root, page, hero, head, JOIN
from datetime import date

ups = yaml.safe_load(open(root / 'data/updates.yml'))['updates']
items = []
for i, u in enumerate(ups):
    d = date.fromisoformat(str(u['date']))
    pts = ''.join(f'<li>{html.escape(p, quote=False)}</li>' for p in u['points'])
    items.append(f'''        <article class="up reveal" style="--d:{min(i, 4) * .05:.2f}s">
          <div class="up-meta"><span class="up-tag">{html.escape(u.get('tag', 'Update'))}</span><time datetime="{d.isoformat()}">{d.strftime('%B %-d, %Y')}</time></div>
          <h3>{html.escape(u['title'])}</h3>
          <p class="up-lead">{html.escape(u.get('lead', ''), quote=False)}</p>
          <ul>{pts}</ul>
        </article>''')
body = hero('feat-events', 1344, 756, "What's new", 'News from<br><em>the realm.</em>',
            'Every update to Kings Reach, newest first. Join the Discord to hear about them the moment they land.', pos='center 45%')
body += f'''
  <section class="section tight">
    <div class="wrap narrow">
      <div class="up-list">
{chr(10).join(items)}
      </div>
    </div>
  </section>
'''
body += JOIN
page('updates', "What's new", 'Update notes for Kings Reach: new stories, features and changes to the economy.', body)
