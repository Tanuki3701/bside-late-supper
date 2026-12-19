/* ---------- Page scope ----------
   The visit is one document: links swap the page in place (see softGo below) so the room music never stops.
   Everything a page registers on window/document, its intervals and its observers are recorded and released when
   the page is left; its timeouts and animation frames are dropped once the page has changed. Code that must outlive
   a page (sound.js, the cursor, the page transition) uses __page.raw or __page.persist. */
(function(){
  const raw={setTimeout:setTimeout.bind(window),setInterval:setInterval.bind(window),clearTimeout:clearTimeout.bind(window),clearInterval:clearInterval.bind(window),raf:requestAnimationFrame.bind(window),add:EventTarget.prototype.addEventListener,remove:EventTarget.prototype.removeEventListener};
  let capturing=false,gen=0;const bag=[];
  const hook=t=>{t.addEventListener=function(type,fn,opt){raw.add.call(this,type,fn,opt);if(capturing){const me=this;bag.push(()=>raw.remove.call(me,type,fn,opt))}}};
  hook(window);hook(document);
  window.setInterval=function(f,ms,...a){const id=raw.setInterval(f,ms,...a);if(capturing)bag.push(()=>raw.clearInterval(id));return id};
  window.setTimeout=function(f,ms,...a){if(!capturing||typeof f!=='function')return raw.setTimeout(f,ms,...a);const g=gen;return raw.setTimeout(()=>{if(g===gen)f(...a)},ms)};
  window.requestAnimationFrame=function(f){if(!capturing)return raw.raf(f);const g=gen;return raw.raf(t=>{if(g===gen)f(t)})};
  for(const N of ['IntersectionObserver','MutationObserver','ResizeObserver']){const O=window[N];if(!O)continue;window[N]=class extends O{constructor(...a){super(...a);if(capturing)bag.push(()=>this.disconnect())}}}
  window.__page={raw,get capturing(){return capturing},get gen(){return gen},start(){capturing=true},
    persist(fn){const c=capturing;capturing=false;try{return fn()}finally{capturing=c}},
    onLeave(fn){if(capturing)bag.push(fn)},
    teardown(){gen++;const b=bag.splice(0);for(const f of b){try{f()}catch(e){}}}};
})();

/* B-Side:全站共用腳本。放在 <head>,在首屏繪製前決定語言。classic script,可由 file:// 開啟。
 *
 * API
 *   Site.lang                 目前語言 'zh' | 'en'
 *   Site.setLang(l)           切換語言(保留閱讀位置,觸發 langchange)
 *   Site.onLang(fn)           語言改變時呼叫 fn('zh'|'en')
 *   Site.go(url)              換頁(Site.transition 存在時交給它)
 *   Site.calm                 true 表示使用者偏好減少動態
 *   Site.motionPaused         畫面動態暫停狀態(獨立於音訊,跨頁記憶)
 *   Site.setMotionPaused(v)   設定暫停;Site.onMotion(fn) 接收 fn(paused),JS 循環亦應檢查此狀態
 *   Site.press(el)            直接顯示動態插入的元素,不做進場
 *   Site.motion               { play(el,frames,opts), disabled(), stop(el) }:有限長度的 WAAPI 動畫,暫停/隱藏時自動取消
 *   Site.enter(group)         為動態加入的區塊啟用進場(同 [data-enter])
 *   Site.cursor(label)        相容舊頁面;不做任何事
 * 共用動態(v7,見 docs/design-v7-foundation.md)
 *   [data-enter]              區段進場:標題 → 文字 → 圖片,間隔 70ms,上移 24px,只一次;首屏內與無 JS 時直接可見
 *   [data-scale-mark]         字標隨捲動 0.94 → 1(CSS scroll timeline;不支援時以 IntersectionObserver 退路)
 *   [data-drift]              照片隨捲動緩慢位移(CSS scroll timeline;不支援時靜止)
 *   [data-neon]               霓虹字每次造訪第一次載入時閃爍點亮一次
 * 自動行為
 *   - 站內連到其他頁的 <a>(同分頁、無修飾鍵、非 #錨點、非 download/target)一律走 Site.go;加 data-plain 可略過。
 *   - 圖片非同步解碼、離開畫面的 CSS 動態暫停;沒有常駐 requestAnimationFrame。
 */
