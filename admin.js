/* Inner Circle admin: members, events and benefits. Every request is checked again on the server. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const when=t=>t?new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'—';
async function call(path,body,raw){
  const o=raw?{method:'POST',headers:{'Content-Type':raw.type},body:raw}:body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{};
  try{ const r=await fetch('api/'+path,o), j=await r.json().catch(()=>({})); if(r.status===401){ gate(); throw new Error('signin'); } return [r.status,j]; }
  catch(e){ if(e.message==='signin') throw e; return [0,{}]; } }
const say=(el,text,bad)=>{ el.textContent=text; el.classList.toggle('bad',!!bad); };

/* signing in: a link by email, like members */
function gate(){ $$('main').forEach(m=>m.hidden=m.id!=='gate'); $('nav').hidden=$('#out').hidden=true; }
$('#gate form').addEventListener('submit',async e=>{ e.preventDefault(); const b=$('button',e.target); b.disabled=true;
  const [s]=await call('admin/signin',{email:e.target.email.value}); b.disabled=false;
  say($('#gate .msg'),s===200?'If that address is on the staff list, a sign-in link is on its way.':s===429?'Too many tries. Wait a few minutes.':'Something went wrong. Try again.',s!==200); });
$('#out').addEventListener('click',async()=>{ await call('logout',{}); location.replace('admin'); });

function tab(name){ $$('main').forEach(m=>m.hidden=m.id!==name); $$('nav button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.tab===name)); ({members,events,benefits})[name](); }
$$('nav button').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));

/* members */
const filter=$('#filter');
async function members(){ const q=new URLSearchParams(new FormData(filter)); for(const [k,v] of [...q]) if(!v) q.delete(k);
  $('#csv').href='api/admin/members.csv'+(q+''?'?'+q:''); const [s,j]=await call('admin/members?'+q); if(s!==200) return say($('.count'),'Could not load members.',true);
  const sel=filter.src, keep=sel.value; sel.innerHTML='<option value="">All sources</option>'+j.sources.map(x=>`<option>${esc(x)}</option>`).join(''); sel.value=keep;
  const n=x=>`${x} member${x===1?'':'s'}`; say($('.count'),j.found===j.total?n(j.total):`${j.found} of ${n(j.total)}`+(j.rows.length<j.found?` (first ${j.rows.length} shown; the CSV has all)`:''));
  $('#members tbody').innerHTML=j.rows.map(r=>`<tr><td>${r.member_no}</td><td class="wrap">${esc(r.first_name)} ${esc(r.last_name)}</td><td>${esc(r.email)}${r.personal_domain?' <span class="tag">personal</span>':''}</td>
    <td>${esc(r.src||r.utm_source||'—')}</td><td>${when(r.joined_at)}</td><td>${when(r.last_login_at)}</td><td>${r.status==='active'?'Active':'Unsubscribed'}</td>
    <td><button class="ghost" type="button" data-resend="${r.id}">Resend access email</button></td></tr>`).join('')||'<tr><td colspan="8">No members match.</td></tr>'; }
filter.addEventListener('submit',e=>{ e.preventDefault(); members(); });
$('#members tbody').addEventListener('click',async e=>{ const b=e.target.closest('[data-resend]'); if(!b) return; b.disabled=true; const [s]=await call('admin/resend',{id:+b.dataset.resend}); b.textContent=s===200?'Sent':'Failed, try again'; b.disabled=s===200; });

/* events */
const ef=$('#event'); let all=[], editing=null;
async function events(){ const [s,j]=await call('admin/events'); all=s===200?j:[]; ef.hidden=true;
  $('#list').innerHTML=all.map((e,i)=>`<button type="button" data-i="${i}"><img src="${esc(e.cover)}" alt=""><span><b>${esc(e.name)}</b>${esc(e.date)} · ${e.published?'Published':'Draft'}</span></button>`).join('')||'<p class="tag">No events yet.</p>'; }
const pics=(id,list)=>{ $('#'+id).innerHTML=list.map((u,i)=>`<figure><img src="${esc(u)}" alt=""><button type="button" data-drop="${i}" aria-label="Remove">×</button></figure>`).join(''); $('#'+id).list=list; };
function open(e){ editing=e; ef.hidden=false; const f=ef.elements; f.name.value=e?.name||''; f.slug.value=e?.slug||''; f.date.value=e?.date||''; f.gallery.value=e?.gallery||''; f.published.checked=!!e?.published;
  pics('cover',e?.cover?[e.cover]:[]); pics('previews',e?.previews||[]); $('#delete').hidden=!e; say($('.msg',ef),''); f.slug.dataset.auto=e?'':'1'; ef.scrollIntoView({behavior:'smooth'}); }
