import sys,json,subprocess; sys.path.insert(0,"tools/pages")
from mk import t,page,printed_menu,price_trio
from pathlib import Path
EDITIONS=json.loads(Path('tools/pages/record-editions.json').read_text())
# 文案唯一來源是 js/bside.js;這裡只產生沒有 JS 也讀得到的 HTML
# v7 "the dark room": the turntable is the one lit object; see docs/design-v7.md (菜單 menu).
B=json.loads(subprocess.check_output(['node','-e','globalThis.window=globalThis;require("./js/bside.js");console.log(JSON.stringify(BSIDE))']))
C=B['courses']; D=B['drinks']; P=B['price']; H=B['hours']; I=B['info']
def nt(n): return f'NT${n:,}'
def num(n): return f'{n:,}'
def listen(c): return f'{c["artist"]}〈{c["song"]}〉', f'{c["artist"]}, “{c["song"]}”'
# Whole sentences from bside.js, never rewritten: zh[a:b] with en[c:d] (the English splits into more sentences).
def sentences(pair,a,b,c,d):
    zh=[s+'。' for s in pair[0].split('。') if s]; en=[s if s.endswith('.') else s+'.' for s in pair[1].split('. ') if s]
    return ''.join(zh[a:b]), ' '.join(en[c:d])
PH='assets/photo/bside/'

c0=C[0]
def short(c): return c['short'][0], c['short'][1]

# ---------- the turntable: HTML layers in a 1000x800 deck; geometry shared with js/menu.js ----------
grooves=''.join(f'<circle r="{r}"/>' for r in range(328,152,-3))
gaps=''.join(f'<circle r="{330-36*k}"/>' for k in range(1,5))
RECORD=f'''<svg viewBox="-345 -345 690 690" aria-hidden="true"><circle r="345" class="rec-body"/><circle r="341" class="rec-edge"/><g class="rec-grooves">{grooves}</g><g class="rec-gaps">{gaps}</g><circle r="150" class="rec-runout"/></svg>'''
STROBE=''.join(f'<rect x="-3" y="-358" width="6" height="10" transform="rotate({i*4})"/>' for i in range(90))
ARM='''<svg class="tt-armsvg" viewBox="0 0 1000 800" aria-hidden="true">
 <defs><linearGradient id="tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4ead6"/><stop offset=".5" stop-color="#b9a98e"/><stop offset="1" stop-color="#6b5d4b"/></linearGradient>
 <radialGradient id="pivotg"><stop offset="0" stop-color="#e8dcc6"/><stop offset=".6" stop-color="#7d6e5a"/><stop offset="1" stop-color="#2a221b"/></radialGradient>
 <filter id="armblur" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="6"/></filter></defs>
 <g class="tt-rest"><rect x="826" y="566" width="36" height="46" rx="6"/><rect x="818" y="558" width="52" height="10" rx="3" class="tt-rest-cup"/></g>
 <g class="tt-shadow" filter="url(#armblur)"><g class="tt-shadow-arm"><rect x="-112" y="-24" width="64" height="48" rx="10"/><rect x="-50" y="-7" width="575" height="14" rx="7"/><rect x="505" y="-18" width="70" height="36" rx="6"/></g></g>
 <g class="tt-armg">
  <path class="tt-arm-hit" d="M-112 0H590"/>
  <rect x="-112" y="-24" width="64" height="48" rx="10" class="tt-weight"/><path d="M-96 -24v48M-82 -24v48M-68 -24v48" class="tt-knurl"/>
  <rect x="-50" y="-6" width="560" height="12" rx="6" fill="url(#tube)"/>
  <circle cx="555" cy="0" r="16" class="tt-ripple"/><g transform="translate(505 0)"><rect x="0" y="-18" width="70" height="36" rx="5" class="tt-shell"/><rect x="22" y="-10" width="38" height="20" rx="2" class="tt-cart"/><path d="M62 16l24 12" class="tt-finger"/><circle cx="50" cy="0" r="5" class="tt-stylus"/></g>
 </g>
 <g class="tt-pivot"><circle cx="860" cy="140" r="62" class="tt-pivot-base"/><circle cx="860" cy="140" r="38" fill="url(#pivotg)"/><circle cx="860" cy="140" r="10" class="tt-pivot-cap"/></g>
</svg>'''