(function () {
  const root = document.documentElement;
  let saved; try { saved = localStorage.getItem('bs.lang') || localStorage.getItem('dd.lang'); } catch {}
  root.classList.add('js');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motionPaused = false;
  try { localStorage.removeItem('bs.motionPaused'); } catch {} // motion is always on; the pause control was removed
  root.classList.toggle('motion-paused', motionPaused);
  const apply = l => { root.dataset.lang = l; root.lang = l === 'en' ? 'en' : 'zh-Hant'; };
  apply(saved === 'en' ? 'en' : 'zh');
  window.Site = {
    get lang() { return root.dataset.lang; },
    calm,
    get motionPaused() { return motionPaused; },
    onMotion(f) { document.addEventListener('visualmotionchange', e => f(e.detail)); },
    setMotionPaused(v) {
      motionPaused = !!v; root.classList.toggle('motion-paused', motionPaused);
      try { localStorage.setItem('bs.motionPaused', motionPaused ? '1' : '0'); } catch {}
      document.dispatchEvent(new CustomEvent('visualmotionchange', { detail: motionPaused }));
    },
    /** 換語言時會呼叫,參數為 'zh' 或 'en' */
    onLang(f) { document.addEventListener('langchange', e => f(e.detail)); },
    setLang(l) {
      // 以畫面中的段落為錨點,避免切換時跳位
      const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section,header,footer,li') || document.body, y = el.getBoundingClientRect().top;
      l = l === 'en' ? 'en' : 'zh';
      apply(l); try { localStorage.setItem('bs.lang', l); } catch {}
      document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
      title(); scrollBy({ top: el.getBoundingClientRect().top - y, behavior: 'instant' });
    },
    go(url) { if (Site.transition) Site.transition(url); else location.href = url; },
    press(el) { el.classList.add('in'); el.classList.remove('enter-part'); el.querySelectorAll?.('.enter-part').forEach(p => p.classList.remove('enter-part')); },
    enter() {},
    cursor() {},
  };
  function title() { const t = document.querySelector('title'); if (t && t.dataset.en) { t.dataset.zh ||= t.textContent; t.textContent = Site.lang === 'en' ? t.dataset.en : t.dataset.zh; } document.querySelectorAll('[data-alt-en]').forEach(i => { i.dataset.altZh ||= i.alt; i.alt = Site.lang === 'en' ? i.dataset.altEn : i.dataset.altZh; }); }

  /* Page change as a black-and-white film leader: 3-2-1 with a sweeping hand, crosshair, scratches and grain,
     then the next page opens from an iris (sessionStorage carries the second half across the load).
     Reduced motion or paused motion: a 200 ms fade, no countdown. A click or key press skips the countdown. */
  let arriving = false;
  try { arriving = sessionStorage.getItem('bs.leader') === '1'; sessionStorage.removeItem('bs.leader'); } catch {}
  if (arriving && !calm && !motionPaused) root.classList.add('leader-in');
  let leaving = false;
  Site.transition = url => {
    if (leaving) return; leaving = true;
    const still = calm || motionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.createElement('div'); el.className = 'leader' + (still ? ' leader-still' : ''); el.setAttribute('aria-hidden', 'true');
    const T = window.__page.raw;
    const go = async () => { await Site._softGo(url); el.remove(); leaving = false; if (!still) { root.classList.add('leader-in'); T.setTimeout(() => root.classList.remove('leader-in'), 900); } };
    if (still) { document.body.append(el); T.setTimeout(go, 200); return; }
    el.innerHTML = '<div class="ld-frame"><div class="ld-sweep"></div><svg class="ld-marks" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet"><circle cx="500" cy="500" r="300"/><circle cx="500" cy="500" r="360"/><path d="M500 60V940M60 500H940"/></svg><span class="ld-num">3</span><i class="ld-scratch"></i><i class="ld-scratch ld-s2"></i><div class="ld-specks"></div><div class="ld-grain"></div><div class="ld-gate"></div></div>';
    document.body.append(el);
    const num = el.querySelector('.ld-num'), specks = el.querySelector('.ld-specks'); let n = 3, timer = 0;
    // dust, hairs and flecks jump to new places every frame of "film", like a worn print
    for (let i = 0; i < 18; i++) specks.append(document.createElement('i'));
    const jitter = () => { for (const d of specks.children) { const hair = Math.random() < .18, light = Math.random() < .35; d.className = hair ? 'hair' : ''; d.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${hair ? 20 + Math.random() * 60 : 2 + Math.random() * 6}px;height:${hair ? 1 + Math.random() * 1.5 : 2 + Math.random() * 5}px;rotate:${Math.random() * 360}deg;opacity:${Math.random() < .4 ? 0 : .5 + Math.random() * .5};background:${light ? '#f4f1ea' : '#15130f'}`; } };
    jitter(); const dustTimer = T.setInterval(jitter, 83);
    const tick = () => { if (--n > 0) { num.textContent = n; num.animate?.([{ opacity: .4, scale: 1.06 }, { opacity: 1, scale: 1 }], { duration: 160, easing: 'ease-out' }); window.Sound?.tick?.(.35); timer = T.setTimeout(tick, 700); } else { el.classList.add('ld-end'); timer = T.setTimeout(() => skip(), 260); } };
    timer = T.setTimeout(tick, 700);
    let skipped = false; const skip = () => { if (skipped) return; skipped = true; T.clearTimeout(timer); T.clearInterval(dustTimer); go(); };
    el.addEventListener('pointerdown', skip); window.__page.persist(() => addEventListener('keydown', skip, { once: true }));
  };
  addEventListener('pageshow', e => { if (e.persisted) { document.querySelectorAll('.leader').forEach(x => x.remove()); leaving = false; root.classList.remove('leader-in'); } });

  const boot = () => {
    if (root.classList.contains('leader-in')) setTimeout(() => root.classList.remove('leader-in'), 900);
    const $ = s => document.querySelector(s); title();
    /* Paper menus: pulled out of their pocket by scroll progress. Starts when the pocket enters the lower edge
       of the screen and is fully out by the time it reaches the middle; scrolling back tucks it in again. */
    const menus=[...document.querySelectorAll('.menu-object')];
    if(menus.length){
      const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||Site.motionPaused;
      const live=new Set();let ticking=false;
      const ease=x=>1-Math.pow(1-x,3);
      const update=()=>{ticking=false;const vh=innerHeight;
        for(const m of menus){
          if(still()||/^#(prices|price-menu|printed-menu)$/.test(location.hash)&&m.dataset.anchored){m.style.setProperty('--pull','1');continue}
          if(!live.has(m))continue;
          const r=m.getBoundingClientRect(),start=vh*1.02,end=vh*.18;
          const p=Math.max(0,Math.min(1,(start-r.top)/(start-end)));
          m.style.setProperty('--pull',ease(p).toFixed(3));
        }};
      const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}};
      const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?live.add(e.target):live.delete(e.target));ask()},{rootMargin:'0px 0px 20% 0px'});
      menus.forEach(m=>{io.observe(m);if(/^#(prices|price-menu|printed-menu)$/.test(location.hash))m.dataset.anchored='1'});
      addEventListener('scroll',()=>{menus.forEach(m=>delete m.dataset.anchored);ask()},{passive:true});
      addEventListener('resize',ask);Site.onMotion(ask);update();
    }
    // A small counter-side surprise: native button works by touch, Enter or Space.
    const courses = window.BSIDE?.courses;
    if (courses?.length && ($('.foot-pick') || $('.foot-end'))) {
      const pick = document.createElement('div'); pick.className = 'table-pick';
      const button = document.createElement('button'); button.type = 'button';
      const result = document.createElement('p'); result.setAttribute('aria-live', 'polite');
      let selected = -1;
      const paint = () => {
        button.textContent = Site.lang === 'en' ? 'Discover a course' : '隨選今夜一道';
        if (selected < 0) return;
        const c = courses[selected], link = document.createElement('a');
        link.href = 'menu.html#course-' + c.n.toLowerCase();
        link.textContent = c.n + ' · ' + (Site.lang === 'en' ? c.en : c.zh);
        result.replaceChildren(link);
      };
      button.onclick = () => {
        selected = (selected + 1 + Math.floor(Math.random() * (courses.length - 1))) % courses.length;
        paint();
        Site.motion?.play(result, [{opacity:.4, translate:'0 6px'}, {opacity:1, translate:'0 0'}], {duration:240, easing:'ease-out'});
      };
      pick.append(button, result); ($('.foot-pick') || $('.foot-end')).append(pick); paint(); Site.onLang(paint);
    }
    /* 暫停動態按鈕:模板放在導覽列;舊頁面沒有時補一顆 */
    /* ON AIR display beside the wordmark: what is playing right now (room music, or the course song on the menu). */
    const onair = $('.onair'), run = $('[data-onair]');
    if (onair) {
      let custom = null;
      const paint = () => {
        const live = !!document.querySelector('.deck.live') || !!custom?.live;
        const txt = custom ? (Site.lang === 'en' ? custom.en : custom.zh) : (Site.lang === 'en' ? 'B-Side Radio · original late-night jazz · 88 BPM' : 'B-Side Radio・深夜原創爵士・88 BPM');
        if (run.textContent !== txt) run.textContent = txt;
        onair.classList.toggle('live', live);
      };
      Site.nowPlaying = (zh, en, live = true) => { custom = zh ? { zh, en, live } : null; paint(); };
      Site.onLang(paint); setInterval(paint, 700); paint();
    }
    /* 唱盤按鈕(sound.js)放進頁尾的 .site-controls */
    if (!$('.site-controls')) { const controls = document.createElement('div'); controls.className = 'site-controls'; controls.dataset.ui = ''; ($('.foot') || document.body).append(controls); }
    if (!window.Sound && !document.querySelector('script[src*="sound.js"]')) { const s = document.createElement('script'); s.src = (document.querySelector('script[src*="site.js"]')?.getAttribute('src') || 'js/site.js').replace('site.js', 'sound.js'); document.head.append(s); }
    // Apply the same decode policy to photos inserted by page interactions.
    const prepareImage = img => {
      img.decoding = 'async';
      if (!img.hasAttribute('sizes')) img.sizes = '(max-width: 700px) 100vw, 50vw';
    };
    document.querySelectorAll('img').forEach(prepareImage);
    new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.matches('img')) prepareImage(n);
      if (n.matches('.deck')) n.dataset.ui = '';
      n.querySelectorAll('img').forEach(prepareImage);
    }))).observe(document.body, { childList: true, subtree: true });
    /* 地球 */
    const g = $('#globe'), m = $('#langMenu');
    if (g && m) {
      const items = [...m.querySelectorAll('button')];
      const mark = () => items.forEach(b => b.setAttribute('aria-checked', b.dataset.lang === Site.lang));
      const open = v => { m.hidden = !v; g.setAttribute('aria-expanded', v); if (v) { mark(); (items.find(b => b.dataset.lang === Site.lang) || items[0]).focus(); } };
      g.onclick = () => open(m.hidden);
      items.forEach(b => b.onclick = () => { Site.setLang(b.dataset.lang); open(false); g.focus({ preventScroll: true }); });
      m.onkeydown = e => { const i = items.indexOf(document.activeElement); if (e.key === 'Escape') { open(false); g.focus(); } if (e.key === 'Tab') open(false); if (/Arrow(Up|Down)/.test(e.key)) { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); } };
      document.addEventListener('pointerdown', e => { if (!m.hidden && !e.target.closest('.lang')) { open(false); if (!e.target.closest('a,button,input,select,textarea')) setTimeout(() => g.focus({ preventScroll: true })); } });
    }
    /* 手機選單 */
    const b = $('.burger'), n = $('.nav');
    if (b && n) {
      const set = v => { n.classList.toggle('open', v); b.setAttribute('aria-expanded', v); document.body.style.overflow = v ? 'hidden' : ''; };
      b.onclick = () => { const v = !n.classList.contains('open'); set(v); if (v) n.querySelector('a')?.focus(); };
      n.addEventListener('click', e => e.target.closest('a') && set(false));
      addEventListener('keydown', e => {
        if (!n.classList.contains('open')) return;
        if (e.key === 'Escape') { set(false); b.focus(); }
        if (e.key === 'Tab') {
          const links = [...n.querySelectorAll('a')], first = links[0], last = links.at(-1);
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); b.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); b.focus(); }
          else if (document.activeElement === b) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        }
      });
      addEventListener('resize', () => { if (getComputedStyle(b).display === 'none' && n.classList.contains('open')) set(false); });
    }
    /* 換頁攔截 */
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.hasAttribute('data-plain')) return;
      const u = new URL(a.href, location.href);
      if (u.protocol !== location.protocol || u.host !== location.host || !/\.html?$|\/$/.test(u.pathname)) return;
      if (u.pathname === location.pathname) return; // 同頁錨點照常捲動
      e.preventDefault(); Site.go(u.href);
    });
    const visibility = () => root.classList.toggle('page-hidden', document.hidden);
    document.addEventListener('visibilitychange', visibility); visibility();
    const motionObserver = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('motion-off', !e.isIntersecting)), {rootMargin: '100px'});
    document.querySelectorAll('main > section,.open,.jukebox,.crate,.sp-intro,.desk,.result,.site-controls').forEach(el => motionObserver.observe(el));
    document.querySelectorAll('.reveal,.rise,.press').forEach(el => el.classList.add('in', 'lit'));
  };
  Site._boot = boot;
  document.addEventListener('DOMContentLoaded', boot);

  /* Soft page change: fetch the next page, keep the persistent layer (music deck, cursor, transition) and swap the rest. */
  const R = window.__page.raw;
  let swapping = false;
  const softGo = async (url, push = true) => {
    const u = new URL(url, location.href);
    if (swapping) return; swapping = true;
    let html;
    try { const r = await fetch(u.href, { credentials: 'same-origin' }); if (!r.ok) throw new Error(r.status); html = await r.text(); }
    catch { location.href = u.href; return; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // stylesheets: add the new ones first and wait, so the swap never flashes unstyled
    const want = [...doc.querySelectorAll('head link[rel=stylesheet]')].map(l => l.getAttribute('href'));
    const have = [...document.querySelectorAll('head link[rel=stylesheet]')];
    const haveHrefs = have.map(l => l.getAttribute('href'));
    await Promise.all(want.filter(h => !haveHrefs.includes(h)).map(h => new Promise(res => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.onload = l.onerror = res; document.head.append(l); })));
    document.dispatchEvent(new CustomEvent('bs:pageleave'));
    window.__page.teardown();
    have.forEach(l => { if (!want.includes(l.getAttribute('href'))) l.remove(); });
    const nt = doc.querySelector('title'), ct = document.querySelector('title');
    if (nt && ct) { ct.textContent = nt.textContent; if (nt.dataset.en) ct.dataset.en = nt.dataset.en; delete ct.dataset.zh; }
    const keep = [...document.body.children].filter(el => el.matches('.rec-cursor,.leader,.click-fx'));
    const deck = document.querySelector('.deck');
    const scripts = [...doc.body.querySelectorAll('script')]; scripts.forEach(sc => sc.remove());
    [...document.body.attributes].forEach(at => document.body.removeAttribute(at.name));
    [...doc.body.attributes].forEach(at => document.body.setAttribute(at.name, at.value));
    document.body.replaceChildren(...doc.body.childNodes, ...keep);
    if (deck) document.querySelector('.bar-tools')?.prepend(deck);
    if (push) history.pushState({ bs: 1 }, '', u.href);
    window.scrollTo(0, 0);
    window.__page.start();
    for (const sc of scripts) await new Promise(res => {
      const n = document.createElement('script'); [...sc.attributes].forEach(at => n.setAttribute(at.name, at.value));
      if (sc.getAttribute('src')) { n.onload = n.onerror = res; document.body.append(n); } else { n.textContent = sc.textContent; document.body.append(n); res(); }
    });
    boot(); Site._motionBoot?.();
    document.dispatchEvent(new CustomEvent('bs:pageswap'));
    if (u.hash) { const el = document.getElementById(decodeURIComponent(u.hash.slice(1))); if (el) el.scrollIntoView({ block: 'start' }); }
    swapping = false;
  };
  Site._softGo = softGo;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('popstate', () => softGo(location.href, false));
})();

/* Compositor-only motion layer. Everything is finite or scroll-linked in CSS; no rAF loop, no scroll listener. */
Site._motionBoot = () => {
  const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const disabled = () => reduced.matches || Site.motionPaused || document.hidden;
  const running = new Set();
  const play = (el, frames, options) => {
    if (disabled()) return;
    const a = el.animate(frames, options); running.add(a);
    a.onfinish = a.oncancel = () => running.delete(a); return a;
  };
  const stopWithin = el => running.forEach(a => { const target = a.effect?.target; if (target && (target === el || el.contains(target))) a.cancel(); });
  Site.motion = { play, disabled, stop: stopWithin };

  /* Section entrance: [data-enter]. Parts are found in reading order and given a step:
     0 heading (h1, h2), 1 text (p, lists, h3, buttons), 2 picture (figure, picture, img, video).
     data-enter-step="0–3" on any descendant overrides; data-enter-skip, data-ui, sliders and buttons are left alone. */
  const SKIP = '[data-enter-skip],[data-ui],button,[role=slider],noscript,template,script,[hidden],.sr';
  const HEAD = 'h1,h2', TEXT = 'p,ul,ol,dl,table,blockquote,details,h3,h4,a.btn,a.more,.lead', PIC = 'figure,picture,img,video,canvas';
  const partsOf = group => {
    const out = [];
    const walk = el => { for (const c of el.children) {
      if (c.matches(SKIP)) continue;
      const s = c.dataset.enterStep;
      const step = s != null ? Math.max(0, Math.min(3, +s || 0)) : c.matches(HEAD) ? 0 : c.matches(PIC) ? 2 : c.matches(TEXT) ? 1 : -1;
      if (step >= 0) out.push([c, step]); else walk(c);
    } };
    walk(group); return out;
  };
  const groups = new Set();
  const finish = group => {
    group.classList.add('entered'); groups.delete(group);
    setTimeout(() => { group.classList.remove('enter-armed', 'entered'); group.querySelectorAll('.enter-part').forEach(p => { p.classList.remove('enter-part'); p.style.removeProperty('--enter-delay'); }); }, 1300);
  };
  const enterIO = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { enterIO.unobserve(e.target); finish(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  const arm = (group, force) => {
    if (disabled() || group.classList.contains('enter-armed')) return;
    if (!force && group.getBoundingClientRect().top < innerHeight * .88) return; // already on screen: never hide it
    partsOf(group).forEach(([el, step]) => { el.classList.add('enter-part'); el.style.setProperty('--enter-delay', step * 70 + 'ms'); });
    group.classList.add('enter-armed'); groups.add(group); enterIO.observe(group);
  };
  Site.enter = group => group && arm(group, false);
  document.querySelectorAll('[data-enter]').forEach(g => arm(g, false));
  const revealAll = () => groups.forEach(g => { enterIO.unobserve(g); finish(g); });
  addEventListener('beforeprint', revealAll);

  /* Neon wordmark: flicker on once per visit. */
  let neonSeen = false; try { neonSeen = sessionStorage.getItem('bs.neonOnce') === '1'; sessionStorage.setItem('bs.neonOnce', '1'); } catch {}
  if (!neonSeen && !disabled()) document.querySelectorAll('[data-neon]').forEach(el => { el.classList.add('neon-on'); el.addEventListener('animationend', () => el.classList.remove('neon-on'), { once: true }); });

  /* Scaling wordmark fallback where CSS scroll timelines are missing: step the scale from the intersection ratio. */
  if (!(window.CSS && CSS.supports('animation-timeline: view()'))) {
    const marks = document.querySelectorAll('[data-scale-mark]');
    if (marks.length) {
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (disabled()) { e.target.style.scale = ''; return; }
        const r = e.intersectionRatio, out = e.target.dataset.scaleMark === 'out' && e.boundingClientRect.top < 0;
        e.target.style.scale = String(out ? .94 + .06 * r : e.boundingClientRect.top < 0 ? 1 : .94 + .06 * r);
      }), { threshold: Array.from({ length: 11 }, (_, i) => i / 10) });
      marks.forEach(el => { el.classList.add('scale-fallback'); io.observe(el); });
    }
  }

  const sync = () => {
    root.classList.toggle('motion-reduced', reduced.matches);
    if (disabled()) { running.forEach(animation => animation.cancel()); if (!document.hidden) revealAll(); }
  };
  Site.onMotion(sync);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
  const heading = document.querySelector('main h1');
  if (heading) play(heading, [{opacity: 0, translate: '0 6px'}, {opacity: 1, translate: '0 0'}], {duration: 300, easing: 'cubic-bezier(.22,1,.36,1)'});
};
document.addEventListener('DOMContentLoaded', () => Site._motionBoot());

/* ---------- Record cursor and click light (mouse / trackpad only) ----------
   A small spinning record follows the pointer. Over anything clickable it grows and glows like a neon ring;
   a click sends groove ripples, a warm flash and a few neon notes from the stylus point. Text fields keep the
   normal caret. Reduced motion: the record stays still and clicks only give a single soft ring. */
(function(){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=()=>{
    const root=document.documentElement;root.classList.add('rec-cursor-on');
    const cur=document.createElement('div');cur.className='rec-cursor';cur.setAttribute('aria-hidden','true');
    cur.innerHTML='<i class="rc-disc"><i class="rc-label"></i></i><i class="rc-glow"></i>';
    document.body.append(cur);
    let x=-100,y=-100,tx=-100,ty=-100,raf=0;
    const tick=()=>{raf=0;x+=(tx-x)*.35;y+=(ty-y)*.35;cur.style.transform=`translate(${x}px,${y}px)`;if(Math.abs(tx-x)>.3||Math.abs(ty-y)>.3)raf=window.__page.raw.raf(tick)};
    const clickable='a,button,summary,label,select,[role=button],[role=slider],[role=radio],[tabindex]:not([tabindex="-1"]),.cr-card,.tl-row,.cut-knife,.tt-arm-hit,.tt-disc,.season-dial';
    const textish='input:not([type=range]):not([type=radio]):not([type=checkbox]),textarea,[contenteditable=true]';
    addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;tx=e.clientX;ty=e.clientY;if(x<-50){x=tx;y=ty}
      const t=e.target.closest?.(clickable),txt=e.target.closest?.(textish);
      cur.classList.toggle('hot',!!t&&!txt);cur.classList.toggle('hide',!!txt);
      cur.classList.toggle('grab',!!e.target.closest?.('.cut-knife,.tt-arm-hit,.tt-disc,.season-dial'));
      if(!raf)raf=window.__page.raw.raf(tick);
    },{passive:true});
    document.addEventListener('pointerleave',()=>cur.classList.add('hide'));
    document.addEventListener('pointerenter',()=>cur.classList.remove('hide'));
    addEventListener('blur',()=>cur.classList.add('hide'));
    addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button)cur.classList.add('down')},{passive:true});
    addEventListener('pointerup',()=>cur.classList.remove('down'),{passive:true});
  };
  const go=()=>window.__page.persist(start);
  if(document.body)go();else document.addEventListener('DOMContentLoaded',go,{once:true});
})();


/* Click light for every pointer type: mouse clicks and finger taps alike. */
(function(){
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const burst=e=>{
      const fx=document.createElement('div');fx.className='click-fx'+(still()?' calm':'');fx.style.left=e.clientX+'px';fx.style.top=e.clientY+'px';fx.setAttribute('aria-hidden','true');
      let h='<i class="cf-flash"></i><i class="cf-ring"></i>';
      if(!still()){h+='<i class="cf-ring r2"></i><i class="cf-ring r3"></i>';
        const notes=['♪','♫','♩','♬'],cols=['#ff5a85','#ffb347','#fff0dc'];
        for(let i=0;i<3;i++){const a=(-90+(Math.random()*120-60))*Math.PI/180,d=34+Math.random()*30;h+=`<b class="cf-note" style="--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d-14}px;--c:${cols[i%3]};--r:${Math.random()*40-20}deg;animation-delay:${i*45}ms">${notes[(Math.random()*4)|0]}</b>`}
        for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.random()*.5;h+=`<s class="cf-spark" style="--dx:${Math.cos(a)*26}px;--dy:${Math.sin(a)*26}px"></s>`}}
      fx.innerHTML=h;document.body.append(fx);window.__page.raw.setTimeout(()=>fx.remove(),1100);
  };
  window.__page.persist(()=>addEventListener('pointerdown',e=>{if(e.button)return;if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;burst(e)},{passive:true}));
})();

window.__page.start();
