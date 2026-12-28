import io, os, time, calendar, redis, httpx, feedparser
from datetime import datetime, timezone
from api import connect, canonical, migrate

feeds = {
    "Hugging Face": "https://huggingface.co/blog/feed.xml",
    "vLLM releases": "https://github.com/vllm-project/vllm/releases.atom",
    "Two Minute Papers": "https://www.youtube.com/feeds/videos.xml?channel_id=UCbfYPyITQ-7l4upoX8nvctg",
    "AI papers": "https://rss.arxiv.org/rss/cs.AI",
}
rules = {
    "Hackathons": ["hackathon", "challenge"],
    "Gaming tech": ["game engine", "gaming", "unity", "unreal", "graphics"],
    "Systems": ["inference", "serving", "cuda", "gpu", "vllm", "distributed"],
    "AI research": ["paper", "reasoning", "agent", "research"],
    "Machine learning": ["training", "transformer", "model", "learning", "dataset"],
    "Computer science": ["algorithm", "programming", "compiler"],
    "AI news": ["launch", "introducing", "announce"],
}


def ingest(db, name, raw):
    feed = feedparser.parse(io.BytesIO(raw))
    if not feed.entries and (feed.bozo or not feed.version):
        raise ValueError("Invalid feed")
    added = 0
    for entry in feed.entries[:50]:
        title = entry.get("title", "").strip()[:300]
        if not title or not entry.get("link", "").startswith("https://"):
            continue
        stamp = (
            entry.get("published_parsed")
            or entry.get("updated_parsed")
            or time.gmtime()
        )
        topic = next(
            (t for t, words in rules.items() if any(w in title.lower() for w in words)),
            {"vLLM releases": "Systems", "AI papers": "AI research"}.get(
                name, "Review"
            ),
        )
        added += db.execute(
            "insert into catalog values(%s,%s,%s,%s,%s) on conflict do nothing",
            (
                canonical(entry.link),
                title,
                topic,
                name,
                datetime.fromtimestamp(calendar.timegm(stamp), timezone.utc),
            ),
        ).rowcount
    return added


def sync(name):
    with connect() as db:
        db.execute(
            "insert into sources(name) values(%s) on conflict do nothing", (name,)
        )
        cursor = db.execute(
            "select cursor from sources where name=%s", (name,)
        ).fetchone()["cursor"]
    headers = {"If-None-Match": cursor} if cursor else {}
    with httpx.stream(
        "GET", feeds[name], headers=headers, timeout=12, follow_redirects=False
    ) as r:
        with connect() as db:
            if r.status_code != 304:
                r.raise_for_status()
                raw = bytearray()
                for chunk in r.iter_bytes(65536):
                    raw.extend(chunk)
                    if len(raw) > 6000000:
                        raise ValueError("Feed too large")
                print(name, ingest(db, name, raw), flush=True)
                cursor = r.headers.get("etag")
            db.execute(
                "update sources set synced=now(),cursor=%s,error=null where name=%s",
                (cursor, name),
            )


def cycle():
    cache = redis.Redis.from_url(os.environ["REDIS_URL"])
    for name in feeds:
        if not cache.set("sync:" + name, 1, nx=True, ex=3600):
            continue
        for attempt in range(2):
            try:
                sync(name)
                break
            except Exception as err:
                with connect() as db:
                    db.execute(
                        "update sources set error=%s where name=%s",
                        (str(err)[:240], name),
                    )
                if not attempt:
                    time.sleep(2)


if __name__ == "__main__":
    # The API initializes the schema before the worker starts.
    while True:
        with connect() as db:
            if db.execute("select to_regclass('catalog') as ready").fetchone()["ready"]:
                break
        time.sleep(2)
    while True:
        cycle()
        time.sleep(60)
