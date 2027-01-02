(function(){
'use strict';
const A='./assets/';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LBL={pakistan:'پاکستان',world:'دنیا',sports:'کھیل',entertainment:'انٹرٹینمنٹ',business:'کاروبار',health:'صحت',crime:'جرائم',scitech:'سائنس و ٹیکنالوجی',amazing:'حیرت انگیز',factcheck:'فیکٹ چیک',blog:'بلاگ',breaking:'بریکنگ',kpk:'خیبر پختونخوا',districts:'اضلاع',politics:'سیاست',weather:'موسم',local:'مقامی',opinion:'رائے',education:'تعلیم',sindh:'سندھ',balochistan:'بلوچستان',punjab:'پنجاب'};
const PH={pakistan:'pakistan-placeholder.svg'};
const NEWS=window.NEWS||[];
const id=new URLSearchParams(location.search).get('id');
const root=document.getElementById('article');
document.getElementById('yr').textContent=new Date().getFullYear();
function notFound(){root.innerHTML='<h1>خبر نہیں ملی</h1><p><a href="./">صفحہ اول پر واپس</a></p>';}
function render(n){
 if(!n){notFound();return;}
 document.title=n.title+' | Frontier Today';
 const setMeta=(sel,val)=>{const el=document.querySelector(sel);if(el&&val)el.setAttribute('content',val);};
 setMeta('#ogTitle',n.title+' | Frontier Today');
 setMeta('#ogDesc',n.sum||'');
 setMeta('meta[name="description"]',n.sum||'');
 if(n.img)setMeta('#ogImage',n.img);
 const pageUrl='https://shehzadeditpics.github.io/frontier-today/article.html?id='+encodeURIComponent(n.id);
 setMeta('#ogUrl',pageUrl);
 const canon=document.getElementById('canonical');if(canon)canon.setAttribute('href',pageUrl);
 const ph=A+'placeholders/'+(PH[n.cat]||'news-placeholder.svg');
 const paras=(n.body||n.sum||'').split('|').map(p=>p.trim()).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');
 const related=NEWS.filter(x=>x.cat===n.cat&&x.id!==n.id).slice(0,3).map(x=>'<li><a href="article.html?id='+encodeURIComponent(x.id)+'">'+esc(x.title)+'</a></li>').join('');
 const original=(n.sourceUrl&&/^https?:\/\//i.test(n.sourceUrl))?'<p dir="rtl"><a class="src-link" href="'+esc(n.sourceUrl)+'" target="_blank" rel="noopener noreferrer nofollow" style="display:inline-block;padding:12px 22px;background:#0a1f3d;color:#fff;border-radius:7px;text-decoration:none;font-weight:bold">مکمل خبر پڑھیں ←</a></p>':'';
 root.innerHTML='<span class="kicker">'+esc(LBL[n.cat]||n.cat)+'</span><h1>'+esc(n.title)+'</h1>'+
  '<p class="meta">'+esc(n.time)+'</p>'+
  '<img class="a-img" src="'+esc(n.img||ph)+'" alt="'+esc(n.title)+'">'+
  '<div class="a-body">'+paras+'</div>'+original+
  (related?'<h3>'+esc(LBL[n.cat]||n.cat)+' کی مزید خبریں</h3><ul class="related">'+related+'</ul>':'')+
  '<p><a href="./">صفحہ اول پر واپس</a></p>';
 const im=root.querySelector('.a-img');
 im.addEventListener('error',function(){if(!im.dataset.f){im.dataset.f=1;im.src=ph;}});
}
const found=NEWS.find(x=>String(x.id)===id);
if(found)render(found);
else{
 /* Admin ki apni khabar admin-news.json mein hoti hai (48 ghante). */
 fetch('./admin-news.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(list=>{
  const H48=48*60*60*1000;
  const a=(Array.isArray(list)?list:[]).find(x=>x&&String(x.id)===id&&Number.isFinite(x.createdAt)&&Date.now()-x.createdAt<=H48);
  if(!a){notFound();return;}
  render({id:a.id,cat:a.cat||'pakistan',title:a.title,sum:String(a.text||'').split(/\n+/)[0].slice(0,220),
   body:String(a.text||'').replace(/\n+/g,'|'),img:a.img||'',author:'Frontier Today Desk',
   sourceName:'Frontier Today',time:new Date(a.createdAt).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})});
 }).catch(notFound);
}
const logo=document.querySelector('img[data-fallback="logo"]');
if(logo)logo.addEventListener('error',function(){const t=document.createElement('span');t.className='brand-text';t.innerHTML='Frontier <b>Today</b>';logo.replaceWith(t);});
})();
