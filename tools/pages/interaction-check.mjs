// Real-browser checks for the v8 site. Needs the preview server: python3 -m http.server 57123 --bind 127.0.0.1
// Run: node tools/pages/interaction-check.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';import {homedir} from 'node:os';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);let m=process.env.PLAYWRIGHT_MODULE;
if(!m){try{m=require.resolve('playwright-core')}catch{m=resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs')}}
const {chromium}=await import(pathToFileURL(m).href);
const BASE=process.env.BASE||'http://127.0.0.1:57123/';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const stub=`window.onSpotifyIframeApiReady({createController(m,o,cb){const L={};const f=document.createElement('iframe');m.replaceWith(f);cb({addListener(n,fn){L[n]=fn},play(){setTimeout(()=>L.playback_update?.({data:{isPaused:false}}),50)},pause(){},destroy(){f.remove()}});setTimeout(()=>L.ready?.(),30)}})`;
const errs=[];let n=0;const ok=(c,msg)=>{assert.ok(c,msg);n++};
async function open(url,opts={}){const c=await b.newContext({viewport:{width:1440,height:900},...opts});await c.addInitScript(()=>{try{localStorage.setItem('bs.noAutoplay','1');sessionStorage.setItem('bs.sound','0')}catch{}});const p=await c.newPage();p.on('pageerror',e=>errs.push(url+': '+e.message));await p.route('https://open.spotify.com/**',r=>r.fulfill({contentType:'application/javascript',body:stub}));await p.goto(BASE+url,{waitUntil:'networkidle'});return [c,p]}
const T=p=>p.evaluate(()=>({phase:Turntable.phase,lift:Turntable.lift,angle:Turntable.angle,groove:Turntable.groove,sel:Turntable.selected,side:Turntable.side,motor:Turntable.motor,play:Turntable.playKey}));
try{
 // 1. the arm lifts before it moves, lowers before it plays
 {const [c,p]=await open('menu.html');await p.click('.tl-row[data-i="2"]');const seen=[];const t0=Date.now();
  while(Date.now()-t0<3000){const s=await T(p);seen.push(s);if(s.phase==='down')break;await p.waitForTimeout(40)}
  const moving=seen.filter(s=>s.phase==='swinging');ok(moving.length&&moving.every(s=>s.lift>=.999),'arm only swings when fully raised');
  ok(seen.filter(s=>s.phase==='lowering').every(s=>s.play===null),'no music while lowering');
  await p.waitForTimeout(200);let s=await T(p);ok(s.phase==='down'&&s.sel===2&&s.play===2&&Math.floor(s.groove)===2,'A3 lands and plays');
  await p.click('.tl-row[data-i="4"]');await p.waitForTimeout(80);s=await T(p);ok(s.phase==='raising'&&s.play===null,'changing track raises first and stops music');
  await p.click('.tl-row[data-i="6"]');const t1=Date.now();let flippedAtRest=false;while(Date.now()-t1<7000){s=await T(p);if(s.side===1&&s.phase==='rest')flippedAtRest=true;if(s.phase==='down'&&s.side===1)break;await p.waitForTimeout(60)}
  ok(flippedAtRest&&s.sel===6&&s.play===6,'other side: arm returns, record flips, then B2 plays');await c.close()}
 // 2. dragging the arm (mouse and touch) and releasing over the record locks into that groove
 for(const touch of [false,true]){const [c,p]=await open('menu.html',touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{});
  await p.evaluate(()=>document.querySelector('#tt').scrollIntoView({block:'start'}));await p.waitForTimeout(200);
  const r=await p.$eval('.tt-armsvg',e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}});
  const P=(a,len)=>({x:r.x+(860+Math.cos(a*Math.PI/180)*len)/1000*r.w,y:r.y+(140+Math.sin(a*Math.PI/180)*len)/800*r.h});
  const s0=P(92,400),e=P(await p.evaluate(()=>Turntable.angleFor(Turntable.rOf(3.4))),400);
  if(touch){const cdp=await c.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[s0]});for(let i=1;i<=15;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:s0.x+(e.x-s0.x)*i/15,y:s0.y+(e.y-s0.y)*i/15}]});ok((await T(p)).phase==='drag','touch drag keeps the arm');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await p.mouse.move(s0.x,s0.y);await p.mouse.down();await p.mouse.move(e.x,e.y,{steps:15});ok((await T(p)).lift>.9,'arm raised while dragged');await p.mouse.up()}
  await p.waitForTimeout(1400);const s=await T(p);ok(s.phase==='down'&&s.sel===3&&s.play===3&&Math.abs(s.groove-3.4)<.1,'released arm lowers into A4 ('+JSON.stringify(s)+')');
  await p.click('#arm-rest');await p.waitForTimeout(1600);const back=await T(p);ok(back.phase==='rest'&&back.play===null,'return puts the arm on its rest and stops music');await c.close()}
 // 3. reduced motion: same end states, instantly; deep link selects a course on its side
 {const [c,p]=await open('menu.html#course-b8',{reducedMotion:'reduce'});let s=await T(p);ok(s.side===1&&s.sel===7&&s.phase==='rest','deep link selects B8 on side 2');
  await p.click('#cue');s=await T(p);ok(s.phase==='down'&&s.play===7,'reduced motion: lower plays at once');await c.close()}
 // 4. paper menu follows scroll
 {const [c,p]=await open('index.html');const top=await p.$eval('#price-menu',e=>e.getBoundingClientRect().top+scrollY);const pull=async f=>{await p.evaluate(y=>scrollTo(0,y),top-900*f);await p.waitForTimeout(120);return +await p.$eval('#price-menu',e=>e.style.getPropertyValue('--pull'))};
  const a=await pull(.97),m=await pull(.6),z=await pull(.12);ok(a<.3&&m>a&&z>.98,`menu slides out with scroll (${a}, ${m}, ${z})`);ok(await pull(.97)<.3,'and tucks back in');
  await p.evaluate(()=>scrollTo(0,0));await p.click('.cr-next');await p.waitForTimeout(700);ok(await p.$eval('#rail',e=>e.scrollLeft)>100,'course rail steps');await c.close()}
 // 5. signature: cut and season dial
 {const [c,p]=await open('signature.html');await p.click('#cutControl');await p.waitForTimeout(2200);ok(await p.evaluate(()=>SignatureView.state)==='open','sandwich cuts open');
  const i=await p.evaluate(()=>SignatureView.index);await p.click('#nextSeason');ok(await p.evaluate(()=>SignatureView.index)===(i+1)%4,'season dial steps');await c.close()}
 // 6. no horizontal overflow at four widths
 for(const w of [390,768,1024,1440])for(const f of ['index','menu','signature']){const [c,p]=await open(f+'.html',{viewport:{width:w,height:900}});const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(o<=0,`${f} @${w} overflows by ${o}px`);await c.close()}
 assert.deepEqual(errs,[],'page errors');
 console.log(`interaction-check: ${n} checks passed`);
}finally{await b.close()}
