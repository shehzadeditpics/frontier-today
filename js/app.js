(function(){
'use strict';
const A='./assets/';
const CATS=[
 {id:'all',label:'صفحہ اول'},
 {id:'breaking',label:'بریکنگ'},
 {id:'pakistan',label:'پاکستان'},
 {id:'world',label:'دنیا'},
 {id:'sports',label:'کھیل'},
 {id:'entertainment',label:'انٹرٹینمنٹ'},
 {id:'business',label:'کاروبار'},
 {id:'health',label:'صحت'},
 {id:'crime',label:'جرائم'},
 {id:'scitech',label:'سائنس و ٹیکنالوجی'},
 {id:'amazing',label:'حیرت انگیز'},
 {id:'factcheck',label:'فیکٹ چیک'},
 {id:'blog',label:'بلاگ'}
];
const PH={pakistan:'pakistan-placeholder.svg'};

/* NEWS is loaded from ./js/news.js (Geo/ARY feed) + ./js/manual.js before
   this file. Admin ki apni khabrain admin-news.json se aa kar sab se
   oopar judti hain (48 ghante, phir auto-expire). */
let NEWS = Array.isArray(window.NEWS) ? window.NEWS : [];
const H48=48*60*60*1000;
function computeSecs(n){
 n.secs=new Set([n.cat]);
 /* Sirf asal Geo/ARY khabar hi geo/ary hisse mein gini jaye —
    apni (Frontier Today) khabar ghalti se ARY mein nahi jayegi. */
 if(n.sourceName==='جیو نیوز')n.secs.add('geo');
 else if(n.sourceName==='اے آر وائی نیوز')n.secs.add('ary');
 if(n.type==='Breaking News'||n.cat==='breaking')n.secs.add('breaking');
 else if(n.ts&&Date.now()/1000-n.ts<6*3600&&/دھماک|حملہ|زلزلہ|جاں بحق|شہید|بریکنگ/.test(n.title))n.secs.add('breaking');
}
NEWS.forEach(computeSecs);

/* Nayi khabrein: har 5 minute sirf HEAD check (poori news.js file
   dobara download nahi hoti). ETag/Last-Modified badla ho tab hi
   page taaza hota hai; search likhi ho to reload nahi hota. */
let seenTag=null;
async function checkNews(){
 if(document.hidden)return;
 try{
  const r=await fetch('./js/news.js',{method:'HEAD',cache:'no-cache'});if(!r.ok)return;
  const tag=r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length');
  if(!tag)return;
  if(seenTag===null)seenTag=tag;
  else if(tag!==seenTag&&!$('#q').value)location.reload();
 }catch(e){}
}
setTimeout(checkNews,0);setInterval(checkNews,300000);

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVG='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#e9e7e2"/><text x="50%" y="50%" fill="#8a909b" font-family="sans-serif" font-size="24" text-anchor="middle">Frontier Today</text></svg>');
const phFor=c=>A+'placeholders/'+(PH[c]||'news-placeholder.svg');
const iconOf=id=>A+'icons/'+id+'.png';
const label=id=>(CATS.find(c=>c.id===id)||{}).label||id;
const state={cat:'all',q:'',limit:30};
const link=n=>`href="article.html?id=${encodeURIComponent(n.id)}"`;
let top=[];

function img(src,alt,cat){return `<img src="${esc(src||phFor(cat))}" alt="${esc(alt||'')}" loading="lazy" data-cat="${esc(cat||'')}">`;}

/* Fallback chain: image -> category placeholder -> news placeholder -> inline SVG. Logo -> text wordmark. Icon -> hidden. */
function wire(root){
 (root||document).querySelectorAll('img').forEach(im=>{
  if(im.dataset.wired)return;im.dataset.wired=1;
  const fail=()=>{
   const f=im.dataset.fallback,s=im.dataset.step||'0';
   if(f==='logo'||f==='logo-white'){const t=document.createElement('span');t.className='brand-text';t.innerHTML='Frontier <b>Today</b>';if(f==='logo-white')t.style.color='#fff';im.replaceWith(t);return;}
   if(f==='icon'){im.style.visibility='hidden';return;}
   if(f==='author'){if(s==='0'){im.dataset.step='2';im.src=SVG;}return;}
   if(s==='0'){im.dataset.step='1';im.src=phFor(im.dataset.cat);}
   else if(s==='1'){im.dataset.step='2';im.src=A+'placeholders/news-placeholder.svg';}
   else if(s==='2'){im.dataset.step='3';im.src=SVG;}
  };
  im.addEventListener('error',fail);
  if(im.complete&&im.naturalWidth===0)fail();
 });
}

function filtered(){
 const q=state.q.trim().toLowerCase();
 return NEWS.filter(n=>{
  if(state.cat!=='all'&&!n.secs.has(state.cat))return false;
  return !q||(n.title+' '+n.sum+' '+label(n.cat)+' '+(n.sourceName||'')).toLowerCase().includes(q);
 });
}
function srcLink(n){return "";}
function card(n){
 const poster=n.video?A+'placeholders/video-placeholder.svg':n.img;
 return `<a class="card" ${link(n)}>
  ${poster?`<div class="${n.video?'video':''}">${img(poster,n.title,n.cat)}</div>`:''}
  <div class="card-body">
   <span class="tag">${esc(label(n.cat))}</span>
   <h3 dir="auto">${esc(n.title)}</h3><p dir="auto">${esc(n.sum)}</p>
   <div class="by"><span class="meta">${esc(n.time)}</span><span class="meta">${esc(n.sourceName||n.author||'')}</span></div>
  </div></a>`;
}
function renderTabs(){
 const visible=CATS.filter(c=>c.id==='all'||NEWS.some(n=>n.secs.has(c.id)));
 if(!visible.some(c=>c.id===state.cat))state.cat='all';
 $('#tabList').innerHTML=visible.map(c=>`<button class="tab" role="tab" aria-selected="${c.id===state.cat}" data-cat="${c.id}">${c.label}</button>`).join('');
 wire($('#tabList'));
}
function renderHero(){
 const news=[...NEWS];
 const m=news.find(n=>n.img)||news[0];
 if(!m){top=[];$('#heroSection').innerHTML='';return;}
 const rest=news.filter(n=>n!==m&&n.img).slice(0,2);
 top=[m,...rest];
 $('#heroSection').innerHTML=`<a class="hero-main" ${link(m)}>${img(m.img,m.title,m.cat)}
  <div><span class="kicker">${esc(label(m.cat))}</span>
  <h1 dir="auto">${esc(m.title)}</h1><p dir="auto">${esc(m.sum)}</p><p class="meta">${esc(m.author)}، ${esc(m.time)}</p></div></a>
  <div class="hero-side">${rest.map(card).join('')}</div>`;
 wire($('#heroSection'));
}
function renderList(){
 const home=state.cat==='all'&&!state.q.trim();
 $('#heroSection').hidden=!home;
 const list=filtered().filter(n=>!(home&&top.includes(n)));
 $('#listTitle').textContent=state.cat==='all'?'تازہ خبریں':label(state.cat);
 $('#count').textContent=list.length+' خبریں';
 $('#grid').innerHTML=list.slice(0,state.limit).map(card).join('');
 $('#empty').hidden=list.length>0;
 $('#more').hidden=list.length<=state.limit;
 wire($('#grid'));
 renderSections();
}
function renderSections(){
 const box=$('#sections');
 box.hidden=!(state.cat==='all'&&!state.q.trim());
 box.innerHTML=CATS.filter(c=>c.id!=='all').map(c=>{
  const list=NEWS.filter(n=>n.secs.has(c.id));
  if(!list.length)return '';
  return `<section class="block" id="sec-${c.id}"><div class="sec-head"><h2>${c.label}</h2>${list.length?`<button type="button" class="chip tab-link" data-go="${c.id}">سب دیکھیں (${list.length})</button>`:''}</div>
  ${list.length?`<div class="news-block">${list.slice(0,5).map(card).join('')}</div>`:'<p class="empty">اس وقت اس حصے میں کوئی خبر نہیں۔</p>'}</section>`;
 }).join('');
 wire(box);
}
function renderStatic(){
 const br=NEWS.slice(0,15);
 $('.ticker').hidden=!br.length;
 $('#tickerMove').innerHTML=br.map(n=>`<a ${link(n)}>${esc(n.title)}</a>`).join('');
 $('#tickerMove').style.animationDuration='150s';
 $('#today').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const newest=Math.max(0,...NEWS.map(n=>n.ts||0));
 const upd=$('#updated');
 if(upd&&newest)upd.textContent='آخری اپڈیٹ: '+new Date(newest*1000).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true});
 $('#yr').textContent=new Date().getFullYear();
}
function setCat(c){state.cat=c;state.limit=30;renderTabs();renderList();$('#tabs').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');}

document.addEventListener('click',e=>{
 const t=e.target.closest('.tab');if(t)return setCat(t.dataset.cat);
 const g=e.target.closest('[data-go]');if(g){setCat(g.dataset.go);scrollTo(0,0);}
});
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();state.q=$('#q').value;renderList();});
$('#q').addEventListener('input',e=>{state.q=e.target.value;renderList();});
$('#more').addEventListener('click',()=>{state.limit+=30;renderList();});
$('#burger').addEventListener('click',()=>{const o=$('#tabs').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o);});


