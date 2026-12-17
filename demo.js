/* Inner Circle demo backend, for the GitHub Pages preview only.
   GitHub Pages can't run server.py, so this file answers the pages' api/ calls inside the visitor's own browser, following the same rules.
   Everything (members, sign-in links, emails, events) is kept in this browser only: nothing is sent anywhere, and each viewer has their own copy.
   Emails land in the demo outbox (outbox/). Staff address for the admin view: admin@ridecentric.com. */
(()=>{
const KEY='ic-demo-v1', STAFF=new Set(['admin@ridecentric.com']), SITE=new URL('./',document.baseURI).href, API=new URL('api/',SITE).pathname;
const MIN=60e3, DAY=864e5, SESSION=30*DAY, LINK=30*MIN, WELCOME=7*DAY;
const PERSONAL=new Set('gmail.com googlemail.com yahoo.com yahoo.co.uk ymail.com rocketmail.com hotmail.com hotmail.co.uk outlook.com live.com msn.com icloud.com me.com mac.com aol.com proton.me protonmail.com pm.me gmx.com gmx.net mail.com zoho.com yandex.com hey.com fastmail.com att.net sbcglobal.net bellsouth.net comcast.net verizon.net cox.net charter.net earthlink.net'.split(' '));
const BENEFITS=[['every','Event photo access','Your photos, ready after every event.','assets/light/guests.webp'],['every','Early access','First to know, first to be invited.','assets/light/invite.webp'],
  ['every','Inner Circle news','Short updates from RideCentric.','assets/light/news.webp'],['win','Special Day Chocolates Drive','Sweet surprises delivered when you least expect them.','assets/real/win-1.webp'],
  ['win','Cowboys Training Camp Meet & Greet','Sideline access to the team.','assets/real/win-2.webp'],['win','Dallas Pulse Meet & Greet','An invitation to meet the team.','assets/real/win-3.webp'],
  ['win','Suite Night Invites','Front-row seats to our hospitality nights.','assets/real/win-4.webp'],['win','Dinner for 2 at Wicked Butcher','A complimentary dinner invite, on us.','assets/real/win-5.webp'],
  ['win','Wild Salsa dinner','Great food, great company.','assets/real/win-6.webp'],['win','Spa experience','Reset, recharge, repeat.','assets/real/win-7.webp'],
  ['win','Nuventa Connect','Priority access, from the RideCentric family.','assets/real/win-8.webp'],['win','Global Mission Summit (GMS)','An invitation to GMS, hosted by GMI every October.','assets/summit.webp']];
const SAMPLE=[['global-mission-summit','Global Mission Summit','2026-10-08',['light/belonging','light/mingle','crew']],['soccer-summer-2026','Soccer Summer 2026','2026-07-18',['light/experiences','real/orlando','light/bowl']],
  ['cricket-grand-prairie','Cricket at Grand Prairie','2026-06-14',['cricket','real/ground','real/gates']],['golf-day','Golf day','2026-05-09',['golf','jet','hotel']],['stadium-night','Stadium night','2026-02-21',['levis','light/access','real/suite']]];

/* ── stored state ── */
const iso=t=>new Date(t).toISOString().slice(0,19)+'Z', now=()=>Date.now();
const fresh=()=>({seq:1,members:[],tokens:[],session:null,mail:[],
  events:SAMPLE.map(([slug,name,date,p],i)=>({id:i+1,slug,name,date,cover:`assets/${p[0]}.webp`,previews:p.slice(1).map(x=>`assets/${x}.webp`),gallery:'https://www.dropbox.com/',published:true,published_at:iso(now())})),
  benefits:BENEFITS.map(([group,title,text,image])=>({group,title,text,image,visible:true}))});
let S; try{ S=JSON.parse(localStorage[KEY]||'null'); }catch{} if(!S||!Array.isArray(S.members)) S=fresh();
const save=()=>{ try{ localStorage[KEY]=JSON.stringify(S); return true; }catch{ return false; } }; save();
const id=()=>S.seq++, token=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
window.icDemoReset=()=>{ localStorage.removeItem(KEY); };

/* ── the same checks as server.py ── */
const EMAIL=/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const cleanEmail=v=>{ v=String(v??'').trim().toLowerCase(); return v.length<=254&&EMAIL.test(v)&&v.split('@')[0].length<=64?v:null; };
const cleanName=v=>{ v=String(v??'').split(/\s+/).filter(Boolean).join(' '); return v.length>=1&&v.length<=40&&!/[<>{}\[\]\\@=]|:\/\/|www\.|[\x00-\x1f\x7f]/i.test(v)?v:null; };
const cleanText=(v,n)=>String(v??'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,n);
const imageOk=v=>v===''||(/^(https:\/\/[^\s"'<>\\]{4,900}|(assets|uploads)\/[A-Za-z0-9_./-]{1,200}|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/.test(v)&&!v.includes('..'));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const who=()=>{ const s=S.session; if(!s||s.expires<now()) return null; return {member:S.members.find(m=>m.id===s.member_id)||null,email:s.email,staff:STAFF.has(s.email)}; };
const startSession=(member_id,email)=>{ S.session={member_id,email,expires:now()+SESSION}; };

/* ── email: the same dark template, kept in the demo outbox ── */
let TEMPLATE=null; const template=async()=>TEMPLATE??=await (await REAL('emails/base.html')).text();
async function letter(to,subject,preheader,heading,line,button,url,unsub=''){
  const btn=button?`<tr><td style="padding-top:34px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#237A4B" style="border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:18px 32px;font-size:18px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none">${esc(button)}</a></td></tr></table></td></tr>`:'';
  const v={subject:esc(subject),preheader:esc(preheader),heading:esc(heading),line:(Array.isArray(line)?line:[line]).map(esc).join('<br>'),button:btn,lockup:esc(SITE+'assets/email/lockup.png'),
    unsubscribe:unsub?` &nbsp;&nbsp; <a href="${esc(unsub)}" style="color:#AEB8B3">Unsubscribe</a>`:''};
  S.mail.unshift({id:id(),to,subject,html:(await template()).replace(/\$(\w+)/g,(m,k)=>k in v?v[k]:m),at:iso(now())}); S.mail.length=Math.min(S.mail.length,40); }
const link=(member_id,email,next,ms)=>{ const t=token(); S.tokens.push({t,member_id,email,next,expires:now()+ms,used:null}); return `${SITE}${next==='admin'?'admin':'photos'}/?t=${t}`; };
const unsubLink=m=>`${SITE}unsubscribe/?u=${m.id}`;
const welcome=m=>letter(m.email,'You’re in.','Welcome to RideCentric’s Inner Circle.',`Welcome to the Inner Circle, ${m.first_name}.`,'You’re a Founding Member. First to know, first to be invited.','Find your photos',link(m.id,m.email,'photos',WELCOME),unsubLink(m));
const access=m=>letter(m.email,'Your Inner Circle access link','Tap below to see your photos.','Your Inner Circle access link','Tap below to see your photos. This link works once and expires in 30 minutes.','Find your photos',link(m.id,m.email,'photos',LINK),unsubLink(m));

/* ── the API ── */
const out=e=>({slug:e.slug,name:e.name,date:e.date,cover:e.cover}), full=e=>({...out(e),previews:e.previews,gallery:e.gallery});
const byDate=(a,b)=>b.date.localeCompare(a.date)||b.id-a.id, srcOf=m=>m.src||m.utm_source||'none';
function filter(q){ const k=n=>(q.get(n)||'').trim(); let rows=S.members;
  if(k('q')){ const t=k('q').toLowerCase(); rows=rows.filter(m=>`${m.first_name} ${m.last_name}`.toLowerCase().includes(t)||m.email.includes(t)); }
  if(k('src')) rows=rows.filter(m=>srcOf(m)===k('src'));
  if(/^\d{4}-\d{2}-\d{2}$/.test(k('from'))) rows=rows.filter(m=>m.joined_at>=k('from')+'T00:00:00Z');
  if(/^\d{4}-\d{2}-\d{2}$/.test(k('to'))){ const d=new Date(k('to')+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+1); rows=rows.filter(m=>m.joined_at<iso(d)); }
  return rows.slice().sort((a,b)=>b.joined_at.localeCompare(a.joined_at)||b.id-a.id); }
const COLS=['member_no','first_name','last_name','email','email_domain','personal_domain','src','utm_source','utm_medium','utm_campaign','referrer','joined_at','last_login_at','status'];

async function handle(method,name,q,b){
  const me=who(), R=(s,o)=>[s,o];
  if(name.startsWith('admin/')&&name!=='admin/signin'&&!me?.staff) return R(401,{error:'signin'});
  const route=method+' '+(name.startsWith('events/')?'events/*':name);
  switch(route){
  case 'POST join': {
    if(b.website) return R(200,{status:'new'});
    const first=cleanName(b.first), last=cleanName(b.last), email=cleanEmail(b.email), bad={};
    for(const [k,v] of [['first',first],['last',last],['email',email]]) if(!v) bad[k]=k==='email'&&String(b.email??'').trim()?'wrong':'need';
    if(b.consent!==true) bad.consent='need';
    if(Object.keys(bad).length) return R(400,{error:'invalid',fields:bad});
    const found=S.members.find(m=>m.email===email);
    if(found){ await access(found); return R(200,{status:'existing'}); }
    const t=iso(now()), domain=email.split('@')[1], m={id:id(),member_no:S.members.reduce((n,x)=>Math.max(n,x.member_no),0)+1,first_name:first,last_name:last,email,email_domain:domain,personal_domain:PERSONAL.has(domain)?1:0,
      consent:1,consent_at:t,src:cleanText(b.src,100),utm_source:cleanText(b.utm_source,100),utm_medium:cleanText(b.utm_medium,100),utm_campaign:cleanText(b.utm_campaign,100),referrer:cleanText(b.referrer,500),joined_at:t,last_login_at:null,status:'active'};
    S.members.push(m); await welcome(m); startSession(m.id,email);
    return R(200,{status:'new',first,last,joined:t}); }
  case 'POST link': {
    const email=cleanEmail(b.email); if(!email) return R(400,{error:'invalid',fields:{email:b.email?'wrong':'need'}});
    const m=!b.website&&S.members.find(x=>x.email===email); if(m) await access(m);
    return R(200,{ok:true}); }  // the same answer for everyone
  case 'POST logout': S.session=null; return R(200,{ok:true});
  case 'GET me': { const m=me?.member; return R(200,{...(m?{first:m.first_name,last:m.last_name,joined:m.joined_at}:{}),...(me?.staff?{staff:true}:{})}); }
  case 'GET events': return me?R(200,S.events.filter(e=>e.published).sort(byDate).map(out)):R(401,{error:'signin'});
  case 'GET events/*': { if(!me) return R(401,{error:'signin'}); const e=S.events.find(e=>e.published&&e.slug===decodeURIComponent(name.slice(7))); return e?R(200,full(e)):R(404,{error:'not_found'}); }
  case 'GET benefits': return R(200,['every','win'].flatMap(g=>S.benefits.filter(x=>x.group===g&&x.visible)).map(({group,title,text,image})=>({group,title,text,image})));
  case 'GET health': return R(200,{ok:true});
  case 'POST admin/signin': { const email=cleanEmail(b.email); if(STAFF.has(email)) await letter(email,'Your Inner Circle admin link','Sign in to the admin view.','Your admin link','This link works once and expires in 30 minutes.','Open the admin view',link(null,email,'admin',LINK)); return R(200,{ok:true}); }
  case 'GET admin/members': { const rows=filter(q); return R(200,{total:S.members.length,found:rows.length,sources:[...new Set(S.members.map(srcOf))].sort(),rows:rows.slice(0,1000)}); }
  case 'POST admin/resend': { const m=S.members.find(x=>x.id===b.id); if(!m) return R(404,{error:'not_found'}); await access(m); return R(200,{ok:true}); }
  case 'GET admin/events': return R(200,S.events.slice().sort(byDate).map(e=>({...full(e),id:e.id,published:e.published})));
  case 'POST admin/events': {
    const slug=String(b.slug||'').trim().toLowerCase(), nm=cleanText(b.name,120), date=String(b.date||''), cover=String(b.cover||'').trim(), gallery=String(b.gallery||'').trim();
    const previews=(b.previews||[]).map(p=>String(p).trim()).filter(Boolean).slice(0,12);
    const bad=[['slug',/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)&&slug.length<=60],['name',nm],['date',/^\d{4}-\d{2}-\d{2}$/.test(date)],['cover',imageOk(cover)],['previews',previews.every(imageOk)],
      ['gallery',gallery===''||/^https:\/\/[^\s"'<>\\]{4,900}$/.test(gallery)],['slug',!S.events.some(e=>e.slug===slug&&e.id!==b.id)]].filter(x=>!x[1]).map(x=>x[0]);
    if(bad.length) return R(400,{error:'invalid',fields:bad});
    const e=S.events.find(e=>e.id===b.id)||(S.events.push({id:id(),published_at:null}),S.events.at(-1));
    Object.assign(e,{slug,name:nm,date,cover,previews,gallery,published:!!b.published,published_at:e.published_at||(b.published?iso(now()):null)});
    return R(200,{ok:true}); }
  case 'POST admin/events/delete': S.events=S.events.filter(e=>e.id!==b.id); return R(200,{ok:true});
  case 'GET admin/benefits': return R(200,['every','win'].flatMap(g=>S.benefits.filter(x=>x.group===g)));
  case 'POST admin/benefits': {
    if(!Array.isArray(b.items)||b.items.length>60) return R(400,{error:'invalid'});
    const rows=[]; for(const [i,it] of b.items.entries()){ const g=String(it.group), t=cleanText(it.title,80), img=String(it.image||'').trim();
      if(!['every','win'].includes(g)||!t||!imageOk(img)) return R(400,{error:'invalid',row:i}); rows.push({group:g,title:t,text:cleanText(it.text,200),image:img,visible:it.visible!==false}); }
    S.benefits=rows; return R(200,{ok:true}); }
  case 'POST admin/upload': {  // photos are kept small, so the demo fits in the browser's storage
    if(!(b instanceof Blob)||!/^image\/(jpeg|png|webp)$/.test(b.type)) return R(400,{error:'type'});
    const bmp=await createImageBitmap(b), k=Math.min(1,1400/Math.max(bmp.width,bmp.height)), c=document.createElement('canvas'); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height); return R(200,{url:c.toDataURL('image/jpeg',.8)}); }
  }
  return R(404,{error:'not_found'});
}

const REAL=window.fetch.bind(window);
window.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url,document.baseURI);
  if(url.origin!==location.origin||!url.pathname.startsWith(API)) return REAL(input,init);
  const method=(init.method||'GET').toUpperCase(); let body={};
  if(method==='POST'){ if(init.body instanceof Blob) body=init.body; else try{ body=JSON.parse(init.body||'{}'); }catch{ body=null; } }
  let status=400, res={error:'json'};
  if(body&&typeof body==='object') try{ [status,res]=await handle(method,url.pathname.slice(API.length),url.searchParams,body); if(!save()) [status,res]=[413,{error:'too_big'}]; }catch(e){ console.error(e); [status,res]=[500,{error:'server'}]; }
  await new Promise(r=>setTimeout(r,250)); // about as quick as a real server
  return new Response(JSON.stringify(res),{status,headers:{'Content-Type':'application/json'}}); };

/* ── an emailed link opens the page with ?t=: it signs in once, like api/login ── */
{ const q=new URLSearchParams(location.search), t=q.get('t');
  if(t){ q.delete('t'); const row=S.tokens.find(x=>x.t===t), admin=row?.next==='admin';
    if(row&&!row.used&&row.expires>now()&&(!admin||STAFF.has(row.email))){ row.used=now(); startSession(admin?null:row.member_id,row.email);
      const m=S.members.find(x=>x.id===row.member_id); if(m) m.last_login_at=iso(now()); if(!admin) q.set('in','1'); }
    else q.set('link','expired');
    save(); history.replaceState(null,'',location.pathname+(q+''?'?'+q:'')+location.hash); } }

/* ── the members CSV, made here instead of on a server ── */
addEventListener('click',e=>{ const a=e.target.closest?.('a[href*="api/admin/members.csv"]'); if(!a) return; e.preventDefault(); if(!who()?.staff) return;
  const cell=v=>{ v=v??''; v=typeof v==='string'&&/^[=+\-@\t\r]/.test(v)?"'"+v:v; return /[",\n]/.test(String(v))?`"${String(v).replace(/"/g,'""')}"`:v; };
  const rows=filter(new URL(a.href).searchParams).reverse(), csv='﻿'+[COLS,...rows.map(m=>COLS.map(k=>m[k]))].map(r=>r.map(cell).join(',')).join('\r\n');
  const d=document.createElement('a'); d.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); d.download=`inner-circle-members-${iso(now()).slice(0,10)}.csv`; d.click(); },true);

/* ── the demo's own pages (outbox, unsubscribe) and its small notice ── */
const page=document.documentElement.dataset.demo;
addEventListener('DOMContentLoaded',()=>{
  const main=document.querySelector('main#demo');
  if(page==='outbox'){
    const n=new URLSearchParams(location.search).get('id'), m=n&&S.mail.find(x=>String(x.id)===n);
    if(m){ document.open(); document.write(m.html); document.close(); return; }
    main.innerHTML=`<h1>Outbox</h1><p>In this demo, emails stop here instead of being sent. Each browser has its own outbox. Newest first.</p>`+
      (S.mail.map(m=>`<p class="item"><a href="outbox/?id=${m.id}">${esc(m.subject)}</a><br>to ${esc(m.to)} · ${new Date(m.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</p>`).join('')||'<p>Nothing yet. Join the Inner Circle, or ask for a link on the Photos page.</p>')+
      `<p><a class="btn" href="./">Back to the Inner Circle</a></p><p><button class="ghost" type="button">Start the demo over</button></p>`;
    main.querySelector('.ghost').onclick=()=>{ if(confirm('Remove the demo members, emails and changes in this browser?')){ icDemoReset(); location.replace('outbox/'); } };
  }
  if(page==='unsubscribe'){
    const m=S.members.find(x=>String(x.id)===new URLSearchParams(location.search).get('u'));
    if(!m){ main.innerHTML='<h1>This page isn’t here.</h1><p>It may have moved.</p><a class="btn" href="./">Go to the Inner Circle</a>'; return; }
    main.innerHTML='<h1>Stop Inner Circle emails?</h1><p>You’ll stay a member and can still find your photos.</p><button type="button">Unsubscribe</button>';
    main.querySelector('button').onclick=()=>{ m.status='unsubscribed'; save(); main.innerHTML='<h1>You’re unsubscribed.</h1><p>No more Inner Circle emails. You’re still a member.</p><a class="btn" href="./">Back to the Inner Circle</a>'; };
  }
  if(!page){ const n=document.createElement('aside'); n.className='demo-note'; n.innerHTML=`<b>Demo</b><a href="outbox/">Outbox</a><a href="credits.html">Photo credits</a>`; document.body.append(n); }
  if(document.querySelector('#gate form')) document.querySelector('#gate form').insertAdjacentHTML('afterend','<p class="demo-hint">Demo: sign in with <b>admin@ridecentric.com</b>, then open the link from the <a href="outbox/">outbox</a>.</p>');
});
})();