turntable=f'''<div class="tt" id="tt" data-ui data-phase="rest" style="--label-color:{EDITIONS[0]['color']}">
 <div class="tt-plinth" aria-hidden="true"></div>
 <div class="tt-platter" aria-hidden="true"><svg viewBox="-360 -360 720 720"><circle r="360" class="pl-rim"/><g class="pl-strobe">{STROBE}</g><circle r="346" class="pl-mat"/></svg></div>
 <div class="tt-disc" id="disc" aria-hidden="true">
  <div class="tt-flip"><div class="tt-record">{RECORD}<div class="tt-label" data-pattern="{EDITIONS[0]['pattern']}"></div></div></div>
  <div class="tt-sheen"></div>
  <div class="tt-labeltext"><span class="lt-brand" lang="en">B-Side</span><span class="lt-title" lang="en">{EDITIONS[0]['title']}</span><span class="lt-num" lang="en">A1</span></div>
  <i class="tt-spindle"></i>
 </div>
 {ARM}
 <button class="tt-lever js-only" id="lever" type="button" tabindex="-1" aria-hidden="true" title="Cue"><i></i></button>
 <span class="tt-led" aria-hidden="true"></span>
 <div class="tt-arm-focus" id="arm" tabindex="0" role="slider" aria-label="唱臂 Tone arm" aria-describedby="tt-keys" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0"></div>
</div>'''

def row(i,c):
    zs,es=short(c)
    return f'''<li><a class="tl-row" href="#course-{c['n'].lower()}" data-i="{i}"><span class="tl-n">{c['n']}</span><span class="tl-name">{t(zs,es)}</span><span class="tl-song" lang="en">{c['song']}</span><i class="tl-bar" aria-hidden="true"></i></a></li>'''
tracklist=f'''<div class="tl-side" data-side="A"><h3>{t('第一面・午夜','Side 1 · Midnight')}</h3><ol>{''.join(row(i,c) for i,c in enumerate(C[:5]))}</ol></div><div class="tl-side" data-side="B"><h3>{t('第二面・黎明前','Side 2 · Before dawn')}</h3><ol>{''.join(row(i+5,c) for i,c in enumerate(C[5:]))}</ol></div>'''

def details(c):
    return f'''<p class="np-why">{t(*c['why'])}</p><p class="np-plate">{t(*c['plate'])}</p><p class="np-service">{t(*c['service'])}</p>'''
def music(c):
    return f'''<p class="np-pairing">{t(*c['pairing'])}</p><p class="np-song"><span class="np-artist">{c['artist']}</span> <span lang="en">“{c['song']}”</span></p><p class="np-links"><a href="{c['spotify']}" target="_blank" rel="noopener">Spotify</a><a href="{c['youtube']}" target="_blank" rel="noopener">YouTube</a></p>'''

fallback=''.join(f'''<article id="course-{c['n'].lower()}"><h3><span class="np-n">{c['n']}</span> {t(c['zh'],c['en'])}</h3>{details(c)}{music(c)}</article>''' for c in C)

def seasonal_pairings(signature):
    labels = {}
    for season in signature['seasons']:
        detail = signature['seasonDetails'][season['id']]
        zh, en = detail['sandwich']
        prefix = t(f"{season['zh']}季搭配・", f"{season['en']} pairing · ")
        href = f"signature.html?season={season['id']}#seasonTicket"
        labels[detail['drink']] = f'{prefix}<a class="sandwich-link" data-plain href="{href}">{t(zh, en)}</a>'
    return labels

pairing_labels = seasonal_pairings(B['signature'])
drinks=''.join(f'''<article class="drink" id="drink-{d['id']}" style="--r:{['-2deg','1.5deg','-1deg','1deg'][D.index(d)]}"><span class="drink-no" lang="en">No. {D.index(d)+1:02d}</span><img src="{PH}drink-{d['id']}.webp" width="2000" height="1500" loading="lazy" decoding="async" alt="{d['zh']}" data-alt-en="{d['en']}"><div class="drink-body"><p class="drink-with">{pairing_labels[d['id']]}</p><p class="drink-with figures">{t('搭配 '+d['with'],'With '+d['with'])}</p><h3>{t(d['zh'],d['en'])}</h3><p class="drink-plate">{t(*d['plate'])}</p><p class="drink-service">{t(*d['service'])}</p></div></article>''' for d in D)

