import orb,{LIGHT,DARK} from './orb.js?v=36';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t), glide=t=>t*t*t*(t*(t*6-15)+10), span=(p,a,b)=>clamp((p-a)/(b-a));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches, body=document.body, img=n=>`assets/${n}.webp`, wait=ms=>new Promise(r=>setTimeout(r,still?0:ms));
let W, H, view='';

/* ── content ───────────────────────────────────────────── */
const SPORTS=['Dallas Cowboys','Dallas Stars','Dallas Pulse','Texas Rangers','FC Dallas','Orlando City SC','MLC','SF Unicorns','LA Knight Riders','Washington Freedom','PGL','ESL Pro League'];
const HOTELS=['W Dallas','Renaissance Dallas North','Hall Park Hotel Dallas','Hilton Dallas Lincoln Center','Westin Irving Convention Center at Las Colinas','Sandman Signature','Hall Arts Hotel','APEC Marriott','Thompson Dallas','Hyatt Regency Frisco-Dallas'];
const STEPS=[['Join','Name and work email, under a minute.','phone'],['Get access','Your Inner Circle photo gallery.','camera'],['Be first','Updates, early access and invitations.','seat'],['Take part','Chances to win experiences.','toast'],['Elevate it','Find your photos after every event.','relive']];
$('#sports').innerHTML=SPORTS.map(n=>`<li>${n}</li>`).join(''); $('#hotels').innerHTML=HOTELS.map(n=>`<li>${n}</li>`).join('');
$('.heart').innerHTML=[...SPORTS,...HOTELS].map((n,i)=>`<img src="${img('net/'+String(i+1).padStart(2,'0'))}" alt="" loading="lazy">`).join('');
$('#steps').innerHTML=STEPS.map(([t,d,p])=>`<li><div class="slot"><img src="${img('light/'+p)}" alt=""></div><h3>${t}</h3><p>${d}</p></li>`).join('');

