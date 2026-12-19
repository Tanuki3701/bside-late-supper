/* B-Side:全站聲音。全部用 Web Audio 即時合成(file:// 也能用),沒有任何音檔,也不重奏任何既有歌曲。
 *
 * API(聲音一律由使用者啟動;開/關的選擇記在 localStorage,換頁後第一次點擊或按鍵即接續)
 *   Sound.on                    使用者目前選擇:true 開 / false 關
 *   Sound.toggle()              切換(要在點擊等使用者手勢裡呼叫)
 *   Sound.needle(true|false)    落針(底噪 → 原創 lo-fi 爵士循環,88 BPM,F 大調 8 小節)/ 抬針(唱片慢慢停下)
 *   Sound.scratch(speed)        刮盤:1 = 正常轉速,0 = 按住不動,負數 = 倒轉;持續呼叫,停止呼叫 0.14 秒後自動回到正常
 *   Sound.turntable({rate, needle, scratching})
 *                               Optional physical transport, active only after sound is on and audio is running.
 *                               Signed rate is relative to 33⅓ RPM: 0 stopped, 1 normal, 1.35 at 45 RPM.
 *                               Repeated rates drive smooth tempo/pitch changes, including caller-driven 1s spin-up
 *                               and 2.5s coast-down; negative rates run the synthesized note sequence backwards.
 *                               Needle contact drops/crackles on false→true; lifted/stopped transport mutes music.
 *                               Scratching adds rate-following surface noise. Never changes the stored on/off choice.
 *   Sound.tick(v=1)             介面喀噠聲;Sound.chime() 小鐘聲(只在聲音開啟時發聲)
 *   Sound.mix(roles, {solo, mute, levels, start})
 *                               roles:要出聲的軌,角色名 crunch 鼓 / body 低音提琴 / rich 電鋼琴和聲 / bright 撥弦 / green 主旋律 / shine 鐘琴
 *                               solo:角色或陣列,只聽這幾軌;mute:陣列,靜音;start:true 時若聲音關著就順便落針(需在手勢裡)。
 *                               levels:每個角色的 0–1 音量物件,未指定為 1;以約 60ms 漸變套用,solo/mute 仍優先決定是否出聲。
 *                               六軌是同一個時鐘、同一調性的原創 stem,任何組合都對拍。Sound.mix() 不帶參數回到預設(鼓、低音、電鋼琴)。
 *                               回傳實際出聲的角色陣列。
 *   Sound.level(role)           該軌目前音量包絡 0–1(做 VU 表用);Sound.roles 角色清單
 *   Sound.onchange(fn)          開關改變時呼叫 fn(on);Sound.onbeat(fn) 每拍呼叫 fn({bar, beat, step})
 * 全站右下角自動放一台小唱盤按鈕(.deck)。
 */