$('#list').addEventListener('click',e=>{ const b=e.target.closest('[data-i]'); if(b) open(all[b.dataset.i]); });
$('#new').addEventListener('click',()=>open(null)); $('#cancel').addEventListener('click',()=>ef.hidden=true);
ef.name.addEventListener('input',()=>{ if(ef.slug.dataset.auto) ef.slug.value=ef.name.value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60); });
ef.slug.addEventListener('input',()=>ef.slug.dataset.auto='');
$$('.thumbs').forEach(t=>t.addEventListener('click',e=>{ const b=e.target.closest('[data-drop]'); if(b){ t.list.splice(+b.dataset.drop,1); pics(t.id,t.list); } }));
// photos are made smaller in the browser before they are sent (longest side 2000 px), so pages stay quick
async function shrink(file){ const bmp=await createImageBitmap(file), k=Math.min(1,2000/Math.max(bmp.width,bmp.height)), c=document.createElement('canvas'); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height); return new Promise(r=>c.toBlob(r,'image/jpeg',.86)); }
$$('input[type=file]').forEach(inp=>inp.addEventListener('change',async()=>{ const id=inp.dataset.for, msg=$('.msg',ef); say(msg,'Uploading…');
  for(const file of inp.files){ try{ const [s,j]=await call('admin/upload',null,await shrink(file)); if(s!==200) throw 0; const list=id==='cover'?[j.url]:[...$('#'+id).list,j.url]; pics(id,list); }catch(e){ if(e.message==='signin') return; return say(msg,`Could not upload ${file.name}. Use a JPEG or PNG photo.`,true); } }
  inp.value=''; say(msg,''); }));
ef.addEventListener('submit',async e=>{ e.preventDefault(); const f=ef.elements, msg=$('.msg',ef);
  const body={id:editing?.id,name:f.name.value,slug:f.slug.value,date:f.date.value,gallery:f.gallery.value.trim(),published:f.published.checked,cover:$('#cover').list[0]||'',previews:$('#previews').list};
  const [s,j]=await call('admin/events',body); if(s===200){ await events(); return; }
  const names={slug:'the address is taken or has characters other than a–z, 0–9 and -',name:'the name is missing',date:'the date is missing',cover:'the cover photo',previews:'a preview photo',gallery:'the Dropbox link must start with https://'};
  say(msg,j.fields?'Check: '+j.fields.map(k=>names[k]).join('; ')+'.':'Could not save. Try again.',true); });
$('#delete').addEventListener('click',async()=>{ if(!editing||!confirm(`Delete “${editing.name}”? Members will no longer see it.`)) return; await call('admin/events/delete',{id:editing.id}); events(); });

/* benefits */
const perks=$('#perks');
const row=b=>`<div class="row"><input data-k="title" value="${esc(b.title)}" placeholder="Title" maxlength="80" required><input data-k="text" value="${esc(b.text)}" placeholder="One line" maxlength="200">
  <input data-k="image" value="${esc(b.image)}" placeholder="Picture (assets/… or https://…)"><label class="check"><input type="checkbox" data-k="visible"${b.visible!==false?' checked':''}> Shown</label>
  <span><button class="ghost" type="button" data-move="-1" aria-label="Move up">↑</button><button class="ghost" type="button" data-move="1" aria-label="Move down">↓</button><button class="ghost" type="button" data-remove aria-label="Remove">×</button></span></div>`;
async function benefits(){ const [s,j]=await call('admin/benefits'); if(s!==200) return; $$('[data-group]',perks).forEach(g=>g.innerHTML=j.filter(b=>b.group===g.dataset.group).map(row).join('')); say($('.msg',perks),''); }
perks.addEventListener('click',e=>{ const b=e.target; const r=b.closest('.row');
  if(b.dataset.add) $(`[data-group=${b.dataset.add}]`,perks).insertAdjacentHTML('beforeend',row({title:'',text:'',image:''}));
  else if(b.dataset.move&&r){ const o=+b.dataset.move<0?r.previousElementSibling:r.nextElementSibling; if(o) +b.dataset.move<0?o.before(r):o.after(r); }
  else if('remove' in b.dataset&&r) r.remove(); });
perks.addEventListener('submit',async e=>{ e.preventDefault(); const items=$$('[data-group]',perks).flatMap(g=>$$('.row',g).map(r=>({group:g.dataset.group,title:$('[data-k=title]',r).value,text:$('[data-k=text]',r).value,image:$('[data-k=image]',r).value.trim(),visible:$('[data-k=visible]',r).checked})));
  const [s]=await call('admin/benefits',{items}); say($('.msg',perks),s===200?'Saved. The landing page shows the new list now.':'Could not save: every row needs a title, and pictures must start with assets/, uploads/ or https://.',s!==200); });

/* start */
(async()=>{ const q=new URLSearchParams(location.search); $('.expired').hidden=q.get('link')!=='expired'; if(q.has('link')) history.replaceState(null,'','admin');
  try{ const [m,j]=await call('me'); if(m!==200||!j.staff) return gate(); const [s]=await call('admin/members'); if(s!==200) return gate(); $('nav').hidden=$('#out').hidden=false; tab('members'); }catch{} })(); // not signed in: call() has already shown the sign-in form