/* ── the server ────────────────────────────────────────── */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`), CFG=(()=>{ try{ return JSON.parse($('meta[name=ic-config]').content); }catch{ return {}; } })();
const call=async(path,body)=>{ try{ const r=await fetch('api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}); return [r.status,await r.json().catch(()=>({}))]; }catch{ return [0,{}]; } };
const month=d=>new Date(d+(d.length===10?'T12:00:00':'')).toLocaleDateString('en-US',{month:'long',year:'numeric'}), day=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
// where the visitor came from (?src= and utm_*), kept for this visit until the form is sent
const SRC=(()=>{ const q=new URLSearchParams(location.search), got={}; ['src','utm_source','utm_medium','utm_campaign'].forEach(k=>{ const v=q.get(k); if(v) got[k]=v.slice(0,100); });
  try{ const old=JSON.parse(sessionStorage.icSrc||'null'); if(old&&!Object.keys(got).length) return old; const s={...got,referrer:document.referrer.slice(0,500)}; sessionStorage.icSrc=JSON.stringify(s); return s; }catch{ return {...got,referrer:document.referrer.slice(0,500)}; } })();
const track=(name,p={})=>{ try{ window.gtag?.('event',name,{src:SRC.src||SRC.utm_source||'',...p}); }catch{} };
// the invisible bot check, only when the server has its key
const human=box=>!CFG.ts?Promise.resolve(''):new Promise(done=>{ const go=()=>{ try{ const id=turnstile.render(box,{sitekey:CFG.ts,execution:'execute',appearance:'interaction-only',callback:t=>{ done(t); setTimeout(()=>turnstile.remove(id)); },'error-callback':()=>{ done(''); setTimeout(()=>turnstile.remove(id)); }}); turnstile.execute(id); }catch{ done(''); } };
  if(window.turnstile) return go(); const s=document.createElement('script'); s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload=go; s.onerror=()=>done(''); document.head.append(s); });
let me={}, EVENTS=null; const ONE={}, signed=()=>!!(me.first||me.staff);
const who=()=>body.classList.toggle('member',!!me.first); // members don't see the Join buttons
const loading=Promise.all([call('me').then(([s,j])=>{ if(s===200) me=j; who(); }),
  call('benefits').then(([s,j])=>{ if(s!==200||!Array.isArray(j)) return; const win=j.filter(b=>b.group==='win'), all=j.filter(b=>b.group==='every');
    if(win.length) $('#prizes').innerHTML=win.map(b=>`<li><div><img src="${esc(b.image)}" alt="" loading="lazy"></div><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></li>`).join('');
    $$('.every li').forEach((li,i)=>{ const b=all[i]; li.hidden=!b; if(!b) return; $('h3',li).textContent=b.title; $('p',li).textContent=b.text; if(b.image) $('img',li).src=b.image; }); })]);
async function events(){ const [s,j]=await call('events'); if(s===401){ me={}; who(); return false; } EVENTS=Array.isArray(j)?j:[];
  $('#events').innerHTML=EVENTS.length?EVENTS.map(e=>`<li><a href="photos/${esc(e.slug)}"><img src="${esc(e.cover)}" alt=""><b>${esc(e.name)}</b><span>${esc(month(e.date))}</span></a></li>`).join(''):'<li class="none"><p class="big">Photos from your next event will be here.</p></li>'; return true; }

/* ── seen once ─────────────────────────────────────────── */
const watch=(els,on,opt)=>{ const o=new IntersectionObserver(es=>es.forEach(e=>on(e,o)),opt); els.forEach(e=>o.observe(e)); };
$$('.how h2,.network h2,.side li,.heart,.join form,.faq h2,.faq details,.yours h2,.yours li,#events li,.end>*').forEach(e=>{ const n=[...e.parentNode.children].indexOf(e); e.classList.add('rise'); e.style.setProperty('--i',e.matches('.side li')?n*.5:e.matches('#events li')?n%3:Math.min(6,n)); });
watch($$('.rise'),(e,o)=>{ if(e.isIntersecting){ e.target.classList.add('seen'); o.unobserve(e.target); } },{rootMargin:'0px 0px -8% 0px'});

const run=(el,fn,at=0)=>{ let id=0, last=0; const f=n=>{ fn(Math.min(.06,(n-last)/1000),n); last=n; id=requestAnimationFrame(f); }; watch([el],e=>{ cancelAnimationFrame(id); if(e.isIntersecting){ last=performance.now(); id=requestAnimationFrame(f); } },{threshold:at}); };

/* ── light or dark ─────────────────────────────────────── */
const root=document.documentElement, dark=()=>root.dataset.theme==='dark', lamp=$('.theme');
const tell=()=>{ lamp.setAttribute('aria-pressed',dark()); $('meta[name=theme-color]').content=dark()?'#121416':'#ffffff'; }; tell();
lamp.addEventListener('click',async()=>{ const flip=()=>{ root.dataset.theme=dark()?'light':'dark'; try{ localStorage.theme=root.dataset.theme; }catch{} tell(); }, r=lamp.getBoundingClientRect();
  root.style.setProperty('--tx',r.left+r.width/2+'px'); root.style.setProperty('--ty',r.top+r.height/2+'px'); if(still||!document.startViewTransition) return flip();
  root.classList.add('theming'); document.startViewTransition(flip).finished.finally(()=>root.classList.remove('theming')); });

/* ── the road in How it works ── */
function lane(P,R,o){ // one lane, o pixels to the side of the polyline P, its corners rounded
  const u=P.slice(1).map(([x,y],i)=>{ const a=x-P[i][0], b=y-P[i][1], l=Math.hypot(a,b); return [a/l,b/l]; }), n=u.map(([x,y])=>[-y,x]), end=(p,m)=>`${p[0]+m[0]*o} ${p[1]+m[1]*o}`; let d='M'+end(P[0],n[0]);
  for(let i=1;i<P.length-1;i++){ const a=n[i-1], b=n[i], c=a[0]*b[0]+a[1]*b[1], x=P[i][0]+(a[0]+b[0])*o/(1+c), y=P[i][1]+(a[1]+b[1])*o/(1+c), s=Math.sign(u[i-1][0]*u[i][1]-u[i-1][1]*u[i][0]); if(!s) continue; const r=R-o*s, t=r*Math.tan(Math.acos(Math.min(1,c))/2);
    d+=`L${x-u[i-1][0]*t} ${y-u[i-1][1]*t}A${r} ${r} 0 0 ${s>0?1:0} ${x+u[i][0]*t} ${y+u[i][1]*t}`; }
  return d+'L'+end(P.at(-1),n.at(-1)); }
const pave=(svg,P,R,w)=>{ const key=[P,R,w]+''; if(svg.key===key) return; svg.key=key; svg.style.setProperty('--w',w+'px'); svg.innerHTML=`<path pathLength="1" d="${lane(P,R,0)}"/>`; };

/* ── one picture that travels down the page ────────────── */
const hero=$('.hero'), why=$('.why'), four=$('.four'), every=$('.every'), how=$('.how'), win=$('.win'), stage=$('.win .stick'), pic=$('#pic'), layers=$$(':scope>*',pic), shots=$$('.four .slot img'), words4=$$('.four li');
const slot=s=>$('.slot',s), words=$$('.say').flatMap(p=>{ // every word of the sentence is lit on its own
  const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT), all=[]; while(w.nextNode()) all.push(w.currentNode);
  all.filter(t=>t.data.trim()).forEach(t=>{ const f=document.createElement('template'); f.innerHTML=t.data.replace(/\S+/g,'<b>$&</b>'); t.replaceWith(f.content); }); return $$('b',p); });
let top={}, trips=[], travels=false;
function measure(){ W=innerWidth; H=innerHeight; travels=!still&&W>820; body.classList.toggle('trip',travels); if(!travels){ why.style.removeProperty('--say'); how.style.removeProperty('--in'); set($('.hero-copy'),'opacity',''); set($('.four ul'),'opacity',''); }
  const y=e=>e.getBoundingClientRect().top+scrollY; top={why:y(why),win:y(win),four:y(four),how:y(how),every:y(every),net:y(web.closest('section'))};
  trips=[[hero,why,H*.03,top.why,0,0],[four,how,top.four+four.offsetHeight-H,top.how,1,2]]; // from, to, first and last scroll position, pictures
}
const inner=()=>{ const s=slot(hero).getBoundingClientRect(), R=s.width/2; return [s.left+R+roll[0]*R*.43,s.top+R+roll[1]*R*.43,R*.5]; };
const box=s=>{ if(s===hero){ const [x,y,r]=inner(); return [x-r,y-r+scrollY,r*2,r*2,r]; } /* it waits in place while the words leave */ const e=slot(s), r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height,s===four?parseFloat(getComputedStyle(e).borderRadius):r.height/2]; };
const rest=(p,n,a=.3,b=.85)=>{ const t=clamp(p)*(n-1), i=Math.min(n-2,Math.floor(t)); return i+ease(span(t-i,a,b)); }; // scroll 0..1 → item, resting on each
const set=(e,k,v)=>{ if(e[k+'_']!==v){ e[k+'_']=v; e.style[k]=v; } };
let was=-1, spot=null;
function travel(){
  const y=scrollY, t=trips.map(([,,a,b])=>span(y,a,b)), on=travels?t.findIndex(v=>v>0&&v<1):-1;
  trips.forEach(([a,b],i)=>{ if(i) slot(a).classList.toggle('away',on===i); slot(b).classList.toggle('away',on===i); });
  set(pic,'visibility',on<0?'hidden':'visible'); spot=null;
  if(on>=0){ const [a,b,,,p,q]=trips[on], k=ease(t[on]), A=box(a), [x,top,w,h,r]=box(b).map((v,i)=>mix(A[i],v,k));
    pic.style.transform=`translate(${x}px,${top}px)`; pic.style.width=w+'px'; pic.style.height=h+'px'; pic.style.borderRadius=r+'px';
    const f=p===q?1:ease(span(t[on],.4,.78)); layers.forEach((l,i)=>{ set(l,'opacity',i===q||i===p?1:0); set(l,'transform',on===0?'none':`translateY(${(i===q?(1-f)*100:-24*f).toFixed(2)}%)`); }); // the next picture slides over the last one
    if(on===0){ spot=[x+w/2,top+h/2,w/2]; set(layers[0],'clipPath',`circle(${(ease(span(t[0],.14,.62))*71).toFixed(1)}%)`); } else set(layers[0],'clipPath','none'); } // out of the hero: the picture opens from the middle of the inner circle
  go=travels?t[0]:0;
  // words leave before the picture needs their place, and arrive after it has landed
  set($('.hero-copy'),'translate',travels?`0 ${Math.min(y,H)}px`:'none'); // the words fade where they stand and never slide under the bar
  if(travels){ set($('.hero-copy'),'opacity',1-span(t[0],.01,.17)); set($('.hero-copy'),'visibility',t[0]<.17?'visible':'hidden'); why.style.setProperty('--say',span(t[0],.93,1)); set($('.four ul'),'opacity',1-span(t[1],0,.2));
    how.style.setProperty('--in',span(y,top.how-H*.05,top.how-H*.005)); if(y>top.every-H*.3) every.classList.add('three'); else if(y<top.every-H*.5) every.classList.remove('three'); }
  const n=words.length, p=(y-top.why)/(H*.95); words.forEach((b,i)=>{ const o=still?1:span(p*(n+2),i,i+3); if(b.o!==o){ b.o=o; b.style.setProperty('--o',o.toFixed(2)); } });
  const at=rest((y-top.four)/(four.offsetHeight-H),4), now=Math.round(at);
  shots.forEach((s,i)=>set(s,'transform',`translateY(${(i>at?Math.min(1,i-at)*100:-Math.min(1,at-i)*24).toFixed(2)}%)`));
  if(now!==was){ was=now; words4.forEach((l,i)=>l.classList.toggle('on',i===now)); }
}
/* the circle in the sentence grows until you are inside it. It follows the scroll softly, so a turn of the wheel never makes it jump, and everything in it belongs to that one movement */
let iris=-1, drawn=-1, inside=still;
function widen(dt){ const end=span(scrollY,top.win+H*.02,top.win+H*.82); if(iris<0||Math.abs(end-iris)<.0005) iris=end; else iris+=(end-iris)*(1-Math.exp(-dt*7));
  if(iris===drawn&&(iris===0||iris===1)) return; drawn=iris;
  const [x,v,w]=box(why), cx=x+w/2, cy=v+w/2, r=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy))*(.12*iris+.88*iris**2.6); // slowly out of the picture, then wide open
  win.style.setProperty('--cx',cx+'px'); win.style.setProperty('--cy',cy+'px'); win.style.setProperty('--c',r.toFixed(1)+'px'); set(stage,'clipPath',iris>=1?'none':iris<=0?'circle(0)':''); win.style.setProperty('--e',glide(span(iris,.5,1)).toFixed(4));
  inside=r>Math.max(cx,W-cx)*.9; dusk(); }
const dusk=()=>{ const r=win.getBoundingClientRect(); body.classList.toggle('deep',view==='landing'&&inside&&r.bottom>40&&r.top<40); };
words4.forEach((l,i)=>$('button',l).addEventListener('click',()=>scrollTo({top:top.four+(four.offsetHeight-H)*i/3,behavior:'smooth'})));
const marks=$$('#win,.four,#how,#network,#join,.faq'), tabs=$$('.links a,#menu a'); let here;
function mark(){ const at=view==='landing'?marks.findLast(s=>s.getBoundingClientRect().top<(s===win&&!still?-H*.3:H*.5))?.id:/photos|all|event/.test(view)?'photos':''; if(at===here) return; here=at; tabs.forEach(a=>(a.dataset.to||'photos')===at?a.setAttribute('aria-current',at==='photos'?'page':'true'):a.removeAttribute('aria-current')); } // the menu underlines where you are
const tick=()=>{ if(view==='landing') travel(); mark(); dusk(); $('.sticky').classList.toggle('show',view==='landing'&&scrollY>hero.offsetHeight-H*.5&&scrollY<$('.join').offsetTop-H*.7); $('.bar').classList.toggle('solid',scrollY>20); };
let queued=false; addEventListener('scroll',()=>{ if(!queued){ queued=true; requestAnimationFrame(()=>{ queued=false; tick(); }); } },{passive:true});
new ResizeObserver(()=>{ if(view==='landing'){ measure(); bend(); wires(); } tick(); }).observe(body); addEventListener('resize',()=>{ measure(); bend(); wires(); tick(); });

/* ── the inner circle: the loader's ring fills into circles inside circles, and on scroll they gather round the picture ── */
const ball=$('#orb'), sun=$('.arches'), [draw1,draw3,draw4]=[ball,$('.vault canvas'),sun].map(orb), born=performance.now(), look=[0,0], aimed=[0,0], roll=[0,1]; let open=still?1:0, opened=0, go=0, full=0, past=born, seen=new Set;
const ink=()=>dark()?DARK:LIGHT;
if(!still) addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'){ aimed[0]=e.clientX/innerWidth*2-1; aimed[1]=e.clientY/innerHeight*2-1; } },{passive:true});
watch([$('.vault'),$('.dallas')],e=>seen[e.isIntersecting?'add':'delete'](e.target));
function paint(){ const now=performance.now(), t=still?6:(now-born)/1000, w=innerWidth, h=innerHeight; look.forEach((m,i)=>look[i]=m+(aimed[i]-m)*.04); if(opened&&!still) open=span(now-opened,0,2300); if(!still&&view==='landing') widen(Math.min(.05,(now-past)/1000)); past=now;
  const home=view==='landing', show=!opened||open<1||home&&scrollY<(travels?top.why:hero.offsetHeight); set(ball,'visibility',show&&(home||open<1)?'visible':'hidden');
  { const a=Math.PI/2+.8*Math.sin((still?6:opened?(now-opened)/1000:0)*.33)-look[0]*.5*ease(open); /* at the bottom, where the ring closed, when the page opens */ roll[0]=Math.cos(a); roll[1]=Math.sin(a); }
  if(show){ const R0=Math.min(h*.37,w*.42), s=home&&opened?slot(hero).getBoundingClientRect():null, k=glide(span(open,0,.86)), E=s?s.width/2:0, g=spot?ease(span(go,.08,.6)):0, big=Math.ceil(Math.max(R0,home?slot(hero).offsetWidth/2:0)*2+8);
    const R=s?mix(R0,spot?mix(spot[2]*2,spot[2]*1.01,g):E,k):R0*mix(1,.7,k), T=roll.map(v=>v*(1-g)), X=spot?spot[0]-T[0]*R*.43:s?s.left+E:w/2, Y=spot?spot[1]-T[1]*R*.43:s?s.top+E+(travels?0:scrollY):h/2; // on scroll the outer circles close in on the picture
    set(ball,'width',big+'px'); set(ball,'height',big+'px'); ball.style.transform=`translate(${mix(w/2,X,k)-big/2}px,${mix(h/2,Y,k)-big/2}px)`; set(ball,'opacity',home?1:1-k); // fades out over other pages, and is whole again back home
    draw1?.({R,t,look,at:T,ink:ink(),p:full,ring:1-ease(span(open,.12,.8)),b:s?mix(.75,1,g)*glide(span(open,.12,.94)):0,c:s?mix(.5,1,g)*glide(span(open,.22,1)):0}); }
  if(view==='photos'&&seen.has($('.vault'))){ draw3?.({R:$('.vault').clientWidth/2-1,t,look,at:[Math.cos(t*.16+1.6),Math.sin(t*.16+1.6)],ink:ink(),ring:1}); }
  if(seen.has($('.dallas'))) draw4?.({R:sun.clientHeight-2,cy:sun.clientHeight,t:t*.6,look,at:[.25*Math.sin(t*.3),-.95],ink:LIGHT,b:.8,c:.58});
  if(!still||now-born<4000) requestAnimationFrame(paint); else setTimeout(paint,400); }

/* ── the shelf ─────────────────────────────────────────── */
const shelf=$('#prizes'), [back,next]=$$('.arrows button'), step=()=>shelf.children[1].offsetLeft-shelf.children[0].offsetLeft;
[back,next].forEach((b,i)=>b.addEventListener('click',()=>shelf.scrollBy({left:(i?1:-1)*step()*Math.max(1,Math.floor(W*.5/step())),behavior:still?'auto':'smooth'})));
shelf.addEventListener('scroll',()=>{ back.disabled=shelf.scrollLeft<10; next.disabled=shelf.scrollLeft>shelf.scrollWidth-shelf.clientWidth-10; },{passive:true});

/* ── how it works: the page holds still and scrolling drives along the road from one picture to the next ── */
const flow=$('.flow'), steps=$$('#steps li'), road=$$('svg',flow); let stops=[], at=-1;
function bend(){ const w=flow.offsetWidth; if(!w||!H) return; const c=steps.map(l=>{ const d=$('div',l); return [l.offsetLeft+d.offsetWidth/2,l.offsetTop+d.offsetHeight/2]; }), P=[[c[0][0]-W,c[0][1]]];
  c.forEach(([x,y],i)=>{ if(i){ const [a,b]=c[i-1], m=(a+x)/2, e=Math.abs(y-b)/2; P.push([m-e,b],[m+e,y]); } }); P.push([c[4][0]+W,c[4][1]]);
  road.forEach((v,i)=>pave(v,P,H*.06,(W<=820?16:H*.03)*(i?.42:1))); const line=$('path',road[1]), L=line.getTotalLength(); // where along the road each picture stands
  stops=[0,...c.map(([x])=>{ let a=0,b=L; for(let i=0;i<24;i++){ const m=(a+b)/2; line.getPointAtLength(m).x<x?a=m:b=m; } return a/L; }),1]; drive(1); }
const aim=()=>{ const y=scrollY-how.offsetTop, p=y/(how.offsetHeight-H); return still?5:y<0?clamp(1+y/(H*.7))-1:p<.9?rest(p/.9,5,.22,.78):4+span(p,.9,1); }; // -1 the road arrives, 0..4 the five pictures, 5 it drives on
function drive(k){ if(!stops.length) return; at+=(aim()-at)*k; const i=Math.min(5,Math.floor(at+1)), p=mix(stops[i],stops[i+1]??1,at+1-i), x=clamp(at,0,4);
  road[1].style.setProperty('--go',p.toFixed(4)); if(still) return; flow.style.transform=`translateX(${(-x*(steps[1].offsetLeft-steps[0].offsetLeft)).toFixed(1)}px)`;
  steps.forEach((l,i)=>{ const n=Math.min(1,Math.abs(i-x)); l.style.setProperty('--n',n.toFixed(3)); l.classList.toggle('on',n<.5); }); }
steps.forEach((l,i)=>l.addEventListener('click',()=>scrollTo({top:how.offsetTop+(how.offsetHeight-H)*.9*i/4,behavior:still?'auto':'smooth'})));
if(!still) run(how,dt=>drive(1-Math.exp(-dt*11)));

/* ── network: each partner's line runs into the circle ──── */
const web=$('.web'), wire=$('svg',web), names=$$('.side li'), faces=$$('.heart img'), order=Array.from({length:12},(_,i)=>[i,12+i]).flat().filter(i=>i<22); let live=-1, rested=0, pointed=false;
let lines=[], grown=-1; // each line: name end, circle end, bend, row
function wires(){ web.classList.toggle('grown',!travels||grown>=1); if(W<=820) return; const c=$('.heart'), R=c.offsetWidth/2, cx=c.offsetLeft+R, cy=c.offsetTop+R; let a='', b=''; lines=[];
  names.forEach((l,i)=>{ const left=i<12, n=left?12:10, k=left?i:i-12, [x,y,w,t]=[l.offsetLeft,l.offsetTop,l.offsetWidth,l.offsetHeight], th=((k+.5)/n-.5)*1.9, ex=cx+(left?-1:1)*Math.cos(th)*(R+9), ey=cy+Math.sin(th)*(R+9), sx=left?x+w+18:x-18, sy=y+t/2, m=(ex-sx)*.52, d=curve(sx,sy,ex,ey,m,0); lines.push([sx,sy,ex,ey,m,k/(n-1)]); a+=`<path class="line" pathLength="1" d="${d}"/>`; b+=`<path class="go" pathLength="1" d="${d}"/>`; });
  wire.innerHTML=a+b; if(live>=0) $$('.go',wire)[live].classList.add('on'); if(travels) crawl(0); }
const curve=(sx,sy,ex,ey,m,s)=>`M${sx} ${sy}C${sx+m} ${sy+s} ${ex-m*.9} ${ey+(sy-ey)*.16-s*1.3} ${ex} ${ey}`;
/* the section appears: the circle opens, the lines crawl out of it row by row, and each name comes in as its line arrives */
function crawl(dt){ const end=span(scrollY,top.net-H*.62,top.net+H*.84), q=(e,v)=>{ v=v.toFixed(3); if(e.q!==v){ e.q=v; e.style.setProperty('--q',v); } }; if(grown<0||Math.abs(end-grown)<.0008) grown=end; else grown+=(end-grown)*(1-Math.exp(-dt*6));
  if(crawl.was===grown&&(grown===0||grown===1)&&dt) return; crawl.was=grown; const t=performance.now()/1000, g=grown, all=$$('.line',wire);
  q($(".network h2"),ease(span(g,.06,.3))); q($('.heart'),glide(span(g,.18,.5)));
  lines.forEach(([sx,sy,ex,ey,m,row],i)=>{ const at=.44+row*.31+(i<12?0:.014), p=span(g,at,at+.21), k=1-(1-p)**2.2, s=(1-ease(p))*Math.sin(t*2.6+i*1.9+p*7)*H*.06, l=all[i]; // s: it wriggles on the way and lies still once it arrives
    l.setAttribute('d',curve(sx,sy,ex,ey,m,s)); l.style.strokeDashoffset=(k-1).toFixed(4); l.style.opacity=p>0?1:0; l.style.stroke=`color-mix(in srgb,var(--green) ${Math.round(100*(1-span(g,at+.15,at+.23)))}%,var(--faint))`; l.style.strokeWidth=mix(2.4,1.25,span(g,at+.15,at+.23)); q(names[i],ease(span(g,at+.12,at+.22))); });
  $$('.side h3').forEach((e,i)=>q(e,ease(span(g,.5+i*.014,.6)))); const done=g>.985; if(done!==web.classList.contains('grown')){ web.classList.toggle('grown',done); rested=0; } }
function meet(i){ if(i===live) return; const go=$$('.go',wire); [names,faces,go].forEach(g=>{ g[live]?.classList.remove('on'); g[i]?.classList.add('on'); }); live=i; rested=0; [1,2].forEach(k=>{ const f=faces[order[(order.indexOf(i)+k)%22]]; f.loading='eager'; }); }
names.forEach((l,i)=>{ l.addEventListener('pointerenter',()=>{ pointed=true; meet(i); }); l.addEventListener('pointerleave',()=>{ pointed=false; rested=0; }); });
meet(0); if(!still) run(web.parentNode,dt=>{ if(travels) crawl(dt); },0); if(!still) run(web,dt=>{ if(!pointed&&web.classList.contains('grown')&&(rested+=dt)>2.3) meet(order[(order.indexOf(live)+1)%22]); },.3);

watch([$('.join')],(e,o)=>{ if(e.isIntersecting){ $('.mark').classList.add('seen'); o.disconnect(); } },{threshold:.35});
/* ── join ──────────────────────────────────────────────── */
const form=$('#form'), okEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), NAMES=['first','last','email','consent'];
const WRONG='That email doesn’t look right. Mind checking it?', NEED='We’ll need this one.', err=(i,m)=>{ $('em',i.closest('label')).textContent=m; i.setAttribute('aria-invalid',!!m); };
const good=n=>{ const i=form.elements[n]; return n==='consent'?i.checked:n==='email'?okEmail(i.value):!!i.value.trim(); };
const TICK='Tick the box so we can send your Inner Circle updates.', check=n=>{ const i=form.elements[n]; err(i,good(n)?'':n==='consent'?TICK:n==='email'&&i.value.trim()?WRONG:NEED); return good(n); };
const pen=document.createElement('canvas').getContext('2d'), join=$('.join'), seat=$('.seat');
function settle(){ if(innerWidth<=820) return; const who=$('#who'), c=getComputedStyle(who), f=form.hidden?$('.already'):form, size=parseFloat(c.fontSize), s=+who.style.scale||1; pen.font=`500 ${size}px "Hanken Grotesk"`; pen.letterSpacing=c.letterSpacing;
  const m=pen.measureText(who.textContent), lh=who.offsetHeight, base=(lh-m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2+m.fontBoundingBoxAscent, ink=who.offsetTop+lh/2+(base+m.actualBoundingBoxDescent-lh/2)*s; // where the letters really end
  const k=Math.min(1,f.offsetHeight*.42/ink), put=(n,v)=>join.style.setProperty(n,v), side=f.offsetHeight*.91-ink*k;
  who.style.marginLeft=m.actualBoundingBoxLeft*s+'px'; put('--my',f.offsetTop+'px'); put('--ms',side/join.clientHeight); put('--sk',k); put('--sy',f.offsetTop+f.offsetHeight-ink*k-seat.offsetTop+'px'); }
new ResizeObserver(settle).observe(form);
form.addEventListener('input',()=>{ const who=$('#who'); who.textContent=form.elements.first.value.trim()||'you'; who.style.scale=1; who.style.scale=Math.min(1,$('.seat').clientWidth/Math.max(1,who.scrollWidth));
  NAMES.forEach((n,i)=>{ $$('.mark path')[i].classList.toggle('on',good(n)); if(form.elements[n].getAttribute('aria-invalid')==='true') check(n); }); settle(); join.classList.toggle('whole',NAMES.every(good)); });
form.addEventListener('focusout',e=>{ if(e.target.name&&e.target.value&&e.target.type!=='checkbox') check(e.target.name); });
['focusin','input'].forEach(t=>form.addEventListener(t,()=>{ if(!form.started){ form.started=1; track('ic_form_start'); } }));
form.addEventListener('submit',async e=>{ e.preventDefault(); const bad=NAMES.filter(n=>!check(n)); if(bad.length) return form.elements[bad[0]].focus(); if(form.busy) return;
  const f=form.elements, b=$('button',form), mail=f.email.value.trim().toLowerCase(); form.busy=true; b.classList.add('busy'); b.textContent='Saving your spot…'; $('.join .oops').hidden=true;
  const [s,j]=await call('join',{...SRC,first:f.first.value,last:f.last.value,email:mail,consent:f.consent.checked,website:f.website.value,ts:await human(form)});
  form.busy=false; b.classList.remove('busy'); b.textContent='Secure My Priority Status';
  if(s===400&&j.fields){ const n=Object.keys(j.fields); n.forEach(k=>err(f[k],k==='consent'?TICK:k==='email'&&j.fields[k]==='wrong'?WRONG:NEED)); return f[n[0]].focus(); }
  if(s!==200) return $('.join .oops').hidden=false; // what was typed stays
  if(j.status==='existing'){ track('ic_join_existing'); join.style.setProperty('--fh',form.offsetHeight+'px'); form.hidden=true; $('.already').hidden=false; $('.already p').textContent=`We’ve sent your access link to ${mail}.`; return; }
  track('ic_join'); if(j.first){ me={first:j.first,last:j.last,joined:j.joined,fresh:1}; who(); } jump=''; clicked=true; history.pushState(null,'','welcome'); show(); });
$('#gate').addEventListener('input',e=>$('.vault').style.setProperty('--clear',okEmail(e.target.value)?.8:Math.min(.6,e.target.value.length/30))); // the picture starts to clear, never all the way
$('#gate').addEventListener('submit',async e=>{ e.preventDefault(); const g=e.target, i=g.elements.email; if(!okEmail(i.value)) return err(i,i.value?WRONG:NEED); if(g.busy) return;
  const b=$('button',g); g.busy=true; b.classList.add('busy'); $('.gate .oops').hidden=true;
  const [s,j]=await call('link',{email:i.value.trim(),website:g.elements.website.value,ts:await human(g)}); g.busy=false; b.classList.remove('busy');
  if(s===400&&j.fields) return err(i,WRONG); if(s!==200) return $('.gate .oops').hidden=false;
  g.hidden=true; $('.expired').hidden=true; $('.sent').hidden=false; $('.vault').style.setProperty('--clear',1); });

/* ── pages ─────────────────────────────────────────────── */
/* every page has its own address under /inner-circle; the photo pages open only for members signed in with the emailed link (the server checks it too) */
const HOME=new URL(document.baseURI).pathname, subpath=u=>(u.pathname===HOME.replace(/\/$/,'')?'':u.pathname.slice(HOME.length));
const ROUTE=path=>{ const p=decodeURIComponent(path).split('/').filter(Boolean); if(p[0]==='welcome') return me.first?['welcome']:['landing']; if(p[0]==='terms') return ['terms'];
  if(p[0]==='photos') return !signed()?['photos']:!p[1]||p[1]==='all'?['all']:['event',p[1]]; return ['landing']; };
const goal=to=>{ const e=$('#'+to); return e.getBoundingClientRect().top+scrollY+(e===win&&!still?H*.88:to==='network'&&travels?H*.86:0); }; // a section that opens by scrolling is reached once it is open
const spots={}; let jump='', clicked=false, shared=null;
function draw(v,s,to,fresh){
  if(view) spots[view]=scrollY; $$('main').forEach(m=>m.hidden=m.id!==v); view=v; $('footer').hidden=v==='photos';
  if(v==='event'){ const e=ONE[s]; $('.cover img').src=e.cover; $('.event h1').textContent=e.name; $('.event header p').textContent=day(e.date); $('.grid').innerHTML=e.previews.map(p=>`<button type="button" aria-label="Open photo"><img src="${esc(p)}" alt=""></button>`).join('');
    const g=$('.gallery'); g.hidden=!e.gallery; g.href=e.gallery||'photos'; $('.open .big').hidden=g.hidden; }
  if(v==='welcome'){ $('#full').textContent=`${me.first} ${me.last}`; $('#since').textContent=month(me.joined||new Date().toISOString()); $('.in .fine').hidden=!me.fresh; }
  if(v==='landing') measure(); else W=innerWidth, H=innerHeight; if(v==='landing'){ bend(); wires(); }
  scrollTo(0,fresh?0:spots[v]||0); if(to) scrollTo(0,goal(to)); tick();
  if(v==='welcome'){ const n=$('#full'); n.style.fontSize=''; n.style.fontSize=parseFloat(getComputedStyle(n).fontSize)*Math.min(1,(W-2*parseFloat(getComputedStyle(n.parentNode).paddingLeft))/n.scrollWidth)*.99+'px'; }
}
async function show(){ const u=new URL(location.href), q=u.searchParams; let [v,s]=ROUTE(subpath(u)); const to=jump||(location.hash==='#join'?'join':''), fresh=clicked; jump=''; clicked=false;
  if(q.has('in')){ track('ic_photos_signin'); q.delete('in'); } if(q.has('link')){ $('.expired').hidden=q.get('link')!=='expired'||signed(); q.delete('link'); } history.replaceState(null,'',u.pathname+(q+''?'?'+q:'')+u.hash); // the address stays clean
  if(v==='all'&&!await events()) v='photos';
  if(v==='event'&&!ONE[s]){ const [st,j]=await call('events/'+encodeURIComponent(s)); if(st===200) ONE[s]=j; else { if(st===401){ me={}; who(); } v=signed()?'all':'photos'; if(v==='all'&&!EVENTS) await events(); history.replaceState(null,'','photos'); } }
  if(v==='event') track('ic_gallery_open',{event:s}); if(v==='landing'&&!show.seen){ show.seen=1; track('ic_view'); }
  const thumb=id=>$(`#events a[href="photos/${CSS.escape(id)}"] img`), name=(e,on)=>e&&(e.style.viewTransitionName=on?'shot':'');
  if(!view||still||!document.startViewTransition) draw(v,s,to,fresh);
  else { const open=v==='event'&&view==='all', shut=v==='all'&&view==='event', a=open?thumb(s):shut?$('.cover img'):null, b=open?$('.cover img'):shut?thumb(shared):null; name(a,true); // the event's picture glides to its place on the next page
    const tr=document.startViewTransition(async()=>{ name(a,false); draw(v,s,to,fresh); name(b,true); if(b) await b.decode().catch(()=>{}); }); tr.finished.finally(()=>{ name(b,false); }); }
  shared=s; }
