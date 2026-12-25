#!/usr/bin/env python3
"""Sirf Geo News Urdu aur ARY News Urdu ki khabrein -> js/news.js
Surkhi, mukhtasar khulasa, tasveer ka link aur asal khabar ka link mehfooz hota hai."""
import re, json, sys, html, hashlib, urllib.request, urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime

GEO, ARY = "جیو نیوز", "اے آر وائی نیوز"
GEO_URL = "https://www.geonewsurdu.tv"
GEO_PAGES = [("", ""), ("latest-news", ""), ("category/pakistan", "pakistan"), ("category/world", "world"),
    ("category/sports", "sports"), ("category/entertainment", "entertainment"), ("category/business", "business"),
    ("category/health", "health"), ("category/amazing", "amazing"), ("category/crimes", "crime"),
    ("category/blog", "blog"), ("category/geo-fact-check", "factcheck")]
ARY_FEED = "https://urdu.arynews.tv/feed/"
KEEP_DAYS, KEEP_MAX, GEO_NEW_MAX = 7, 800, 200
PKT = timezone(timedelta(hours=5))
NOW = datetime.now(timezone.utc)
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "Accept-Language": "ur,en;q=0.8"}
MONTHS = "جنوری فروری مارچ اپریل مئی جون جولائی اگست ستمبر اکتوبر نومبر دسمبر".split()
WORDS = [("sports", "کرکٹ|کھیل|ہاکی|فٹبال|فٹ بال|پی ایس ایل|ٹیسٹ میچ|sport|cricket"),
    ("entertainment", "اداکار|فلم|ڈرامہ|شوبز|گلوکار|entertainment|showbiz"),
    ("business", "کاروبار|سونے کی قیمت|اسٹاک|ڈالر|معیشت|business"),
    ("health", "صحت|بیماری|ڈاکٹر|health"),
    ("scitech", "ٹیکنالوجی|سائنس|مصنوعی ذہانت|technology|science"),
    ("crime", "قتل|ڈکیتی|گرفتار|جرائم|crime"),
    ("world", "عالمی|امریکا|ٹرمپ|بھارت|ایران|اسرائیل|international|world"),
    ("amazing", "حیرت انگیز|وائرل|unsual|amazing"),
    ("pakistan", "پاکستان|اسلام آباد|کراچی|لاہور|پشاور|pakistan")]

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25).read()

