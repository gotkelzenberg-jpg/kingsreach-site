# Shared pieces for the generated inner pages: the homepage's head, icon sprite, header and footer.
import re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
home = (root / 'site/index.html').read_text()

SPRITE = re.search(r'<!-- icon sprite -->.*?</svg>\n', home, re.S).group(0)
_HEADER = re.search(r'<header class="site-header".*?</header>', home, re.S).group(0)
_FOOTER = re.search(r'<footer class="site-footer">.*?</footer>', home, re.S).group(0)
_HEAD = home.split('<body>')[0]

# rank emblems from the homepage ladder, in order
EMBLEMS = re.findall(r'<div class="emblem">(<svg.*?</svg>)</div>', home, re.S)

CK = '<svg fill="none" stroke="currentColor" stroke-width="2"><use href="#i-check"/></svg>'


def _abs(s):
    return re.sub(r'href="#', 'href="/#', s)


def page(slug, title, description, body, scripts=('/js/site.js',)):
    head = re.sub(r'<title>.*?</title>', f'<title>{title} · Kings Reach</title>', _HEAD)
    head = re.sub(r'<meta name="description" content=".*?">', f'<meta name="description" content="{description}">', head)
    head = re.sub(r'<meta property="og:title" content=".*?">', f'<meta property="og:title" content="{title} · Kings Reach">', head)
    head = re.sub(r'<link rel="preload".*?\n', '', head)
    header = _abs(_HEADER).replace(f'href="/{slug}/"', f'href="/{slug}/" aria-current="page"')
    footer = _abs(_FOOTER)
    js = '\n'.join(f'<script src="{s}" defer></script>' for s in scripts)
    html = f'''{head}<body class="page-{slug}">
<a class="skip" href="#main">Skip to content</a>
{SPRITE}
{header}

<main id="main">
{body}
</main>

{footer}

<div class="toast" role="status" aria-live="polite"></div>
{js}
</body>
</html>
'''
    out = root / 'site' / slug / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)
    print('wrote', out, len(html))


def hero(img, w, h, eyebrow, title, lead, extra='', pos='center 40%'):
    return f'''  <section class="page-hero" aria-labelledby="page-title">
    <div class="page-hero-media"><img src="/img/{img}.webp" alt="" width="{w}" height="{h}" fetchpriority="high" style="object-position:{pos}"></div>
    <div class="wrap page-hero-inner">
      <span class="eyebrow reveal">{eyebrow}</span>
      <h1 id="page-title" class="reveal" style="--d:.08s">{title}</h1>
      <p class="lead reveal" style="--d:.16s">{lead}</p>{extra}
    </div>
  </section>
'''


def head(eyebrow, title, lead='', center=True):
    c = ' center' if center else ''
    ec = ' centered' if center else ''
    lp = f'\n        <p class="lead">{lead}</p>' if lead else ''
    return f'''      <div class="section-head{c} reveal">
        <span class="eyebrow{ec}">{eyebrow}</span>
        <h2>{title}</h2>{lp}
      </div>'''


JOIN = '''  <section class="section cta-band">
    <div class="wrap center">
      <span class="eyebrow centered reveal">Your story starts today</span>
      <h2 class="reveal">The kingdom is waiting</h2>
      <div class="cta-row reveal">
        <button class="ip" type="button" data-copy="play.kingsreach.net" aria-label="Copy server address play.kingsreach.net"><span class="ip-label">Java</span><span class="ip-addr">play.kingsreach.net</span><span class="ip-copy"><svg fill="none" stroke="currentColor" stroke-width="1.8"><use href="#i-copy"/></svg><span>Copy</span></span></button>
        <a class="btn btn-ghost" href="https://discord.gg/uSs4zet7ba" rel="noopener">Join the Discord</a>
      </div>
    </div>
  </section>
'''