bar_items=[('精選葡萄酒','Wine by the glass','紅白與氣泡，隨季更替','Red, white and sparkling, changing with the season'),
 ('台灣精釀啤酒','Taiwanese craft beer','生啤兩款，瓶裝數款','Two on tap and a few bottles'),
 ('經典調酒','Classic cocktails','深夜短飲與高球','Short late-night drinks and highballs'),
 ('無酒精特調','Alcohol-free','冷泡茶、氣泡果飲與熱茶','Cold-brew teas, sparkling fruit and hot tea')]
bar_card=f'''<aside class="bar-card" aria-labelledby="bar-h"><div class="bar-head"><span class="kicker" lang="en">From the bar · By the glass</span><h3 id="bar-h">{t('酒單另備','Also from the bar')}</h3><p>{t('四款特調之外，另備酒精與無酒精飲品，皆可單杯點用。01:30 後的三明治時段，飲品照常供應。','Beyond the pairing, the bar pours wines, beers, cocktails and alcohol-free drinks by the glass. They are served through the sandwich hours after 01:30.')}</p></div><ul class="bar-list">'''+''.join(f'<li><b>{t(a,b)}</b><span>{t(c,d)}</span></li>' for a,b,c,d in bar_items)+'</ul></aside>'
seat_set=('包含招牌三明治與餐後熱茶，最後入席時間為 01:30，用餐約兩小時。','Includes the signature sandwich and a closing hot tea. Last seating 01:30; allow about two hours.')
seat_single=('01:30 後僅供當季三明治與飲品，最後點餐 03:30。','After 01:30, only the seasonal sandwich and drinks are served. Last orders 03:30.')
svc_note=('以上價格另加 10% 服務費。','All prices are subject to a 10% service charge.')
price_rows=[
 (t('十道套餐','Ten-course menu'),nt(P['course']),seat_set),
 (t('四款特調','Four house drinks'),nt(P['pairing']),('・'.join(d['zh'] for d in D)+'。另備單杯酒款與無酒精飲品',', '.join(d['en'] for d in D)+'. Other wines, beers and alcohol-free drinks by the glass')),
 (t('深夜招牌三明治','Late-night signature sandwich'),nt(P['splice']),seat_single),
]
prices=''.join(f'''<div class="pr-item"><dt>{n}</dt><dd class="pr-price figures">{p}</dd><dd class="pr-desc">{t(*d)}</dd></div>''' for n,p,d in price_rows)

