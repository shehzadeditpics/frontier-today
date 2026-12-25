(function(){
'use strict';
const A='./assets/';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LBL={kpk:'خیبر پختونخوا',districts:'اضلاع',pakistan:'پاکستان',politics:'سیاست',weather:'موسم',local:'مقامی',opinion:'رائے',education:'تعلیم',sports:'کھیل',breaking:'بریکنگ',sindh:'سندھ',balochistan:'بلوچستان',punjab:'پنجاب'};
const PH={kpk:'kpk-placeholder.jpg',districts:'kpk-placeholder.jpg',local:'kpk-placeholder.jpg',pakistan:'pakistan-placeholder.jpg',politics:'pakistan-placeholder.jpg'};
const NEWS=window.NEWS||[];
const id=new URLSearchParams(location.search).get('id');
const n=NEWS.find(x=>String(x.id)===id);
const root=document.getElementById('article');
document.getElementById('yr').textContent=new Date().getFullYear();
if(!n){root.innerHTML='<h1>خبر نہیں ملی</h1><p><a href="./">صفحہ اول پر واپس</a></p>';}
else{
 document.title=n.title+' | Frontier Today';
 const ph=A+'placeholders/'+(PH[n.cat]||'news-placeholder.jpg');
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
const logo=document.querySelector('img[data-fallback="logo"]');
if(logo)logo.addEventListener('error',function(){const t=document.createElement('span');t.className='brand-text';t.innerHTML='Frontier <b>Today</b>';logo.replaceWith(t);});
})();
