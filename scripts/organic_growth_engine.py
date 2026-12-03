#!/usr/bin/env python3
"""
The Bull Print: Organic Growth & Discovery Engine
Generates/updates:
1. public/sitemap-news.xml (Google News 48-hour window)
2. public/rss.xml & public/feed.xml (RSS 2.0 + Atom 1.0 with WebSub hub)
3. Pings WebSub (https://pubsubhubbub.appspot.com/) for real-time feed discovery
4. Generates daily Telegram/WhatsApp Channel dark-social broadcast digest
"""
import html
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"
BASE_URL = "https://bullprintmedia.com"


def load_posts():
    for cand in [PUBLIC / "content" / "posts.json", ROOT / "content" / "posts.json"]:
        if cand.exists():
            try:
                data = json.loads(cand.read_text(encoding="utf-8", errors="ignore"))
                if isinstance(data, list):
                    return data
            except Exception:
                pass
    return []


def parse_dt(raw: str) -> datetime:
    s = str(raw or "").strip()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d"):
        try:
            dt = datetime.strptime(s[:19], fmt)
            return dt.replace(tzinfo=timezone.utc)
        except Exception:
            pass
    return datetime.now(timezone.utc)


def generate_news_sitemap(posts):
    now = datetime.now(timezone.utc)
    recent = []
    for p in posts:
        dt = parse_dt(p.get("date") or p.get("published_at"))
        if (now - dt).total_seconds() <= 48 * 3600 or len(recent) < 10:
            recent.append((p, dt))
        if len(recent) >= 30:
            break

    items = []
    for p, dt in recent:
        slug = p.get("slug", "")
        title = html.escape(p.get("title", "The Bull Print Market Research"))
        if not slug:
            continue
        items.append(
            f"  <url>\n"
            f"    <loc>{BASE_URL}/articles/{slug}</loc>\n"
            f"    <news:news>\n"
            f"      <news:publication>\n"
            f"        <news:name>The Bull Print</news:name>\n"
            f"        <news:language>en</news:language>\n"
            f"      </news:publication>\n"
            f"      <news:publication_date>{dt.strftime('%Y-%m-%dT%H:%M:%SZ')}</news:publication_date>\n"
            f"      <news:title>{title}</news:title>\n"
            f"    </news:news>\n"
            f"  </url>"
        )

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n'
        + "\n".join(items)
        + "\n</urlset>\n"
    )
    (PUBLIC / "sitemap-news.xml").write_text(xml, encoding="utf-8")
    print(f"Generated public/sitemap-news.xml ({len(items)} articles)")


def generate_rss_and_atom(posts):
    now = datetime.now(timezone.utc)
    rss_items = []
    atom_entries = []

    for p in posts[:30]:
        slug = p.get("slug", "")
        title = html.escape(p.get("title", ""))
        summary = html.escape(p.get("summary") or p.get("description") or title)
        if not slug or not title:
            continue
        dt = parse_dt(p.get("date") or p.get("published_at"))
        url = f"{BASE_URL}/articles/{slug}"
        thumb = p.get("thumbnail") or "/brand_assets/opengraph_social_card_1200x630.webp"
        if not thumb.startswith("http"):
            thumb = f"{BASE_URL}/{thumb.lstrip('/')}"

        rss_items.append(
            f"    <item>\n"
            f"      <title>{title}</title>\n"
            f"      <link>{url}</link>\n"
            f"      <guid isPermaLink=\"true\">{url}</guid>\n"
            f"      <pubDate>{format_datetime(dt)}</pubDate>\n"
            f"      <description>{summary}</description>\n"
            f"      <enclosure url=\"{html.escape(thumb)}\" type=\"image/webp\" length=\"50000\" />\n"
            f"    </item>"
        )

        atom_entries.append(
            f"  <entry>\n"
            f"    <title>{title}</title>\n"
            f"    <link href=\"{url}\" />\n"
            f"    <id>{url}</id>\n"
            f"    <updated>{dt.strftime('%Y-%m-%dT%H:%M:%SZ')}</updated>\n"
            f"    <summary>{summary}</summary>\n"
            f"  </entry>"
        )

    rss_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        '  <channel>\n'
        '    <title>The Bull Print — Dalal Street &amp; Macro Forensics</title>\n'
        f'    <link>{BASE_URL}</link>\n'
        '    <description>Institutional Indian equity research, crypto tax audits, and macro intelligence.</description>\n'
        '    <language>en-in</language>\n'
        f'    <lastBuildDate>{format_datetime(now)}</lastBuildDate>\n'
        f'    <atom:link href="{BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n'
        '    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />\n'
        + "\n".join(rss_items)
        + "\n  </channel>\n</rss>\n"
    )
    (PUBLIC / "rss.xml").write_text(rss_xml, encoding="utf-8")

    atom_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<feed xmlns="http://www.w3.org/2005/Atom">\n'
        '  <title>The Bull Print — Dalal Street &amp; Macro Forensics</title>\n'
        f'  <id>{BASE_URL}/</id>\n'
        f'  <updated>{now.strftime("%Y-%m-%dT%H:%M:%SZ")}</updated>\n'
        f'  <link href="{BASE_URL}/feed.xml" rel="self" />\n'
        '  <link href="https://pubsubhubbub.appspot.com/" rel="hub" />\n'
        + "\n".join(atom_entries)
        + "\n</feed>\n"
    )
    (PUBLIC / "feed.xml").write_text(atom_xml, encoding="utf-8")
    print(f"Generated public/rss.xml and public/feed.xml ({len(rss_items)} entries)")


def ping_websub():
    for feed_url in [f"{BASE_URL}/rss.xml", f"{BASE_URL}/feed.xml"]:
        try:
            data = urllib.parse.urlencode({"hub.mode": "publish", "hub.url": feed_url}).encode()
            req = urllib.request.Request("https://pubsubhubbub.appspot.com/", data=data, method="POST")
            with urllib.request.urlopen(req, timeout=8) as r:
                print(f"WebSub ping {feed_url} -> HTTP {r.status}")
        except Exception as e:
            print(f"WebSub ping {feed_url} skipped/err: {e}")


def generate_dark_social_digest(posts):
    syn_dir = ROOT / "content" / "syndication"
    syn_dir.mkdir(parents=True, exist_ok=True)
    today_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    lines = [
        "🐂 *THE BULL PRINT — DAILY MARKET INTELLIGENCE BRIEF*",
        "",
        "📊 *Top Research Dossiers Today:*",
    ]
    for p in posts[:5]:
        title = p.get("title", "")
        slug = p.get("slug", "")
        if title and slug:
            lines.append(f"• {title}\n  👉 {BASE_URL}/articles/{slug}")
    lines += [
        "",
        f"🧮 *Free Crypto 115BBH Tax & SIP Calculators:* {BASE_URL}/calculators",
        f"🔍 *2,643 NSE/BSE Stock Screener:* {BASE_URL}/screener",
    ]
    out = syn_dir / f"{today_str}_whatsapp_telegram_digest.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Generated dark-social digest: {out}")


if __name__ == "__main__":
    posts = load_posts()
    generate_news_sitemap(posts)
    generate_rss_and_atom(posts)
    ping_websub()
    generate_dark_social_digest(posts)
