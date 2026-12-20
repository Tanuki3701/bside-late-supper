# B-Side home (v7, "the dark room"), generated from the shared restaurant content in js/bside.js.
# Blueprint: docs/design-v7.md "首頁 index"; direction: .taste-skill/sheet-v7.txt.
import sys, json, subprocess
sys.path.insert(0, "tools/pages")
from mk import t, page, printed_menu, neon_logo
B = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require("./js/bside.js");console.log(JSON.stringify(window.BSIDE))']))
C, I, H, P, D = B['courses'], B['info'], B['hours'], B['price'], B['drinks']
S = next(c for c in C if c.get('signature'))
SIG = B['signature']
PH = 'assets/photo/bside/'

def zh_sent(s):  # split a Chinese paragraph into sentences, keeping the full stop
    return [x + '。' for x in s.split('。') if x]
def en_sent(s):
    out = [x.strip() for x in s.replace('. ', '.\n').split('\n') if x.strip()]
    return out
def first(pair):  return t(zh_sent(pair[0])[0], en_sent(pair[1])[0])
def rest(pair):   return t(''.join(zh_sent(pair[0])[1:]), ' '.join(en_sent(pair[1])[1:]))

def listening(c):
    return t(c['artist'] + '〈' + c['song'] + '〉', c['artist'] + ', “' + c['song'] + '”')
def listen_links(c):
    return (f'<a href="{c["spotify"]}" target="_blank" rel="noopener">{t("在 Spotify 播放", "Play on Spotify")}</a>'
            f'<a href="{c["youtube"]}" target="_blank" rel="noopener">{t("官方 YouTube", "Official YouTube")}</a>')
def course_copy(c):
    return (f'<p class="jb-why">{t(*c["why"])}</p><p class="small">{t(*c["plate"])}</p>'
            f'<p class="jb-song">{listening(c)}</p><p class="jb-links">{listen_links(c)}</p>')

options = ''.join(f'<option value="{i}">{c["n"]} · {c["zh"]}</option>' for i, c in enumerate(C))

# The ten courses as one-size rows: number, dish, song and artist, time.
def row(c):
    return (f'<li><a class="lineup-row" href="menu.html#course-{c["n"].lower()}">'
            f'<span class="lu-n figures">{c["n"]}</span>'
            f'<span class="lu-dish">{t(c["zh"], c["en"])}</span>'
            f'<span class="lu-song">{c["song"]}</span>'
            f'<span class="lu-artist">{c["artist"]}</span>'
            f'<span class="lu-time figures">{c["time"]}</span></a></li>')
lineup = ''.join(row(c) for c in C)

# Prices set like a menu, on a paper card.
def item(name, value, desc):
    total = round(value * (1 + P['service']))
    return (f'<li class="pr-item"><p class="pr-line"><span>{name}</span><span class="figures">NT${value:,}</span></p>'
            f'<p class="pr-desc">{desc}</p>'
            f'<p class="pr-desc figures">{t(f"含服務費 NT${total:,}", f"NT${total:,} with service")}</p></li>')
prices = (
    f'<div class="pr-group"><h3>{t("套餐", "Set menu")}</h3><ul>'
    + item(t('十道套餐', 'Ten-course menu'), P['course'], t('包含招牌三明治與餐後熱茶，用餐約兩小時。', 'Includes the signature sandwich and a closing hot tea. Allow about two hours.'))
    + item(t('三款飲品搭配', 'Three-drink pairing'), P['pairing'], t('・'.join(d['zh'] for d in D)+'。另備單杯酒款與無酒精飲品', ', '.join(d['en'] for d in D)+'. Other wines, beers and alcohol-free drinks by the glass'))
    + '</ul></div>'
    f'<div class="pr-group"><h3>{t("單點", "À la carte")}</h3><ul>'
    + item(t('當季三明治', 'Seasonal sandwich'), P['splice'], t('01:30 後僅供當季三明治與飲品，最後點餐 03:30。', 'After 01:30, only the seasonal sandwich and drinks are served. Last orders 03:30.'))
    + '</ul>'
    f'<p class="pr-note">{t("以上價格另加 10% 服務費。", "All prices are subject to a 10% service charge.")}</p></div>'
)

