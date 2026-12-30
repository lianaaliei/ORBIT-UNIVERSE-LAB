"""Refresh ORBIT's live data files: the nearest NASA exoplanets and today's Astronomy Picture of the Day.

Run daily by .github/workflows/update-data.yml. Uses only the Python standard library.
If a source fails, its previous file is kept, so the site never loses data.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
COLS = ["pl_name", "hostname", "disc_year", "discoverymethod", "pl_orbper", "pl_rade",
        "pl_bmasse", "pl_eqt", "sy_dist", "st_teff", "st_rad"]
ADQL = ("select top 1000 " + ",".join(COLS) + " from pscomppars where pl_rade is not null "
        "and pl_orbper is not null and sy_dist is not null order by sy_dist")
TAP = ("https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query="
       + urllib.parse.quote(ADQL) + "&format=json")
APOD = "https://api.nasa.gov/planetary/apod?api_key=" + (os.environ.get("NASA_API_KEY") or "DEMO_KEY")


def get_json(url, timeout=90):
    req = urllib.request.Request(url, headers={"User-Agent": "ORBIT-data-updater"})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


def write(name, obj):
    path = os.path.join(DATA, name)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, path)


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def exoplanets():
    rows = get_json(TAP)
    rows = [{c: r.get(c) for c in COLS} for r in rows
            if r.get("pl_name") and r.get("pl_rade") is not None
            and r.get("pl_orbper") is not None and r.get("sy_dist") is not None]
    if len(rows) < 100:
        raise RuntimeError("only %d planets returned" % len(rows))
    write("exoplanets.json", {"source": "NASA Exoplanet Archive, pscomppars",
                              "fetched_at": now(), "count": len(rows), "rows": rows})
    print("exoplanets:", len(rows))


def apod_page():
    """Falls back to NASA's Image of the Day feed when the APOD API is down."""
    import re, html, urllib.request, email.utils
    with urllib.request.urlopen("https://www.nasa.gov/feeds/iotd-feed/", timeout=40) as r:
        feed = r.read().decode("utf-8", "ignore")
    item = re.search(r"<item>(.*?)</item>", feed, re.S)
    if not item:
        return {}
    it = item.group(1)
    tag = lambda t: (re.search(r"<%s>(.*?)</%s>" % (t, t), it, re.S) or [None, ""])[1]
    enc = re.search(r'<enclosure url="([^"]+)"', it)
    clean = lambda t: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", t or ""))).strip()
    out = {"title": clean(tag("title")), "explanation": clean(tag("description")), "media_type": "image",
           "copyright": "NASA Image of the Day"}
    if enc:
        out["url"] = out["hdurl"] = enc.group(1)
    try:
        out["date"] = email.utils.parsedate_to_datetime(tag("pubDate")).strftime("%Y-%m-%d")
    except Exception:
        pass
    return out


def apod():
    a = {}
    for attempt in range(3):
        try:
            a = get_json(APOD, 30)
            break
        except Exception as e:
            print("APOD API attempt %d failed: %s" % (attempt + 1, e), file=sys.stderr)
    if not a.get("title") or not a.get("url"):
        a = apod_page()
    if not a.get("title") or not a.get("url"):
        raise RuntimeError("APOD returned no picture")
    keep = {k: a.get(k) for k in ("date", "title", "explanation", "url", "hdurl",
                                    "media_type", "copyright", "thumbnail_url")}
    keep["fetched_at"] = now()
    write("apod.json", keep)
    print("apod:", keep["date"], keep["title"])


def main():
    os.makedirs(DATA, exist_ok=True)
    failed = 0
    for job in (exoplanets, apod):
        try:
            job()
        except Exception as e:  # keep the old file and carry on
            failed += 1
            print("%s failed: %s" % (job.__name__, e), file=sys.stderr)
    if failed == 2:
        sys.exit(1)


if __name__ == "__main__":
    main()