main='<script>window.RECORD_EDITIONS='+json.dumps(EDITIONS)+';</script>'+f'''
<section class="station" id="turntable" aria-labelledby="st-h">
 <header class="st-head">
  <div class="st-title"><span class="kicker" lang="en">LP · BSD-2300 · Side B · Ten courses</span><h1 id="st-h">{t('今夜十道，十首歌','Ten courses, ten songs tonight')}</h1>
   <p class="st-lede">{t('選一道料理，聽一首相伴的歌。亦可拖曳唱臂選曲。','Choose a course to hear its paired song. You can also drag the tonearm to select a track.')}</p></div>
 </header>
 <div class="st-grid">
  <div class="st-deck">
   <div class="deck-case">{turntable}<span class="deck-plate" lang="en" aria-hidden="true">B-Side · Model BS-23 · Stereo turntable</span></div>
   <div class="tt-bar js-only">
    <button class="tt-btn" id="motor" type="button" aria-pressed="false"><i class="tt-btn-led"></i><span class="lbl">{t('啟動','Start')}</span></button>
    <button class="tt-btn" id="cue" type="button" aria-pressed="false"><span class="lbl">{t('落針','Lower')}</span></button>
    <button class="tt-btn" id="arm-rest" type="button">{t('回臂','Return')}</button>
    <button class="tt-btn" id="flip" type="button"><span class="lbl">{t('翻到第二面','Flip to side 2')}</span></button>
    <div class="tt-rpm" role="radiogroup" aria-label="唱盤轉速 Platter speed (rpm)"><span class="tt-rpm-label" aria-hidden="true">{t('轉速','Speed')}</span><button type="button" role="radio" data-rpm="33.333" aria-checked="true">33⅓</button><button type="button" role="radio" data-rpm="45" aria-checked="false">45</button><span class="tt-rpm-label" aria-hidden="true">rpm</span></div>
   </div>
   <p class="tt-status js-only" id="tt-status" role="status"></p><a class="np-jump" href="#np">{t('料理詳情 ↓','Dish details ↓')}</a>
   <p class="sr" id="tt-keys">{t('鍵盤：左右鍵把唱臂移到上一軌或下一軌，Enter 落針或抬針，Home 回臂。','Keyboard: left and right move the arm a track, Enter lowers or raises it, Home returns the arm.')}</p>
   <nav class="tracklist js-only" aria-label="曲目 Tracks">{tracklist}</nav>
  </div>
  <article class="np js-only" id="np">
   <figure class="np-shot"><span class="np-tape" aria-hidden="true"></span><img id="np-img" src="{PH}dish-{c0['id']}.webp" width="1600" height="1200" decoding="async" fetchpriority="high" alt="{c0['plate'][0]}" data-alt-en="{c0['plate'][1]}"><figcaption class="np-cap" lang="en" aria-hidden="true"><span>BSD-2300 / Tonight’s plate</span><span>Side B · 33⅓</span></figcaption></figure>
   <div class="np-body">
    <p class="kicker np-kicker" lang="en"><span id="np-n">{c0['n']}</span> · <span id="np-edition">{EDITIONS[0]['title']}</span></p>
    <h2 id="np-name">{t(c0['zh'],c0['en'])}</h2>
    <div id="np-details">{details(c0)}</div>
    <div class="np-music"><p class="np-label">{t('歌曲與滋味','Song & flavour')}</p><div id="np-meta">{music(c0)}</div>
     <button class="np-play" id="preview" type="button"><span class="np-play-icon" aria-hidden="true"></span><span class="lbl">{t('落針播放','Lower needle & play')}</span></button>
     <p id="preview-status" class="np-state" role="status" hidden></p><div id="snippet" hidden></div>
     <p class="np-note">{t('播放 Spotify 官方試聽，約 30 秒；部分瀏覽器需在播放器內再按一次播放。','Plays the official Spotify preview, about 30 seconds. Some browsers need another press inside the player.')}</p></div>
    <p id="signature-link" hidden><a class="more" href="signature.html">{t('探索招牌三明治 →','Explore the signature sandwich →')}</a></p>
   </div>
  </article>
 </div>
 <div class="record-fallback">{fallback}</div>
</section>
<section class="menu-prices" id="prices" aria-labelledby="pr-h" data-enter>
 <div class="pr-side"><span class="kicker" lang="en">Prices · The collection</span><h2 id="pr-h">{t('套餐與價目','Menu and prices')}</h2><p>{t(*svc_note)}</p><p>{t(*I['hours'])}</p><a class="more" href="index.html#seat">{t('入席與候位 →','Seating and walk-ins →')}</a>{price_trio(P)}</div>
 {printed_menu('<dl class="pr-list">'+prices+'</dl>')}
</section>
<section class="menu-drinks" aria-labelledby="dr-h" data-enter>
 <div class="sec-head"><div><span class="kicker" lang="en">Pairing · Four house drinks</span><h2 id="dr-h">{t('四款特調，佐十道餐點','Four house drinks for ten courses')}</h2></div><p>{t('從春季龍蝦到冬季鴨胸，每款特調各配一道當季三明治。套餐另附餐後熱茶。','From spring lobster to winter duck, each house drink pairs with a seasonal sandwich. A closing hot tea is included separately with the set menu.')}</p></div>
 <div class="drinks">{drinks}</div>
 {bar_card}
</section>
'''
open('menu.html','w').write(page('菜單｜B-Side','Menu | B-Side','menu',main,'menu.css','js/bside.js js/menu.js',' class="pg-rec"'))
