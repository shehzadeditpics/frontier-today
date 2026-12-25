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

const DUR={Peshawar:'پشاور',Mardan:'مردان',Swat:'سوات',Abbottabad:'ایبٹ آباد',Kohat:'کوہاٹ',Bannu:'بنوں','Dera Ismail Khan':'ڈیرہ اسماعیل خان',Tank:'ٹانک','North Waziristan':'شمالی وزیرستان','South Waziristan':'جنوبی وزیرستان','Upper South Waziristan':'اپر جنوبی وزیرستان','Lower South Waziristan':'لوئر جنوبی وزیرستان',Swabi:'صوابی',Charsadda:'چارسدہ',Mansehra:'مانسہرہ',Chitral:'چترال',Nowshera:'نوشہرہ'};

/* NEWS is loaded from ./js/news.js before this file. */
const NEWS = Array.isArray(window.NEWS) ? window.NEWS : [];
const WEATHER=[['موسم کی تازہ صورتحال','محکمہ موسمیات کی سرکاری پیش گوئی ملاحظہ کریں']];

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVG='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#e9e7e2"/><text x="50%" y="50%" fill="#8a909b" font-family="sans-serif" font-size="24" text-anchor="middle">Frontier Today</text></svg>');
const phFor=c=>A+'placeholders/'+(PH[c]||'news-placeholder.jpg');
const iconOf=id=>A+'icons/'+id+'.png';
const label=id=>(CATS.find(c=>c.id===id)||{}).label||id;
const state={cat:'all',q:''};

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
  if(state.cat!=='all'&&n.cat!==state.cat&&!(state.cat==='kpk'&&n.cat==='districts'))return false;
  return !q||(n.title+' '+n.sum+' '+label(n.cat)+' '+(n.district||'')+' '+(DUR[n.district]||'')).toLowerCase().includes(q);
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
  <div class="${n.video?'video':''}">${img(poster,n.title,n.cat)}</div>
  <div class="card-body">
   <span class="tag"><img src="${iconOf(n.cat)}" alt="" data-fallback="icon">${esc(label(n.cat))}</span>
   <h3 dir="auto">${esc(n.title)}</h3><p dir="auto">${esc(n.sum)}</p>${srcLink(n)}
   <div class="by"><img src="${A}placeholders/author-placeholder.png" alt="" data-fallback="author"><span class="meta">${esc(n.author)} &middot; ${esc(n.time)}</span></div>
  </div></article>`;
}
function renderTabs(){
 $('#tabList').innerHTML=CATS.map(c=>`<button class="tab" role="tab" aria-selected="${c.id===state.cat}" data-cat="${c.id}"><img src="${iconOf(c.icon)}" alt="" data-fallback="icon">${c.label}</button>`).join('');
 wire($('#tabList'));
}
function renderHero(){
 const featured=NEWS.filter(n=>n.hero);
 if(!featured.length){$('#heroSection').innerHTML='<p class="empty">اس وقت نمایاں خبر دستیاب نہیں۔</p>';return;}
 const [m,...rest]=featured;
 $('#heroSection').innerHTML=`<article class="hero-main" data-id="${m.id}">${img(m.img,m.title,m.cat)}
  <div><span class="kicker"><img src="${iconOf(m.cat)}" alt="" data-fallback="icon">${esc(label(m.cat))}</span>
  <h1 dir="auto">${esc(m.title)}</h1><p dir="auto">${esc(m.sum)}</p>${srcLink(m)}<p class="meta">${esc(m.author)} &middot; ${esc(m.time)}</p></div></article>
  <div class="hero-side">${rest.map(card).join('')}</div>`;
 wire($('#heroSection'));
}
function renderList(){
 const list=filtered().filter(n=>n.cat!=='opinion'||state.cat==='opinion'||state.q);
 $('#listTitle').textContent=state.cat==='all'?'تازہ ترین':label(state.cat);
 $('#count').textContent=list.length+' خبریں';
 $('#grid').innerHTML=list.map(card).join('');
 $('#empty').hidden=list.length>0;
 wire($('#grid'));
}
function renderStatic(){
 const br=NEWS.filter(n=>n.cat==='breaking'||n.hero);
 $('#tickerMove').innerHTML=br.map(n=>`<a href="#" data-id="${n.id}">${esc(n.title)}</a>`).join('');
 $('#breakingLine').textContent=(NEWS.find(n=>n.cat==='breaking')||NEWS[0]).title;
 $('#weather').innerHTML=WEATHER.map(w=>`<li><strong>${w[0]}</strong><span>${w[1]}</span></li>`).join('');
 $('#districts').innerHTML=DISTRICTS.map(d=>`<button class="chip" data-d="${d}">${DUR[d]||d}</button>`).join('');
 $('#most').innerHTML=NEWS.filter(n=>n.cat!=='opinion').slice(0,5).map(n=>`<li><a href="#" data-id="${n.id}">${esc(n.title)}</a></li>`).join('');
 $('#opinions').innerHTML=NEWS.filter(n=>n.cat==='opinion').map(n=>`<div class="op" data-id="${n.id}"><img src="${A}placeholders/author-placeholder.png" alt="" data-fallback="author"><div><h3>${esc(n.title)}</h3><span>${esc(n.author)}</span></div></div>`).join('');
 $('#today').textContent=new Date().toLocaleDateString('ur-PK',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('#yr').textContent=new Date().getFullYear();
}
function setCat(c){state.cat=c;renderTabs();renderList();$('#tabs').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');}

document.addEventListener('click',e=>{
 if(e.target.closest('a.src-link'))return; /* asal source link: naye tab mein khulne dein */
 const t=e.target.closest('.tab');if(t)return setCat(t.dataset.cat);
 const d=e.target.closest('.chip');if(d){state.q=DUR[d.dataset.d]||d.dataset.d;$('#q').value=state.q;return setCat('all');}
 if(e.target.closest('a[data-id]'))e.preventDefault();
 const c=e.target.closest('[data-id]');
if(c)location.href='article.html?id='+c.dataset.id;
});
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();state.q=$('#q').value;renderList();});
$('#q').addEventListener('input',e=>{state.q=e.target.value;renderList();});
$('#burger').addEventListener('click',()=>{const o=$('#tabs').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o);});

renderTabs();renderHero();renderStatic();renderList();wire();
})();
