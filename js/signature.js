/* Signature page: official preview, season dial (photo + exploded filling stack) and the counter-side filling reveal. Motion only responds to an action. */
(function(){
  const $=s=>document.querySelector(s), BS=window.BSIDE, calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $$=s=>[...document.querySelectorAll(s)];
  const tx=(z,e)=>Site.lang==='en'?e:String(z).replace(/。(?=.)/g,'　').replace(/。$/,''), T=(z,e)=>`<span class="t" lang="zh-Hant">${String(z).replace(/。(?=[^」』）)\s<])/g,'<br>').replace(/。(?=[」』）)]|\s*$)/g,'')}</span><span class="t" lang="en">${e}</span>`;
  const snd=()=>window.Sound, course=BS.courses.find(c=>c.signature);

  /* ---------- Official preview: Spotify iframe API, 6-second fallback ---------- */
  let previewRun=0, previewTimer=0, previewController=null, spotifyApi=null;
  const previewStatus=document.createElement('p');previewStatus.className='note';previewStatus.setAttribute('role','status');$('#officialPlay').after(previewStatus);
  const closePreview=()=>{previewRun++;clearTimeout(previewTimer);previewController?.destroy?.();previewController=null;$('#officialPlayer').replaceChildren();$('#officialPlayer').hidden=true;$('#officialPlay').setAttribute('aria-expanded','false');$('#officialPlay').innerHTML=T('Spotify 官方試聽','Preview on Spotify')};
  const loadPreview=()=>{
    closePreview();const run=previewRun,host=$('#officialPlayer');host.hidden=false;$('#officialPlay').setAttribute('aria-expanded','true');$('#officialPlay').innerHTML=T('關閉官方試聽','Close official preview');snd()?.needle?.(false);
    previewStatus.innerHTML=T('正在連接官方播放器','Connecting to the official player');
    const fail=()=>{if(run!==previewRun)return;closePreview();previewStatus.innerHTML=T('播放器尚未就緒，可前往 Spotify 或官方 YouTube。','The player is not ready. Open Spotify or the official YouTube link.');$('#officialPlay').innerHTML=T('重試官方試聽','Retry official preview')};
    previewTimer=setTimeout(fail,6000);
    const create=api=>{if(run!==previewRun)return;const mount=document.createElement('div');host.replaceChildren(mount);api.createController(mount,{uri:'spotify:track:'+course.spotifyId,width:'100%',height:152},controller=>{
      if(run!==previewRun){controller.destroy?.();return}previewController=controller;const f=host.querySelector('iframe');if(f){f.title=course.artist+' · '+course.song+' · Spotify';f.loading='lazy'}
      controller.addListener('ready',()=>{if(run!==previewRun)return;clearTimeout(previewTimer);previewStatus.innerHTML=T('Spotify 已就緒，請於播放器內按下播放。','Spotify is ready. Press Play in the player.')});
    })};
    spotifyApi=spotifyApi||window.__spotifyAPI;
    if(spotifyApi){create(spotifyApi);return}
    window.onSpotifyIframeApiReady=api=>{window.__spotifyAPI=api;spotifyApi=api;create(api)};
    document.querySelector('script[data-signature-spotify]')?.remove();const script=document.createElement('script');script.dataset.signatureSpotify='';script.src='https://open.spotify.com/embed/iframe-api/v1';script.async=true;script.onerror=fail;document.body.append(script);
  };
  $('#officialPlay').onclick=()=>{if($('#officialPlay').getAttribute('aria-expanded')==='true'){closePreview();previewStatus.textContent=''}else loadPreview()};
  $$('.official-links a').forEach(a=>a.addEventListener('click',()=>snd()?.needle?.(false)));

  /* ---------- Season dial ---------- */
  const seasons=BS.signature.seasons;
  const requestedSeason=new URLSearchParams(location.search).get('season');
  const initialSeason=seasons.find(s=>s.id===requestedSeason)||BS.seasonFor();
  let index=seasons.findIndex(s=>s.id===initialSeason.id);
  const dial=$('#seasonDial'), knob=dial.querySelector('.dial-knob'), filling=$('#fillingWindow'), figure=$('#crossSection');
  const marks=$$('.dial-mark');
  let dialAngle=index*90;
  function play(el,frames,options){
    if(!el||calm()||Site.motionPaused||document.hidden||el.closest('.motion-off'))return;
    return Site.motion?.play(el,frames,options);
  }
  const sceneObserver=new IntersectionObserver(entries=>entries.forEach(e=>{e.target.classList.toggle('motion-off',!e.isIntersecting);if(!e.isIntersecting)Site.motion?.stop(e.target)}));
  ['#seasons','#cutStage'].forEach(s=>sceneObserver.observe($(s)));
  Site.onMotion(paused=>{if(paused){Site.motion?.stop($('#seasons'));Site.motion?.stop($('#cutStage'))}});
  let photoRun=0;
  function paintSeason(animate=true){
    const season=seasons[index], detail=BS.signature.seasonDetails[season.id];
    dial.setAttribute('aria-valuenow',index+1);dial.setAttribute('aria-valuetext',tx(season.zh,season.en));
    marks.forEach((m,i)=>m.classList.toggle('on',i===index));
    $('#seasonTime').textContent=season.months+tx(' 月','');$('#seasonName').textContent=tx(season.zh,season.en);
    $('#seasonDescription').textContent=tx(...season.desc);$('#seasonPlate').textContent=tx(...detail.plate);
    const drink=BS.drinks.find(d=>d.id===detail.drink);
    const link=$('#seasonDrink');
    link.href='menu.html#drink-'+drink.id;
    link.textContent=tx(drink.zh,drink.en);
    figure.setAttribute('aria-label',tx(season.zh+'季內餡：'+detail.plate[0],season.en+' filling: '+detail.plate[1]));
    knob.style.transform=`rotate(${dialAngle}deg)`;
    document.querySelector('.season-object').dataset.season=season.id;
    const nm=i=>seasons[(i+seasons.length)%seasons.length].en.toUpperCase();$('#ssPrev').textContent=nm(index-1);$('#ssNext').textContent=nm(index+1);$('#ssNum').textContent=String(index+1).padStart(2,'0');
    window.CutView?.season(season.id);
    /* The seasonal photo (detected at build time); without one, the cut photo stands in. */
    const hasPhoto=(window.SIGNATURE_SEASON_PHOTOS||[]).includes(season.id);
    const src=BS.assetUrl(hasPhoto?`assets/photo/bside/sig-${season.id}.webp`:'assets/photo/bside/sig-open.webp');
    const old=[...figure.querySelectorAll('.season-photo')], top=old.at(-1);
    if(!top||top.getAttribute('src')!==src){
      const run=++photoRun, photo=new Image();photo.className='season-photo';photo.alt='';photo.decoding='async';photo.width=2000;photo.height=1500;photo.src=src;
      const swap=()=>{if(run!==photoRun)return;figure.append(photo);const a=animate&&play(photo,[{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'});
        const drop=()=>{if(run===photoRun)old.forEach(o=>o.remove())};a?a.finished.then(drop,drop):drop()};
      (photo.decode?photo.decode():Promise.resolve()).then(swap,swap);
    }
    /* The exploded filling: bread, the season's layers, bread. */
    Site.motion?.stop(filling);filling.replaceChildren();
    const bread=detail.bread||'milk', stack=[bread+'-bottom',...season.layers,bread+'-top'];
    stack.forEach((id,i)=>{
      const img=new Image();img.className='layer-photo';img.src=BS.assetUrl(`assets/photo/layer/${id}.webp`);img.alt='';img.decoding='async';img.draggable=false;
      const L=window.LAYERS?.[id];if(L){img.width=L.w;img.height=L.h}
      filling.append(img);
      if(animate)play(img,[{transform:'translateY(-48px)',opacity:0},{transform:'translateY(3px)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:460,delay:(stack.length-1-i)*45,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
    });
    if(animate)play($('#seasonTicket'),[{transform:'translateY(10px)',opacity:.4},{transform:'none',opacity:1}],{duration:260,easing:'ease-out'});
  }
  function selectSeason(next){
    next=(next+seasons.length)%seasons.length;if(next===index)return;
    const delta=next-index;dialAngle+=(delta===seasons.length-1?-1:delta===1-seasons.length?1:delta)*90;index=next;
    paintSeason();window.Sound?.tick?.(.5);
  }
  $('#prevSeason').onclick=()=>selectSeason(index-1);$('#nextSeason').onclick=()=>selectSeason(index+1);
  dial.onkeydown=e=>{let n=index;if(e.key==='ArrowRight'||e.key==='ArrowUp')n++;else if(e.key==='ArrowLeft'||e.key==='ArrowDown')n--;else if(e.key==='Home')n=0;else if(e.key==='End')n=seasons.length-1;else return;e.preventDefault();selectSeason(n)};
  let dialDrag=null,dialMoved=false;
  const angleOf=(e,c)=>(Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI+90+360)%360;
  /* A tap on a season name selects it; a tap on the knob (or Enter/Space) steps to the next season. */
  dial.onclick=e=>{
    if(dialMoved)return;
    if(e.detail===0){selectSeason(index+1);return}
    const r=dial.getBoundingClientRect(),c={x:r.left+r.width/2,y:r.top+r.height/2};
    if(Math.hypot(e.clientX-c.x,e.clientY-c.y)>r.width*.29)selectSeason(Math.round(angleOf(e,c)/90)%seasons.length);else selectSeason(index+1);
  };
  dial.addEventListener('pointerdown',e=>{const r=dial.getBoundingClientRect();dialMoved=false;dialDrag={x:r.left+r.width/2,y:r.top+r.height/2,startX:e.clientX,startY:e.clientY};dial.setPointerCapture(e.pointerId)});
  dial.addEventListener('pointermove',e=>{if(!dialDrag)return;if(Math.hypot(e.clientX-dialDrag.startX,e.clientY-dialDrag.startY)>5)dialMoved=true;if(dialMoved)selectSeason(Math.round(angleOf(e,dialDrag)/90)%seasons.length)});
  ['pointerup','pointercancel'].forEach(type=>dial.addEventListener(type,()=>dialDrag=null));
  Site.onLang(()=>paintSeason(false));paintSeason(false);

  /* ---------- Cut at the counter, any season ----------
     Each season has a scene (window.CUT_SCENES): the whole sandwich photo, the cut-open photo, the knife line
     across the top face, an outline of the sandwich and labelled layers. The whole sandwich is two copies of one
     photo clipped along the cut, so only the sandwich parts; past 85% of the stroke the halves separate and the
     plated halves come up, steam rises and the layers are labelled. The season dial and the tabs pick the scene. */
  const stage=$('#cutStage'), cutButton=$('#cutControl'), knife=$('#knife');
  const SC=window.CUT_SCENES||{};
  const A=stage.querySelector('.cut-a'), Bh=stage.querySelector('.cut-b'), base=stage.querySelector('.cut-base'), openImg=stage.querySelector('.cut-open-photo'), crumbs=stage.querySelector('.cut-crumbs'), notesBox=stage.querySelector('.cut-notes');
  const done=stage.querySelector('.trace-done'), guide=stage.querySelector('.trace-guide');
  const K=.75;let x1,y1,x2,y2,D,len,dir,nrm,angle,hull,sceneId=null;
  const side=(x,y)=>D.x*((y-y1)*K)-D.y*(x-x1);
  function halfPlane(sign){
    const out=[];
    for(let i=0;i<hull.length;i++){const P=hull[i],Q=hull[(i+1)%hull.length],sp=sign*side(...P),sq=sign*side(...Q);
      if(sp>=0)out.push(P);if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t])}}
    return 'polygon('+out.map(([x,y])=>x.toFixed(2)+'% '+y.toFixed(2)+'%').join(',')+')';
  }
  function setScene(id){
    const sc=SC[id]||SC.winter;if(!sc)return;sceneId=SC[id]?id:'winter';
    [x1,y1,x2,y2]=sc.cut;D={x:x2-x1,y:(y2-y1)*K};len=Math.hypot(D.x,D.y);dir={x:D.x/len,y:D.y/len};nrm={x:-dir.y,y:dir.x};angle=Math.atan2(D.y,D.x)*180/Math.PI;hull=sc.hull;
    [done,guide].forEach(l=>{l.setAttribute('x1',x1);l.setAttribute('y1',y1);l.setAttribute('x2',x2);l.setAttribute('y2',y2)});
    const closed=BS.assetUrl(sc.closed);stage.querySelectorAll('.cut-base img,.cut-half img').forEach(i=>{if(i.getAttribute('src')!==closed)i.src=closed});
    const open=BS.assetUrl(sc.open);if(openImg.getAttribute('src')!==open)openImg.src=open;
    A.style.clipPath=halfPlane(1);Bh.style.clipPath=halfPlane(-1);stage.querySelector('.cut-shade').style.clipPath='polygon('+hull.map(([x,y])=>x+'% '+y+'%').join(',')+')';
    const xs=sc.notes.map(n=>n.x),maxX=Math.max(...xs)+5,minX=Math.min(...xs)-5,W=stage.clientWidth||900;
    notesBox.innerHTML=sc.notes.map((n,i)=>{const l=Math.max(36,Math.round((n.side==='r'?maxX-n.x:n.x-minX)/100*W+24));return `<span class="cn cn-${n.side}" style="--x:${n.x}%;--y:${n.y}%;--i:${i};--len:${l}px"><i></i><b>${T(n.zh,n.en)}</b></span>`}).join('');
    requestAnimationFrame(fitNotes);
    stage.dataset.season=sceneId;$$('.cut-seasons button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.season===sceneId));b.disabled=!SC[b.dataset.season]});
  }
  // keep every label inside the photo: shorten its leader line, and flip it to the other side if it still overflows
  function fitNotes(){
    const box=stage.getBoundingClientRect();if(!box.width)return;const pad=10;
    notesBox.querySelectorAll('.cn').forEach(n=>{
      n.style.transition='none';const prev=n.style.transform;n.style.transform='none';
      for(let k=0;k<2;k++){const r=n.getBoundingClientRect();let over=n.classList.contains('cn-r')?r.right-(box.right-pad):(box.left+pad)-r.left;if(over<=0)break;
        const len=parseFloat(n.style.getPropertyValue('--len'))||56,next=len-over;
        if(next>=24){n.style.setProperty('--len',next+'px');break}
        n.classList.toggle('cn-r');n.classList.toggle('cn-l');n.style.setProperty('--len','40px')}
      n.style.transform=prev;n.style.transition='';
    });
    // labels on the same side never touch: keep at least `gap` px between pills, spreading the nudge both ways
    const gap=box.width<600?5:8,all=[...notesBox.querySelectorAll('.cn')];
    all.forEach(n=>n.style.marginTop='0px');
    ['cn-l','cn-r'].forEach(cls=>{
      const row=all.filter(n=>n.classList.contains(cls)).map(n=>{n.style.transition='none';const prev=n.style.transform;n.style.transform='none';const r=n.querySelector('b').getBoundingClientRect();n.style.transform=prev;return {n,c:(r.top+r.bottom)/2,h:r.height}}).sort((p,q)=>p.c-q.c);
      if(row.length<2)return;
      const want=row.map(o=>o.c);
      for(let i=1;i<row.length;i++){const min=want[i-1]+(row[i-1].h+row[i].h)/2+gap;if(want[i]<min)want[i]=min}
      const drift=want.reduce((s,v,i)=>s+v-row[i].c,0)/row.length/2; // pull the stack back up by half its total drift
      const fin=[];row.forEach((o,i)=>{fin[i]=i?Math.max(want[i]-drift,fin[i-1]+(row[i-1].h+o.h)/2+gap):want[i]-drift;o.n.style.marginTop=(fin[i]-o.c).toFixed(1)+'px';requestAnimationFrame(()=>o.n.style.transition='')});
    });
  }
  let state='closed',progress=0,run=0;const still=()=>calm()||Site.motionPaused;
  const wait=ms=>still()?Promise.resolve():new Promise(r=>setTimeout(r,ms));
  function place(p,spread=0){
    progress=p;const x=x1+(x2-x1)*p,y=y1+(y2-y1)*p;
    knife.style.left=x+'%';knife.style.top=y+'%';stage.style.setProperty('--kx',x+'%');stage.style.setProperty('--ky',y+'%');knife.style.transform=`translate(-40%,-85%) rotate(${angle}deg)`;
    done.style.strokeDashoffset=String(1-p);
    const s=spread||p*.6;
    A.style.translate=`${nrm.x*s}px ${nrm.y*s}px`;Bh.style.translate=`${-nrm.x*s}px ${-nrm.y*s}px`;
  }
  function crumb(n=3,burst=false){
    if(still())return;const x=x1+(x2-x1)*progress,y=y1+(y2-y1)*progress;
    for(let i=0;i<n;i++){const c=document.createElement('i');const sz=2+Math.random()*(burst?4:3);c.style.cssText=`left:${x+(burst?(Math.random()-.5)*(x2-x1):0)}%;top:${y+(burst?(Math.random()-.5)*(y2-y1):0)}%;width:${sz}px;height:${sz*.8}px;background:${['#e9c27a','#c98b3e','#f3dfae','#8b5a26'][i%4]}`;crumbs.append(c);
      const s=(Math.random()<.5?1:-1)*(8+Math.random()*(burst?40:18)),dx=nrm.x*s+(Math.random()-.5)*10,fall=18+Math.random()*30;
      c.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx}px,${nrm.y*s-10}px) rotate(${Math.random()*200}deg)`,opacity:1,offset:.35},{transform:`translate(${dx*1.3}px,${nrm.y*s+fall}px) rotate(${Math.random()*400}deg)`,opacity:0}],{duration:700+Math.random()*500,easing:'cubic-bezier(.2,.6,.4,1)'}).onfinish=()=>c.remove()}
  }
  function status(){
    const sn=seasons.find(x=>x.id===sceneId)||seasons[0];
    $('#cutStatus').innerHTML=state==='closed'?T(`${sn.zh}季內餡・沿虛線拖曳刀身，或選擇「切開三明治」。`,`${sn.en} filling · Drag the knife along the dotted line, or select ‘Cut the sandwich’.`):state==='cutting'?T('刀鋒穿過薄脆外殼…','The blade passes through the crisp shell…'):T(`${sn.zh}季切面：外殼、鹹布丁與當季內餡，層層立於盤上。`,`The ${sn.en.toLowerCase()} cut: shell, savoury custard and the season’s filling, standing in layers.`);
    stage.dataset.state=state;cutButton.disabled=state!=='closed';$('#resetCut').hidden=state!=='open';
  }
  async function finish(){
    const my=++run;state='cutting';status();
    knife.animate([{opacity:1},{opacity:0,transform:knife.style.transform+' translateX(40%)'}],{duration:still()?0:320,fill:'forwards'});
    crumb(16,true);window.Sound?.tick?.(.6);
    const open=9;A.style.transition=Bh.style.transition=still()?'none':'translate .42s cubic-bezier(.2,.9,.3,1.2), rotate .42s ease, opacity .5s ease .35s';
    A.style.translate=`${nrm.x*open}px ${nrm.y*open}px`;A.style.rotate='.8deg';Bh.style.translate=`${-nrm.x*open}px ${-nrm.y*open}px`;Bh.style.rotate='-.6deg';
    await wait(520);if(my!==run)return;
    stage.classList.add('revealed');A.style.opacity=Bh.style.opacity=base.style.opacity='0';
    if(!still())openImg.animate([{opacity:0,transform:'translateY(3%) scale(1.04)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.22,1,.36,1)'});
    await wait(300);if(my!==run)return;state='open';status();
    stage.classList.add('steaming');await wait(500);if(my!==run)return;fitNotes();stage.classList.add('annotated');
  }
  function reset(){
    run++;state='closed';stage.classList.remove('revealed','steaming','annotated');knife.getAnimations().forEach(a=>a.cancel());
    A.style.transition=Bh.style.transition=still()?'none':'translate .35s ease, rotate .35s ease, opacity .3s ease';
    A.style.opacity=Bh.style.opacity=base.style.opacity='1';A.style.rotate=Bh.style.rotate='0deg';place(0);status();
  }
  async function cut(){
    if(state!=='closed')return;const my=++run;state='cutting';status();A.style.transition=Bh.style.transition='none';
    if(still()){place(1);finish();return}
    const t0=performance.now(),dur=720;let lastCrumb=0;
    await new Promise(res=>{const step=now=>{if(my!==run)return res();const t=Math.min(1,(now-t0)/dur),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;place(e);if(e-lastCrumb>.08){crumb(3);lastCrumb=e}t<1?requestAnimationFrame(step):res()};requestAnimationFrame(step)});
    if(my===run)finish();
  }
  let drag=null,lastCrumb=0;
  const project=e=>{const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100*K;return Math.max(0,Math.min(1,((x-x1)*dir.x+(y-y1*K)*dir.y)/len))};
  knife.addEventListener('pointerdown',e=>{if(state!=='closed'||e.button>0)return;e.preventDefault();A.style.transition=Bh.style.transition='none';knife.style.transition='none';drag={};lastCrumb=progress;stage.classList.add('dragging');knife.setPointerCapture(e.pointerId)});
  knife.addEventListener('pointermove',e=>{if(!drag)return;const p=project(e);place(p);if(p-lastCrumb>.07){crumb(3);lastCrumb=p}});
  const release=e=>{if(!drag)return;drag=null;stage.classList.remove('dragging');
    if(progress>.85&&e.type==='pointerup'){place(1);finish()}
    else{knife.style.transition=A.style.transition=Bh.style.transition='left .35s cubic-bezier(.3,1.4,.5,1), top .35s cubic-bezier(.3,1.4,.5,1), translate .35s ease';place(0);setTimeout(()=>{knife.style.transition=''},380)}};
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>knife.addEventListener(t,release));
  cutButton.onclick=cut;$('#resetCut').onclick=()=>{reset();setTimeout(cut,still()?0:450)};
  // switching season re-sets the board with that season's sandwich, whole again
  function useSeason(id){if(!SC[id]||id===sceneId)return;run++;stage.classList.remove('revealed','steaming','annotated');knife.getAnimations().forEach(a=>a.cancel());
    if(!still())stage.animate([{opacity:.35},{opacity:1}],{duration:380,easing:'ease-out'});
    setScene(id);A.style.transition=Bh.style.transition='none';A.style.opacity=Bh.style.opacity=base.style.opacity='1';A.style.rotate=Bh.style.rotate='0deg';state='closed';place(0);status()}
  $$('.cut-seasons button').forEach(b=>b.addEventListener('click',()=>{const i=seasons.findIndex(x=>x.id===b.dataset.season);if(i>=0)selectSeason(i);useSeason(b.dataset.season)}));
  window.CutView={season:useSeason};
  const resetCut=reset;setScene(SC[seasons[index].id]?seasons[index].id:'winter');place(0);status();
  addEventListener('resize',()=>{if(sceneId){setScene(sceneId);fitNotes()}});
  Site.onLang(status);
  Sound.onchange(on=>{if(on&&$('#officialPlay').getAttribute('aria-expanded')==='true'){closePreview();previewStatus.textContent=''}});
  window.SignatureView={selectSeason,cut,resetCut,get index(){return index},get state(){return state}};
})();
