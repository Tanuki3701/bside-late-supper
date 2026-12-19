/* B-Side home (v9). Live things: the hanging OPEN sign (Taipei time, open state, seating), the neon wordmark
 * (letters ignite one by one, then a tube stutters now and then), and the course marquee (drifts sideways,
 * stops and lifts the dish under the pointer or finger). Playing music belongs to the turntable on menu.html.
 */
(function () {
  const B = window.BSIDE, H = B.hours;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const T = pair => '<span class="t" lang="zh-Hant">' + String(pair[0]).replace(/。(?=[^」』）)\s<])/g, '<br>').replace(/。(?=[」』）)]|\s*$)/g, '') + '</span><span class="t" lang="en">' + pair[1] + '</span>';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || Site.motionPaused || document.hidden;
  const play = (el, frames, opts) => { if (el && !still()) return Site.motion?.play(el, frames, opts); };

  /* ---------- Neon wordmark: ignition, then an occasional stutter on one tube ---------- */
  const letters = $$('.hero-mark .nl');
  let heroVisible = true, stutter = 0;
  const schedule = () => { clearTimeout(stutter); stutter = setTimeout(() => {
    if (heroVisible && !still()) { const l = letters[Math.floor(Math.random() * letters.length)]; l.classList.remove('buzz'); void l.offsetWidth; l.classList.add('buzz'); }
    schedule(); }, 2600 + Math.random() * 4200); };
  letters.forEach(l => l.addEventListener('animationend', e => { if (e.animationName === 'nl-buzz') l.classList.remove('buzz'); }));
  schedule();

  /* ---------- The hanging sign: Taipei time and what tonight looks like ---------- */
  const minute = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone: H.tz, hourCycle: 'h23', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const card = $('#clock-card'), word = $('#sign-word');
  let lastWord = '';
  function board() {
    const n = Object.fromEntries(formatter.formatToParts(new Date()).map(p => [p.type, p.value]));
    const day = wd[n.weekday], now = (+n.hour % 24) * 60 + +n.minute;
    const tonight = now >= minute(H.open) && H.days.includes(day), after = now < minute(H.close) && H.days.includes((day + 6) % 7);
    $('#clock-time').textContent = n.hour + ':' + n.minute;
    let state, detail, sign, mood;
    if (tonight || after) {
      if (after && now >= minute(H.lastSingle)) { sign = 'CLOSING'; mood = 'last'; state = ['今夜點餐已截止', 'Last orders have passed']; detail = [H.close + ' 結束服務', 'Service ends at ' + H.close]; }
      else if (after && now >= minute(H.lastSet)) { sign = 'LAST CALL'; mood = 'last'; state = ['套餐入席已截止', 'Last seating has passed']; detail = ['單點三明治最後點餐 ' + H.lastSingle, 'Sandwich last orders ' + H.lastSingle]; }
      else { sign = 'OPEN'; mood = 'open'; state = ['今晚營業中', 'Open tonight']; detail = ['套餐最後入席 ' + H.lastSet, 'Last seating for the menu ' + H.lastSet]; }
    } else if (!H.days.includes(day)) { sign = 'CLOSED'; mood = 'closed'; state = ['今晚公休', 'Closed tonight']; detail = ['週三至週日 ' + H.open + ' 開燈', 'Open Wed–Sun from ' + H.open]; }
    else {
      const left = minute(H.open) - now, h = Math.floor(left / 60), m = left % 60;
      sign = 'SOON'; mood = 'soon'; state = ['今晚 ' + H.open + ' 開燈', 'Lights on at ' + H.open];
      detail = ['距開席 ' + (h ? h + ' 小時 ' : '') + m + ' 分鐘', 'Opening in ' + (h ? h + ' h ' : '') + m + ' min'];
    }
    $('#status').innerHTML = T(state); $('#status-note').innerHTML = T(detail);
    card.dataset.state = mood;
    if (sign !== lastWord) { word.textContent = sign; if (lastWord) { word.classList.remove('ignite'); void word.offsetWidth; word.classList.add('ignite'); } lastWord = sign; }
  }
  const clock = $('#clock'), details = $('#clock-details');
  clock.onclick = () => {
    details.hidden = !details.hidden; card.classList.add('touched');
    clock.setAttribute('aria-expanded', String(!details.hidden));
    card.classList.remove('nudge'); void card.offsetWidth; card.classList.add('nudge'); // a tap sets the sign swinging
    if (!details.hidden) play(details, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    window.Sound?.tick?.(.3);
  };
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (heroVisible) board(); }).observe($('#tonight'));
  setInterval(() => { if (heroVisible && !document.hidden) board(); }, 30000);

  /* ---------- Course marquee ----------
     The list is doubled so it can drift forever. It stops while a pointer or finger is on it (that dish lifts),
     while a card has keyboard focus, off screen, and with reduced or paused motion. Arrows step one card. */
  const rail = $('#rail'), bar = $('.cr-progress i');
  const originals = [...rail.children];
  originals.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('a').forEach(a => a.tabIndex = -1); c.querySelectorAll('img').forEach(i => { i.alt = ''; i.removeAttribute('data-alt-en'); }); rail.append(c); });
  const loopWidth = () => rail.scrollWidth / 2;
  const step = () => (originals[0].getBoundingClientRect().width || 300) + parseFloat(getComputedStyle(rail).columnGap || 16);
  let hovering = false, touchHold = 0, railVisible = false, raf = 0, last = 0, glide = null;
  const paused = () => hovering || touchHold || glide || rail.matches(':focus-within') || still() || !railVisible;
  function wrap() { const w = loopWidth(); if (rail.scrollLeft >= w) rail.scrollLeft -= w; else if (rail.scrollLeft < 0) rail.scrollLeft += w; }
  function frame(now) {
    raf = 0; const dt = Math.min(48, now - last); last = now;
    if (!paused()) { rail.scrollLeft += dt * .035; wrap(); }
    paint(); if (railVisible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && railVisible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function paint() { const w = loopWidth(), p = (rail.scrollLeft % w) / w, shown = Math.min(1, rail.clientWidth / w); bar.style.width = (shown * 100).toFixed(2) + '%'; bar.style.transform = `translateX(${(p * (1 / shown) * 100).toFixed(2)}%)`; }
  function by(dir) { glide = true; rail.scrollBy({ left: dir * step(), behavior: still() ? 'auto' : 'smooth' }); setTimeout(() => { glide = null; wrap(); }, 600); }
  $('.cr-prev').onclick = () => { if (rail.scrollLeft < step()) rail.scrollLeft += loopWidth(); by(-1); };
  $('.cr-next').onclick = () => by(1);
  rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovering = true; });
  rail.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hovering = false; });
  // touch: the finger stops the drift and lifts the dish under it; the drift resumes a moment after letting go
  rail.addEventListener('touchstart', e => { clearTimeout(touchHold); touchHold = true; const li = e.target.closest('li'); $$('#rail li.lift').forEach(x => x !== li && x.classList.remove('lift')); li?.classList.add('lift'); }, { passive: true });
  rail.addEventListener('touchend', () => { touchHold = setTimeout(() => { touchHold = 0; $$('#rail li.lift').forEach(x => x.classList.remove('lift')); wake(); }, 2200); }, { passive: true });
  rail.addEventListener('scroll', () => { wrap(); paint(); }, { passive: true });
  // mouse drag scrolls the strip
  let drag = null;
  rail.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, left: rail.scrollLeft, moved: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) { drag.moved = true; rail.classList.add('dragging'); } if (drag.moved) { rail.scrollLeft = drag.left - dx; wrap(); } });
  addEventListener('pointerup', () => { if (!drag) return; const moved = drag.moved; drag = null; rail.classList.remove('dragging'); if (moved) rail.addEventListener('click', e => e.preventDefault(), { capture: true, once: true }); });
  rail.addEventListener('dragstart', e => e.preventDefault());
  new IntersectionObserver(es => { railVisible = es[0].isIntersecting; railVisible ? wake() : (cancelAnimationFrame(raf), raf = 0); }).observe(rail);
  document.addEventListener('visibilitychange', wake); Site.onMotion(wake);
  paint();

  Site.onLang(board); board();
})();
