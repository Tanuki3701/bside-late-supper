from assets import version_html
import json, subprocess
_B = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require("./js/bside.js");console.log(JSON.stringify(window.BSIDE))']))
_I = _B['info']
_S = next(c for c in _B['courses'] if c.get('signature'))
# 由模板產生共用頁首頁尾,確保各頁一致。head 載入 js/site.js 與 js/sound.js(皆為合約 API,見檔頭註解)
# v7 shared layer: plain nav bar (wordmark, four links, globe, pause) and the quiet footer. See docs/design-v7-foundation.md.
import re as _re
# A Chinese paragraph with several sentences reads one sentence per line: break after every 。 that is not the last.
# Chinese copy is set without full stops: a sentence break becomes a line break and the final 。 is dropped.
def zh_lines(zh): return _re.sub(r'。(?=[」』）)])', '', _re.sub(r'。\s*$', '', _re.sub(r'。(?=[^」』）)\s<])', '<br>', zh)))
def t(zh,en): return f'<span class="t" lang="zh-Hant">{zh_lines(zh)}</span><span class="t" lang="en">{en}</span>'
def printed_menu(body, title_zh='深夜餐室菜單', title_en='Late supper menu'):
    # A paper menu tucked into an oxblood pocket. js/site.js pulls it out with scroll progress (--pull 0→1).
    return f'''<div class="menu-object" id="price-menu">
 <div class="menu-stage">
  <article class="menu-paper" id="printed-menu" aria-label="{title_zh} {title_en}">
   <header class="menu-top"><span class="menu-staple" aria-hidden="true"></span><p class="menu-imprint" lang="en">B-Side</p><p class="menu-edition" lang="en">Dining room · Taipei · 23:00–04:00</p><h3>{t(title_zh,title_en)}</h3></header>
   <div class="menu-sheet-body">{body}<p class="printed-end" lang="en">Thank you for staying up.</p></div>
  </article>
  <div class="menu-pocket" aria-hidden="true"><span lang="en">B-Side</span><small lang="en">Late supper · Taipei</small></div>
 </div>
</div>'''
def price_trio(P):
    # The three things on the price card, as pictures: set menu, drinks, sandwich.
    items=[('kitchen-pass','十道套餐','Ten-course menu',P['course'],'出餐檯上剛完成的一道菜','A finished course on the pass'),
           ('drink-pouchong','四款特調','Four house drinks',P['pairing'],'柚香包種氣泡酒','Pomelo pouchong sparkling wine'),
           ('sig-open','當季三明治','Seasonal sandwich',P['splice'],'切開立放的當季三明治','The seasonal sandwich, cut and standing')]
    li=''.join(f'''<li><figure><img src="assets/photo/bside/{f}.webp" width="1600" height="1200" loading="lazy" decoding="async" alt="{az}" data-alt-en="{ae}"></figure><p>{t(zh,en)}<span class="figures">NT${v:,}</span></p></li>''' for f,zh,en,v,az,ae in items)
    return f'<ul class="pr-trio">{li}</ul>'
_TICK=[('凌晨一點，城市翻至 B 面', 'At 1 am the city turns to its B-side'), ('十個座位，十首歌，一盞未熄的燈', 'Ten seats, ten songs, one light still on'), ('唱針落下，夜色漸緩', 'The needle drops; the night slows'), ('窗外雨未歇，席間尚有餘味', 'Rain at the window, a lingering taste at the counter'), ('第二面收尾，餘韻留在黎明前', 'Side two ends; its echo lingers before dawn'), ('23:00 開燈 · 04:00 熄燈', 'Lights on 23:00 · Lights out 04:00')]

