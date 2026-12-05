(function(){
'use strict';
const A='./assets/';
const CATS=[
 {id:'all',label:'Home',icon:'pakistan'},{id:'breaking',label:'Breaking',icon:'breaking'},
 {id:'kpk',label:'KPK',icon:'kpk'},{id:'districts',label:'Districts',icon:'districts'},
 {id:'pakistan',label:'Pakistan',icon:'pakistan'},{id:'politics',label:'Politics',icon:'politics'},
 {id:'weather',label:'Weather',icon:'weather'},{id:'local',label:'Local',icon:'local'},
 {id:'opinion',label:'Opinion',icon:'opinion'},{id:'education',label:'Education',icon:'education'},
 {id:'sports',label:'Sports',icon:'sports'}
];
const PH={kpk:'kpk-placeholder.jpg',districts:'kpk-placeholder.jpg',local:'kpk-placeholder.jpg',pakistan:'pakistan-placeholder.jpg',politics:'pakistan-placeholder.jpg'};
const DISTRICTS=['Peshawar','Mardan','Swat','Abbottabad','Kohat','Bannu','Dera Ismail Khan','Swabi','Charsadda','Mansehra','Chitral','Nowshera'];

/* SAMPLE DATA: replace with your CMS/API. */
const NEWS=[
 {id:1,cat:'kpk',title:'Provincial cabinet reviews winter relief plan for upper districts',sum:'Officials outline road clearing, fuel supply and health outreach ahead of snowfall.',img:A+'banners/hero-news.jpg',author:'Staff Reporter',time:'2 hours ago',hero:true},
 {id:2,cat:'breaking',title:'Traffic diverted on main Peshawar route after heavy rain',sum:'Rescue teams are on site; commuters are advised to use alternate roads.',img:A+'banners/secondary-news.jpg',author:'Newsdesk',time:'35 min ago',hero:true},
 {id:3,cat:'politics',title:'National Assembly session to take up budget amendments',sum:'Parliamentary leaders agreed on an agenda after consultations.',author:'Political Desk',time:'3 hours ago',hero:true},
 {id:4,cat:'districts',title:'Swat tourism operators prepare for the winter season',sum:'Hotels and guides report rising early bookings.',author:'Swat Correspondent',time:'4 hours ago'},
 {id:5,cat:'education',title:'Board announces revised schedule for secondary examinations',sum:'Students can find the updated date sheet on the board website.',author:'Education Desk',time:'5 hours ago'},
 {id:6,cat:'sports',title:'Peshawar hosts regional youth cricket trials',sum:'More than 300 players are expected over three days.',author:'Sports Desk',time:'6 hours ago',video:true},
 {id:7,cat:'weather',title:'Met office forecasts cold wave across northern areas',sum:'Night temperatures may fall well below average.',author:'Weather Desk',time:'7 hours ago'},
 {id:8,cat:'local',title:'Mardan residents demand repair of damaged link road',sum:'Locals say the road has been unsafe since the last monsoon.',author:'Mardan Reporter',time:'8 hours ago'},
 {id:9,cat:'pakistan',title:'Exporters report steady demand in new quarter',sum:'Trade bodies call for lower energy costs to stay competitive.',author:'Business Desk',time:'9 hours ago'},
 {id:10,cat:'kpk',title:'Health department expands mobile clinics in remote tehsils',sum:'Teams will visit villages on a weekly rotation.',author:'Health Reporter',time:'Yesterday'},
 {id:11,cat:'opinion',title:'Why local governments need predictable funding',sum:'',author:'Guest columnist',time:'Today'},
 {id:12,cat:'opinion',title:'Classrooms, not slogans, will shape the next decade',sum:'',author:'Education analyst',time:'Today'},
 {id:13,cat:'districts',title:'Abbottabad volunteers clean up public parks',sum:'Residents and municipal staff worked together over the weekend.',author:'Abbottabad Reporter',time:'Yesterday'}
];
const WEATHER=[['Peshawar','24°C, clear'],['Swat','14°C, cloudy'],['Abbottabad','16°C, light rain'],['Islamabad','22°C, haze'],['Karachi','31°C, sunny']];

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
  return !q||(n.title+' '+n.sum+' '+label(n.cat)).toLowerCase().includes(q);
 });
}
function card(n){
 const poster=n.video?A+'placeholders/video-placeholder.jpg':n.img;
 return `<article class="card" tabindex="0" data-id="${n.id}">
  <div class="${n.video?'video':''}">${img(poster,n.title,n.cat)}</div>
  <div class="card-body">
   <span class="tag"><img src="${iconOf(n.cat)}" alt="" data-fallback="icon">${esc(label(n.cat))}</span>
   <h3>${esc(n.title)}</h3><p>${esc(n.sum)}</p>
   <div class="by"><img src="${A}placeholders/author-placeholder.png" alt="" data-fallback="author"><span class="meta">${esc(n.author)} &middot; ${esc(n.time)}</span></div>
  </div></article>`;
}
function renderTabs(){
 $('#tabList').innerHTML=CATS.map(c=>`<button class="tab" role="tab" aria-selected="${c.id===state.cat}" data-cat="${c.id}"><img src="${iconOf(c.icon)}" alt="" data-fallback="icon">${c.label}</button>`).join('');
 wire($('#tabList'));
}
function renderHero(){
 const [m,...rest]=NEWS.filter(n=>n.hero);
 $('#heroSection').innerHTML=`<article class="hero-main" data-id="${m.id}">${img(m.img,m.title,m.cat)}
  <div><span class="kicker"><img src="${iconOf(m.cat)}" alt="" data-fallback="icon">${esc(label(m.cat))}</span>
  <h1>${esc(m.title)}</h1><p>${esc(m.sum)}</p><p class="meta">${esc(m.author)} &middot; ${esc(m.time)}</p></div></article>
  <div class="hero-side">${rest.map(card).join('')}</div>`;
 wire($('#heroSection'));
}
function renderList(){
 const list=filtered().filter(n=>n.cat!=='opinion'||state.cat==='opinion'||state.q);
 $('#listTitle').textContent=state.cat==='all'?'Latest':label(state.cat);
 $('#count').textContent=list.length+(list.length===1?' story':' stories');
 $('#grid').innerHTML=list.map(card).join('');
 $('#empty').hidden=list.length>0;
 wire($('#grid'));
}
function renderStatic(){
 const br=NEWS.filter(n=>n.cat==='breaking'||n.hero);
 $('#tickerMove').innerHTML=br.map(n=>`<a href="#" data-id="${n.id}">${esc(n.title)}</a>`).join('');
 $('#breakingLine').textContent=(NEWS.find(n=>n.cat==='breaking')||NEWS[0]).title;
 $('#weather').innerHTML=WEATHER.map(w=>`<li><strong>${w[0]}</strong><span>${w[1]}</span></li>`).join('');
 $('#districts').innerHTML=DISTRICTS.map(d=>`<button class="chip" data-d="${d}">${d}</button>`).join('');
 $('#most').innerHTML=NEWS.filter(n=>n.cat!=='opinion').slice(0,5).map(n=>`<li><a href="#" data-id="${n.id}">${esc(n.title)}</a></li>`).join('');
 $('#opinions').innerHTML=NEWS.filter(n=>n.cat==='opinion').map(n=>`<div class="op" data-id="${n.id}"><img src="${A}placeholders/author-placeholder.png" alt="" data-fallback="author"><div><h3>${esc(n.title)}</h3><span>${esc(n.author)}</span></div></div>`).join('');
 $('#today').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('#yr').textContent=new Date().getFullYear();
}
function setCat(c){state.cat=c;renderTabs();renderList();$('#tabs').classList.remove('open');$('#burger').setAttribute('aria-expanded','false');}

document.addEventListener('click',e=>{
 const t=e.target.closest('.tab');if(t)return setCat(t.dataset.cat);
 const d=e.target.closest('.chip');if(d){state.q=d.dataset.d;$('#q').value=state.q;return setCat('all');}
 if(e.target.closest('a[data-id]'))e.preventDefault();
 /* Hook: open the article page here, e.g. location.href='article.html?id='+id */
});
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();state.q=$('#q').value;renderList();});
$('#q').addEventListener('input',e=>{state.q=e.target.value;renderList();});
$('#burger').addEventListener('click',()=>{const o=$('#tabs').classList.toggle('open');$('#burger').setAttribute('aria-expanded',o);});

renderTabs();renderHero();renderStatic();renderList();wire();
})();
