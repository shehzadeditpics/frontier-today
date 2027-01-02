import re, json, html, hashlib, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

# (category, source, listing page, RSS feed or None)
SOURCES = [
 ("weather","ایکسپریس موسم","https://www.express.pk/weather-updates/",None),
 ("sports","جیو سپر","https://www.geosuper.tv/urdunews",None),
 ("sports","پی سی بی","https://www.pcb.com.pk/news.html?tag=Urdu",None),
 ("pakistan","اے آر وائی","https://urdu.arynews.tv/","https://urdu.arynews.tv/feed/"),
 ("pakistan","جیو نیوز","https://www.geonewsurdu.tv/",None),
 ("pakistan","ایکسپریس","https://www.express.pk/","https://www.express.pk/feed/"),
 ("pakistan","دنیا نیوز","https://urdu.dunyanews.tv/",None),
]
WEATHER = "موسم بارش برف دھند سردی گرمی درجہ حرارت طوفان سموگ".split()
MONTHS = "جنوری فروری مارچ اپریل مئی جون جولائی اگست ستمبر اکتوبر نومبر دسمبر".split()
LIMIT = 15

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36","Accept-Language":"ur,en"})
    return urllib.request.urlopen(req, timeout=25).read()

def clean(s):
    return " ".join(html.unescape(re.sub(r"<[^>]+>"," ",s or "")).split())

def urdu(s):
    return bool(re.search(r"[\u0600-\u06FF]", s))

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.out={}; self.href=None; self.text=""
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=="a": self.href, self.text = a.get("href"), a.get("title") or ""
        if tag=="img" and self.href and not self.text: self.text=a.get("alt") or ""
    def handle_data(self, d):
        if self.href and len(clean(self.text))<25: self.text+=d
    def handle_endtag(self, tag):
        if tag=="a" and self.href:
            t=clean(self.text)
            if urdu(t) and len(t)>=25: self.out.setdefault(self.href,t)
            self.href=None

def from_rss(url):
    out=[]
    for i in ET.fromstring(get(url).strip()).iter("item"):
        t,l=clean(i.findtext("title")),(i.findtext("link") or "").strip()
        if not (urdu(t) and l.startswith("http")): continue
        try: d=parsedate_to_datetime(i.findtext("pubDate")).astimezone(timezone.utc).isoformat()
        except Exception: d=""
        out.append({"title":t,"url":l,"date":d,"sum":clean(i.findtext("description"))[:300],"img":""})
    return out

def from_page(url):
    p=Links(); p.feed(get(url).decode("utf-8","ignore"))
    host=urlparse(url).netloc.replace("www.","")
    out=[]
    for href,t in p.out.items():
        u=urljoin(url,href); x=urlparse(u)
        if host in x.netloc and re.search(r"\d{4,}|news-detail|/story/",x.path+"?"+x.query) and "/writer/" not in u:
            out.append({"title":t,"url":u,"date":"","sum":"","img":""})
    return out

def details(it):
    try: page=get(it["url"]).decode("utf-8","ignore")
    except Exception: return
    meta={}
    for tag in re.findall(r"<meta[^>]+>",page):
        a=dict((k,v) for k,_,v in re.findall(r"""([\w:]+)=(["'])(.*?)\2""",tag))
        meta[a.get("property") or a.get("name")]=a.get("content","")
    it["img"]=it["img"] or html.unescape(meta.get("og:image",""))
    it["sum"]=it["sum"] or clean(meta.get("og:description"))[:300]
    it["date"]=it["date"] or meta.get("article:published_time","")

try: old=json.loads(open("js/news.js",encoding="utf-8").read().split("window.NEWS = ",1)[1].rsplit(";\n})();",1)[0])
except Exception: old=[]
known={s.get("sourceUrl"):s for s in old}
now=datetime.now(timezone.utc); stories=[]; seen=set()

for cat,name,page,feed in SOURCES:
    items=[]
    for fn,url in ((from_rss,feed),(from_page,page)):
        if not url: continue
        try: items=fn(url)
        except Exception as e: print("error",name,url,e)
        if items: break
    if "weather" in page: items=[x for x in items if any(w in x["title"] for w in WEATHER)]
    got=[]
    for it in items:
        if len(got)>=LIMIT: break
        if it["url"] in seen: continue
        seen.add(it["url"])
        o=known.get(it["url"])
        if o and o.get("iso"): got.append(dict(o,cat=cat,hero=False)); continue
        details(it)
        try:
            d=datetime.fromisoformat(it["date"].replace("Z","+00:00"))
            if not d.tzinfo: d=d.replace(tzinfo=timezone(timedelta(hours=5)))
        except Exception: d=now
        local=d.astimezone(timezone(timedelta(hours=5)))
        link="مکمل خبر کے لیے اصل ماخذ کا لنک دیکھیں ←"
        got.append({"id":int(hashlib.md5(it["url"].encode()).hexdigest()[:7],16),"cat":cat,"title":it["title"],"sum":it["sum"],"img":it["img"],
          "body":(it["sum"]+" |" if it["sum"] else "")+link,"author":"ماخذ: "+name,"time":f"{local.day} {MONTHS[local.month-1]} {local.year}",
          "iso":d.astimezone(timezone.utc).isoformat(),"sourceUrl":it["url"],"sourceName":name,"linkText":link,"lang":"ur","district":""})
    print("ok " if got else "FAIL",name,len(got))
    stories+=got or [s for s in old if s.get("sourceName")==name and s.get("iso")]

if not stories: raise SystemExit("کوئی خبر نہیں ملی")
stories.sort(key=lambda s:s["iso"],reverse=True)
next((s for s in stories if s["cat"]=="pakistan"),stories[0])["hero"]=True
open("js/news.js","w",encoding="utf-8").write("(function () {\n  window.NEWS = "+json.dumps(stories,ensure_ascii=False,indent=1)+";\n})();\n")