def neon_logo(uid, full=True, letters_cls='nl'):
    """The B-Side neon sign: a pink record ring, an amber tone-arm, cream 'B-Side' tubes and an amber 'late supper' script.
    full=False gives the compact mark used in the nav (ring + letters only)."""
    glow=f'''<defs><filter id="ng{uid}" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'''
    word=''.join(f'<tspan class="{letters_cls}" style="--i:{i}">{ch}</tspan>' for i,ch in enumerate('B-Side'))
    ring=f'''<g class="nl-ring" filter="url(#ng{uid})"><circle cx="150" cy="150" r="118"/><circle class="nl-ring-in" cx="150" cy="150" r="98"/><path class="nl-groove" d="M80 150a70 70 0 0 1 70-70M220 150a70 70 0 0 1-70 70"/><circle class="nl-hole" cx="150" cy="150" r="7"/></g>'''
    if not full:
        return f'''<svg class="neon-logo neon-logo-mark" viewBox="20 20 600 260" role="img" aria-label="B-Side">{glow}{ring}<text class="nl-word" x="64" y="208" filter="url(#ng{uid})">{word}</text></svg>'''
    return f'''<svg class="neon-logo" viewBox="0 0 640 330" role="img" aria-label="B-Side late supper">{glow}
<path class="nl-wire" d="M320 0C318 16 300 22 300 34"/>
<g class="nl-pins"><circle cx="24" cy="24" r="5"/><circle cx="616" cy="24" r="5"/><circle cx="24" cy="306" r="5"/><circle cx="616" cy="306" r="5"/></g>
{ring}
<path class="nl-arm" filter="url(#ng{uid})" d="M330 40l-24 22-58 92M330 40a10 10 0 1 1 .1 0"/>
<text class="nl-word" x="64" y="208" filter="url(#ng{uid})">{word}</text>
<text class="nl-script" x="356" y="282" filter="url(#ng{uid})">late supper</text>
<path class="nl-dash" filter="url(#ng{uid})" d="M250 272h86M520 272h86"/>
</svg>'''
def social(x):
    label = x['name']+' · '+x['handle']
    if x.get('url'):
        label = '<a href="'+x['url']+'" target="_blank" rel="noopener">'+label+'</a>'
    return '<li>'+label+'</li>'
def social_link(x):
    label = x['name']+' '+x['handle']
    return '<a href="'+x['url']+'" target="_blank" rel="noopener">'+label+'</a>' if x.get('url') else '<span>'+label+'</span>'