hours_rows = (
    f'<div><dt>{t("週三至週日", "Wednesday to Sunday")}</dt><dd class="figures">{H["open"]}–{H["close"]}</dd></div>'
    f'<div><dt>{t("套餐最後入席", "Last seating, ten courses")}</dt><dd class="figures">{H["lastSet"]}</dd></div>'
    f'<div><dt>{t("最後點餐", "Last orders")}</dt><dd class="figures">{H["lastSingle"]}</dd></div>'
)
closed = t('每週一、週二公休。', 'Closed on Mondays and Tuesdays.')
ig = I['socials'][0]

EDITIONS = json.loads(open('tools/pages/record-editions.json').read())
def short(c): return c['short'][0], c['short'][1]
def card(i, c):
    zs, es = short(c)
    return (f'<li><a class="cr-card" href="menu.html#course-{c["n"].lower()}" style="--c:{EDITIONS[i]["color"]}">'
            f'<figure><img src="{PH}dish-{c["id"]}.webp" alt="{c["plate"][0]}" data-alt-en="{c["plate"][1]}" width="1600" height="1200" loading="lazy" decoding="async"></figure>'
            f'<span class="cr-n" lang="en">{c["n"]} · {EDITIONS[i]["title"]}</span>'
            f'<span class="cr-name">{t(zs, es)}</span>'
            f'<span class="cr-song" lang="en">{c["song"]}<small>{c["artist"]}</small></span></a></li>')
cards = ''.join(card(i, c) for i, c in enumerate(C))

# Home-only sleeve compositions; shared page generators remain untouched.
price_sleeves = ''.join(
    f'<li class="price-sleeve sleeve-{i}"><a href="{href}">'
    f'<span class="sleeve-catalog" lang="en">BSD / 0{i}<span>33⅓ · STEREO</span></span>'
    f'<figure><img src="{PH}{photo}.webp" width="1600" height="1200" loading="lazy" decoding="async" alt="{az}" data-alt-en="{ae}"></figure>'
    f'<p class="sleeve-label"><span>{t(zh,en)}</span><span class="figures">NT${value:,}</span></p>'
    f'<span class="sleeve-arrow" aria-hidden="true">↗</span></a></li>'
    for i, photo, zh, en, value, href, az, ae in [
        (1,'kitchen-pass','十道套餐','Ten-course menu',P['course'],'menu.html#prices','出餐檯上剛完成的一道菜','A finished course on the pass'),
        (2,'drink-pouchong','三杯飲品搭配','Three-drink pairing',P['pairing'],'menu.html#dr-h','柚香包種氣泡酒','Pomelo pouchong sparkling wine'),
        (3,'sig-open','當季三明治','Seasonal sandwich',P['splice'],'signature.html#prices','切開立放的當季三明治','The seasonal sandwich, cut and standing')
    ]
)
def note_icon(kind):
    paths = {
        'arrival':'<path d="M5 21V4h14v17M9 21v-7h6v7M9 8h6M12 4V2M3 21h18"/>',
        'guest':'<circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3M8 21v-4M16 21v-4"/>',
        'care':'<path d="M12 3 3 7v6c0 4 9 9 9 9s9-5 9-9V7zM8 12h8M12 8v8"/>'
    }
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">{paths[kind]}</svg>'