addEventListener('popstate',show); history.scrollRestoration='manual';
addEventListener('click',e=>{ const a=e.target.closest('a[href]'); if(!a||a.target||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  const u=new URL(a.href); if(u.origin!==location.origin||!(u.pathname+'/').startsWith(HOME)||/^(api|admin|outbox|assets|uploads)\b/.test(subpath(u))) return;
  e.preventDefault(); const to=a.dataset.to; if($('#menu').matches(':popover-open')) $('#menu').hidePopover();
  if(to==='join') track('ic_cta_click');
  if(view==='landing'&&ROUTE(subpath(u))[0]==='landing'){ scrollTo({top:to?goal(to):0,behavior:still?'auto':'smooth'}); }
  else { jump=to||''; clicked=true; history.pushState(null,'',u.pathname+u.search+u.hash); show(); } });
const zoom=$('#zoom'); $('.grid').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b){ $('img',zoom).src=$('img',b).src; zoom.showModal(); } }); zoom.addEventListener('click',()=>zoom.close());

/* ── footer: the city stands up as it is reached and the tall tower switches on ── */
const dallas=$('.dallas'), city=$('.city');
if(still) city.classList.add('lit'); else run(dallas,()=>{ const r=dallas.getBoundingClientRect(), u=ease(span(innerHeight-r.top,0,r.height*.98)); city.style.setProperty('--up',u.toFixed(4)); sun.style.setProperty('--arc',u.toFixed(4)); city.classList.toggle('lit',u>.86); });

