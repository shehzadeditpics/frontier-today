#!/usr/bin/env python3
"""Fetch headlines from news RSS feeds and write data/news.json.
Only headline + short summary + link + image URL are stored; readers click through to the source."""
import json, re, sys, os, time, html, hashlib, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from datetime import datetime, timezone, timedelta

GN = lambda q: "https://news.google.com/rss/search?q="+urllib.parse.quote(q)+"&hl=ur&gl=PK&ceid=PK:ur"
FEEDS = [  # URDU sources pehle (zyada), phir English. Dead feeds khud skip ho jate hain - link add/remove kar sakte hain
 ("BBC اردو", "https://feeds.bbci.co.uk/urdu/rss.xml"),
 ("روزنامہ مشرق", "https://mashriqtv.pk/feed/"),
 ("روزنامہ اوصاف", "https://dailyausaf.com/feed/"),
 ("GN", GN("site:mashriqtv.pk")),
 ("GN", GN("site:dailyausaf.com")),
 ("ایکسپریس اردو", "https://www.express.pk/feed/"),
 ("جنگ", "https://jang.com.pk/rss/1/1"),
 ("جیو اردو", "https://urdu.geo.tv/rss/1/1"),
 ("ڈان اردو", "https://www.dawnnews.tv/rss"),
 ("اردو پوائنٹ", "https://www.urdupoint.com/rss/daily/pakistan-news.rss"),
 ("انڈیپنڈنٹ اردو", "https://www.independenturdu.com/rss.xml"),
 ("نوائے وقت", "https://www.nawaiwaqt.com.pk/rss"),
 ("GN", "https://news.google.com/rss?hl=ur&gl=PK&ceid=PK:ur"),
 ("GN", GN("پشاور خیبر پختونخوا")),
 ("GN", GN("پاکستان بریکنگ نیوز")),
 ("GN", GN("کرکٹ پاکستان")),
 ("Dawn", "https://www.dawn.com/feeds/home"),
 ("Express Tribune", "https://tribune.com.pk/feed/home"),
 ("Express Tribune", "https://tribune.com.pk/feed/pakistan"),
 ("The Nation", "https://www.nation.com.pk/rss/pakistan"),
 ("The News", "https://www.thenews.com.pk/rss/1/1"),
 ("Geo News", "https://www.geo.tv/rss/1/1"),
]
GNE = lambda q: "https://news.google.com/rss/search?q="+urllib.parse.quote(q)+"&hl=en-PK&gl=PK&ceid=PK:en"
# Zila-war khabrein: (zila, feed url). Sirf neeche wali mustanad akhbaron/channels ki khabar li jati hai.
DISTRICT_FEEDS = [
 ("Tank", GN("ٹانک")), ("Tank", GNE("Tank district Khyber Pakhtunkhwa")),
 ("Dera Ismail Khan", GN("ڈیرہ اسماعیل خان")), ("Dera Ismail Khan", GNE("Dera Ismail Khan")),
 ("Peshawar", GN("پشاور")), ("Peshawar", GNE("Peshawar")),
 ("North Waziristan", GN("شمالی وزیرستان")), ("North Waziristan", GNE("North Waziristan")),
 ("South Waziristan", GN("جنوبی وزیرستان")), ("South Waziristan", GNE("South Waziristan")),
 ("Upper South Waziristan", GN("اپر جنوبی وزیرستان")), ("Upper South Waziristan", GNE("Upper South Waziristan")),
 ("Lower South Waziristan", GN("لوئر جنوبی وزیرستان")), ("Lower South Waziristan", GNE("Lower South Waziristan")),
]
DIST_KEYS = {"Tank":["tank district","district tank","ٹانک"],
 "Dera Ismail Khan":["dera ismail khan","d.i. khan","d i khan","dera ismail","ڈیرہ اسماعیل","ڈی آئی خان","ڈیرہ اسمعیل"],
 "Peshawar":["peshawar","پشاور"],
 "Upper South Waziristan":["upper south waziristan","south waziristan upper","ladha","اپر جنوبی وزیرستان","اپر ساؤتھ وزیرستان"],
 "Lower South Waziristan":["lower south waziristan","south waziristan lower","لوئر جنوبی وزیرستان","لوئر ساؤتھ وزیرستان"],
 "South Waziristan":["south waziristan","جنوبی وزیرستان","ساؤتھ وزیرستان"],
 "North Waziristan":["north waziristan","miranshah","شمالی وزیرستان","نارتھ وزیرستان","میران شاہ"]}
