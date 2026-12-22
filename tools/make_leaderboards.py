# Builds site/leaderboards/index.html. The boards are filled in by js/leaderboards.js from /api/leaderboard.
from common import page, hero

TABS = [
    ('wealth', 'Wealth'),
    ('rank', 'Rank'),
    ('quests', 'Quests'),
    ('story', 'Story'),
    ('bosses', 'Bosses'),
    ('votes', 'Votes'),
    ('streak', 'Streak'),
]

tabs = ''.join(
    f'<button type="button" role="tab" id="tab-{k}" aria-controls="board" aria-selected="{"true" if i == 0 else "false"}" '
    f'tabindex="{0 if i == 0 else -1}" data-board="{k}">{label}</button>'
    for i, (k, label) in enumerate(TABS))

body = hero('feat-events', 1344, 756, 'Leaderboards', 'The realm<br><em>keeps score.</em>',
            'The richest merchants, the highest ranks and the bravest boss slayers in Kings Reach. Updated every few minutes from the server.',
            pos='center 45%')
body += f'''
  <section class="section tight">
    <div class="wrap narrow">
      <div class="lb-tabs" role="tablist" aria-label="Leaderboard">{tabs}</div>
      <p class="lb-desc" data-desc></p>
      <div id="board" class="lb" role="tabpanel" aria-labelledby="tab-wealth" aria-live="polite">
        <div class="p-card p-loading"><span class="spinner" aria-hidden="true"></span> Reading the royal ledgers…</div>
      </div>
      <p class="lb-foot" data-foot></p>
      <div class="lb-you p-card center">
        <h3>Want your name up here?</h3>
        <p class="muted-p">Every player who joins the server is ranked automatically. Link your account in the portal to see your own stats any time.</p>
        <a class="btn btn-ghost" href="/portal/">Open the player portal</a>
      </div>
    </div>
  </section>
'''
page('leaderboards', 'Leaderboards',
     'Top players on Kings Reach: wealth in Crowns, rank and prestige, quests, story progress, bosses defeated, votes and login streaks.',
     body, scripts=('/js/site.js', '/js/leaderboards.js'))