(function () {
  if (window.Sound) return;
  // The room music must outlive page changes: use the browser's own timers, never the page-scoped ones (js/site.js)
  const PG = window.__page, ST = PG ? PG.raw.setTimeout : setTimeout.bind(window), SI = PG ? PG.raw.setInterval : setInterval.bind(window); // 重複載入時只保留第一份
  const ROLES = ['crunch', 'body', 'rich', 'bright', 'green', 'shine'], DEF = ['crunch', 'body', 'rich'];
  const BPM = 88, E8 = 60 / BPM / 2, SW = E8 * .24; // 八分音符長度與搖擺延遲
  // On by default: the room has music when you walk in. A stored '0' means the visitor turned it off.
  // Room music is on for every visit; switching it off only lasts for this browsing session.
  let on = true; try { localStorage.removeItem('bs.sound'); on = sessionStorage.getItem('bs.sound') !== '0'; } catch {}
  let held = false; // a page (the menu turntable) can hold the room music without changing the visitor's choice
  let ctx, M = {}, playing = false, timer = 0, step = 0, nextT = 0, scratchT = 0, want = { tracks: DEF.slice(), solo: [], mute: [], levels: {} };
  const transport = { active:false, rate:1, needle:false, phase:0, time:0 };
  const lv = {}; ROLES.forEach(r => lv[r] = { t: -9, v: 0 });
  const subs = [], beats = [];
  const mtof = m => 440 * 2 ** ((m - 69) / 12);

  /* ---------- 圖 ---------- */
  function noiseBuf(sec, kind) {
    const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      if (kind === 'crackle') { for (let i = 0; i < d.length; i++) { const r = Math.random(); d[i] = r < .00045 ? (Math.random() * 2 - 1) * (r < .00004 ? 1 : .45) : 0; } }
      else if (kind === 'verb') { for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
      else for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return b;
  }
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    M.master = g(.62);
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(1.5 * x) / Math.tanh(1.5); } shaper.curve = curve;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200; lp.Q.value = .5;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .2;
    M.master.connect(shaper).connect(lp).connect(hp).connect(comp).connect(ctx.destination);
    M.transport = g(1); M.transport.connect(M.master);
    M.music = g(0); M.music.connect(M.transport);
    M.ui = g(.5); M.ui.connect(M.master);
    // 殘響與回聲
    M.verb = ctx.createConvolver(); M.verb.buffer = noiseBuf(2.4, 'verb'); const vr = g(.32); M.verb.connect(vr).connect(M.music);
    M.uiverb = g(.6); M.uiverb.connect(M.verb);
    M.echo = ctx.createDelay(1); M.echo.delayTime.value = E8 * 3; const fb = g(.3), ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2200;
    M.echo.connect(ef).connect(fb).connect(M.echo); ef.connect(g(.5)).connect(M.music);
    // 各軌
    M.role = {}; M.send = {};
    const sends = { crunch: [.12, 0], body: [.05, 0], rich: [.22, .05], bright: [.22, .16], green: [.3, .2], shine: [.5, .12] };
    const lvl = { crunch: .95, body: 1, rich: .85, bright: .7, green: .8, shine: .75 };
    ROLES.forEach(r => {
      const bus = g(lvl[r]), mute = g(0); bus.connect(mute).connect(M.music); M.role[r] = { bus, mute };
      const sv = g(sends[r][0]), se = g(sends[r][1]); mute.connect(sv).connect(M.verb); mute.connect(se).connect(M.echo);
    });
    // 電鋼琴顫音
    const trem = ctx.createOscillator(), tg = g(.16); trem.frequency.value = 4.6; trem.connect(tg).connect(M.role.rich.bus.gain); trem.start();
    // 共同音高:所有音符的 detune 接這裡(唱片晃動、刮盤、停轉)
    M.pitch = ctx.createConstantSource(); M.pitch.offset.value = 0; M.pitch.start();
    const wow = ctx.createOscillator(), wg = g(5); wow.frequency.value = .55; wow.connect(wg).connect(M.pitch.offset); wow.start();
    // 唱片表面:底噪、爆音、低頻隆隆
    M.surface = g(0); M.surface.connect(M.master);
    const hiss = ctx.createBufferSource(); hiss.buffer = noiseBuf(2, 'white'); hiss.loop = true; const hb = ctx.createBiquadFilter(); hb.type = 'bandpass'; hb.frequency.value = 5200; hb.Q.value = .35; hiss.connect(hb).connect(g(.022)).connect(M.surface); hiss.start();
    const cr = ctx.createBufferSource(); cr.buffer = noiseBuf(4.3, 'crackle'); cr.loop = true; const ch = ctx.createBiquadFilter(); ch.type = 'highpass'; ch.frequency.value = 700; cr.connect(ch).connect(g(.42)).connect(M.surface); cr.start();
    const rb = ctx.createBufferSource(); rb.buffer = hiss.buffer; rb.loop = true; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 70; rb.connect(rl).connect(g(.09)).connect(M.surface); rb.start();
    // 刷子的持續攪動
    const sw = ctx.createBufferSource(); sw.buffer = hiss.buffer; sw.loop = true; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 2400; sf.Q.value = .6; M.sweep = g(0); sw.connect(sf).connect(M.sweep).connect(M.role.crunch.bus); sw.start();
    // 刮盤噪音
    const sc = ctx.createBufferSource(); sc.buffer = hiss.buffer; sc.loop = true; M.scf = ctx.createBiquadFilter(); M.scf.type = 'bandpass'; M.scf.Q.value = 2.2; M.scf.frequency.value = 800; M.scg = g(0); sc.connect(M.scf).connect(M.scg).connect(M.master); sc.start();
    M.noise = hiss.buffer;
    applyMix(0);
  }

  /* ---------- 樂器 ---------- */
  const P = o => { M.pitch.connect(o.detune); o.onended = () => { try { M.pitch.disconnect(o.detune); } catch {} }; return o; };
  const osc = (type, f, t, end) => { const o = P(ctx.createOscillator()); o.type = type; o.frequency.value = f; o.start(t); o.stop(end); return o; };
  const gn = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  function adsr(node, t, peak, a, d, sus, end, rel) { const p = node.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(peak * sus, t + a, d); p.setTargetAtTime(0, end, rel); }
  function noiseHit(t, dest, type, f, q, peak, dec, dur = .5) {
    const s = ctx.createBufferSource(); s.buffer = M.noise; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const a = gn(0);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(peak, t + .004); a.gain.setTargetAtTime(0, t + .004, dec);
    s.connect(fl).connect(a).connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur);
  }
  const hit = (r, t, v) => { lv[r] = { t, v }; };
  function kick(t, v) { const d = M.role.crunch.bus, o = osc('sine', 120, t, t + .5), a = gn(0); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + .1); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.85 * v, t + .004); a.gain.setTargetAtTime(0, t + .01, .11); o.connect(a).connect(d); hit('crunch', t, v); }
  function brush(t, v) { const d = M.role.crunch.bus; noiseHit(t, d, 'bandpass', 2600, .7, .34 * v, .09, .6); noiseHit(t + .01, d, 'highpass', 5000, .5, .1 * v, .16, .7); const o = osc('triangle', 196, t, t + .2), a = gn(0); a.gain.setValueAtTime(.12 * v, t); a.gain.setTargetAtTime(0, t, .03); o.connect(a).connect(d); hit('crunch', t, v * .8); }
  function ride(t, v) { const d = M.role.crunch.bus; noiseHit(t, d, 'highpass', 7600, .6, .09 * v, .035, .25); const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 5200; b.Q.value = 6; const a = gn(0); a.gain.setValueAtTime(.05 * v, t); a.gain.setTargetAtTime(0, t, .14); [1, 1.483, 1.932].forEach(k => osc('square', 600 * k, t, t + .7).connect(b)); b.connect(a).connect(d); }
  function sweepBeat(t) { const p = M.sweep.gain; p.setValueAtTime(.006, t); p.linearRampToValueAtTime(.05, t + E8 * .9); p.linearRampToValueAtTime(.01, t + E8 * 1.9); }
  function bass(t, m, dur, v) {
    const f = mtof(m), end = t + dur, d = M.role.body.bus, o = osc('triangle', f, t, end + .4), s = osc('sine', f, t, end + .4), lp = ctx.createBiquadFilter(), a = gn(0);
    o.detune.setValueAtTime(28, t); o.detune.linearRampToValueAtTime(0, t + .04);
    lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(1400, t); lp.frequency.setTargetAtTime(420, t, .06);
    adsr(a, t, .5 * v, .007, .22, .45, end, .06);
    const sg = gn(.7); s.connect(sg).connect(a); o.connect(lp).connect(a); a.connect(d); hit('body', t, v);
  }
  function rhodes(t, ms, dur, v) {
    const d = M.role.rich.bus, end = t + dur;
    ms.forEach((m, i) => {
      const f = mtof(m), c = osc('sine', f, t, end + 1), mo = osc('sine', f, t, end + 1), mi = gn(0), tn = osc('sine', f * 14, t, t + .2), ti = gn(0), a = gn(0), pan = ctx.createStereoPanner();
      mi.gain.setValueAtTime(f * 1.5, t); mi.gain.setTargetAtTime(f * .25, t, .25); mo.connect(mi).connect(c.frequency);
      ti.gain.setValueAtTime(f * .7, t); ti.gain.setTargetAtTime(0, t, .02); tn.connect(ti).connect(c.frequency);
      const tt = t + i * .012 + Math.random() * .008; adsr(a, tt, .085 * v, .006, .6, .35, end, .18);
      pan.pan.value = (i / (ms.length - 1) - .5) * .6; c.connect(a).connect(pan).connect(d);
    });
    hit('rich', t, v);
  }
  function pluck(t, m, v) { const f = mtof(m), d = M.role.bright.bus, o = osc('triangle', f, t, t + .8), q = osc('square', f * 2, t, t + .3), lp = ctx.createBiquadFilter(), a = gn(0), qa = gn(.25); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.setTargetAtTime(700, t, .05); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.1 * v, t + .003); a.gain.setTargetAtTime(0, t + .003, .12); o.connect(lp); q.connect(qa).connect(lp); lp.connect(a).connect(d); hit('bright', t, v); }
  function lead(t, m, dur, v) {
    const f = mtof(m), end = t + dur, d = M.role.green.bus, s = osc('sawtooth', f, t, end + .4), tr = osc('triangle', f, t, end + .4), lp = ctx.createBiquadFilter(), a = gn(0), vib = ctx.createOscillator(), vg = gn(0);
    tr.detune.value = 6; vib.frequency.value = 5.2; vib.start(t); vib.stop(end + .4); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(12, t + Math.min(dur, .5)); vib.connect(vg); vg.connect(s.detune); vg.connect(tr.detune);
    lp.type = 'lowpass'; lp.Q.value = 1.6; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(1900, t + .07); lp.frequency.setTargetAtTime(1150, t + .07, .2);
    adsr(a, t, .07 * v, .045, .3, .75, end, .09); const sg = gn(.45); s.connect(sg).connect(lp); tr.connect(lp); lp.connect(a).connect(d); hit('green', t, v);
  }
  function bell(t, m, v, dest) { const f = mtof(m), d = dest || M.role.shine.bus; [[1, .09, 1.1], [4.01, .03, .22], [2.76, .012, .4]].forEach(([k, p, dec]) => { const o = osc('sine', f * k, t, t + 3), a = gn(0); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(p * v, t + .003); a.gain.setTargetAtTime(0, t + .003, dec); o.connect(a).connect(d); }); if (!dest) hit('shine', t, v); }

  /* ---------- 曲子(原創):F 大調 8 小節,Gm9 C13 Fmaj9 Dm9 B♭maj9 A7♭9 Dm9 G13 ---------- */
  const CH = [[43, 3, 10, [58, 62, 65, 69]], [36, 4, 10, [58, 62, 64, 69]], [41, 4, 11, [57, 60, 64, 67]], [38, 3, 10, [60, 64, 65, 69]], [46, 4, 11, [57, 60, 62, 65]], [45, 4, 10, [55, 58, 61, 65]], [38, 3, 10, [53, 57, 60, 64]], [43, 4, 10, [53, 59, 64, 69]]];
  const fit = m => { while (m > 55) m -= 12; while (m < 33) m += 12; return m; };
  const BASS = CH.map(([r, th, sv], i) => { const nx = CH[(i + 1) % 8][0], b3 = fit(i % 2 ? r + 12 > 55 ? r + sv : r + 12 : r + 7), ap = nx > b3 ? nx - 1 : nx + 1; return [fit(r), fit(i % 2 ? r + 7 : r + th), b3, fit(ap)]; });
  const MEL = [[0, 1, 74, 1], [0, 2, 77, 1], [0, 3, 81, 3], [0, 6, 79, 2], [1, 0, 77, 1], [1, 1, 76, 2], [1, 3, 74, 1], [1, 4, 72, 3], [1, 7, 69, 1], [2, 0, 72, 2], [2, 2, 69, 1], [2, 3, 72, 1], [2, 4, 76, 4], [3, 0, 74, 2], [3, 2, 72, 1], [3, 3, 69, 4],
    [4, 1, 74, 1], [4, 2, 77, 1], [4, 3, 81, 2], [4, 5, 79, 1], [4, 6, 77, 2], [5, 0, 76, 2], [5, 2, 73, 1], [5, 3, 70, 1], [5, 4, 69, 3], [6, 1, 65, 1], [6, 2, 69, 1], [6, 3, 72, 1], [6, 4, 76, 3], [6, 7, 74, 1], [7, 0, 71, 2], [7, 2, 74, 1], [7, 3, 77, 1], [7, 4, 76, 4]];
  const PL = [0, 2, 1, 3, 2];
  const hum = () => (Math.random() - .5) * .012, vel = (b, r = .15) => b * (1 - r / 2 + Math.random() * r);
  function play(s, t0) {
    const bar = (s >> 3) & 7, st = s & 7, t = t0 + (st & 1 ? SW : 0) + hum(), [, , , vo] = CH[bar];
    // 鼓
    if (st === 0 || (st === 3 && bar % 2 === 0) || (st === 5 && bar % 2) || (st === 7 && bar === 7)) kick(t, vel(st ? .62 : 1));
    if (st === 2 || st === 6) brush(t, vel(.9));
    ride(t, vel(st & 1 ? .55 : st % 4 === 0 ? 1 : .8));
    if (!(st & 1)) sweepBeat(t0);
    // 低音提琴:四分音符行走
    if (!(st & 1)) bass(t0 + hum(), BASS[bar][st >> 1], E8 * 1.85, vel(st ? .85 : 1, .1));
    if (st === 5 && (bar === 3 || bar === 7)) bass(t, BASS[bar][2], E8 * .6, .35);
    // 電鋼琴和聲
    if (bar % 2 === 0 ? st === 0 || st === 3 : st === 1 || st === 4) rhodes(t, vo, E8 * (st === 0 || st === 1 ? 2.6 : 2.2), vel(st < 2 ? 1 : .75));
    // 撥弦
    if ([1, 2, 4, 5, 7].includes(st)) pluck(t, vo[PL[[1, 2, 4, 5, 7].indexOf(st)]] + 12, vel(st & 1 ? .7 : 1));
    // 主旋律
    MEL.forEach(([b, k, m, d]) => { if (b === bar && k === st) lead(t, m, E8 * d * .96, vel(1, .1)); });
    // 鐘琴
    if (st === 0 && bar % 2 === 0) bell(t, vo[3] + 12, 1);
    if ((bar === 3 || bar === 7) && st >= 4 && st <= 6) bell(t, vo[st - 3] + 24, .55);
    if (!(st & 1)) { const delay = Math.max(0, (t0 - ctx.currentTime) * 1000); ST(() => beats.forEach(f => f({ bar, beat: st >> 1, step: s })), delay); }
  }
  function sched() {
    if (transport.active) {
      const now = ctx.currentTime, previous = transport.phase;
      transport.phase += Math.min(.1, Math.max(0, now-transport.time)) * transport.rate / E8;
      transport.time = now;
      const a = Math.floor(previous), b = Math.floor(transport.phase), direction = Math.sign(b-a);
      if (!transport.needle) { step=b; return; }
      for (let n=a; direction && n!==b; n+=direction) { step=n+direction; play(step,now+.025); }
      return;
    }
    while (nextT < ctx.currentTime + .3) { play(step, nextT); step++; nextT += E8; }
  }

  /* ---------- 混音 ---------- */
  const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
  function audible() { const s = want.solo.filter(r => ROLES.includes(r)); return (s.length ? s : want.tracks).filter(r => ROLES.includes(r) && !want.mute.includes(r)); }
  function roleLevel(r) { const v = want.levels[r]; return v == null || !Number.isFinite(+v) ? 1 : Math.max(0, Math.min(1, +v)); }
  function applyMix(tc = .06) {
    if (!ctx) return;
    const a = audible(), t = ctx.currentTime;
    ROLES.forEach(r => {
      const p = M.role[r].mute.gain, v = a.includes(r) ? roleLevel(r) : 0;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
      else { const current = p.value; p.cancelScheduledValues(t); p.setValueAtTime(current, t); }
      if (tc) p.linearRampToValueAtTime(v, t + tc); else p.setValueAtTime(v, t);
    });
  }

  /* ---------- 開關 ---------- */
  function ensure() { if (!ctx) { build(); ctx.addEventListener('statechange', () => ui()); } if (ctx.state !== 'running') ctx.resume(); }
  function start() {
    ensure(); const t = ctx.currentTime;
    if (!transport.active) M.transport.gain.setTargetAtTime(1,t,.025);
    M.surface.gain.cancelScheduledValues(t); M.surface.gain.setValueAtTime(M.surface.gain.value, t); M.surface.gain.linearRampToValueAtTime(1, t + .5);
    M.pitch.offset.cancelScheduledValues(t); M.pitch.offset.setTargetAtTime(0, t, .05);
    // 落針的一聲
    const o = osc('sine', 70, t + .05, t + .4), a = gn(0); a.gain.setValueAtTime(0, t + .05); a.gain.linearRampToValueAtTime(.5, t + .06); a.gain.setTargetAtTime(0, t + .07, .05); o.connect(a).connect(M.master);
    noiseHit(t + .05, M.master, 'lowpass', 900, .7, .25, .03);
    if (!playing) { playing = true; step = 0; nextT = t + 1.1; M.music.gain.cancelScheduledValues(t); M.music.gain.setValueAtTime(0, t); M.music.gain.setValueAtTime(0, nextT - .01); M.music.gain.linearRampToValueAtTime(1, nextT + .6); clearInterval(timer); timer = SI(sched, 25); }
    else { M.music.gain.cancelScheduledValues(t); M.music.gain.setTargetAtTime(1, t, .2); }
  }
  function stop() {
    if (transport.active && ctx) nextT=ctx.currentTime+.08;
    transport.active = false;
    if (!ctx) return; const t = ctx.currentTime;
    M.pitch.offset.cancelScheduledValues(t); M.pitch.offset.setValueAtTime(M.pitch.offset.value, t); M.pitch.offset.linearRampToValueAtTime(-1500, t + .8);
    M.music.gain.cancelScheduledValues(t); M.music.gain.setValueAtTime(M.music.gain.value, t); M.music.gain.linearRampToValueAtTime(0, t + .8);
    M.surface.gain.cancelScheduledValues(t); M.surface.gain.setValueAtTime(M.surface.gain.value, t); M.surface.gain.linearRampToValueAtTime(0, t + .6);
    ST(() => { if (!on || held) { clearInterval(timer); playing = false; ctx.suspend(); } }, 950);
  }
  function set(v, gesture) {
    v = !!v; const changed = v !== on || (v && held); on = v; if (v) held = false; try { sessionStorage.setItem('bs.sound', v ? '1' : '0'); } catch {}
    if (v && gesture !== false) start(); else if (!v) stop();
    ui(); if (changed) subs.forEach(f => f(on));
  }

  /* ---------- 公開介面 ---------- */
  window.Sound = {
    roles: ROLES,
    get on() { return on; },
    toggle() { set(!on); },
    needle(v) { set(v); },
    /** Hold (true) or release (false) the room music without touching the stored choice. */
    hold(v) { held = !!v; if (held) { if (playing) stop(); } else if (on && ctx && userActivated) start(); ui(); },
    get held() { return held; },
    turntable({ rate=0, needle=false, scratching=false } = {}) {
      if (!on || !ctx || ctx.state !== 'running') return;
      const t=ctx.currentTime, value=Number(rate), r=Number.isFinite(value)?Math.max(-8,Math.min(8,value)):0;
      if (!transport.active) { transport.phase=step; transport.time=t; }
      const dropped=!!needle && !transport.needle;
      transport.active=true; transport.rate=r; transport.needle=!!needle;
      clearTimeout(scratchT);
      if (dropped) start();
      const moving=!!needle && Math.abs(r)>.005;
      const cents=1200*Math.log2(Math.max(.005,Math.abs(r)));
      M.pitch.offset.cancelScheduledValues(t); M.pitch.offset.setTargetAtTime(cents,t,.035);
      M.transport.gain.setTargetAtTime(moving?1:0,t,.025);
      M.surface.gain.cancelScheduledValues(t); M.surface.gain.setTargetAtTime(moving?Math.min(1,Math.abs(r)):0,t,.035);
      M.scf.frequency.setTargetAtTime(250+Math.min(6,Math.abs(r))*600,t,.025);
      M.scg.gain.setTargetAtTime(moving && scratching ? .25*Math.min(1,Math.abs(r)) : 0,t,.025);
    },
    onchange(f) { subs.push(f); PG && PG.onLeave(() => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }); },
    onbeat(f) { beats.push(f); PG && PG.onLeave(() => { const i = beats.indexOf(f); if (i >= 0) beats.splice(i, 1); }); },
    tick(v = 1) { if (!on || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime; noiseHit(t, M.ui, 'bandpass', 3200, 1.2, .35 * v, .006, .05); const o = osc('sine', 2100, t, t + .05), a = gn(0); a.gain.setValueAtTime(.08 * v, t); a.gain.setTargetAtTime(0, t, .008); o.connect(a).connect(M.ui); },
    chime() { if (!on || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime; [77, 81, 84, 89].forEach((m, i) => bell(t + i * .09, m, .9 - i * .12, M.ui)); [77, 84].forEach((m, i) => bell(t + .05 + i * .09, m, .5, M.uiverb)); },
    scratch(speed = 1) {
      if (!on || !ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, v = Math.max(-8, Math.min(8, +speed || 0)), dev = Math.min(1, Math.abs(v - 1) / 3), cents = Math.max(-2400, Math.min(1200, 1200 * Math.log2(Math.max(.06, Math.abs(v)))));
      M.scg.gain.setTargetAtTime(.45 * dev, t, .015); M.scf.frequency.setTargetAtTime(300 + Math.min(6, Math.abs(v)) * 520, t, .02);
      M.pitch.offset.cancelScheduledValues(t); M.pitch.offset.setTargetAtTime(cents, t, .03);
      M.music.gain.cancelScheduledValues(t); M.music.gain.setTargetAtTime(Math.max(.12, Math.min(1, Math.abs(v))), t, .03);
      clearTimeout(scratchT); scratchT = ST(() => { const n = ctx.currentTime; M.scg.gain.setTargetAtTime(0, n, .05); M.pitch.offset.setTargetAtTime(0, n, .12); if (on) M.music.gain.setTargetAtTime(1, n, .12); }, 140);
    },
    mix(tracks, opts = {}) {
      want = tracks === undefined ? { tracks: DEF.slice(), solo: [], mute: [], levels: {} } : { tracks: arr(tracks), solo: arr(opts.solo), mute: arr(opts.mute), levels: { ...opts.levels } };
      if (opts.start && !on) set(true); applyMix(); return audible();
    },
    level(r) { if (!ctx || !playing || !audible().includes(r)) return 0; const x = lv[r], dt = ctx.currentTime - x.t; return dt < 0 ? 0 : x.v * Math.exp(-dt * 5) * roleLevel(r); },
  };

  /* ---------- 唱盤按鈕 ---------- */
  let deck;
  const L = () => document.documentElement.dataset.lang === 'en';
  let userActivated = false;
  function ui() {
    if (!deck) return; const en = L(), live = on && !held && ctx && ctx.state === 'running', wait = on && !held && !live;
    deck.setAttribute('aria-pressed', String(on && !held)); deck.classList.toggle('wait', wait); deck.classList.toggle('live', !!live);
    deck.setAttribute('aria-label', en ? 'Room music: original late-night jazz' : '店內音樂：本站原創深夜爵士');
    deck.querySelector('.dk-tip').textContent = held ? (en ? 'Course audio is controlled on the menu' : '歌曲由菜單唱盤控制') : wait ? (en ? 'Start room music' : '開啟店內音樂') : on ? (en ? 'Room music on · lift the needle' : '店內音樂播放中・點一下抬針') : (en ? 'Room music off · drop the needle' : '店內音樂已關・點一下落針');
  }
  function mount() {
    deck = document.createElement('button'); deck.type = 'button'; deck.className = 'deck'; deck.dataset.cursor = '';
    deck.innerHTML = '<span class="dk-rec" aria-hidden="true"></span><span class="dk-arm" aria-hidden="true"></span><span class="dk-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="dk-tip" aria-hidden="true"></span>';
    deck.onclick = e => { e.stopPropagation(); userActivated = true; if (on && !held && (!ctx || ctx.state !== 'running')) { start(); ui(); } else set(!(on && !held)); };
    const bar = document.querySelector('.bar-tools');
    if (bar) bar.prepend(deck); else (document.querySelector('.site-controls') || document.body).append(deck);
    ui(); document.addEventListener('langchange', ui);
    // the browser only lets sound start after a gesture: the first click or key press anywhere starts the room music
    const go = e => { userActivated = true; if (e.target.closest && e.target.closest('.deck')) { off(); return; } off(); if (on && !held) { start(); ui(); } };
    const off = () => ['pointerdown', 'keydown'].forEach(k => removeEventListener(k, go, true));
    ['pointerdown', 'keydown'].forEach(k => addEventListener(k, go, true));
  }
  const mountOnce = () => PG ? PG.persist(mount) : mount();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountOnce, { once: true });
  else mountOnce();
  // after a soft page change the nav bar is new: move the deck into it
  document.addEventListener('bs:pageswap', () => { const bt = document.querySelector('.bar-tools'); if (deck && bt && !bt.contains(deck)) bt.prepend(deck); ui(); });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    clearInterval(timer);
    if (document.hidden) ctx.suspend();
    else if (on && !held && playing) { ctx.resume(); timer = SI(sched, 25); }
  });
  addEventListener('pagehide', () => { clearInterval(timer); if (ctx) ctx.suspend(); });
  addEventListener('pageshow', e => { if (e.persisted && ctx && on && playing && !document.hidden) { ctx.resume(); clearInterval(timer); timer = SI(sched, 25); } });
})();
