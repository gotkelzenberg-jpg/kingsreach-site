# Builds site/portal/index.html. Everything inside #portal is filled in by js/portal.js.
from common import page, hero

body = hero('portal-map', 2239, 960, 'Player portal', 'Your legacy,<br><em>on the record.</em>',
            'Sign in with Discord, link your Minecraft account and follow your climb from anywhere.', pos='center 60%')
body += '''
  <section class="section tight">
    <div class="wrap narrow">
      <div id="portal" class="portal" aria-live="polite">
        <div class="p-card p-loading"><span class="spinner" aria-hidden="true"></span> Opening the royal records…</div>
      </div>
    </div>
  </section>
'''
page('portal', 'Player portal', 'Sign in with Discord, link your Minecraft account and see your rank, Crowns, titles and story progress on Kings Reach.',
     body, scripts=('/js/site.js', '/js/portal.js'))
