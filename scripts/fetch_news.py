#!/usr/bin/env python3
"""Fetch headlines from news RSS feeds and write data/news.json.
Only headline + short summary + link + image URL are stored; readers click through to the source."""
import json, re, sys, os, time, html, hashlib, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone, timedelta

GN = lambda q: "https://news.google.com/rss/search?q="+urllib.parse.quote(q)+"&hl=ur&gl=PK&ceid=PK:ur"
def GNS(site): return GN("site:"+site+"")
# "@نام" = Google News سے اسی سائٹ کی خبریں (براہ راست فیڈ بند ہو تو بھی خبر آتی رہے)
FEEDS = [  # صرف اردو ذرائع
 ("ڈیلی قدرت", "https://dailyqudrat.pk/pakistan/kpk/feed/"),
 ("ڈیلی قدرت", "https://dailyqudrat.pk/feed/"),
 ("ایکسپریس اردو", "https://www.express.pk/feed/"),
 ("BBC اردو", "https://feeds.bbci.co.uk/urdu/rss.xml"),
 ("جنگ", "https://jang.com.pk/rss/1/1"),
 ("انڈیپنڈنٹ اردو", "https://www.independenturdu.com/rss.xml"),
]
# ضلع وار خبریں
DISTRICT_FEEDS = []  # ضلع، خبر کے متن سے پہچانا جاتا ہے
DIST_KEYS = {"Tank":["tank district","district tank","ٹانک"],
 "Dera Ismail Khan":["dera ismail khan","d.i. khan","d i khan","dera ismail","ڈیرہ اسماعیل","ڈی آئی خان","ڈیرہ اسمعیل"],
 "Peshawar":["peshawar","پشاور"],
 "Upper South Waziristan":["upper south waziristan","south waziristan upper","ladha","اپر جنوبی وزیرستان","اپر ساؤتھ وزیرستان"],
 "Lower South Waziristan":["lower south waziristan","south waziristan lower","لوئر جنوبی وزیرستان","لوئر ساؤتھ وزیرستان"],
 "South Waziristan":["south waziristan","جنوبی وزیرستان","ساؤتھ وزیرستان"],
 "North Waziristan":["north waziristan","miranshah","شمالی وزیرستان","نارتھ وزیرستان","میران شاہ"]}
# صرف منظور شدہ ذرائع (پورا لفظ میچ ہوتا ہے)
TRUSTED = ["ڈیلی قدرت","daily qudrat","اردو پوائنٹ","urdupoint","urdu point","ڈیلی پاکستان","daily pakistan","ایکسپریس","express.pk","express urdu","اردو نیوز","urdu news","urdunews","بی بی سی","bbc","جنگ","jang","جیو","geo","انڈیپنڈنٹ","independent urdu","independenturdu","اے آر وائی","ary","سماء","samaa","دنیا","dunya","آج نیوز","aaj","مشرق","mashriq","نوائے وقت","nawaiwaqt","اے پی پی","ریڈیو پاکستان"]
def trusted(src):
    s=src.lower(); return any(re.search(r"(?<!\w)"+re.escape(w)+r"(?!\w)",s) for w in TRUSTED)
def find_district(text):
    t=text.lower()
    for d,ks in DIST_KEYS.items():
        if any(k in t for k in ks): return d
    return None

KPK = "peshawar khyber pakhtunkhwa kpk swat mardan abbottabad kohat bannu waziristan chitral swabi charsadda mansehra nowshera dera ismail pashtun پشاور خیبر".split()
CATS = {"sports":"cricket match psl hockey football olympic team won sports کرکٹ","politics":"assembly senate pti pml ppp minister election parliament court govt prime","weather":"rain snow weather flood forecast met office temperature","education":"school university students exam board hec education"}
BREAKING = "breaking blast attack killed martyred earthquake flood terror encounter".split()
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "Accept": "application/rss+xml, application/xml, text/xml, */*", "Accept-Language": "ur,en;q=0.8"}

