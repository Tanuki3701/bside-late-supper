import sys,json,subprocess,datetime
from pathlib import Path
sys.path.insert(0,'tools/pages')
from mk import t,page,printed_menu
B=json.loads(subprocess.check_output(['node','-e','global.window=global;require("./js/bside.js");console.log(JSON.stringify(BSIDE))']))
C=next(c for c in B['courses'] if c.get('signature')); S=B['signature']; P=B['price']
# v7 "the dark room": hero photo, season dial beside its photo, full-bleed cut stage, the steps as one list, price on a paper card.
photos=[s['id'] for s in S['seasons'] if Path('assets/photo/bside/sig-'+s['id']+'.webp').exists()]
first_sentence=lambda zh,en:(zh.split('。')[0]+'。',en.split('. ')[0]+'.')
# The season the build was made in; js/signature.js repaints for the visitor's own month.
m=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=8)).month
now=S['seasons'][0 if 3<=m<=5 else 1 if 6<=m<=8 else 2 if 9<=m<=11 else 3]
def season_img(s,cls,lazy=True):
    src='assets/photo/bside/sig-'+s['id']+'.webp' if s['id'] in photos else 'assets/photo/bside/sig-open.webp'
    return f'<img class="{cls}" src="{src}" width="2000" height="1500" alt="{s["zh"]}季內餡的三明治切面" data-alt-en="{s["en"]} filling, cut open"{" loading=\"lazy\"" if lazy else ""} decoding="async">'
import math
# The dial and the knife are drawn objects: inline SVG with flat fills, ticks every 30 degrees, a knurled knob edge.
dial_ticks=''.join(f'<line x1="{100+88*math.sin(math.radians(a)):.1f}" y1="{100-88*math.cos(math.radians(a)):.1f}" x2="{100+(80 if a%90 else 76)*math.sin(math.radians(a)):.1f}" y2="{100-(80 if a%90 else 76)*math.cos(math.radians(a)):.1f}"/>' for a in range(0,360,30) if a%90)
knurl=''.join(f'<line x1="{100+58*math.sin(math.radians(a)):.1f}" y1="{100-58*math.cos(math.radians(a)):.1f}" x2="{100+52*math.sin(math.radians(a)):.1f}" y2="{100-52*math.cos(math.radians(a)):.1f}"/>' for a in range(0,360,10))
dial_svg=f'<svg class="dial-face" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="100" class="df-bezel"/><g class="df-ticks">{dial_ticks}</g><circle cx="100" cy="100" r="62" class="df-well"/></svg>'
knob_svg=f'<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="58" class="dk-body"/><g class="dk-knurl">{knurl}</g><circle cx="100" cy="100" r="47" class="dk-cap"/><circle cx="100" cy="100" r="47" class="dk-light"/><rect x="96" y="57" width="8" height="28" class="dk-pointer"/></svg>'
knife_svg='''<svg viewBox="0 0 240 60" aria-hidden="true">
 <defs>
  <linearGradient id="chef-steel" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#f8ecd5"/><stop offset=".18" stop-color="#f4f1e7"/><stop offset=".38" stop-color="#aab2b1"/><stop offset=".58" stop-color="#e5e7df"/><stop offset=".82" stop-color="#929d9e"/><stop offset="1" stop-color="#e3d5ba"/></linearGradient>
  <linearGradient id="chef-bevel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c9d1ce"/><stop offset="1" stop-color="#faf5e8"/></linearGradient>
  <linearGradient id="chef-walnut" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#654631"/><stop offset=".25" stop-color="#3f2b20"/><stop offset=".7" stop-color="#251a15"/><stop offset="1" stop-color="#503525"/></linearGradient>
  <linearGradient id="chef-brass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0d596"/><stop offset=".45" stop-color="#a77c3c"/><stop offset="1" stop-color="#e5c98b"/></linearGradient>
 </defs>
 <path d="M84 12H140C176 12 207 17 238 31C219 44 183 51 148 52H96L91 41H84Z" fill="url(#chef-steel)" stroke="#888d86" stroke-width=".8"/>
 <path d="M96 45C146 46 200 43 238 31C218 45 182 52 148 53H96Z" fill="url(#chef-bevel)"/>
 <path d="M96 52H148C183 51 219 44 238 31" fill="none" stroke="#fff9e9" stroke-width="1.2"/>
 <path d="M100 15H140C175 15 207 20 226 27" fill="none" stroke="#fff9e6" stroke-width="1" opacity=".8"/>
 <path d="M9 20C30 19 58 18 84 14L88 18V42L83 46C55 41 28 41 9 42C3 42 1 39 1 33V28C1 23 3 20 9 20Z" fill="url(#chef-walnut)" stroke="#b09264" stroke-width=".8"/>
 <path d="M8 25C33 22 59 24 79 20M8 35C32 32 57 35 78 30M14 39C40 36 56 39 77 36" fill="none" stroke="#a77c4d" stroke-width=".6" opacity=".32"/>
 <path d="M84 14H93V44L84 46Z" fill="url(#chef-steel)" stroke="#828c87" stroke-width=".7"/>
 <path d="M87 16V42" stroke="#fff4d7" stroke-width="1.5" opacity=".8"/>
 <g fill="url(#chef-brass)" stroke="#6d522e" stroke-width=".7"><circle cx="18" cy="30" r="3.4"/><circle cx="45" cy="29.5" r="3.4"/><circle cx="70" cy="29" r="3.4"/></g>
 <g fill="#f4dfaf" opacity=".7"><circle cx="17" cy="29" r="1"/><circle cx="44" cy="28.5" r="1"/><circle cx="69" cy="28" r="1"/></g>
 </svg>'''