/* ===== Admin panel (#admin) — Pas-e-Parda wala tareeqa =====
   Apni khabar admin-news.json mein save hoti hai (bot sirf js/news.js
   chherta hai, is file ko kabhi nahi), sab visitors ko dikhti hai,
   48 ghante sab se oopar, phir khud hat jati hai. Publish Methue ke
   apne fine-grained GitHub token se hota hai jo sirf isi phone ke
   browser mein save hota hai — chat mein kabhi nahi. */
const REPO='shehzadeditpics/frontier-today';
let adminItems=[];
function adminToItem(n){
 return {id:n.id,cat:n.cat||'pakistan',type:n.type||'News',title:n.title,
  sum:String(n.text||'').split(/\n+/)[0].slice(0,220),
  body:String(n.text||'').replace(/\n+/g,'|'),img:n.img||'',
  author:'Frontier Today Desk',sourceName:'Frontier Today',
  time:new Date(n.createdAt).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}),
  ts:Math.floor(n.createdAt/1000),admin:true,createdAt:n.createdAt};
}
async function loadAdmin(){
 try{
  const r=await fetch('./admin-news.json',{cache:'no-cache'});if(!r.ok)return;
  const list=await r.json();if(!Array.isArray(list))return;
  adminItems=list.filter(n=>n&&typeof n.title==='string'&&Number.isFinite(n.createdAt)&&Date.now()-n.createdAt<=H48)
   .sort((a,b)=>b.createdAt-a.createdAt);
  if(adminItems.length){
   const items=adminItems.map(adminToItem);items.forEach(computeSecs);
   NEWS=items.concat(NEWS.filter(n=>!n.admin));
   renderTabs();renderHero();renderStatic();renderList();
  }
  renderAdminList();
 }catch(e){}
}
const b64encode=s=>btoa(unescape(encodeURIComponent(s)));
const b64decode=s=>decodeURIComponent(escape(atob(s.replace(/\s/g,''))));
function getToken(){try{return localStorage.getItem('ft-token')||''}catch(e){return''}}
function adminStatus(t){const el=$('#adminStatus');if(el)el.textContent=t;}
async function ghAdminFile(token){
 const r=await fetch('https://api.github.com/repos/'+REPO+'/contents/admin-news.json',
  {headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
 if(!r.ok)throw new Error('GitHub '+r.status);
 const j=await r.json();let list=[];
 try{list=JSON.parse(b64decode(j.content))}catch(e){}
 return {sha:j.sha,list:Array.isArray(list)?list:[]};
}
async function ghSaveAdmin(token,list,sha,msg){
 const r=await fetch('https://api.github.com/repos/'+REPO+'/contents/admin-news.json',{
  method:'PUT',
  headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
  body:JSON.stringify({message:msg,content:b64encode(JSON.stringify(list,null,1)),sha:sha,branch:'main'})});
 if(!r.ok)throw new Error('GitHub '+r.status);
}
function renderAdminList(){
 const box=$('#adminList');if(!box)return;
 box.innerHTML=adminItems.length
  ? '<p class="meta"><b>Aapki live news ('+adminItems.length+'):</b></p>'+adminItems.map(n=>
     '<p class="meta" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span dir="auto">'+esc(n.title)+'</span><button type="button" class="chip" data-del="'+esc(n.id)+'">Hatao</button></p>').join('')
  : '<p class="meta">Abhi aapki koi news live nahi.</p>';
}
async function publishNews(e){
 e.preventDefault();
 const title=$('#aTitle').value.trim(),text=$('#aText').value.trim(),img=$('#aImg').value.trim();
 if(title.length<5)return adminStatus('Title kam az kam 5 characters likhen.');
 if(text.length<10)return adminStatus('News detail kam az kam 10 characters likhen.');
 if(img&&!/^https:\/\//i.test(img))return adminStatus('Image URL https:// se shuru karein, ya khali chhor dein.');
 const token=$('#aToken').value.trim()||getToken();
 if(!token)return adminStatus('Pehle GitHub Token likhen (sirf pehli dafa).');
 try{
  adminStatus('Publish ho rahi hai...');
  const got=await ghAdminFile(token);
  const fresh=got.list.filter(n=>n&&Number.isFinite(n.createdAt)&&Date.now()-n.createdAt<=H48);
  fresh.unshift({id:'a'+Date.now(),type:$('#aType').value,cat:$('#aCat').value,title:title,text:text,img:img,createdAt:Date.now()});
  await ghSaveAdmin(token,fresh,got.sha,'Admin news: '+title.slice(0,60));
  try{localStorage.setItem('ft-token',token)}catch(err){}
  e.target.reset();
  adminStatus('News publish ho gayi — sab visitors ko dikhegi, 48 ghante top par. Page kuch seconds mein taaza hoga.');
  setTimeout(()=>location.reload(),4000);
 }catch(err){adminStatus('Publish nahi hui — token check karein ('+err.message+')');}
}
async function deleteAdmin(id){
 const token=getToken()||($('#aToken')?$('#aToken').value.trim():'');
 if(!token)return adminStatus('Pehle GitHub Token likhen.');
 try{
  adminStatus('Hata raha hon...');
  const got=await ghAdminFile(token);
  const next=id?got.list.filter(n=>n.id!==id):[];
  await ghSaveAdmin(token,next,got.sha,id?'Admin news hatayi':'Admin news saaf');
  adminStatus('Ho gaya — page taaza ho raha hai.');
  setTimeout(()=>location.reload(),3000);
 }catch(err){adminStatus('Nahi hata — token check karein ('+err.message+')');}
}
function showAdmin(){
 const p=$('#admin');if(!p)return;
 if(location.hash==='#admin'){p.hidden=false;p.scrollIntoView({behavior:'smooth'});}
}
window.addEventListener('hashchange',showAdmin);
document.addEventListener('click',e=>{
 const d=e.target.closest('[data-del]');if(d)deleteAdmin(d.dataset.del);
});
const adminForm=$('#adminForm');
if(adminForm)adminForm.addEventListener('submit',publishNews);
const clearBtn=$('#clearBtn');
if(clearBtn)clearBtn.addEventListener('click',()=>deleteAdmin(null));
if(getToken()&&$('#aToken'))$('#aToken').placeholder='GitHub Token save hai — dobara likhne ki zaroorat nahi';

renderTabs();renderHero();renderStatic();renderList();wire();showAdmin();loadAdmin();
})();