TRUSTED = ["mashriq","مشرق","ausaf","اوصاف","dawn","tribune","the news","geo","ary","samaa","dunya","bbc","app.com.pk","associated press of pakistan","jang","express","nawa","aaj","92 news","independent urdu","independenturdu","business recorder","daily times","the nation","pakistan today","radio pakistan","ptv","hum news","24 news","abbtakk","abb takk","urdu point","reuters","al jazeera","anadolu","voa","ڈان","جیو","جنگ","ایکسپریس","اے آر وائی","سماء","دنیا","نوائے وقت","آج نیوز","بی بی سی","انڈیپنڈنٹ","ریڈیو پاکستان","پاکستان ٹوڈے","اے پی پی","اردو پوائنٹ","ہم نیوز","92 نیوز","ٹوئنٹی فور"]
# Section-war feeds: (section, region, khoj). Sirf KPK aur Wafaq.
SECTION_QUERIES = {
 "breaking":"بریکنگ", "politics":"سیاست", "weather":"موسم", "education":"تعلیم",
 "local":"مقامی خبریں", "opinion":"کالم", "districts":"اضلاع"}
SECTION_FEEDS = [(sec, reg, GN(place+" "+word+" when:3d"))
  for sec,word in SECTION_QUERIES.items()
  for reg,place in (("kpk","خیبر پختونخوا"),("fed","اسلام آباد"))
  if not (reg=="fed" and sec in ("districts","local"))]
def trusted(src): s=src.lower(); return any(w in s for w in TRUSTED)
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
        title=clean(f.get("title")); src=source; summ=trim(clean(raw),400)
        if source=="GN":
            src=clean(f.get("source")) or "Google News"
            title=re.sub(r"\s+[-–—]\s+"+re.escape(src)+r"$","",title)
            summ=""
        if title and f.get("link"):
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
BREAKING += "دھماکہ حملہ جاں بحق زلزلہ فائرنگ".split()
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
    if it.get("hint"): s["hint"]=it["hint"]; s["region"]=it["region"]
    if hero: s["hero"]=True
    return s


def main():
    items=[]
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
    for sec,reg,url in SECTION_FEEDS:
        try:
            req=urllib.request.Request(url,headers=UA)
            got=[dict(x,hint=sec,region=reg) for x in parse(urllib.request.urlopen(req,timeout=20).read(),"GN") if trusted(x["source"])]
            got.sort(key=lambda x:x["date"],reverse=True)
            print("ok  ",sec,reg,len(got),"trusted items"); items+=got[:4]
        except Exception as e: print("skip section",sec,reg,e,file=sys.stderr)
    seen=set(); uniq=[]
    for it in sorted(sorted(items,key=lambda x:x["date"],reverse=True),key=lambda x:"hint" not in x):
        k=re.sub(r"\W+","",it["title"].lower())[:60]
        if k in seen: continue
        seen.add(k); uniq.append(classify(it))
    dist=[]; cnt={}
    for x in uniq:
        d=x.get("district")
        if d and cnt.get(d,0)<8: cnt[d]=cnt.get(d,0)+1; dist.append(x)
    hinted=[x for x in uniq if x.get("hint") and x not in dist]
    rest=[x for x in uniq if x not in dist and x not in hinted]
    ur_items=[x for x in rest if is_urdu(x["title"])][:34]   # Urdu akhbaar zyada
    en_items=[x for x in rest if not is_urdu(x["title"])][:16]
    uniq=sorted(dist+hinted+ur_items+en_items,key=lambda x:x["date"],reverse=True)
    if len(uniq)<5: print("too few items; keeping old file"); return
    now=datetime.now(timezone.utc); nb=0
    def rank(x):
        t=(x["title"]+" "+x["summary"]).lower()
        if x.get("district") or x.get("region")=="kpk" or any(w in t for w in KPK): return 0
        if x.get("region")=="fed" or any(w in t for w in ("islamabad","federal","pakistan","اسلام آباد","وفاق","پاکستان","وزیراعظم")): return 1
        return 2
    uniq.sort(key=rank)  # KPK pehle, phir Wafaq; har group mein nayi khabar pehle
    for it in uniq:
        fresh=(now-datetime.fromisoformat(it["date"])).total_seconds()<12*3600
        if it["breaking"] and fresh and nb<3: it["cat"]="breaking"; nb+=1
        else: it["cat"]=it["category"]
    uniq.sort(key=lambda x:(x["cat"]!="breaking",rank(x)))
    stories=[to_story(it,i==0) for i,it in enumerate(uniq)]
    js="/* Auto-generated by scripts/fetch_news.py - do not edit by hand */\n(function () {\n  window.NEWS = "+json.dumps(stories,ensure_ascii=False,indent=1)+";\n})();\n"
    open("js/news.js","w",encoding="utf-8").write(js)
    print("wrote",len(stories),"stories")
main()