def clean(t): return re.sub(r"\s+"," ",html.unescape(re.sub(r"<[^>]+>"," ",t or ""))).strip()
def is_urdu(t): return len(re.findall(r"[\u0600-\u06FF]",t))>=max(3,len(t)//4)
def trim(t,n):
    if len(t)<=n: return t
    return t[:n].rsplit(" ",1)[0]+"…"
def local(tag): return tag.rsplit("}",1)[-1]

def parse(xml_bytes, source):
    out=[]; root=ET.fromstring(xml_bytes)
    for it in root.iter():
        if local(it.tag) not in ("item","entry"): continue
        f={}
        img=""
        for c in it:
            n=local(c.tag)
            if n in ("content","thumbnail","enclosure") and c.get("url") and not img:
                if "image" in (c.get("type") or "image") or n=="thumbnail": img=c.get("url")
            elif n=="link": f["link"]=c.get("href") or (c.text or "").strip()
            else: f.setdefault(n,(c.text or ""))
        raw=f.get("description") or f.get("summary") or f.get("encoded") or ""
        if not img:
            m=re.search(r'<img[^>]+src=["\']([^"\']+)',html.unescape(raw)); img=m.group(1) if m else ""
        try: d=parsedate_to_datetime(f.get("pubDate") or f.get("published") or f.get("updated"))
        except Exception: d=datetime.now(timezone.utc)
        if d.tzinfo is None: d=d.replace(tzinfo=timezone.utc)
        if (source=="GN" or source.startswith("@")) and datetime.now(timezone.utc)-d>timedelta(days=3): continue
        title=clean(f.get("title")); src=source; summ=trim(clean(raw),400)
        if source=="GN":
            src=clean(f.get("source")) or "Google News"
            title=re.sub(r"\s+[-–—]\s+"+re.escape(src)+r"$","",title)
            summ=""
        elif source.startswith("@"):
            src=source[1:]; title=re.sub(r"\s+[-–—|]\s+[^-–—|]{2,40}$","",title); summ=""
        if title and is_urdu(title) and f.get("link") and (source!="GN" or trusted(src)):
            out.append(dict(title=title,summary=summ,url=f["link"],image=img,source=src,date=d.isoformat()))
    return out

PROV = [("kpk",KPK),
 ("sindh","karachi sindh hyderabad sukkur larkana کراچی سندھ حیدرآباد".split()),
 ("balochistan","quetta balochistan gwadar کوئٹہ بلوچستان گوادر".split()),
 ("punjab","lahore punjab faisalabad multan rawalpindi لاہور پنجاب ملتان فیصل".split())]
TOPIC = [("sports","cricket match psl hockey football olympic sports کرکٹ میچ کھیل".split()),
 ("weather","rain snow weather flood forecast temperature بارش برفباری موسم سیلاب".split()),
 ("education","school university students exam board hec education تعلیم یونیورسٹی امتحان".split()),
 ("politics","assembly senate pti pml ppp minister election parliament court prime وزیر اسمبلی سینیٹ عدالت انتخاب".split())]
BREAKING += ["بریکنگ","دھماکہ","دھماکا","حملہ","جاں بحق","شہید","ہلاک","قتل","زلزلہ","فائرنگ","حادثہ","سیلاب"]
PROV[0]=("kpk",KPK+"خیبرپختونخوا پختونخوا مردان سوات بنوں کوہاٹ ایبٹ صوابی چارسدہ مانسہرہ چترال نوشہرہ وزیرستان ٹانک ڈیرہ".split())
MONTHS = "جنوری فروری مارچ اپریل مئی جون جولائی اگست ستمبر اکتوبر نومبر دسمبر".split()

def classify(it):
    t=(it["title"]+" "+it["summary"]).lower()
    cat=None
    if any(w in t for w in TOPIC[0][1]): cat="sports"
    if not cat:
        for c,ws in PROV:
            if any(w in t for w in ws): cat=c;break
    if not cat:
        for c,ws in TOPIC[1:]:
            if any(w in t for w in ws): cat=c;break
    d=it.get("district") or find_district(it["title"]+" "+it["summary"])
    if d and cat!="sports": it["district"]=d; cat="districts"
    it["category"]=cat or "pakistan"
    it["breaking"]=any(w in t for w in BREAKING)
    return it

def to_story(it, hero=False):
    d=datetime.fromisoformat(it["date"]).astimezone(timezone(timedelta(hours=5)))
    ur=is_urdu(it["title"])
    linkText=("مکمل خبر کے لیے اصل ماخذ کا لنک دیکھیں ←" if ur else "Read the full story at the original source →")
    body=(it["summary"]+" |"+linkText) if it["summary"] else linkText
    s={"id":int(hashlib.md5(it["url"].encode()).hexdigest()[:7],16),"cat":it["cat"],"title":it["title"],"sum":it["summary"],
       "img":it["image"],"body":body,"author":"ماخذ: "+it["source"],"time":f"{d.day} {MONTHS[d.month-1]} {d.year}","sourceUrl":it["url"],"lang":"ur" if ur else "en","district":it.get("district",""),"linkText":linkText,"sourceName":it["source"]}
    if hero: s["hero"]=True
    return s


# جن سائٹس کی RSS فیڈ نہیں، ان کے صفحے سے سرخیاں: (نام، صفحہ، خبر کے لنک کا نمونہ)
DP = r"dailypakistan\.com\.pk/(?P<date>\d{2}-[A-Za-z]{3}-\d{4})/(?P<id>\d+)$"
SCRAPE = [
 ("ڈیلی پاکستان", "https://dailypakistan.com.pk/khyer-pakhton-khwa", DP),
 ("ڈیلی پاکستان", "https://dailypakistan.com.pk/latest", DP),
 ("اردو پوائنٹ", "https://www.urdupoint.com/", r"urdupoint\.com/daily/livenews/(?P<date>\d{4}-\d{2}-\d{2})/news-(?P<id>\d+)\.html$"),
 ("اردو نیوز", "https://www.urdunews.com/", r"urdunews\.com/node/(?P<id>\d+)/?$"),
]
def headline(t):
    t=clean(t)
    if " .. " in t:
        a,b=t.split(" .. ",1)
        if b.startswith(a[:20]): t=b
    n=t.find(t[:30],30) if len(t)>60 else -1   # دہرائی گئی سرخی
    if n>0: t=t[:n].strip()
    return trim(t,170)

def scrape(page, source, base, pattern):
    found={}
    for attrs,inner in re.findall(r"<a\b([^>]*)>(.*?)</a>",page,re.S|re.I):
        h=re.search(r'href=["\']([^"\']+)',attrs)
        if not h: continue
        url=urllib.parse.urljoin(base,html.unescape(h.group(1)))
        m=re.search(pattern,url)
        if not m: continue
        a=re.search(r'title="([^"]+)"',attrs)
        for c in (inner, a.group(1) if a else ""):
            t=headline(c)
            if len(t)>=20 and is_urdu(t):
                old=found.get(url)
                # مکمل سرخی، کٹی ہوئی (...) پر ترجیح
                if not old or old[0].endswith(("...","…","..")): found[url]=(t,m)
    now=datetime.now(timezone.utc); out=[]
    ranked=sorted(found.items(),key=lambda x:int(x[1][1].group("id")),reverse=True)[:25]
    for i,(url,(t,m)) in enumerate(ranked):
        d=now-timedelta(minutes=5*i+5)
        ds=m.groupdict().get("date")
        if ds:
            day=datetime.strptime(ds,"%d-%b-%Y" if ds[2]=="-" else "%Y-%m-%d").date()
            age=(now.astimezone(timezone(timedelta(hours=5))).date()-day).days
            if age>1: continue
            if age==1: d=d-timedelta(days=1)
        out.append(dict(title=t,summary="",url=url,image="",source=source,date=d.isoformat()))
    return out

def main():
    items=[]
    for src,url,pat in SCRAPE:
        try:
            req=urllib.request.Request(url,headers=dict(UA,Accept="text/html"))
            got=scrape(urllib.request.urlopen(req,timeout=25).read().decode("utf-8","replace"),src,url,pat)
            print("ok  ",src,len(got),"items",url); items+=got
        except Exception as e: print("skip",src,url,e,file=sys.stderr)
    for src,url in FEEDS:
        try:
            req=urllib.request.Request(url,headers=UA)
            got=parse(urllib.request.urlopen(req,timeout=20).read(),src)
            print("ok  ",src,len(got),"items",url[:70]); items+=got
        except Exception as e: print("skip",src,url,e,file=sys.stderr)
    for dname,url in DISTRICT_FEEDS:
        try:
            req=urllib.request.Request(url,headers=UA)
            got=[dict(x,district=dname) for x in parse(urllib.request.urlopen(req,timeout=20).read(),"GN") if trusted(x["source"])]
            print("ok  ",dname,len(got),"trusted items"); items+=got
        except Exception as e: print("skip district",dname,e,file=sys.stderr)
    seen=set(); uniq=[]
    for it in sorted(items,key=lambda x:x["date"],reverse=True):
        k=re.sub(r"\W+","",it["title"].lower())[:60]
        if k in seen: continue
        # کٹی ہوئی (...) سرخی اگر پوری سرخی کی نقل ہو تو چھوڑ دیں
        short=re.sub(r"\W+","",it["title"].rstrip(". …").lower())
        if it["title"].endswith(("...","…","..")) and any(re.sub(r"\W+","",o["title"].lower()).startswith(short) and o["title"]!=it["title"] for o in items): continue
        seen.add(k); uniq.append(classify(it))
    dist=[]; cnt={}
    for x in uniq:
        d=x.get("district")
        if d and cnt.get(d,0)<8: cnt[d]=cnt.get(d,0)+1; dist.append(x)
    rest=[x for x in uniq if x not in dist]
    kpk=[x for x in rest if x["category"]=="kpk"][:24]   # پہلے کے پی
    other=[x for x in rest if x["category"]!="kpk"][:30]
    uniq=sorted(dist+kpk+other,key=lambda x:x["date"],reverse=True)
    if len(uniq)<5: print("too few items; keeping old file"); return
    now=datetime.now(timezone.utc); nb=0
    fresh=lambda it:(now-datetime.fromisoformat(it["date"])).total_seconds()<12*3600
    for it in uniq: it["cat"]=it["category"]
    cand=[x for x in uniq if x["breaking"] and fresh(x)]
    cand.sort(key=lambda x:x["category"] not in ("kpk","districts"))   # مقامی بریکنگ پہلے
    for it in cand[:8]: it["cat"]="breaking"
    rank={"breaking":0,"districts":1,"kpk":1}
    uniq.sort(key=lambda x:rank.get(x["cat"],2))
    stories=[to_story(it,i==0) for i,it in enumerate(uniq)]
    js="/* Auto-generated by scripts/fetch_news.py - do not edit by hand */\n(function () {\n  window.NEWS = "+json.dumps(stories,ensure_ascii=False,indent=1)+";\n})();\n"
    open("js/news.js","w",encoding="utf-8").write(js)
    print("wrote",len(stories),"stories")
main()