/* ── start: the ring closes with the real download, then the page opens ── */
(async()=>{ const load=$('.load'), line=$('p',load); let got=0, p=0; requestAnimationFrame(paint);
  await Promise.all([document.fonts.load('500 1em "Hanken Grotesk"').catch(()=>{}),loading]); await show(); line.style.opacity=1;
  const jobs=(view==='landing'?[$('.say img')]:$$('main:not([hidden]) img').slice(0,2)).map(i=>i.decode().catch(()=>{}).then(()=>got++)); // only what the first screen shows
  if(!still) await new Promise(r=>{ const t0=performance.now(); let last=t0, v=0, done=false; (function f(n){ const dt=Math.min(50,n-last), to=n-t0>6000||got>=jobs.length?1:.25+.5*got/jobs.length; last=n;
    v+=(Math.min(1/1150,(to-p)*.0042)-v)*Math.min(1,dt/140); p=full=Math.min(1,p+v*dt); if(p>.9) load.classList.add('full'); if(p>.975&&!done){ done=true; r(); } if(p<.9995) requestAnimationFrame(f); else full=1; })(t0); }); // one speed that eases in and out; the page starts to open while the ring is still settling
  else full=1; load.classList.add('full');
  if(view==='landing'&&scrollY<10) load.classList.add('swing'); load.classList.add('go'); opened=performance.now(); body.classList.add('ready'); await wait(2400); load.remove(); $$('#pic img,.say img,.four img').forEach(i=>i.loading='eager'); })(); // nothing else loads while it moves
