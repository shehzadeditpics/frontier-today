(function(){
'use strict';
const A='./assets/';
const CATS=[
 {id:'all',label:'صفحہ اول'},
 {id:'breaking',label:'بریکنگ'},
 {id:'geo',label:'جیو نیوز'},
 {id:'ary',label:'اے آر وائی'},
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
const PH={pakistan:'pakistan-placeholder.jpg'};

/* NEWS is loaded from ./js/news.js before this file. */
const NEWS = Array.isArray(window.NEWS) ? window.NEWS : [];

NEWS.forEach(n=>{
 n.secs=new Set([n.cat,n.sourceName==='جیو نیوز'?'geo':'ary']);
 if(Date.now()/1000-n.ts<6*3600&&/دھماک|حملہ|زلزلہ|جاں بحق|شہید|بریکنگ/.test(n.title))n.secs.add('breaking');
});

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
const state={cat:'all',q:'',limit:30};
const link=n=>`href="${esc(/^https?:\/\//i.test(n.sourceUrl||'')?n.sourceUrl:'article.html?id='+n.id)}" target="_blank" rel="noopener noreferrer"`;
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
  return !q||(n.title+' '+n.sum+' '+label(n.cat)+' '+(n.sourceName||'')).toLowerCase().includes(q);
 });
}
function srcLink(n){
 if(!n.sourceUrl||!/^https?:\/\//i.test(n.sourceUrl))return '';
 const t=n.linkText||(n.lang==='en'?'Read the full story at the original source →':'مکمل خبر کے لیے اصل ماخذ کا لنک دیکھیں ←');
 return `<a class="src-link" dir="auto" href="${esc(n.sourceUrl)}" target="_blank" rel="noopener noreferrer nofollow" style="display:inline-block;margin:8px 0 0;padding:6px 12px;background:#0a1f3d;color:#fff;border-radius:6px;font-size:.85rem;text-decoration:none">${esc(t)}</a>`;
}
function card(n){
 const poster=n.video?A+'placeholders/video-placeholder.jpg':n.img;
 return `<a class="card" ${link(n)}>
  ${poster?`<div class="${n.video?'video':''}">${img(poster,n.title,n.cat)}</div>`:''}
  <div class="card-body">
   <span class="tag">${esc(label(n.cat))}</span>
   <h3 dir="auto">${esc(n.title)}</h3><p dir="auto">${esc(n.sum)}</p>
   <div class="by"><span class="meta">${esc(n.author)}</span><span class="meta">${esc(n.time)}</span></div>
  </div></a>`;
}
function renderTabs(){
 $('#tabList').innerHTML=CATS.map(c=>`<button class="tab" role="tab" aria-selected="${c.id===state.cat}" data-cat="${c.id}">${c.label}</button>`).join('');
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

renderTabs();renderHero();renderStatic();renderList();wire();
})();
