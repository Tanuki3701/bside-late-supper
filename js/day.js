/* 一天的資料、天氣動畫(canvas)與聲音(WebAudio 合成,不用音檔)。全站共用。 */
(function () {
  const courses = [
    { t: '05:30', id: 'breakfast', fx: 'steam', dish: 'dish-snack', zh: '早餐店拉開鐵門', en: 'The Breakfast Shop Opens', izh: '烏魚子起司泡芙・東石牡蠣塔・剝皮辣椒魔鬼蛋', ien: 'Mullet roe gougère, Dongshi oyster tartlet, deviled egg with peeled chili', rzh: '菜單印成當天的早報，油墨還溫著，和三口小點一起送到。', ren: 'The menu comes as that morning’s newspaper, the ink still warm, with three small bites.' },
    { t: '06:40', id: 'harbor', fx: 'waves', dish: 'dish-raw', zh: '第一班船', en: 'The First Boat', izh: '澎湖海扇蛤・宜蘭金棗・台灣香檬', ien: 'Penghu scallop, Yilan kumquat, Taiwan lime', rzh: '先把海螺放到耳邊，裡面是清晨在澎湖錄的浪，聽完再吃。', ren: 'Hold a conch to your ear first. Inside is the surf, recorded at dawn in Penghu.' },
    { t: '09:10', id: 'bakery', fx: 'dust', dish: 'dish-bread', zh: '麵包出爐', en: 'Bread, Just Out', izh: '紅藜酸種・柳營發酵奶油・龍眼蜜', ien: 'Red quinoa sourdough, Liuying cultured butter, longan honey', rzh: '廚房搖一次鈴，全店的人同時動手撕開。', ren: 'The kitchen rings a bell, and the whole room tears its bread at once.' },
    { t: '12:40', id: 'nap', fx: 'fan', dish: 'dish-soup', zh: '全班午睡', en: 'Nap Time', izh: '美濃番茄・九層塔油・海鹽', ien: 'Meinong tomato, Taiwan basil oil, sea salt', rzh: '全店熄燈一分鐘，只聽電風扇轉。燈亮了，才喝第一口清湯。', ren: 'The lights go out for one minute and only a fan is heard. Then they return, and you take the first sip.' },
    { t: '15:20', id: 'storm', fx: 'rain', dish: 'dish-egg', zh: '午後雷陣雨', en: 'Afternoon Thunderstorm', izh: '放牧蛋・埔里香菇・烏龍茶湯', ien: 'Free-range egg, Puli shiitake, oolong broth', rzh: '熱湯淋下的瞬間，桌邊升起下雨前泥土的氣味。', ren: 'As the hot broth is poured, the smell of earth before rain rises at the table.' },
    { t: '17:50', id: 'sunset', fx: 'sunset', dish: 'dish-lobster', zh: '淡水落日', en: 'Sunset at Tamsui', izh: '澎湖龍蝦・恆春洋蔥・東港櫻花蝦', ien: 'Penghu lobster, Hengchun onion, sakura shrimp', rzh: '餐廳的燈用七分鐘由金轉紅，醬汁在日落那一刻上桌。', ren: 'The room turns from gold to red over seven minutes, and the sauce is poured as the sun goes down.' },
    { t: '19:00', id: 'truck', fx: 'truck', dish: 'dish-duck', zh: '垃圾車來了', en: 'The Garbage Truck Waltz', izh: '宜蘭櫻桃鴨・漬桑椹・前六道的果皮與菜梗', ien: 'Cherry Valley duck, mulberry, the peels and stems of six courses', rzh: '音樂盒響起〈給愛麗絲〉。前六道留下的果皮菜梗，熬成這道菜的醬。', ren: 'A music box plays Für Elise, the tune of every Taiwanese garbage truck. The trimmings of six courses have become the sauce.' },
    { t: '21:00', id: 'yours', fx: 'stars', dish: 'dish-sandwich', zh: '第三顆星', en: 'The Third Star', izh: '您的早晨・您的一天・您的夜晚', ien: 'Your morning, your day, your night', rzh: '告訴我們今天發生了什麼，廚房替您夾起來。', ren: 'Tell us what happened today, and the kitchen will put it between two slices of bread.' },
    { t: '22:30', id: 'market', fx: 'market', dish: 'dish-pineapple', zh: '夜市收攤', en: 'The Night Market Closes', izh: '冬蜜鳳梨・馬告・柳營優格冰', ien: 'Winter-honey pineapple, maqaw, Liuying yogurt ice', rzh: '先套一次圈圈。套中了，老闆多給您一球。', ren: 'First, one ring toss. If you land it, you get an extra scoop.' },
    { t: '23:58', id: 'store', fx: 'store', dish: 'dish-tea', zh: '超商的燈', en: 'The Corner Store Light', izh: '屏東可可・北港花生瑪德蓮・龍眼蜜焦糖・熱紅玉茶', ien: 'Pingtung chocolate, Beigang peanut madeleine, longan caramel, hot Ruby tea', rzh: '門鈴叮咚一聲，燈轉成白色。帳單印成收據，背面是明天的天氣。', ren: 'A door chime, and the light turns white. The bill is a till receipt, with tomorrow’s weather on the back.' },
  ];
  // layer = assets/photo/layer 的檔名;mood 決定搭配的飲品
  const moments = [
    { t: '05:00', id: 'harbor', fx: 'waves', layer: 'lobster', mood: 'dawn', zh: '漁港收網', en: 'Nets come in at the harbor', szh: '漁港', sen: 'Harbor', tzh: '澎湖龍蝦，用海水冰鎮，鹹味像海風', ten: 'Penghu lobster chilled in seawater, salty as the wind' },
    { t: '06:30', id: 'breakfast', fx: 'steam', layer: 'milkcheese', mood: 'dawn', zh: '早餐店的煎台', en: 'The breakfast griddle', szh: '早餐店', sen: 'Griddle', tzh: '柳營起司煎出一圈焦邊，像蛋餅翻面', ten: 'Liuying cheese crisped at the edge, like a flipped egg crêpe' },
    { t: '08:00', id: 'teahill', fx: 'mist', layer: 'lettuce', mood: 'dawn', zh: '茶山起霧', en: 'Fog on the tea hills', szh: '茶山的霧', sen: 'Tea Fog', tzh: '萵苣用冷煙燻過，帶一點烏龍的焙火香', ten: 'Lettuce in cold oolong smoke' },
    { t: '11:00', id: 'noon', fx: 'heat', layer: 'pineapple', mood: 'noon', zh: '正午的蟬', en: 'Cicadas at noon', szh: '蟬聲', sen: 'Cicadas', tzh: '炙燒鳳梨，又燙又甜，像曬了一整天', ten: 'Scorched pineapple, hot and sweet as a day in the sun' },
    { t: '12:40', id: 'nap', fx: 'fan', layer: 'maqaw', mood: 'noon', zh: '全班午睡', en: 'The whole class naps', szh: '午睡', sen: 'Nap', tzh: '馬告美乃滋，涼涼的，吃了嘴巴會安靜', ten: 'Cool maqaw mayonnaise, very quiet' },
    { t: '15:20', id: 'storm', fx: 'rain', layer: 'mushroom', mood: 'noon', zh: '午後雷陣雨', en: 'Afternoon thunderstorm', szh: '雷陣雨', sen: 'Thunderstorm', tzh: '埔里香菇，是雨打在泥土上的味道', ten: 'Puli shiitake, the smell of rain on soil' },
    { t: '17:50', id: 'sunset', fx: 'sunset', layer: 'tomato', mood: 'dusk', zh: '河邊落日', en: 'Sunset on the river', szh: '落日', sen: 'Sunset', tzh: '美濃番茄慢烤三小時，顏色停在日落', ten: 'Meinong tomato roasted three hours, until it is the color of dusk' },
    { t: '19:00', id: 'truck', fx: 'truck', layer: 'pickle', mood: 'dusk', zh: '垃圾車來了', en: 'Here comes the garbage truck', szh: '垃圾車', sen: 'Garbage Truck', tzh: '果皮與菜梗做的醃菜，什麼都沒丟掉', ten: 'Pickles made from peels and stems, so nothing is thrown away' },
    { t: '20:00', id: 'market', fx: 'market', layer: 'beef', mood: 'night', zh: '夜市的第一口', en: 'First bite at the night market', szh: '夜市', sen: 'Night Market', tzh: '台灣牛過炭火，邊走邊吃的焦香', ten: 'Taiwan beef over charcoal, the smell of eating while you walk' },
    { t: '21:30', id: 'temple', fx: 'crackle', layer: 'roe', mood: 'night', zh: '廟口的鞭炮', en: 'Firecrackers at the temple', szh: '鞭炮', sen: 'Firecrackers', tzh: '烏魚子撒上跳跳糖，會在嘴裡放炮', ten: 'Mullet roe with popping candy, lit in your mouth' },
    { t: '22:10', id: 'table', fx: 'glow', layer: 'duck', mood: 'night', zh: '有人等你吃飯', en: 'Someone kept dinner warm', szh: '留一盞燈', sen: 'Dinner Kept Warm', tzh: '宜蘭櫻桃鴨，保溫在剛好能入口的溫度', ten: 'Cherry Valley duck, held at exactly the right warmth' },
    { t: '23:58', id: 'store', fx: 'store', layer: 'caviar', mood: 'night', zh: '超商門鈴', en: 'The convenience store chime', szh: '超商', sen: 'Corner Store', tzh: '魚子醬混進茶粉圓，吃得出珍奶的影子', ten: 'Caviar hidden among tea pearls, a ghost of bubble tea' },
  ];
  // 下片 = 怎麼醒來;上片 = 怎麼睡去。bread 對應 layer/<bread>-top|bottom
  const breads = {
    wake: [{ id: 'milk', zh: '鬧鐘響了就起床', en: 'Up with the alarm', bzh: '鮮奶吐司，乾淨柔軟', ben: 'Milk bread, soft and clean' }, { id: 'sour', zh: '又賴床半小時', en: 'Snoozed for half an hour', bzh: '酸種，發酵得久一點', ben: 'Sourdough, left to prove a little longer' }, { id: 'scallion', zh: '根本沒睡', en: 'Never went to sleep', bzh: '三星蔥麵包，用來提神', ben: 'Sanxing scallion bread, to wake you up' }],
    sleep: [{ id: 'milk', zh: '早早就睡了', en: 'Asleep early', bzh: '鮮奶吐司，像一條被子', ben: 'Milk bread, like a blanket' }, { id: 'sour', zh: '加班到現在', en: 'Still at work', bzh: '酸種，有一點酸', ben: 'Sourdough, a little sour' }, { id: 'scallion', zh: '捨不得睡', en: 'Not ready to end it', bzh: '三星蔥麵包，留一點香', ben: 'Sanxing scallion bread, so the scent lingers' }],
  };
  const drinks = {
    dawn: { img: 'drink-citrus', zh: '金萱香檬', en: 'Jin Xuan and Lime', wzh: '您的一天偏早晨。香檬的酸負責叫醒，也帶出海味與蔬菜的甜。', wen: 'Yours is a morning kind of day. The lime wakes you up and lifts the sweetness of seafood and greens.' },
    noon: { img: 'drink-oolong', zh: '紅烏龍鳳梨', en: 'Red Oolong and Pineapple', wzh: '您的一天偏正午。紅烏龍的單寧收住濃味，鳳梨像樹蔭一樣解熱。', wen: 'Yours is a midday kind of day. Tannin tidies up rich flavors, and pineapple cools like shade.' },
    dusk: { img: 'drink-pomelo', zh: '包種白柚', en: 'Pouchong and Pomelo', wzh: '您的一天偏黃昏。白柚微苦，氣泡很細，適合不想說話的時候。', wen: 'Yours is an evening kind of day. Pomelo is faintly bitter and the bubbles are fine, good for saying nothing.' },
    night: { img: 'drink-ruby', zh: '紅玉鮮奶茶', en: 'Ruby Milk Tea', wzh: '您的一天偏深夜。牛奶緩和炭火與鹹味，喝完就可以睡了。', wen: 'Yours is a late-night kind of day. Milk softens char and salt, and then you may sleep.' },
  };

  /* ================= 天氣動畫 ================= */
  const R = (a = 1, b = 0) => b + Math.random() * (a - b), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = { steam: 26, waves: 60, dust: 70, fan: 0, rain: 190, sunset: 34, truck: 0, stars: 120, market: 26, store: 0, mist: 12, heat: 46, crackle: 90, glow: 22 };
  function fx(canvas) {
    const c = canvas.getContext('2d'); let w = 0, h = 0, type = null, ps = [], raf = 0, on = true, T0 = 0, alpha = 0, next = null, flash = 0, nextFlash = 2;
    const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); w = r.width; h = r.height; canvas.width = w * d; canvas.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); };
    const seed = () => { const n = Math.round((N[type] || 0) * Math.min(1, .45 + w / 1600)); ps = Array.from({ length: n }, () => ({ x: R(), y: R(), z: R(1, .25), s: R(), p: R(6.28) })); flash = 0; nextFlash = 1.2; };
    const blob = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const D = {
      steam(t) { ps.forEach(p => { const k = (t * .06 * (1 + p.s) + p.y) % 1, x = (.25 + p.x * .6) * w + Math.sin(t * .6 + p.p) * 34; blob(x, h * (1 - k * .95), 50 + 130 * k * p.z, '255,244,228', .13 * Math.sin(k * 3.14)); }); },
      mist(t) { ps.forEach((p, i) => { const x = ((p.x + t * .012 * (i % 2 ? 1 : -1) + 2) % 1.4 - .2) * w; blob(x, h * (.25 + p.y * .7), w * (.16 + .16 * p.z), '230,232,224', .13); }); },
      waves(t) { c.lineWidth = 1.2; for (let r = 0; r < 9; r++) { c.strokeStyle = `rgba(214,232,236,${.05 + r * .022})`; c.beginPath(); for (let x = 0; x <= w; x += 14) { const y = h * (.6 + r * .05) + Math.sin(x * .008 + t * (.6 + r * .08) + r) * (5 + r * 2.2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } ps.forEach(p => { const a = Math.max(0, Math.sin(t * 2 + p.p * 5)); c.fillStyle = `rgba(255,246,225,${a * .7})`; c.fillRect(p.x * w, h * (.62 + p.y * .38), 1 + p.z * 5, 1.4); }); },
      dust(t) { ps.forEach(p => { const x = ((p.x + t * .012 * p.z) % 1) * w, y = ((p.y - t * .02 * p.z + 9) % 1) * h; c.fillStyle = `rgba(255,236,200,${.25 + .4 * Math.abs(Math.sin(t + p.p))})`; c.beginPath(); c.arc(x, y, .6 + p.z * 1.7, 0, 7); c.fill(); }); },
      heat(t) { ps.forEach(p => { const k = (p.y + t * .05 * (1 + p.s)) % 1, x = p.x * w + Math.sin(k * 14 + p.p) * 10; c.strokeStyle = `rgba(255,214,130,${.28 * Math.sin(k * 3.14)})`; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(x + Math.sin(k * 14 + p.p + i) * 8, h * (1 - k) + i * 14); c.stroke(); }); blob(w * .8, -h * .05, w * .6, '255,214,120', .2 + .03 * Math.sin(t * 2)); },
      fan(t) { const cx = w * .62, cy = -h * .12, L = Math.hypot(w, h) * 1.1; c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 4; i++) { const a = t * 1.05 + i * 1.571; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, L, a, a + .42); c.fill(); } },
      rain(t) { c.fillStyle = 'rgba(10,18,26,.3)'; c.fillRect(0, 0, w, h); c.lineWidth = 1; ps.forEach(p => { const k = (p.y + t * (1.1 + p.z * 1.1)) % 1, x = p.x * w * 1.2 - k * 60, y = k * h * 1.1, L = 14 + 34 * p.z; c.strokeStyle = `rgba(205,222,234,${.15 + .38 * p.z})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x - L * .12, y + L); c.stroke(); if (k > .93) { c.beginPath(); c.ellipse(x, h * (.86 + p.s * .14), (k - .93) * 170, (k - .93) * 40, 0, 0, 7); c.stroke(); } }); if (t > nextFlash) { flash = 1; nextFlash = t + R(8, 4); canvas.dispatchEvent(new Event('thunder')); } if (flash > .02) { c.fillStyle = `rgba(226,236,255,${flash * .45 * (Math.sin(t * 60) > -.3 ? 1 : .3)})`; c.fillRect(0, 0, w, h); flash *= .9; } },
      sunset(t) { c.fillStyle = `rgba(196,62,24,${.2 + .05 * Math.sin(t * .6)})`; c.fillRect(0, 0, w, h); const y = h * (.2 + .32 * ((t * .04) % 1)); blob(w * .68, y, w * .34, '255,150,60', .5); c.fillStyle = 'rgba(255,196,110,.85)'; c.beginPath(); c.arc(w * .68, y, Math.min(w, h) * .075, 0, 7); c.fill(); ps.forEach(p => { c.fillStyle = `rgba(255,190,110,${.5 * Math.abs(Math.sin(t * 1.4 + p.p))})`; c.fillRect(w * .68 + (p.x - .5) * w * .3 * p.z, h * (.66 + p.y * .32), 6 + 22 * p.z, 1.6); }); },
      truck(t) { const a = t * 3.1; for (let i = 0; i < 2; i++) { const b = a + i * 3.1416, x = w * .5 + Math.cos(b) * w * .75, f = Math.max(0, Math.sin(b)); blob(x, h * .35, w * .5, '255,176,30', .55 * f); } c.font = `${Math.round(Math.max(22, w * .022))}px serif`; 'EDEDEbdca'.split('').forEach((n, i) => { const k = (t * .12 + i * .11) % 1; c.fillStyle = `rgba(255,226,160,${.8 * Math.sin(k * 3.14)})`; c.fillText(i % 3 ? '♪' : '♫', w * (.1 + k * .85), h * (.62 - 'abcdeDE'.indexOf(n) * .035 + Math.sin(k * 9) * .03)); }); },
      market(t) { ps.forEach((p, i) => { const x = (i + .5) / ps.length * w, y = h * (.07 + .07 * Math.sin((i / ps.length) * 9.4)) + Math.sin(t * .9 + i) * 3, on = .55 + .45 * Math.sin(t * 2.4 + p.p * 3), col = ['255,190,80', '255,92,70', '255,226,160'][i % 3]; blob(x, y, 46, col, .5 * on); c.fillStyle = `rgba(${col},${.95 * on})`; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); const k = (t * .08 * (1 + p.s) + p.y) % 1; blob(p.x * w, h * (1 - k * .8), 70 * k + 20, '255,210,160', .07 * Math.sin(k * 3.14)); }); },
      crackle(t) { ps.forEach((p, i) => { const k = (p.y + t * (.22 + .3 * p.s)) % 1; if (i % 3) { c.save(); c.translate(p.x * w + Math.sin(t * 2 + p.p) * 26, k * h * 1.05); c.rotate(t * 3 * p.s + p.p); c.fillStyle = i % 2 ? 'rgba(196,28,34,.9)' : 'rgba(226,64,44,.85)'; c.fillRect(-5 * p.z, -3, 11 * p.z, 6); c.restore(); } else { const b = (t * 3 + p.p) % 1; c.strokeStyle = `rgba(255,220,130,${1 - b})`; c.lineWidth = 1.6; const bx = w * (.5 + .42 * Math.sin(Math.floor(t * 3 + p.p) * 12.9 + i)), by = h * (.5 + .4 * Math.sin(Math.floor(t * 3 + p.p) * 7.7 + i * 2)); c.beginPath(); for (let j = 0; j < 7; j++) { const a = j * .9 + i; c.moveTo(bx + Math.cos(a) * b * 12, by + Math.sin(a) * b * 12); c.lineTo(bx + Math.cos(a) * (8 + b * 34), by + Math.sin(a) * (8 + b * 34)); } c.stroke(); } }); },
      glow(t) { blob(w * .55, h * .3, w * .55, '255,186,96', .3 + .03 * Math.sin(t * 1.3)); ps.forEach(p => { const k = (t * .05 * (1 + p.s) + p.y) % 1; blob(w * (.35 + p.x * .35) + Math.sin(t + p.p) * 12, h * (.85 - k * .6), 30 + 60 * k, '255,240,220', .09 * Math.sin(k * 3.14)); }); },
      store(t) { const f = t < 1.1 ? (Math.sin(t * 47) > .2 ? 1 : .25) : 1; c.fillStyle = `rgba(216,236,255,${.17 * f})`; c.fillRect(0, 0, w, h); blob(w * .5, 0, w * .7, '230,244,255', .36 * f); c.fillStyle = `rgba(245,251,255,${.95 * f})`; c.fillRect(w * .18, 0, w * .64, 5); },
      stars(t) { ps.forEach((p, i) => { c.fillStyle = `rgba(255,244,214,${.2 + .7 * Math.abs(Math.sin(t * .7 + p.p))})`; c.beginPath(); c.arc(p.x * w, p.y * h * .8, .5 + p.z * 1.3, 0, 7); c.fill(); }); const k = (t % 7) / .9; if (k < 1) { c.strokeStyle = `rgba(255,246,220,${1 - k})`; c.lineWidth = 1.6; const x = w * (.85 - k * .4), y = h * (.08 + k * .24); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 90, y - 54); c.stroke(); } },
    };
    function frame(ms) {
      raf = 0; if (!on || document.hidden) return; T0 ||= ms; const t = (ms - T0) / 1000;
      if (next !== null) { alpha -= .07; if (alpha <= 0 || !type) { type = next; next = null; alpha = 0; T0 = ms; seed(); } } else alpha = Math.min(1, alpha + .05);
      c.clearRect(0, 0, w, h); c.globalAlpha = Math.max(0, alpha); if (type && D[type]) D[type](t);
      if (calm) { c.clearRect(0, 0, w, h); return; } go();
    }
    const go = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
    size(); new ResizeObserver(() => { size(); seed(); }).observe(canvas);
    new IntersectionObserver(e => { on = e[0].isIntersecting; go(); }).observe(canvas);
    document.addEventListener('visibilitychange', go);
    return { set(k) { if (calm || k === type && next === null) return; next = k; go(); }, get type() { return next || type; } };
  }

  /* ================= 聲音 ================= */
  let ac, master, noiseBuf, live = [], enabled = false;
  function init() {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const bus = () => { const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, ac.currentTime + .5); g.connect(master); return g; };
  function noise(out, type, f, q, vol, lfo) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = vol; s.connect(b).connect(g).connect(out); s.start(); const n = [s]; if (lfo) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = lfo[0]; a.gain.value = vol * lfo[1]; o.connect(a).connect(g.gain); o.start(); n.push(o); } return n; }
  function note(out, f, at, dur, vol, type = 'sine', slide) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05); }
  function hit(out, at, f, vol, dur) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, R(2)); s.stop(t + dur); }
  // 回傳 [持續的節點], 週期函式與間隔
  const ELISE = [659, 622, 659, 622, 659, 494, 587, 523, 440, 0, 262, 330, 440, 494, 0, 330, 415, 494, 523, 0];
  const SND = {
    waves: o => [noise(o, 'lowpass', 620, .4, .22, [.13, .75])],
    steam: o => [noise(o, 'highpass', 3600, .5, .05, [7, .4]), () => { hit(o, R(.5), 5200, .12, .08); hit(o, R(.9), 4200, .1, .06); }, 600],
    mist: o => [noise(o, 'lowpass', 420, .4, .07, [.2, .5]), () => { const f = R(2900, 2200); note(o, f, 0, .14, .06, 'sine', f * 1.3); note(o, f * 1.1, .18, .12, .05, 'sine', f * .9); }, 1900],
    dust: o => [noise(o, 'lowpass', 300, .4, .05), () => { note(o, 1568, 0, 1.6, .08); note(o, 3140, 0, .8, .03); }, 3600],
    heat: o => [noise(o, 'bandpass', 5200, 14, .5, [42, .9]).concat(noise(o, 'bandpass', 6400, 18, .35, [37, .9]))],
    fan: o => [noise(o, 'lowpass', 260, .7, .4, [1.2, .45])],
    rain: o => [noise(o, 'highpass', 1500, .4, .12).concat(noise(o, 'lowpass', 700, .4, .1)), () => { if (Math.random() < .4) { hit(o, 0, 90, 1, 2.4); hit(o, .25, 60, .8, 2); } }, 3400],
    sunset: o => [noise(o, 'lowpass', 500, .4, .1, [.1, .6]), () => { note(o, 1975, 0, .7, .05); note(o, 1975, .14, .7, .05); }, 3800],
    truck: o => [noise(o, 'lowpass', 120, .7, .25), () => ELISE.forEach((f, i) => f && note(o, f * 2, i * .19, .34, .09, 'triangle')), 4300],
    market: o => [noise(o, 'bandpass', 700, .5, .13, [.9, .4]).concat(noise(o, 'highpass', 4200, .5, .04, [9, .5])), () => { note(o, R(520, 330), 0, .12, .03, 'sawtooth'); hit(o, R(.4), 1800, .12, .05); }, 420],
    crackle: o => [[], () => { for (let i = 0; i < 16; i++) hit(o, R(.85), R(2600, 900), R(.7, .25), .06); }, 850],
    glow: o => [noise(o, 'lowpass', 300, .4, .04), () => { note(o, R(2800, 2200), 0, .3, .04); note(o, R(2400, 1900), .22, .26, .03); }, 1700],
    store: o => [noise(o, 'lowpass', 180, .9, .16).concat([]), () => { note(o, 784, 0, .7, .13); note(o, 587, .42, 1, .12); }, 4200],
    stars: o => [noise(o, 'lowpass', 340, .4, .04, [.15, .5]), () => { for (let i = 0; i < 4; i++) note(o, 4300, i * .06, .04, .02, 'triangle'); }, 900],
  };
  const sound = {
    get on() { return enabled; },
    /** 必須在使用者點擊時呼叫 */
    toggle(v = !enabled) { enabled = v; if (v) { try { init(); ac.resume(); } catch { enabled = false; } } else this.stop(); document.dispatchEvent(new CustomEvent('daysound', { detail: enabled })); return enabled; },
    /** 換成某個瞬間的環境聲(會淡出前一個) */
    play(k) { if (!enabled || !SND[k]) return; if (live[0]?.k === k) return; this.stop(); const o = bus(), [nodes, fn, gap] = SND[k](o); let id; if (fn) { fn(); id = setInterval(() => !document.hidden && fn(), gap); } live.unshift({ k, o, nodes, id }); },
    stop() { live.forEach(l => { clearInterval(l.id); const t = ac.currentTime; l.o.gain.cancelScheduledValues(t); l.o.gain.setValueAtTime(l.o.gain.value, t); l.o.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => { l.nodes.forEach(n => { try { n.stop(); } catch {} }); l.o.disconnect(); }, 800); }); live = []; },
    bell() { if (!enabled) return; note(master, 1568, 0, 2, .12); note(master, 3155, 0, 1.1, .04); },
    tick() { if (enabled) note(master, 1900, 0, .04, .03, 'square'); },
  };
  window.Day = { courses, moments, breads, drinks, fx, sound, scene: id => id === 'teahill' ? 'assets/photo/place-tea.webp' : `assets/photo/scene/${id}.webp` };
})();