def page(title_zh,title_en,cur,main,css='',js='',body=''):
    cssl=''.join(f'\n<link rel="stylesheet" href="css/{c}">' for c in css.split()); jsl=''.join(f'\n<script src="{j}"></script>' for j in js.split())
    NAV_META = {
        'tonight': ('01', 'Home', '深夜餐室的門口', 'The late-night dining room entrance'),
        'menu': ('02', 'The record', '十道料理與十首歌', 'Ten courses, ten songs'),
        'signature': ('03', 'Signature', '四季內餡，一覽切面', 'A look inside each seasonal sandwich'),
        'seat': ('04', 'Visit', '夜燈巷 7 號 2 樓', '2F, No. 7, Yedeng Lane'),
    }
    def a(h,k,zh,en):
        no,kick,desc_zh,desc_en=NAV_META[k]
        return f'<a href="{h}"{" aria-current=\"page\"" if cur==k else ""}><span class="nav-no" aria-hidden="true">{no}</span><span class="nav-txt"><small class="nav-kick" lang="en" aria-hidden="true">{kick}</small><span class="nav-label">{t(zh,en)}</span><small class="nav-desc" aria-hidden="true">{t(desc_zh,desc_en)}</small></span></a>'
    return version_html(f'''<!doctype html>
<html lang="zh-Hant" data-lang="zh" data-type="place">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="B-Side 深夜餐室。台北中山區，十席吧台，23:00 至翌日 04:00，現場候位。">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="page-type" content="place">
<meta name="site-kind" content="other">
<meta name="page-kind" content="place">
<title data-en="{title_en}">{title_zh}</title>
<link rel="stylesheet" href="css/site.css">{cssl}
<link rel="stylesheet" href="css/paper-menu.css">
<script src="js/photo-assets.js"></script>
<script src="js/site.js"></script>
<script src="js/sound.js"></script>
</head>
<body{body}>
<a class="skip" href="#main">{t('跳到主要內容','Skip to content')}</a>
<header class="bar">
  <a class="mark" href="index.html" aria-label="B-Side 首頁 Home">{neon_logo('nav',False,'nm')}<span class="bulbs" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></a>
  <div class="onair js-only" aria-hidden="true"><i class="onair-led"></i><span class="onair-tag">On air</span><span class="onair-text"><span class="onair-run" data-onair></span></span><span class="onair-vu"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
  <nav class="nav" id="nav" aria-label="主要導覽 Main navigation">
    {a('index.html','tonight','首頁','Home')}
    {a('menu.html','menu','點唱菜單','Menu & music')}
    {a('signature.html','signature','招牌三明治','Signature')}
    {a('index.html#seat','seat','到店指南','Visit')}
    <div class="nav-disc" aria-hidden="true">
      <div class="fd-vinyl"><span class="fd-label"><b lang="en">B-Side</b><i></i><small lang="en">Late supper</small><small lang="en">33⅓ rpm</small></span><span class="nd-hole"></span></div>
      <svg class="nd-arm" viewBox="0 0 200 260"><circle class="nd-base" cx="160" cy="34" r="22"/><circle class="nd-pivot" cx="160" cy="34" r="9"/><path class="nd-tube" d="M160 34 C 150 110 120 160 78 196"/><rect class="nd-head" x="62" y="188" width="26" height="14" rx="3" transform="rotate(38 75 195)"/></svg>
    </div>
    <div class="nav-foot" aria-hidden="true"><span lang="en">Side B · Wed–Sun 23:00–04:00</span><span>{t('台北中山・夜燈巷 7 號 2 樓','2F, No. 7, Yedeng Lane, Zhongshan District, Taipei')}</span></div>
  </nav>
  <div class="bar-tools">
    <div class="lang"><button class="icon" id="globe" type="button" aria-label="選擇語言 Choose language" aria-haspopup="menu" aria-expanded="false" aria-controls="langMenu"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.200"/><path d="M2.800 12h18.400M12 2.800c5 5 5 13.400 0 18.400c-5-5-5-13.400 0-18.400M4.500 7.200h15M4.500 16.800h15"/></svg></button>
      <div class="lang-menu" id="langMenu" role="menu" hidden><button type="button" role="menuitemradio" data-lang="zh" lang="zh-Hant"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8l4 4 8-9"/></svg>繁體中文</button><button type="button" role="menuitemradio" data-lang="en" lang="en"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8l4 4 8-9"/></svg>English</button></div></div>
    <button class="burger js-only" type="button" aria-expanded="false" aria-controls="nav"><span class="burger-lines" aria-hidden="true"><i></i><i></i></span><span class="burger-txt">{t('選單','Menu')}</span></button>
  </div>
</header>
<main id="main">
<aside class="dining-rail" aria-label="用餐摘要 Dining essentials"><div class="ticker"><div class="ticker-run">{''.join(f'<span class="tk-item">{t(z,e)}</span>' for z,e in _TICK)}</div><div class="ticker-run" aria-hidden="true">{''.join(f'<span class="tk-item">{t(z,e)}</span>' for z,e in _TICK)}</div></div><a class="rail-visit" href="index.html#seat">{t('到店資訊','Visit')}</a></aside>
{main}
</main>
<footer class="foot">
  <div class="foot-disc" aria-hidden="true"><div class="fd-vinyl"><span class="fd-label"><b lang="en">B-Side</b><i aria-hidden="true"></i><small lang="en">Late supper</small><small lang="en">33⅓ rpm</small></span></div></div>
  <div class="foot-sleeve">
    <div class="foot-brand">
      <p class="foot-name" lang="en">{neon_logo('foot',True,'nf')}</p>
      <p class="foot-tag">{t('夜深了，留一餐給你。','A late meal, waiting for you.')}</p>
      <div class="foot-pick"></div>
    </div>
    <div class="foot-cols">
      <section><h4 lang="en">Hours</h4><p>{t(*_I['hours'])}</p><p>{t('僅採現場候位，不接受訂位。','Walk-ins only; no reservations.')}</p></section>
      <section><h4 lang="en">Find us</h4><p>{t(*_I['area'])}</p></section>
      <section><h4 lang="en">Pages</h4><nav class="foot-links" aria-label="頁尾導覽 Footer navigation"><a href="index.html">{t('首頁','Home')}</a><a href="menu.html">{t('點唱菜單','Menu & music')}</a><a href="signature.html">{t('招牌三明治','Signature sandwich')}</a><a href="index.html#seat">{t('到店指南','Visit')}</a>{''.join(social_link(x) for x in _I['socials'])}</nav></section>
    </div>
  </div>
  <div class="foot-strip"><span lang="en">BSD-2300 · Stereo · 33⅓ RPM · Taipei</span></div>
</footer>{jsl}
</body>
</html>
''')