def clean(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()

def trim(t, n=220):
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + "…"

def guess(text):
    for cat, words in WORDS:
        if re.search(words, text, re.I):
            return cat
    return "pakistan"

def parse_date(t):
    try:
        d = datetime.fromisoformat(t.strip().replace("Z", "+00:00"))
    except Exception:
        try: d = parsedate_to_datetime(t)
        except Exception: return None
    return d if d.tzinfo else d.replace(tzinfo=PKT)

def story(url, title, summary, image, source, date, cat):
    d = date.astimezone(PKT)
    return {"id": int(hashlib.md5(url.encode()).hexdigest()[:10], 16), "cat": cat, "title": title,
            "sum": trim(summary), "img": image, "author": source, "sourceName": source, "sourceUrl": url,
            "time": f"{d.day} {MONTHS[d.month-1]} {d.year}، {d:%H:%M}", "ts": int(d.timestamp())}

def meta(page, key):
    for tag in re.findall(r"<meta\b[^>]*>", page, re.I):
        if re.search(r'(?:property|name)\s*=\s*["\']%s["\']' % re.escape(key), tag, re.I):
            m = re.search(r'content\s*=\s*("([^"]*)"|\'([^\']*)\')', tag, re.I)
            if m: return clean(m.group(2) or m.group(3))
    return ""

LINK = re.compile(r'href\s*=\s*["\'](?:(?:https?:)?//(?:www\.)?geonewsurdu\.tv)?/latest/(\d{5,})', re.I)

def geo(old):
    found = {}
    for path, cat in GEO_PAGES:
        try:
            ids = set(LINK.findall(get(f"{GEO_URL}/{path}").decode("utf-8", "replace")))
            print("ok   geo", path or "home", len(ids))
        except Exception as e:
            print("skip geo", path, e, file=sys.stderr); continue
        for i in ids:
            found.setdefault(i, set())
            if cat: found[i].add(cat)
    out, fetched = [], 0
    for i in sorted(found, key=int, reverse=True):
        url = f"{GEO_URL}/latest/{i}-"
        if url in old or fetched >= GEO_NEW_MAX: continue
        fetched += 1
        try:
            page = get(url).decode("utf-8", "replace")
        except Exception as e:
            print("skip geo article", i, e, file=sys.stderr); continue
        title = re.sub(r"\s*[|–-]\s*(Geo|جیو)[^|–-]*$", "", meta(page, "og:title"))
        if not title: continue
        image, summary = meta(page, "og:image"), meta(page, "og:description")
        date = parse_date(meta(page, "article:published_time"))
        if not date:
            m = re.search(r"/(20\d\d-\d\d-\d\d)/", image)
            date = NOW
            if m and m.group(1) != NOW.astimezone(PKT).strftime("%Y-%m-%d"):
                date = parse_date(m.group(1) + "T12:00:00")
        cats = found[i]
        cat = next(iter(cats)) if len(cats) == 1 else guess(title + " " + summary)
        out.append(story(url, title, summary, image, GEO, date, cat))
    return out

def rss(data, source):
    out = []
    for it in ET.fromstring(data).iter("item"):
        f, cats, img = {}, [], ""
        for c in it:
            n = c.tag.rsplit("}", 1)[-1]
            if n == "category": cats.append(c.text or "")
            elif n in ("content", "thumbnail", "enclosure") and c.get("url"): img = img or c.get("url")
            else: f.setdefault(n, c.text or "")
        title, url = clean(f.get("title")), (f.get("link") or "").strip()
        if not title or not re.match(r"https?://", url): continue
        if not img:
            m = re.search(r'<img[^>]+src=["\']([^"\']+)', f.get("encoded", "") + f.get("description", ""))
            img = m.group(1) if m else ""
        summary = clean(f.get("description"))
        if "news.google.com" in url:
            title, summary = re.sub(r"\s+[-–—]\s+[^-–—]+$", "", title), ""
        out.append(story(url, title, summary, img, source, parse_date(f.get("pubDate", "")) or NOW,
                         guess(" ".join(cats)) if cats else guess(title)))
    return out

def google(site, source):
    q = urllib.parse.quote(f"site:{site} when:2d")
    return rss(get(f"https://news.google.com/rss/search?q={q}&hl=ur&gl=PK&ceid=PK:ur"), source)

def ary():
    out = []
    for p in range(1, 11):
        try:
            got = rss(get(ARY_FEED + (f"?paged={p}" if p > 1 else "")), ARY)
        except Exception as e:
            print("skip ary page", p, e, file=sys.stderr); break
        if not got: break
        out += got
    print("ok   ary feed", len(out))
    return out

def load_old():
    try:
        s = open("js/news.js", encoding="utf-8").read()
        a = json.loads(s[s.index("["):s.rindex("]") + 1])
        return {x["sourceUrl"]: x for x in a if x.get("sourceName") in (GEO, ARY) and "ts" in x}
    except Exception:
        return {}

def main():
    old = load_old()
    new = []
    for name, source, site, fn in (("geo", GEO, "geonewsurdu.tv", lambda: geo(old)), ("ary", ARY, "urdu.arynews.tv", ary)):
        got = []
        try: got = fn()
        except Exception as e: print("fail", name, e, file=sys.stderr)
        recent = any(x["sourceName"] == source and x["ts"] > NOW.timestamp() - 6*3600 for x in old.values())
        if not got and not (name == "geo" and recent):   # site band ho to Google News se
            try: got = google(site, source); print("ok   google", name, len(got))
            except Exception as e: print("fail google", name, e, file=sys.stderr)
        new += got
    allx = dict(old)
    for x in new: allx[x["sourceUrl"]] = x
    cutoff = NOW.timestamp() - KEEP_DAYS*86400
    seen, stories = set(), []
    for x in sorted(allx.values(), key=lambda x: x["ts"], reverse=True):
        key = (x["sourceName"], x["title"])
        if x["ts"] < cutoff or key in seen: continue
        seen.add(key); stories.append(x)
    stories = stories[:KEEP_MAX]
    if not stories:
        print("koi khabar nahi mili; purani file rehne di"); sys.exit(1)
    with open("js/news.js", "w", encoding="utf-8") as f:
        f.write("/* Auto-generated by scripts/fetch_news.py - do not edit by hand */\n(function () {\n  window.NEWS = "
                + json.dumps(stories, ensure_ascii=False, indent=1) + ";\n})();\n")
    print("wrote", len(stories), "stories")

main()
