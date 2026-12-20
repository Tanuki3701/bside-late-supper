/* B-Side menu: a turntable that behaves like one.
 *
 * The arm never slides across a turning record. Every move is a sequence a real deck would perform:
 *   raise (cue lever up) -> swing over the target groove -> lower slowly (damped cue) -> stylus touches -> music.
 * While the stylus is in the groove the record carries it inward; crossing a band gap moves to the next course.
 * At the run-out the arm returns to its rest by itself and the platter stops (auto-return).
 *
 * Geometry is in the deck's 1000x800 space (see css/menu.css): platter centre C, arm pivot P, effective length L.
 * Groove g in [0,5) sits at radius 330 - 36g. Height is `lift` (0 = resting on a surface, 1 = fully raised),
 * shown by the arm's cast shadow moving away from it and a slight growth toward the viewer.
 */
(function(){
 const B=window.BSIDE;if(!B)return;
 const T=(a,b)=>`<span class="t" lang="zh-Hant">${String(a).replace(/。(?=[^」』）)\s<])/g,'<br>').replace(/。(?=[」』）)]|\s*$)/g,'')}</span><span class="t" lang="en">${b}</span>`;
 (document.readyState==='loading'?(f=>document.addEventListener('DOMContentLoaded',f)):(f=>f()))(()=>{
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const tt=$('#tt');if(!tt)return;
 const ED=window.RECORD_EDITIONS||[],C=B.courses,en=()=>Site.lang==='en';
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const disabled=()=>calm.matches||Site.motionPaused;

 /* ---------- geometry ---------- */
 const CX=390,CY=400,PX=860,PY=140,L=555,D=Math.hypot(CX-PX,CY-PY),PHI=Math.atan2(CY-PY,CX-PX)*180/Math.PI;
 const rOf=g=>330-36*g;
 const angleFor=r=>PHI-Math.acos(Math.max(-1,Math.min(1,(D*D+L*L-r*r)/(2*D*L))))*180/Math.PI;
 const radiusAt=a=>{const t=a*Math.PI/180;return Math.hypot(PX+L*Math.cos(t)-CX,PY+L*Math.sin(t)-CY)};
 const grooveAt=a=>(330-radiusAt(a))/36;
 const REST=92,EDGE=angleFor(345),INNER=angleFor(140),RUN_OUT=4.97;
 const DEG_PER_TRACK=6000; // one band = 30 s at 33⅓ rpm, the length of an official preview

 /* ---------- elements ---------- */
 const disc=$('#disc'),record=$('.tt-record'),platter=$('.tt-platter'),flipEl=$('.tt-flip');
 const armG=$('.tt-armg'),shadow=$('.tt-shadow-arm'),hit=$('.tt-arm-hit'),armFocus=$('#arm'),lever=$('#lever'),svg=$('.tt-armsvg');
 const rows=$$('.tl-row'),sides=$$('.tl-side');
 const motorBtn=$('#motor'),cueBtn=$('#cue'),restBtn=$('#arm-rest'),flipBtn=$('#flip'),statusEl=$('#tt-status');

 /* ---------- state ---------- */
 let phase='rest';          // rest | raising | swinging | lowering | down | hover | drag
 let lift=0,angle=REST,dest=null; // dest: 'rest' | {g}
 let groove=0,side=0,selected=0,pending=-1;
 let motor=false,rpm=0,speed=100/3,rotation=0;
 let flipping=false,flipWait=false,wantFlip=false,afterFlip=null,stopOnRest=false,ended=false;
 let armDrag=null,discDrag=null,raf=0,last=0,visible=true,lastStatus='';

 /* ---------- official music (Spotify embed, no developer credentials) ---------- */
 let playKey=null,token=0,timer=0,autoTimer=0,controller=null,api=null,apiPromise=null,playState='idle';
 const box=$('#snippet'),pstatus=$('#preview-status'),playBtn=$('#preview');
 function getAPI(){
  if(!api&&window.__spotifyAPI)api=window.__spotifyAPI;
  if(api)return Promise.resolve(api);if(apiPromise)return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{const prev=window.onSpotifyIframeApiReady;window.onSpotifyIframeApiReady=v=>{window.__spotifyAPI=v;prev?.(v);api=v;resolve(v)};const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;s.onerror=()=>{apiPromise=null;s.remove();reject(new Error('Spotify unavailable'))};document.head.append(s)});
  return apiPromise;
 }
 function stopMusic(){token++;clearTimeout(timer);clearTimeout(autoTimer);if(controller){try{controller.pause?.();controller.destroy()}catch{}controller=null}box.replaceChildren();box.hidden=true;box.classList.remove('connecting');pstatus.hidden=true;playState='idle';paintPlay()}
 function say(zh,en2){pstatus.innerHTML=T(zh,en2);pstatus.hidden=false}
 function startMusic(){
  stopMusic();window.Sound?.hold?.(true);
  const my=token,c=C[selected];playState='connecting';paintPlay();box.hidden=false;box.classList.add('connecting');say('正在連接 Spotify…','Connecting to Spotify…');
  const fail=()=>{if(my!==token||playState!=='connecting')return;stopMusic();playState='failed';paintPlay();say('暫時無法連接播放器，可循 Spotify 或 YouTube 連結聆聽。','The player is unavailable. Listen through the Spotify or YouTube link.')};
  timer=setTimeout(fail,7000);
  getAPI().then(a=>{if(my!==token)return;const mount=document.createElement('div');box.append(mount);
   a.createController(mount,{uri:'spotify:track:'+c.spotifyId,width:'100%',height:80},ctl=>{
    if(my!==token){ctl.destroy();return}controller=ctl;const f=box.querySelector('iframe');if(f)f.title=`${c.artist}: ${c.song} · Spotify`;
    ctl.addListener('ready',()=>{if(my!==token)return;clearTimeout(timer);box.classList.remove('connecting');playState='ready';paintPlay();say('若尚未出聲，請於播放器內按下播放。','If playback has not started, press Play in the player.');try{ctl.play()}catch{}
     autoTimer=setTimeout(()=>{if(my===token&&playState==='ready')say('瀏覽器可能擋下自動播放，請按播放器內的播放鍵。','Your browser may block autoplay. Press play inside the player.')},4500)});
    const upd=e=>{if(my!==token)return;const d=e?.data||{};if(d.isPaused===false){clearTimeout(autoTimer);playState='playing';pstatus.hidden=true}else if(d.isPaused===true&&playState==='playing'){playState='paused';say('試聽已結束或暫停。','The preview has ended or paused.')}paintPlay()};
    ctl.addListener('playback_update',upd);ctl.addListener('playback_started',upd);
   });
  }).catch(fail);
 }
 function syncMusic(){
  if(discDrag)return;
  const want=phase==='down'&&motor&&(rpm>speed*.55||disabled())?selected:null;
  if(want===playKey)return;playKey=want;if(want===null){stopMusic();Site.nowPlaying?.(null)}else{startMusic();const c=C[want];Site.nowPlaying?.(`${c.n}・${c.short[0]}　♪ ${c.song} — ${c.artist}`,`${c.n} · ${c.short[1]}  ♪ ${c.song} — ${c.artist}`)}
 }
 function paintPlay(){
  const on=playKey!==null&&playKey===selected;
  playBtn.dataset.state=on?'playing':'idle';
  playBtn.querySelector('.lbl').innerHTML=on?T('抬針停止','Raise needle to stop'):T('落針播放','Lower needle & play');
 }

 /* ---------- the course panel and the record label ---------- */
 function paintLabel(n){
  const e=ED[n]||{},c=C[n];tt.style.setProperty('--label-color',e.color||'#a53e2d');
  $('.tt-label').dataset.pattern=e.pattern??0;$('.lt-title').textContent=e.title||'';$('.lt-num').textContent=c.n;
 }
 function course(n,animate=true){
  n=Math.max(0,Math.min(9,n));const changed=n!==selected;selected=n;const c=C[n],e=ED[n]||{};
  rows.forEach((r,i)=>{if(i===n)r.setAttribute('aria-current','true');else{r.removeAttribute('aria-current');r.style.removeProperty('--p')}r.style.setProperty('--row-color',(ED[i]||{}).color||'')});
  paintLabel(n);
  if(changed||!animate){
   $('#np-n').textContent=c.n;$('#np-edition').textContent=e.title||'';$('#np-name').innerHTML=T(c.zh,c.en);
   $('#np-details').innerHTML=`<p class="np-why">${T(...c.why)}</p><p class="np-plate">${T(...c.plate)}</p><p class="np-service">${T(...c.service)}</p>`;
   $('#np-meta').innerHTML=`<p class="np-pairing">${T(...c.pairing)}</p><p class="np-song"><span class="np-artist">${c.artist}</span> <span lang="en">“${c.song}”</span></p><p class="np-links"><a href="${c.spotify}" target="_blank" rel="noopener">Spotify</a><a href="${c.youtube}" target="_blank" rel="noopener">YouTube</a></p>`;
   $('#signature-link').hidden=!c.signature;swapPhoto(B.coursePhoto(c),c,animate&&changed);
   if(animate&&changed&&!disabled())Site.motion?.play($('.np-body'),[{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  paintPlay();
 }
 let photoRun=0;
 function swapPhoto(src,c,animate){
  const fig=$('.np-shot'),old=[...fig.querySelectorAll('img')],top=old.at(-1);
  if(top&&top.getAttribute('src')===src){top.alt=c.plate[en()?1:0];return}
  const run=++photoRun,img=new Image();img.src=src;img.width=1600;img.height=1200;img.alt=c.plate[en()?1:0];img.dataset.altEn=c.plate[1];img.decoding='async';
  const put=()=>{if(run!==photoRun)return;fig.append(img);const done=()=>{if(run===photoRun)old.forEach(o=>o!==img&&o.remove())};
   if(animate&&!disabled()){const a=img.animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.22,1,.36,1)'});a.finished.then(done,done)}else done()};
  (img.decode?img.decode():Promise.resolve()).then(put,put);
 }

 /* ---------- moving the arm ---------- */
 const raised=()=>['raising','swinging','hover','drag'].includes(phase);
 function goTo(d){
  if(flipping){afterFlip=d;return}
  dest=d;ended=false;
  if(d!=='rest'){motor=true;stopOnRest=false;wantFlip=false}
  if(phase==='swinging'||phase==='drag'){}
  else phase=lift>=1?'swinging':'raising';
  if(disabled())settle();
  wake();
 }
 function settle(){ // reduced motion: arrive at once, same end state
  if(phase==='drag')return;
  if(dest){angle=dest==='rest'?REST:angleFor(rOf(dest.g));lift=0;touchdown()}
  else if(phase==='raising'){lift=1;phase='hover'}
  rpm=motor?speed:0;render();
 }
 function touchdown(){
  if(dest==='rest'){phase='rest';dest=null;if(stopOnRest){motor=false;stopOnRest=false}if(wantFlip){wantFlip=false;doFlip()}else pending=-1}
  else if(dest){groove=Math.max(0,Math.min(RUN_OUT-.01,dest.g));dest=null;phase='down';pending=-1;course(side*5+Math.min(4,Math.floor(groove)));
   if(!disabled())Site.motion?.play(armG,[{transform:armTransform(.06)},{transform:armTransform(0)},{transform:armTransform(.02)},{transform:armTransform(0)}],{duration:260,easing:'ease-out',composite:'replace'});
   if(!disabled())Site.motion?.play($('.tt-ripple'),[{transform:'scale(.3)',opacity:.75},{transform:'scale(2.6)',opacity:0}],{duration:700,easing:'cubic-bezier(.22,1,.36,1)'});
   window.Sound?.tick?.(.5)}
  paintRows();
 }
 function lowerHere(){
  if(phase==='drag')return;
  const r=radiusAt(angle);
  if(r<=338&&r>=145){dest={g:Math.max(0,grooveAt(angle))};motor=true;phase='lowering'}
  else if(angle<REST+3){dest='rest';phase='lowering'}
  else{dest='rest';phase=lift>=1?'swinging':'raising'} // above the platter rim: carry it home instead of dropping it there
  if(disabled())settle();wake();
 }
 function raiseHere(){if(phase==='rest'||phase==='down'||phase==='lowering'){dest=null;phase='raising';if(disabled())settle();wake()}}
 function cueToggle(){if(flipping)return;if(raised())lowerHere();else raiseHere()}
 function trackAt(){return phase==='down'?Math.min(4,Math.floor(groove)):Math.max(0,Math.min(4,Math.floor(grooveAt(angle))))}
 function choose(n){
  pending=n;paintRows();
  if(Math.floor(n/5)!==side){afterFlip={g:n%5};course(n);flip();return}
  goTo({g:n%5});course(n);
 }

 /* ---------- turning the record over ---------- */
 function flip(){
  if(flipping)return;
  if(phase!=='rest'){wantFlip=true;stopOnRest=true;const keep=afterFlip;dest='rest';ended=false;phase=lift>=1?'swinging':'raising';afterFlip=keep;if(disabled())settle();wake();return}
  doFlip();
 }
 function doFlip(){
  motor=false;
  if(rpm>.3&&!disabled()){flipWait=true;lastStatus='';status();wake();return} // the platter must stand still before the record is lifted
  flipWait=false;flipping=true;disc.classList.add('flipping');lastStatus='';status();
  const swap=()=>{side=1-side;groove=0;paintRows();course(afterFlip&&afterFlip!=='rest'?side*5+afterFlip.g:side*5,false)};
  const finish=()=>{flipping=false;disc.classList.remove('flipping');rpm=0;const q=afterFlip;afterFlip=null;lastStatus='';if(q&&q!=='rest')goTo(q);else{pending=-1;paintRows();render();wake()}};
  if(disabled()){swap();finish();return}
  const up=flipEl.animate([{transform:'none'},{transform:'translateY(-5%) scale(1.05) rotateX(8deg)',offset:.35},{transform:'translateY(-5%) scale(1.05) rotateY(90deg)'}],{duration:420,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});
  up.finished.then(()=>{swap();const down=flipEl.animate([{transform:'translateY(-5%) scale(1.05) rotateY(-90deg)'},{transform:'translateY(-5%) scale(1.05)',offset:.55},{transform:'translateY(.6%)',offset:.85},{transform:'none'}],{duration:520,easing:'cubic-bezier(.3,.6,.3,1)',fill:'forwards'});
   down.finished.then(()=>{up.cancel();down.cancel();finish()},finish)},()=>{swap();finish()});
 }

 /* ---------- the loop ---------- */
 const smooth=x=>x*x*(3-2*x);
 function armTransform(extra=0){const h=smooth(lift)+extra;return `translate(${PX}px,${PY}px) rotate(${angle}deg) scale(${1+.05*h})`}
 function rotatePlatter(deg){
  rotation+=deg;
  if(phase!=='down'||!deg)return;
  const before=groove;groove=Math.max(0,Math.min(RUN_OUT,groove+deg/DEG_PER_TRACK));angle=angleFor(rOf(groove));
  const n=side*5+Math.min(4,Math.floor(groove));if(n!==selected)course(n);
  if(deg>0&&before<RUN_OUT&&groove>=RUN_OUT){ended=true;stopOnRest=true;goTo('rest')}
 }
 function frame(now){
  raf=0;if(!visible||document.hidden)return;
  const dt=Math.min(40,now-last);last=now;
  // platter: belt drive spins up in about a second and coasts down a little slower; flipping brakes it
  if(!discDrag){const target=motor&&!flipping?speed:0,acc=(target>rpm?speed/900:flipWait?speed/700:speed/1600)*dt;rpm+=Math.sign(target-rpm)*Math.min(Math.abs(target-rpm),acc);if(!disabled())rotatePlatter(rpm*.006*dt)}
  if(flipWait&&rpm<=.3){rpm=0;doFlip()}
  // arm
  if(phase==='raising'){lift=Math.min(1,lift+dt/300);if(lift>=1)phase=dest?'swinging':'hover'}
  else if(phase==='swinging'){
   const target=dest==='rest'?REST:angleFor(rOf(dest.g)),diff=target-angle;
   const step=Math.sign(diff)*Math.min(Math.abs(diff),Math.max(.012*dt,Math.abs(diff)*(1-Math.exp(-dt/170))));
   angle+=step;if(Math.abs(target-angle)<.03){angle=target;phase='lowering'}
  }
  else if(phase==='lowering'){lift=Math.max(0,lift-dt/(dest==='rest'?380:700));if(lift<=0)touchdown()}
  else if(phase==='drag'){lift=Math.min(1,lift+dt/140)}
  render();
  const busy=['raising','swinging','lowering','drag'].includes(phase)||Math.abs(rpm-(motor&&!flipping?speed:0))>.01||rpm>.01||discDrag||flipWait;
  if(busy)raf=requestAnimationFrame(frame);
 }
 function wake(){if(disabled()){render();return}if(!raf&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}}
 // write an attribute only when it changes, so a spinning record does not dirty the turntable's style every frame
 const setd=(el,k,v)=>{if(el.dataset[k]!==v)el.dataset[k]=v};
 function render(){
  const h=smooth(lift);
  // while the stylus rides the groove the arm creeps inward by hundredths of a degree; redraw it in 0.05° steps
  const ang=phase==='down'?Math.round(angle*20)/20:angle,keep=angle;angle=ang;
  const at=armTransform();if(at!==armG.style.transform)armG.style.transform=at;
  const so=(.7-.2*h).toFixed(3);if(shadow.parentNode.style.opacity!==so)shadow.parentNode.style.opacity=so;
  const st=`translate(${PX+4+h*34}px,${PY+6+h*50}px) rotate(${ang}deg) scale(${1+.03*h})`;if(st!==shadow.style.transform)shadow.style.transform=st;
  angle=keep;
  if(!disabled()){record.style.transform=`rotate(${rotation%360}deg)`;platter.style.transform=`rotate(${rotation%360}deg)`}
  setd(tt,'phase',phase);setd(tt,'motor',String(motor));setd(tt,'contact',String(phase==='down'));setd(tt,'lift',lift.toFixed(3));setd(tt,'groove',groove.toFixed(4));setd(tt,'side',side?'B':'A');
  setd(lever,'up',String(raised()));
  if(phase==='down'){const p=String(Math.round((groove-Math.floor(Math.min(4,groove)))*200)/200),r=rows[selected];if(r&&r.style.getPropertyValue('--p')!==p)r.style.setProperty('--p',p)}
  syncMusic();status();
 }
 function paintRows(){
  rows.forEach((r,i)=>r.toggleAttribute('data-pending',i===pending));
  sides.forEach((s,i)=>s.dataset.under=String(i!==side));
 }
 function status(){
  const c=C[selected],tn=c.n,key=[phase,motor,side,selected,flipping,flipWait,pending,ended,Site.lang,disabled()&&'d',armDrag?.track].join('|');
  if(key===lastStatus)return;lastStatus=key;
  motorBtn.setAttribute('aria-pressed',String(motor));motorBtn.querySelector('.lbl').innerHTML=motor?T('停止','Stop'):T('啟動','Start');
  cueBtn.setAttribute('aria-pressed',String(raised()));cueBtn.querySelector('.lbl').innerHTML=raised()||phase==='rest'?T('落針','Lower'):T('抬針','Raise');
  flipBtn.querySelector('.lbl').innerHTML=side?T('翻回第一面','Flip to side 1'):T('翻到第二面','Flip to side 2');
  const target=pending>=0?C[pending].n:tn;
  let s;
  if(flipWait)s=T('等唱盤停穩，再拿起唱片翻面…','Waiting for the platter to stop before turning the record…');
  else if(flipping)s=T('唱片拿起、翻面中…','Lifting and turning the record over…');
  else if(phase==='drag')s=armDrag?.track!=null?T(`放開唱臂，唱針會落在 <b>${C[side*5+armDrag.track].n}</b>`,`Release to lower onto <b>${C[side*5+armDrag.track].n}</b>`):T('於唱片上方放開唱臂以落針；離開唱片則回臂。','Release over the record to lower the needle; release outside it to return the arm.');
  else if(phase==='raising')s=T('抬起唱臂…','Raising the arm…');
  else if(phase==='swinging')s=dest==='rest'?T('唱臂回到支架…','Returning the arm…'):T(`移到 <b>${target}</b> 的溝槽…`,`Moving to the groove of <b>${target}</b>…`);
  else if(phase==='lowering')s=dest==='rest'?T('放回支架…','Setting it on the rest…'):T(`緩慢落針到 <b>${target}</b>…`,`Lowering gently onto <b>${target}</b>…`);
  else if(phase==='hover')s=T('唱臂懸在空中。按「落針」或拉桿放下。','The arm is raised. Press Lower or use the lever to set it down.');
  else if(phase==='down')s=motor?T(`<b>${tn}</b> 已落針，曲終續接下一道。`,`Needle down on <b>${tn}</b>; the next course follows at the end.`):T(`唱針在 <b>${tn}</b>，唱盤停止中。按「啟動」繼續。`,`Stylus on <b>${tn}</b>, platter stopped. Press Start to continue.`);
  else s=ended?T(`${side?'第二面「黎明前」':'第一面「午夜」'}播完，唱臂已自動回位。可翻面或再選一道菜。`,`Side ${side?'2 (Before dawn)':'1 (Midnight)'} has finished and the arm has returned. Flip the record or pick another course.`):T('選擇料理，聆聽搭配歌曲。','Choose a course to hear its paired song.');
  statusEl.innerHTML=s;
  armFocus.setAttribute('aria-valuenow',phase==='down'?String(side*5+Math.floor(groove)+1):'0');
  armFocus.setAttribute('aria-valuetext',phase==='down'?`${tn} · ${en()?c.en:c.zh}`:(en()?'At rest':'在支架上'));
  paintPlay();
 }

 /* ---------- input: buttons, lever, track list, keyboard ---------- */
 motorBtn.addEventListener('click',()=>{if(flipping)return;motor=!motor;if(!motor)stopOnRest=false;wake();render()});
 cueBtn.addEventListener('click',()=>{if(flipping)return;if(phase==='rest')choose(Math.floor(selected/5)===side?selected:side*5);else cueToggle()});
 lever.addEventListener('click',()=>{if(flipping)return;if(phase==='rest'){dest=null;phase='raising';wake()}else cueToggle()});
 restBtn.addEventListener('click',()=>{if(flipping||phase==='rest')return;goTo('rest')});
 flipBtn.addEventListener('click',()=>flip());
 $$('.tt-rpm button').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.rpm===45?45:100/3;$$('.tt-rpm button').forEach(x=>x.setAttribute('aria-checked',String(x===b)));wake()}));
 rows.forEach(r=>r.addEventListener('click',e=>{e.preventDefault();if(flipping&&Math.floor(+r.dataset.i/5)===side)return;choose(+r.dataset.i);history.replaceState(null,'',r.getAttribute('href'))}));
 playBtn.addEventListener('click',()=>{if(playKey!==null&&playKey===selected)raiseHere();else if(playState==='failed'&&phase==='down'){playKey=null;syncMusic()}else choose(selected)});
 armFocus.addEventListener('keydown',e=>{
  const k=e.key;if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(k)){e.preventDefault();const cur=phase==='rest'?-1:trackAt(),n=Math.max(0,Math.min(4,cur+(k==='ArrowRight'||k==='ArrowDown'?1:-1)));choose(side*5+n)}
  else if(k==='Enter'||k===' '){e.preventDefault();cueBtn.click()}else if(k==='Home'||k==='Escape'){e.preventDefault();restBtn.click()}
 });

 /* ---------- input: dragging the arm ---------- */
 const toDeck=e=>{const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*1000,y:(e.clientY-r.top)/r.height*800}};
 const pointerAngle=e=>{const p=toDeck(e);return Math.atan2(p.y-PY,p.x-PX)*180/Math.PI};
 hit.addEventListener('pointerdown',e=>{
  if(e.button||flipping)return;e.preventDefault();
  armDrag={offset:angle-pointerAngle(e),track:null};phase='drag';dest=null;tt.classList.add('arm-grab');hit.setPointerCapture(e.pointerId);wake();
 });
 hit.addEventListener('pointermove',e=>{
  if(!armDrag)return;
  angle=Math.max(REST,Math.min(INNER,pointerAngle(e)+armDrag.offset));
  const r=radiusAt(angle);armDrag.track=r<=338&&r>=145?Math.max(0,Math.min(4,Math.floor(grooveAt(angle)))):null;
  pending=armDrag.track==null?-1:side*5+armDrag.track;paintRows();render();
 });
 const release=e=>{
  if(!armDrag)return;const d=armDrag;armDrag=null;tt.classList.remove('arm-grab');
  phase=lift>=1?'hover':'raising';
  if(e.type==='pointerup'&&d.track!=null){course(side*5+d.track);lowerHere()}
  else{pending=-1;paintRows();dest='rest';phase=lift>=1?'swinging':'raising';wake()}
 };
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>hit.addEventListener(t,release));

 /* ---------- input: turning the record by hand (scratch) ---------- */
 const recAngle=(e,c)=>Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI;
 disc.addEventListener('pointerdown',e=>{if(e.button||flipping)return;const b=disc.getBoundingClientRect(),c={x:b.left+b.width/2,y:b.top+b.height/2};discDrag={c,a:recAngle(e,c),t:performance.now()};disc.setPointerCapture(e.pointerId);disc.classList.add('grab');wake()});
 disc.addEventListener('pointermove',e=>{if(!discDrag)return;const a=recAngle(e,discDrag.c),now=performance.now();let d=a-discDrag.a;if(d>180)d-=360;if(d<-180)d+=360;rotatePlatter(d);rpm=Math.max(-120,Math.min(120,d/Math.max(8,now-discDrag.t)/.006));discDrag.a=a;discDrag.t=now;if(phase==='down'&&window.Sound?.on&&Sound.scratch)Sound.scratch(rpm/speed);render()});
 const discRelease=()=>{if(!discDrag)return;discDrag=null;disc.classList.remove('grab');wake();render()};
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>disc.addEventListener(t,discRelease));

 /* ---------- housekeeping ---------- */
 new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)wake();else{cancelAnimationFrame(raf);raf=0}}).observe(tt);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
 Site.onLang(()=>{lastStatus='';status();paintPlay();const im=$('.np-shot img:last-child');if(im)im.alt=C[selected].plate[en()?1:0]});
 Site.onMotion(()=>{cancelAnimationFrame(raf);raf=0;if(disabled())settle();wake()});
 calm.addEventListener('change',()=>{if(disabled())settle();wake()});
 window.Sound?.onchange?.(on=>{if(on&&playKey!==null){playKey=null;stopMusic()}});

 // a course link from another page (menu.html#course-b2) selects it and turns the record to its side; the visitor lowers the needle
 const fromHash=()=>{const n=C.findIndex(c=>location.hash==='#course-'+c.n.toLowerCase());if(n<0)return false;if(Math.floor(n/5)!==side){side=Math.floor(n/5)}course(n,false);pending=-1;paintRows();lastStatus='';status();
  statusEl.innerHTML=T(`已選 <b>${C[n].n}</b>。按「落針」或點右側的播放鍵開始。`,`<b>${C[n].n}</b> selected. Press Lower or the play button to start.`);return true};
 addEventListener('hashchange',()=>{if(!rows.some(r=>r.getAttribute('href')===location.hash&&r.matches(':focus')))fromHash()});
 course(0,false);const linked=fromHash();paintRows();render();
 // the menu plays its own music: hold the room music, then lower the needle on A1 (or the linked course) by itself.
 // Browsers may refuse sound before a gesture; the first click or key press anywhere then starts the song.
 window.Sound?.hold?.(true);
 window.__page?.onLeave(()=>{try{stopMusic()}catch{}playKey=null;try{delete window.Turntable}catch{};window.Sound?.hold?.(false);window.Site?.nowPlaying?.(null)});
 let autoOff=false;try{autoOff=localStorage.getItem('bs.noAutoplay')==='1'}catch{}
 if(!autoOff)setTimeout(()=>{if(phase==='rest'&&playKey===null)choose(linked?selected:0)},700);
 const kick=e=>{if(e.target.closest?.('.deck'))return;['pointerdown','keydown'].forEach(k=>removeEventListener(k,kick,true));if(controller&&playState!=='playing'){try{controller.play()}catch{}}};
 ['pointerdown','keydown'].forEach(k=>addEventListener(k,kick,true));
 window.Turntable={choose,flip,goTo,cue:cueToggle,get phase(){return phase},get lift(){return lift},get angle(){return angle},get groove(){return groove},get selected(){return selected},get side(){return side},get motor(){return motor},get rpm(){return rpm},get playKey(){return playKey},angleFor,rOf,grooveAt,REST};
 });
})();
