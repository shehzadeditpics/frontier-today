import json, re, html, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

# (name, domain, direct feed)
SOURCES = [
 ("جیو نیوز","urdu.geo.tv","https://urdu.geo.tv/rss/1/1"),
 ("اے آر وائی","urdu.arynews.tv","https://urdu.arynews.tv/feed/"),
 ("ایکسپریس","express.pk","https://www.express.pk/feed/"),
 ("اردو پوائنٹ","urdupoint.com",None),
 ("ڈیلی پاکستان","dailypakistan.com.pk",None),
 ("اردو نیوز","urdunews.com",None),
 ("قدرت","dailyqudrat.pk","https://dailyqudrat.pk/feed/"),
]

def google(domain):
    q = urllib.parse.quote(f"site:{domain} when:2d")
    return f"https://news.google.com/rss/search?q={q}&hl=ur&gl=PK&ceid=PK:ur"

def clean(s):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", s or "")).split())

def read(url):
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (FrontierToday)"})
    root = ET.fromstring(urllib.request.urlopen(req, timeout=25).read().strip())
    out = []
    for it in root.iter("item"):
        title, link = clean(it.findtext("title")), (it.findtext("link") or "").strip()
        if not re.search(r"[\u0600-\u06FF]", title) or not link.startswith("http"):
            continue
        try:
            date = parsedate_to_datetime(it.findtext("pubDate")).astimezone(timezone.utc).isoformat()
        except Exception:
            date = ""
        google_item = "news.google.com" in url
        if google_item:
            title = title.rsplit(" - ", 1)[0]
        summary = "" if google_item else clean(it.findtext("description"))[:220]
        media = it.find("{http://search.yahoo.com/mrss/}content")
        if media is None:
            media = it.find("enclosure")
        img = media.get("url","") if media is not None else ""
        out.append(dict(title=title, link=link, date=date, summary=summary, image=img))
    return out[:20]

try:
    old = json.load(open("feeds.json", encoding="utf-8"))["items"]
except Exception:
    old = []

items = []
for name, domain, direct in SOURCES:
    got = []
    for url in filter(None, (direct, google(domain))):
        try:
            got = read(url)
        except Exception as e:
            print("ناکام", domain, url, e)
        if got:
            break
    print(domain, len(got))
    items += [dict(x, source=name) for x in got] or [x for x in old if x["source"] == name]

if not items:
    raise SystemExit("کوئی خبر نہیں ملی")
items.sort(key=lambda x: x["date"], reverse=True)
json.dump({"updated": datetime.now(timezone.utc).isoformat(), "items": items},
          open("feeds.json","w",encoding="utf-8"), ensure_ascii=False)