dial_marks=''.join(f'<span class="dial-mark dial-mark-{i}" data-i="{i}" lang="en">{s["en"].upper()}</span>' for i,s in enumerate(S['seasons']))
drink_label=t('推薦特調飲品：','Recommended house drink:')
def drink(s):
    d=next(x for x in B['drinks'] if x['id']==S['seasonDetails'][s['id']]['drink'])
    return f'{drink_label} <a class="drink-link" data-plain href="menu.html#drink-{d["id"]}">{t(d["zh"],d["en"])}</a>'
fallback=''.join(f'<article class="season-card">{season_img(s,"season-card-photo")}<h3>{t(s["zh"],s["en"])} <span class="figures soft">{s["months"]}</span></h3><p>{t(*s["desc"])}</p><p class="small">{t(*S["seasonDetails"][s["id"]]["plate"])}</p><p class="small">{drink(s)}</p></article>' for s in S['seasons'])
steps=''.join('<li><span class="craft-step-label" lang="en">'+label+'</span><span class="craft-step-copy">'+t(*step)+'</span></li>' for label,step in zip(['THE SHELL','THE CUSTARD','THE FILLING','THE CUT','THE PLATE'],S['process']))
main=f'''
<section class="sig-hero" id="intro" aria-labelledby="signatureTitle">
 <div class="sig-hero-copy">
  <span class="kicker" lang="en">Signature · {C['n']} · Liner notes</span>
  <h1 id="signatureTitle">{t('當季招牌三明治','The seasonal signature sandwich')}</h1>
  <p class="lead">{t(*S['concept'])}</p>
  <p class="sig-hero-song">{t('搭配歌曲：','Paired song: ')}<span lang="en">{C['artist']} — {C['song']}</span></p>
  <div class="sig-hero-act"><a class="btn" href="#cutPanel">{t('切開三明治','Cut the sandwich')}</a><a class="btn btn-quiet" href="#seasons">{t('四季內餡','Seasonal fillings')}</a></div>
  <dl class="sig-facts"><div><dt>{t('單點','À la carte')}</dt><dd class="figures">NT${P['splice']:,}</dd></div><div><dt>{t('供應','Served')}</dt><dd class="figures">23:00–03:30</dd></div><div><dt>{t('份量','Portion')}</dt><dd>{t('兩塊三角','Two halves')}</dd></div></dl>
 </div>
 <div class="sig-hero-photo sig-mosaic" aria-label="四季招牌三明治 The four seasonal sandwiches">'''+''.join(f'<figure style="--i:{i}"><img src="assets/photo/bside/sig-{x["id"]}.webp" width="2000" height="1500" decoding="async" alt="{x["zh"]}季招牌三明治" data-alt-en="{x["en"]} signature sandwich"><figcaption lang="en"><span>{x["en"].upper()}</span><span>BSD / {i+1:02d}</span></figcaption></figure>' for i,x in enumerate(S['seasons']))+f'''</div>
</section>
<section class="sig-seasons" id="seasons" aria-labelledby="seasonTitle" data-enter>
 <div class="season-head"><span class="kicker" lang="en">Four seasons</span><h2 id="seasonTitle">{t('季節內餡','Seasonal fillings')}</h2><p>{t(*S['seasonal'])}</p></div>
 <figure class="season-figure js-only" id="crossSection" role="img" aria-label="">{season_img(now,"season-photo",False)}<figcaption lang="en"><span>BSD / SEASONAL PRESSING</span><span>FOUR SEASONS · ONE FILLING</span></figcaption></figure>
 <div class="season-object js-only" data-ui data-season="winter"><div class="season-fx" aria-hidden="true"><i style="--x:33.1%;--d:0.91s;--t:6.78s;--s:0.65;--w:2px"></i><i style="--x:37.1%;--d:0.35s;--t:6.28s;--s:0.63;--w:-4px"></i><i style="--x:8.7%;--d:0.54s;--t:5.99s;--s:1.18;--w:-23px"></i><i style="--x:23.4%;--d:3.76s;--t:7.82s;--s:1.00;--w:-6px"></i><i style="--x:95.7%;--d:0.28s;--t:7.50s;--s:0.80;--w:-21px"></i><i style="--x:13.3%;--d:1.85s;--t:7.36s;--s:0.73;--w:5px"></i><i style="--x:63.3%;--d:2.23s;--t:6.42s;--s:0.64;--w:-26px"></i><i style="--x:21.8%;--d:4.08s;--t:6.00s;--s:0.82;--w:5px"></i><i style="--x:45.5%;--d:1.80s;--t:7.28s;--s:1.09;--w:-15px"></i><i style="--x:57.1%;--d:3.15s;--t:7.56s;--s:1.11;--w:-13px"></i><i style="--x:96.1%;--d:0.71s;--t:5.96s;--s:1.13;--w:-21px"></i><i style="--x:48.9%;--d:0.24s;--t:6.84s;--s:1.14;--w:4px"></i><i style="--x:86.0%;--d:1.88s;--t:6.93s;--s:1.02;--w:5px"></i><i style="--x:45.8%;--d:5.04s;--t:7.81s;--s:0.93;--w:10px"></i><i style="--x:7.8%;--d:4.21s;--t:6.76s;--s:1.30;--w:19px"></i><i style="--x:29.3%;--d:2.31s;--t:6.84s;--s:0.62;--w:-2px"></i></div>
  <span class="selector-plate" lang="en">B-SIDE / SEASON SELECTOR<span>33⅓</span></span>
  <button id="seasonDial" class="season-dial" type="button" role="slider" aria-label="季節選擇 Season selector" aria-valuemin="1" aria-valuemax="{len(S['seasons'])}" aria-valuenow="1" data-no-press>{dial_svg}<span class="dial-ring" aria-hidden="true">{dial_marks}</span><span class="dial-knob" aria-hidden="true">{knob_svg}</span></button>
  <div class="season-steps"><p class="ss-read" lang="en">Season <b id="ssNum">04</b> / 04</p><button id="prevSeason" class="ss-btn" type="button" aria-label="上一季 Previous season"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg><span class="ss-name" lang="en" id="ssPrev">AUTUMN</span></button><button id="nextSeason" class="ss-btn ss-next" type="button" aria-label="下一季 Next season"><span class="ss-name" lang="en" id="ssNext">SPRING</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg></button></div>
 </div>
 <div class="season-ticket js-only" id="seasonTicket" data-enter-skip aria-live="polite"><div class="season-ticket-imprint" lang="en"><span>THE CURRENT PRESSING</span><span>{C['n']} / B-SIDE</span></div><h3><span id="seasonName"></span> <span id="seasonTime" class="figures"></span></h3><p id="seasonDescription"></p><p id="seasonPlate" class="small"></p><p class="small">{drink_label} <a id="seasonDrink" class="drink-link" data-plain></a></p></div>
 <noscript><div class="season-fallback">{fallback}</div></noscript>
</section>
<section class="sig-cut" id="cutPanel" aria-labelledby="cutTitle" data-enter>
 <div class="cut-head"><div><span class="kicker" lang="en">At the counter</span><h2 id="cutTitle">{t('切面之間，四季入味。','The season within.')}</h2></div><div class="cut-copy"><p>{t('一刀剖開，先見層次，再嚐脆與柔。','One cut reveals the layers before the first taste of crisp and soft.')}</p><p class="small">{t('於上方頁籤選擇季節，再切開當季三明治','Choose a season from the tabs above, then cut its sandwich')}</p></div></div>
 <div class="cut-layout">
 <div class="cut-sleeve"><div class="cut-sleeve-imprint" lang="en"><span>BSD / COUNTER STUDY</span><span>THE SIGNATURE · {C['n']}</span></div>
 <div class="cut-stage" id="cutStage" data-cut="44,27,59,60" data-hull="21,45 43,26 78,37 77.5,58 60,80.5 21,68.5" data-enter-skip>
  <img class="cut-open-photo" src="assets/photo/bside/sig-open.webp" width="2000" height="1500" alt="切成兩半立放：薄殼、鹹布丁與內餡" data-alt-en="Cut in two and standing: crisp shell, savoury custard and filling" loading="lazy" decoding="async">
  <div class="cut-base js-only" aria-hidden="true"><img src="assets/photo/bside/sig-wrapped.webp" width="2000" height="1500" alt="" loading="lazy" decoding="async"><i class="cut-shade"></i></div>
  <div class="cut-half cut-a js-only" aria-hidden="true"><img src="assets/photo/bside/sig-wrapped.webp" width="2000" height="1500" alt="" loading="lazy" decoding="async"></div>
  <div class="cut-half cut-b js-only" aria-hidden="true"><img src="assets/photo/bside/sig-wrapped.webp" width="2000" height="1500" alt="" loading="lazy" decoding="async"></div>
  <svg class="cut-trace js-only" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line class="trace-guide"/><line class="trace-done" pathLength="1"/></svg>
  <div class="cut-crumbs" aria-hidden="true"></div>
  <div class="cut-knife js-only" id="knife" aria-hidden="true">{knife_svg}</div>
  <div class="cut-light js-only" aria-hidden="true"></div>
  <div class="cut-steam js-only" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="cut-notes js-only" aria-hidden="true"><span class="cn cn-r" style="--x:78%;--y:40%;--i:0;--len:60px"><i></i><b>{t('薄脆蔥麵包殼','Crisp scallion shell')}</b></span><span class="cn cn-l" style="--x:44%;--y:24%;--i:1;--len:90px"><i></i><b>{t('烏魚子','Mullet roe')}</b></span><span class="cn cn-l" style="--x:32%;--y:50%;--i:2;--len:70px"><i></i><b>{t('漬黃瓜','Pickled cucumber')}</b></span><span class="cn cn-r" style="--x:67%;--y:46%;--i:3;--len:170px"><i></i><b>{t('鮮乳起司','Milk cheese')}</b></span><span class="cn cn-r" style="--x:62%;--y:70%;--i:4;--len:150px"><i></i><b>{t('宜蘭鴨胸','Yilan duck')}</b></span><span class="cn cn-l" style="--x:31%;--y:77%;--i:5;--len:80px"><i></i><b>{t('麵包鹹布丁','Savoury bread custard')}</b></span></div>
 </div>
 <div class="cut-bar js-only"><div class="cut-seasons" role="group" aria-label="切開哪一季 Season to cut">''' + ''.join(f'<button type="button" data-season="{x["id"]}" lang="en">{x["en"].upper()}</button>' for x in S['seasons']) + f'''</div><p class="cut-status" id="cutStatus" role="status"></p><div class="cut-actions"><button class="btn-quiet" id="resetCut" type="button" hidden>{t('再切一次','Cut it again')}</button><button class="btn-quiet cut-button" id="cutControl" type="button">{t('切開三明治','Cut the sandwich')}</button></div></div>
 </div>
 <aside class="cut-side" aria-labelledby="craftTitle">
  <span class="kicker" lang="en">How it is made · Workshop notes</span><h3 id="craftTitle">{t('薄脆外殼，柔軟鹹布丁','Crisp shell, soft custard')}</h3>
  <div class="craft-stack js-only"><div class="season-stack" aria-hidden="true"><span class="stack-caption" lang="en">CROSS SECTION / THE FILLING</span><div class="filling-window" id="fillingWindow"></div></div></div>
  <ol class="craft-steps">{steps}</ol>
 </aside>
 </div>
</section>
<section class="sig-price" id="prices" aria-label="供應與價格 Price and service" data-enter>
 {printed_menu(f'''  <dl class="price-rows"><div><dt>{t('單點','à la carte')}</dt><dd class="figures">NT${P['splice']:,}</dd></div><div><dt>{t('十道套餐（含招牌三明治）','Ten-course menu, including the sandwich')}</dt><dd class="figures">NT${P['course']:,}</dd></div></dl>
  <p class="price-note">{t('另加一成服務費。','Plus 10% service charge.')}</p>
  <p class="price-serve">{t(*C['service'])}</p>
  <a class="btn-quiet price-back" href="menu.html">{t('回到菜單','Back to the menu')}</a>''','招牌三明治・供應與價目','Signature sandwich menu')}
 <div class="song">
  <div class="song-imprint" lang="en"><span>LISTENING NOTES</span><span>{C['n']} / SIDE B</span></div>
  <h3>{t('歌曲與料理','Song and dish')}</h3>
  <p class="lead song-credit" lang="en">{C['artist']} · {C['song']}</p>
  <p>{t(*C['pairing'])}</p>
  <div class="official-listen"><button class="btn-quiet js-only" id="officialPlay" aria-expanded="false" aria-controls="officialPlayer" type="button">{t('Spotify 官方試聽','Preview on Spotify')}</button><div class="official-links"><a class="more" href="{C['spotify']}" target="_blank" rel="noopener">{t('在 Spotify 播放','Play on Spotify')}</a><a class="more" href="{C['youtube']}" target="_blank" rel="noopener">{t('在 YouTube 播放','Play on YouTube')}</a></div><div id="officialPlayer" hidden></div></div>
 </div>
</section>
'''
WINTER_SCENE={"closed":"assets/photo/bside/sig-wrapped.webp","open":"assets/photo/bside/sig-open.webp","cut":[44,27,59,60],"hull":[[21,45],[43,26],[78,37],[77.5,58],[60,80.5],[21,68.5]],
 "notes":[{"zh":"薄脆蔥麵包殼","en":"Crisp scallion shell","x":78,"y":40,"side":"r"},{"zh":"烏魚子","en":"Mullet roe","x":44,"y":24,"side":"l"},{"zh":"漬黃瓜","en":"Pickled cucumber","x":32,"y":50,"side":"l"},{"zh":"鮮乳起司","en":"Milk cheese","x":67,"y":46,"side":"r"},{"zh":"宜蘭鴨胸","en":"Yilan duck","x":62,"y":70,"side":"r"},{"zh":"麵包鹹布丁","en":"Savoury bread custard","x":31,"y":77,"side":"l"}]}
_cs=Path('assets/photo/bside/cut-scenes.json')
SCENES=json.loads(_cs.read_text()) if _cs.exists() else {}
SCENES['winter']=WINTER_SCENE
SCENES={k:v for k,v in SCENES.items() if Path(v['closed']).exists() and Path(v['open']).exists()}
main+='<script>window.SIGNATURE_SEASON_PHOTOS='+json.dumps(photos)+';window.CUT_SCENES='+json.dumps(SCENES,ensure_ascii=False)+';</script>'
Path('signature.html').write_text(page(C['zh']+'｜B-Side',C['en']+' | B-Side','signature',main,css='signature.css',js='js/bside.js js/signature.js'))