main = f'''
<section class="hero" id="tonight" aria-labelledby="h1">
  <figure class="hero-frame"><picture><source media="(max-width:700px)" srcset="{PH}storefront-m.webp" width="1200" height="1700"><img src="{PH}storefront.webp" alt="巷口亮著紅色 B-Side 燈的二樓店面" data-alt-en="The upstairs room behind the red B-Side light, at night" width="2000" height="1300" fetchpriority="high" decoding="async" data-drift="hero"></picture></figure>
  <div class="hero-in">
    <div class="hero-copy">
      <h1 id="h1" class="hero-name"><span class="hero-mark" lang="en">{neon_logo('hero')}</span><span class="sr">{t('台北深夜餐廳', 'Late-night restaurant in Taipei')}</span></h1>
      <p class="hero-line">{t(*I['tagline'])}</p>
      <p class="hero-what">{t(*I['intro'])}</p>
      <div class="hero-actions"><a class="btn" href="menu.html">{t('十道料理與歌曲', 'Explore the menu & music')}</a><a class="btn btn-quiet" href="#seat">{t('到店資訊', 'Visit')}</a></div>
    </div>
    <div class="open-sign" id="clock-card" data-state="soon">
      <span class="sign-chains" aria-hidden="true"></span>
      <button type="button" class="sign-board" id="clock" aria-label="查看入席時間 Show seating times" aria-expanded="false" aria-controls="clock-details">
        <span class="sign-word" id="sign-word" lang="en">SOON</span>
        <span class="sign-row"><span id="status" class="clock-status" aria-live="polite">{t(*I['hours'])}</span><span class="sign-time figures"><span id="clock-time">{H['open']}</span> <span class="clock-tz">{t('台北', 'Taipei')}</span></span></span>
        <span id="status-note" class="clock-note"></span>
        <span class="sign-hint" aria-hidden="true"><span class="sh-closed">{t('點一下看入席時間', 'Tap for seating times')}</span><span class="sh-open">{t('收合', 'Close')}</span><i class="sh-chev"></i></span>
      </button>
      <div id="clock-details" class="clock-details" hidden><p>{t(*I['seating'])}</p><a href="#seat">{t('入席資訊 →', 'Seating information →')}</a></div>
    </div>
  </div>
</section>

<section class="sec intro" id="story" aria-labelledby="story-h" data-enter>
  <figure class="intro-photo"><img src="{PH}counter.webp" alt="十個座位的木吧台，深夜只亮著幾盞燈" data-alt-en="The ten-seat wooden counter, lit by a few lamps late at night" width="2000" height="1300" loading="lazy" decoding="async"><figcaption lang="en"><span>BSD—01 / THE ROOM</span><span>TAIPEI · AFTER HOURS</span></figcaption></figure>
  <div class="intro-copy">
    <span class="intro-seal" aria-hidden="true"><span>B</span><small>SIDE / B</small></span>
    <span class="kicker" lang="en">About · Liner notes</span>
    <h2 id="story-h">{t('關於 B-Side', 'About B-Side')}</h2>
    <p class="lead">{t(*I['nameMeaning'])}</p>
    <p>{t(*I['story'])}</p>
    <div class="intro-imprint"><span>{t('十席吧台','Ten counter seats')}</span><span class="figures">23:00—04:00</span><span lang="en">SIDE B / TAIPEI</span></div>
  </div>
</section>

<section class="sec courses" id="courses" aria-labelledby="courses-h" data-enter>
  <div class="sec-head"><div><span class="kicker" lang="en">Tonight · Ten courses</span><h2 id="courses-h">{t('今晚的十道菜', 'Tonight’s ten courses')}</h2></div>
    <div class="cr-tools"><p>{t('左右瀏覽，選一道料理聆聽。', 'Browse the courses; select one to listen.')}</p><div class="cr-arrows js-only"><button type="button" class="cr-prev" aria-label="上一道 Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="cr-next" aria-label="下一道 Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div></div>
  <ol class="cr-rail" id="rail">{cards}</ol>
  <div class="cr-progress js-only" aria-hidden="true"><i></i></div>
</section>

<section class="sec sig" id="splice" aria-labelledby="splice-h" data-enter>
  <figure class="sig-photo drift-frame"><img src="{PH}sig-open.webp" alt="白瓷盤上直立的三明治，切面可見當季內餡" data-alt-en="An upright sandwich on a porcelain plate, showing its seasonal filling" width="2000" height="1500" loading="lazy" decoding="async" data-drift></figure>
  <div class="sig-copy">
    <span class="kicker" lang="en">Signature · {S['n']}</span>
    <h2 id="splice-h">{t(S['zh'], S['en'])}</h2>
    <p>{t(*SIG['concept'])}</p>
    <p class="sig-song">{t('搭配歌曲：', 'Paired song: ')}<span lang="en">{S['artist']} — {S['song']}</span></p>
    <a class="btn" href="signature.html">{t('探索三明治切面', 'Explore the sandwich')}</a>
  </div>
</section>

<section class="sec prices" id="prices" aria-labelledby="prices-h" data-enter>
  <div class="prices-side">
    <span class="kicker" lang="en">Prices · The collection</span>
    <h2 id="prices-h">{t('價目', 'Prices')}</h2>
    <p>{t('向下捲動，展開深夜菜單。', 'Scroll to reveal the late supper menu.')}</p>
    <div class="sleeve-counter"><span class="counter-rule" lang="en" aria-hidden="true">B-SIDE / LATE SUPPER COLLECTION</span><ol class="price-sleeves">{price_sleeves}</ol><span class="collection-stamp" aria-hidden="true">B<br><small>SELECTED<br>AFTER DARK</small></span></div>
    <div class="collection-foot" lang="en"><span>01 / SUPPER</span><span>02 / PAIRING</span><span>03 / SIGNATURE</span></div>
  </div>
  {printed_menu(prices+'<a href="#seat">'+t('查看候位與入席時間 →','See walk-ins and seating times →')+'</a>')}
</section>

<section class="sec visit" id="seat" aria-labelledby="visit-h" data-enter>
  <figure class="visit-photo"><span class="door-index" lang="en" aria-hidden="true">B-SIDE<br><b>2F ↗</b></span><img src="{PH}door.webp" alt="巷內的門口與通往二樓的樓梯" data-alt-en="The doorway in the lane and the stairs to the second floor" width="1200" height="1700" loading="lazy" decoding="async"><figcaption lang="en"><span>BSD—02 / THE ENTRANCE</span><span>FOLLOW THE RED LIGHT ↗</span></figcaption></figure>
  <div class="visit-copy">
    <span class="kicker" lang="en">Visit</span>
    <h2 id="visit-h">{t('入席與資訊', 'Visit & information')}</h2>
    <div class="visit-address"><span class="address-marker" aria-hidden="true">↗<small>2F</small></span><p>{t(*I['area'])}</p></div>
    <div class="visit-ticket"><div class="ticket-head" lang="en"><span>ADMISSION / B-SIDE</span><span>23—04</span></div><dl class="visit-hours">{hours_rows}</dl><p class="small">{closed}</p><span class="ticket-perf" aria-hidden="true"></span></div>
  </div>
  <div class="house-sleeve">
    <div class="house-clip" aria-hidden="true"></div>
    <header class="house-imprint" lang="en"><span class="house-label" aria-hidden="true">B<small>SIDE</small></span><span>HOUSE NOTES<br><small>AT THE LATE-NIGHT COUNTER</small></span><span class="house-speed">33⅓<br><small>TAIPEI</small></span></header>
    <div class="visit-cols">
      <article class="visit-note"><div class="note-head"><span class="note-caption" lang="en">AT THE DOOR</span><h3>{t('現場候位', 'Walk-ins')}</h3></div><p>{t(*I['walkins'])}</p></article>
      <article class="visit-note"><div class="note-head"><span class="note-caption" lang="en">AT THE COUNTER</span><h3>{t('入席須知', 'Before you come')}</h3></div><ul class="visit-rules"><li>{t(*I['adults'])}</li><li>{t(*I['dress'])}</li><li>{t(*I['contact'])}</li></ul></article>
      <article class="visit-note"><div class="note-head"><span class="note-caption" lang="en">FROM THE KITCHEN</span><h3>{t('過敏與飲食限制', 'Allergies & dietary needs')}</h3></div><p>{t(*I['allergies'])}</p></article>
    </div>
    <div class="visit-contact"><span class="house-contact-mark" lang="en" aria-hidden="true">B-SIDE / AFTER MIDNIGHT</span><a class="visit-btn" href="{ig['url']}" target="_blank" rel="noopener">Instagram {ig['handle']} <span aria-hidden="true">↗</span></a></div>
  </div>
</section>
'''
open('index.html', 'w').write(page('B-Side 深夜餐室', 'B-Side Late-Night Dining Room', 'tonight', main, css='home.css', js='js/bside.js js/home.js', body=' class="pg-home"'))
