(function(){
'use strict';
const A='./assets/';
const CATS=[
 {id:'all',label:'صفحہ اول',icon:'pakistan'},{id:'breaking',label:'بریکنگ',icon:'breaking'},
 {id:'kpk',label:'خیبر پختونخوا',icon:'kpk'},{id:'sindh',label:'سندھ',icon:'pakistan'},
 {id:'balochistan',label:'بلوچستان',icon:'pakistan'},{id:'punjab',label:'پنجاب',icon:'pakistan'},
 {id:'districts',label:'اضلاع',icon:'districts'},
 {id:'pakistan',label:'پاکستان',icon:'pakistan'},{id:'politics',label:'سیاست',icon:'politics'},
 {id:'weather',label:'موسم',icon:'weather'},{id:'local',label:'مقامی',icon:'local'},
 {id:'opinion',label:'رائے',icon:'opinion'},{id:'education',label:'تعلیم',icon:'education'},
 {id:'sports',label:'کھیل',icon:'sports'}
];
const PH={kpk:'kpk-placeholder.jpg',districts:'kpk-placeholder.jpg',local:'kpk-placeholder.jpg',pakistan:'pakistan-placeholder.jpg',politics:'pakistan-placeholder.jpg'};
const DISTRICTS=['Peshawar','Mardan','Swat','Abbottabad','Kohat','Bannu','Dera Ismail Khan','Tank','North Waziristan','South Waziristan','Upper South Waziristan','Lower South Waziristan','Swabi','Charsadda','Mansehra','Chitral','Nowshera'];

/* NEWS is loaded from ./js/news.js before this file. */
const NEWS = Array.isArray(window.NEWS) ? window.NEWS : [];

/* ===== Section feeding: KPK aur Wafaq ===== */
const re=s=>new RegExp(s,'i');
const REGION=[
 ['kpk',re('خیبر پختونخوا|پختونخوا|پشاور|مردان|سوات|ایبٹ آباد|کوہاٹ|بنوں|وزیرستان|ڈیرہ اسماعیل|ٹانک|چترال|صوابی|چارسدہ|مانسہرہ|نوشہرہ|ضلع خیبر|\\b(kp|kpk|khyber|peshawar|mardan|swat|abbottabad|kohat|bannu|waziristan|chitral|swabi|charsadda|mansehra|nowshera|dera ismail)\\b')],
 ['sindh',re('سندھ|کراچی|حیدرآباد|سکھر|لاڑکانہ|\\b(sindh|karachi|hyderabad|sukkur|larkana)\\b')],
 ['balochistan',re('بلوچستان|کوئٹہ|گوادر|\\b(balochistan|quetta|gwadar)\\b')],
 ['punjab',re('پنجاب|لاہور|ملتان|فیصل آباد|راولپنڈی|\\b(punjab|lahore|multan|faisalabad|rawalpindi)\\b')],
 ['fed',re('اسلام آباد|وفاق|وزیراعظم|وزیر اعظم|صدر مملکت|قومی اسمبلی|سینیٹ|سپریم کورٹ|پاکستان|\\b(islamabad|federal|pakistan|pakistani|prime minister|pm shehbaz|national assembly|senate|supreme court)\\b')]
];
const TOPICS={
 breaking:re('دھماک|حملہ|جاں بحق|شہید|زلزلہ|فائرنگ|\\b(blast|attack|killed|martyred|earthquake|terror)'),
 politics:re('سیاست|سیاسی|اسمبلی|سینیٹ|انتخاب|تحریک انصاف|پی ٹی آئی|پیپلز پارٹی|مسلم لیگ|وزیراعلیٰ|\\b(assembly|senate|pti|pml|ppp|election|parliament|minister)\\b'),
 weather:re('موسم|بارش|برفباری|برف باری|دھند|سیلاب|سردی|\\b(weather|rain|rains|snow|snowfall|fog|flood|forecast)\\b'),
 education:re('تعلیم|یونیورسٹی|سکول|اسکول|کالج|امتحان|طلبہ|\\b(education|university|school|college|exam|students|hec)\\b'),
 opinion:re('اداریہ|کالم|\\b(editorial|op-ed|column)\\b')
};
const CITY=re('پشاور|مردان|سوات|ایبٹ آباد|کوہاٹ|بنوں|وزیرستان|ڈیرہ اسماعیل|ٹانک|چترال|صوابی|چارسدہ|مانسہرہ|نوشہرہ|\\b(peshawar|mardan|swat|abbottabad|kohat|bannu|waziristan|dera ismail|tank district|swabi|charsadda|mansehra|chitral|nowshera)\\b');
const match=t=>(REGION.find(r=>r[1].test(t))||[])[0];
function sectionsOf(n){
 const s=new Set([n.cat]),t=n.title+' '+(n.sum||'');
 const r=n.district||n.cat==='kpk'?'kpk':(n.region||match(n.title)||match(t));
 if(r==='kpk')s.add('kpk');
 else if(r==='fed')s.add('pakistan');
 else if(r)s.add(r);
 if(n.hint)s.add(n.hint);
 /* mauzu wale sections mein sirf KPK aur wafaq */
 if(r==='kpk'||r==='fed'){
  for(const k in TOPICS)if(TOPICS[k].test(t)||(k==='opinion'&&/\/(opinion|editorial)/i.test(n.sourceUrl||'')))s.add(k);
 }
 if(r==='kpk'){
  if(n.district||CITY.test(t))s.add('districts').add('local');
 }
 return s;
}
NEWS.forEach(n=>{n.secs=sectionsOf(n);});
/* Tarteeb: 1) KPK  2) Wafaq  3) baqi (har group mein pehle wali tarteeb) */
const rank=n=>n.secs.has('kpk')?0:n.secs.has('pakistan')?1:2;
NEWS.sort((a,b)=>rank(a)-rank(b));

/* Nayi khabrein: har minute check, badli hon to page taaza */
let seen=null;
async function checkNews(){
 if(document.hidden)return;
 try{
  const r=await fetch('./js/news.js',{cache:'no-cache'});if(!r.ok)return;
  const t=await r.text();
  if(seen===null)seen=t;
  else if(t!==seen&&!$('#q').value)location.reload();
 }catch(e){}
}
setTimeout(checkNews,0);setInterval(checkNews,60000);

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVG='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#e9e7e2"/><text x="50%" y="50%" fill="#8a909b" font-family="sans-serif" font-size="24" text-anchor="middle">Frontier Today</text></svg>');
const phFor=c=>A+'placeholders/'+(PH[c]||'news-placeholder.jpg');
const iconOf=id=>A+'icons/'+id+'.png';
const label=id=>(CATS.find(c=>c.id===id)||{}).label||id;
const state={cat:'all',q:'',limit:12};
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
   else if(s==='1'){im.dataset.step='2';im.src=A+'placeholders/news-placeholder.jpg';}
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
  return !q||(n.title+' '+n.sum+' '+label(n.cat)+' '+(n.district||'')).toLowerCase().includes(q);
 });
}
function srcLink(n){
 if(!n.sourceUrl||!/^https?:\/\//i.test(n.sourceUrl))return '';
 const t=n.linkText||(n.lang==='en'?'Read the full story at the original source →':'مکمل خبر کے لیے اصل ماخذ کا لنک دیکھیں ←');
 return `<a class="src-link" dir="auto" href="${esc(n.sourceUrl)}" target="_blank" rel="noopener noreferrer nofollow" style="display:inline-block;margin:8px 0 0;padding:6px 12px;background:#0a1f3d;color:#fff;border-radius:6px;font-size:.85rem;text-decoration:none">${esc(t)}</a>`;
}
function card(n){
 const poster=n.video?A+'placeholders/video-placeholder.jpg':n.img;
 return `<article class="card" tabindex="0" data-id="${n.id}">
  ${poster?`<div class="${n.video?'video':''}">${img(poster,n.title,n.cat)}</div>`:''}
  <div class="card-body">
   <span class="tag">${esc(label(n.cat))}</span>
   <h3 dir="auto">${esc(n.title)}</h3><p dir="auto">${esc(n.sum)}</p>
   <div class="by"><span class="meta">${esc(n.author)}</span><span class="meta">${esc(n.time)}</span></div>
  </div></article>`;
}
function renderTabs(){
 $('#tabList').innerHTML=CATS.map(c=>`<button class="tab" role="tab" aria-selected="${c.id===state.cat}" data-cat="${c.id}">${c.label}</button>`).join('');
 wire($('#tabList'));
}
function renderHero(){
 const news=NEWS.filter(n=>n.cat!=='opinion');
 const m=news.find(n=>n.img)||news[0];
 if(!m){top=[];$('#heroSection').innerHTML='';return;}
 const rest=news.filter(n=>n!==m&&n.img).slice(0,2);
 top=[m,...rest];
 $('#heroSection').innerHTML=`<article class="hero-main" tabindex="0" data-id="${m.id}">${img(m.img,m.title,m.cat)}
  <div><span class="kicker">${esc(label(m.cat))}</span>
  <h1 dir="auto">${esc(m.title)}</h1><p dir="auto">${esc(m.sum)}</p><p class="meta">${esc(m.author)}، ${esc(m.time)}</p></div></article>
  <div class="hero-side">${rest.map(card).join('')}</div>`;
 wire($('#heroSection'));
}
function renderList(){
 const home=state.cat==='all'&&!state.q.trim();
 $('#heroSection').hidden=!home;
 const list=filtered().filter(n=>(n.cat!=='opinion'||state.cat==='opinion'||state.q)&&!(home&&top.includes(n)));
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
 const br=NEWS.filter(n=>n.secs.has('breaking')).slice(0,6);
 $('.ticker').hidden=!br.length;
 $('#tickerMove').innerHTML=br.map(n=>`<a href="#" data-id="${n.id}">${esc(n.title)}</a>`).join('');
 $('#districts').innerHTML=DISTRICTS.map(d=>`<button class="chip" data-d="${d}">${d}</button>`).join('');
 const ops=NEWS.filter(n=>n.secs.has('opinion')).slice(0,5);
 $('.editorial').hidden=!ops.length;
 $('#opinions').innerHTML=ops.map(n=>`<div class="op" data-id="${n.id}"><div><h3 dir="auto">${esc(n.title)}</h3><span>${esc(n.author)}</span></div></div>`).join('');
 $('#today').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('#yr').textContent=new Date().getFullYear();
}
function setCat(c){state.cat=c;state.limit=12;renderTabs();renderList();$('#tabs').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');}

document.addEventListener('click',e=>{
 if(e.target.closest('a.src-link'))return; /* asal source link: naye tab mein khulne dein */
 const t=e.target.closest('.tab');if(t)return setCat(t.dataset.cat);
 const g=e.target.closest('[data-go]');if(g){setCat(g.dataset.go);return scrollTo(0,0);}
 const d=e.target.closest('.chip[data-d]');if(d){state.q=d.dataset.d;$('#q').value=state.q;return setCat('all');}
 if(e.target.closest('a[data-id]'))e.preventDefault();
 const c=e.target.closest('[data-id]');
if(c)location.href='article.html?id='+c.dataset.id;
});
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();state.q=$('#q').value;renderList();});
$('#q').addEventListener('input',e=>{state.q=e.target.value;renderList();});
$('#more').addEventListener('click',()=>{state.limit+=12;renderList();});
$('#burger').addEventListener('click',()=>{const o=$('#tabs').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o);});

renderTabs();renderHero();renderStatic();renderList();wire();
})();
