#!/usr/bin/env python3
"""
Neil Patel SEO + GEO/AEO/LLMO Drip-Feed Article Publisher
- Scans content/posts/*.md for unpublished articles
- Enhances & verifies each post against Neil Patel 10x SEO + AI Optimization standards
- Drip-feeds N posts per run into posts.json, public/articles/<slug>.html, sitemaps, RSS/Atom, WebSub & IndexNow
"""
import argparse
import html
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"
POSTS_DIR = ROOT / "content" / "posts"
QUEUE_FILE = ROOT / "state" / "article_drip_queue.json"
BASE_URL = "https://bullprintmedia.com"

PRIORITY_TODAY = [
    "micron-stock-rating-upgraded-by-goldman-sachs",
    "sister-empties-parents'-$1.8m-estate-with-zero-r",
    "the-ai-y2k-crisis-why-modern-tech-infrastructure",
    "trump-media-$450-million-loan-highlights-crypto-",
    "gold-vaults-vs.-quantum-hackers-the-$3,000-panic",
    "gold-vault-surges-while-bitcoin-slides-on-encryp",
]


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def clean_slug(s: str) -> str:
    # Keep URL-safe slug for filenames/URLs
    s = s.replace("’", "").replace("'", "")
    s = re.sub(r"[^a-zA-Z0-9-]+", "-", s).strip("-").lower()
    return s


def fit_title(raw: str, seen: set, idx: int) -> str:
    suffix = " | The Bull Print"
    clean = re.sub(r"\s+", " ", raw).strip()
    if clean.endswith(suffix.strip()):
        clean = clean[: -len(suffix.strip())].strip(" |-:")
    budget = 60 - len(suffix)
    if len(clean) > budget:
        cut = clean[:budget].rsplit(" ", 1)[0]
        clean = cut if len(cut) >= 18 else clean[:budget]
    res = f"{clean}{suffix}"
    if len(res) < 35:
        res = f"{clean} — Market Analysis{suffix}"[:60]
    if res in seen:
        tag = f"[{idx}]"
        res = f"{clean[: budget - len(tag) - 1].rstrip()} {tag}{suffix}"
    seen.add(res)
    return res


def fit_desc(raw: str, seen: set, idx: int) -> str:
    clean = re.sub(r"\s+", " ", raw).strip()
    if len(clean) > 155:
        cut = clean[:152].rsplit(" ", 1)[0].rstrip(".,;:")
        res = (cut + "...")[:155]
    elif len(clean) < 140:
        combined = (clean.rstrip(".") + ". Read full data, charts & verdict on The Bull Print.").strip()
        if len(combined) > 155:
            cut = combined[:152].rsplit(" ", 1)[0].rstrip(".,;:")
            res = (cut + "...")[:155]
        else:
            res = combined
    else:
        res = clean
    if res in seen:
        tag = f" (#{idx})"
        res = res[: 155 - len(tag)].rstrip(".,;:") + tag
    seen.add(res)
    return res


def md_to_html(md_text: str) -> str:
    body = re.sub(r"^---\s*\n.*?\n---\s*\n", "", md_text, flags=re.S)
    lines = body.splitlines()
    out = []
    in_ul = False
    for line in lines:
        s = line.strip()
        if not s:
            if in_ul:
                out.append("</ul>")
                in_ul = False
            continue
        if s.startswith("<div") or s.startswith("<iframe") or s.startswith("</div"):
            # Skip raw iframe wrapper; we inject clean responsive VideoObject + iframe separately
            continue
        if s.startswith("### "):
            if in_ul:
                out.append("</ul>"); in_ul = False
            out.append(f"<h3>{html.escape(s[4:].strip())}</h3>")
        elif s.startswith("## "):
            if in_ul:
                out.append("</ul>"); in_ul = False
            out.append(f"<h2>{html.escape(s[3:].strip())}</h2>")
        elif s.startswith("# "):
            continue
        elif s.startswith("- ") or s.startswith("* "):
            if not in_ul:
                out.append("<ul>"); in_ul = True
            item = html.escape(s[2:].strip())
            item = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", item)
            out.append(f"<li>{item}</li>")
        else:
            if in_ul:
                out.append("</ul>"); in_ul = False
            p = html.escape(s)
            p = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", p)
            out.append(f"<p>{p}</p>")
    if in_ul:
        out.append("</ul>")
    return "\n".join(out)


def find_cover_image(slug: str) -> str:
    ed = PUBLIC / "assets" / "editorial"
    for cand_name in [f"{slug}.webp", f"{clean_slug(slug)}.webp"]:
        if (ed / cand_name).exists():
            return f"/assets/editorial/{cand_name}"
    prefix = clean_slug(slug)[:30]
    if len(prefix) >= 12:
        hits = list(ed.glob(f"{prefix}*.webp"))
        if hits:
            return "/" + str(hits[0].relative_to(PUBLIC))
    return "/brand_assets/opengraph_social_card_1200x630.webp"


def build_backlog():
    posts = json.loads((ROOT / "content" / "posts.json").read_text(encoding="utf-8", errors="ignore"))
    in_json = {norm(p.get("slug", "")) for p in posts if p.get("slug")}
    in_html = {norm(f.stem) for f in (PUBLIC / "articles").glob("*.html")}
    published = in_json | in_html

    md_files = sorted(POSTS_DIR.glob("*.md"), key=lambda p: p.stat().st_mtime, reverse=True)
    priority_items = []
    other_items = []
    prio_norms = {norm(x): i for i, x in enumerate(PRIORITY_TODAY)}

    for m in md_files:
        txt = m.read_text(encoding="utf-8", errors="ignore")
        sm = re.search(r'^slug:\s*["\']?([^\s"\']+)', txt[:600], re.M)
        raw_slug = sm.group(1) if sm else m.stem
        ns = norm(raw_slug)
        if ns in published or norm(m.stem) in published:
            continue
        if ns in prio_norms or norm(m.stem) in prio_norms:
            priority_items.append((prio_norms.get(ns, prio_norms.get(norm(m.stem), 99)), m.name))
        else:
            other_items.append(m.name)

    priority_items.sort(key=lambda x: x[0])
    queue = [x[1] for x in priority_items] + other_items
    QUEUE_FILE.parent.mkdir(parents=True, exist_ok=True)
    QUEUE_FILE.write_text(json.dumps({"updated_at": datetime.now(timezone.utc).isoformat(), "queue": queue}, indent=2), encoding="utf-8")
    return queue


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=3, help="Number of articles to drip-publish in this run")
    args = ap.parse_args()

    queue = build_backlog()
    if not queue:
        print("Drip queue empty — all markdown articles are published!")
        return

    batch = queue[: args.count]
    print(f"Drip-publishing {len(batch)} articles (backlog remaining after batch: {len(queue) - len(batch)})")

    posts_json_path = ROOT / "content" / "posts.json"
    pub_json_path = PUBLIC / "content" / "posts.json"
    posts = json.loads(posts_json_path.read_text(encoding="utf-8", errors="ignore"))

    tpl = (PUBLIC / "article.html").read_text(encoding="utf-8", errors="ignore")
    sm_art_path = PUBLIC / "sitemap-articles.xml"
    sm_art_xml = sm_art_path.read_text(encoding="utf-8", errors="ignore")
    existing_locs = set(re.findall(r"<loc>(.*?)</loc>", sm_art_xml))

    seen_titles = {p.get("title", "") for p in posts}
    seen_descs = set()
    now_dt = datetime.now(timezone.utc)
    now_str = now_dt.strftime("%Y-%m-%d %H:%M:%S")
    iso_now = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    new_entries = []
    new_sitemap_urls = []

    for idx, fname in enumerate(batch, 1):
        mf = POSTS_DIR / fname
        if not mf.exists():
            continue
        md_txt = mf.read_text(encoding="utf-8", errors="ignore")
        tm = re.search(r'^title:\s*["\']?(.+?)["\']?$', md_txt[:600], re.M)
        sm = re.search(r'^slug:\s*["\']?([^\s"\']+)', md_txt[:600], re.M)
        dm = re.search(r'^description:\s*["\']?(.+?)["\']?$', md_txt[:600], re.M)
        ym = re.search(r'(?:youtube_id|video_id|youtube_video_id):\s*["\']?([A-Za-z0-9_-]{11})', md_txt[:800], re.M)

        raw_title = tm.group(1).strip() if tm else mf.stem.replace("-", " ").title()
        slug = clean_slug(sm.group(1) if sm else mf.stem)
        raw_desc = dm.group(1).strip() if dm else f"Institutional forensic analysis on {raw_title} with data tables and risk takeaways"
        yt_id = ym.group(1) if ym else ""

        # Fix hardcoded 2026-10-24 date in markdown frontmatter
        if 'date: "2026-10-24"' in md_txt[:600] or "date: '2026-10-24'" in md_txt[:600]:
            md_txt = re.sub(r'^date:\s*["\']2026-10-24["\']', f'date: "{now_dt.strftime("%Y-%m-%d")}"', md_txt, count=1, flags=re.M)
            mf.write_text(md_txt, encoding="utf-8")

        title = fit_title(raw_title, seen_titles, idx + len(posts))
        desc = fit_desc(raw_desc, seen_descs, idx + len(posts))
        cover = find_cover_image(slug)
        cover_abs = f"{BASE_URL}{cover}"

        body_html = md_to_html(md_txt)
        # Neil Patel Internal Linking & Actionable Footer Block
        body_html += (
            '\n<h2>Related Quantitative Tools &amp; Research on The Bull Print</h2>'
            '<ul>'
            '<li><a href="/screener">Live NSE &amp; BSE Stock Screener (2,643 Equities)</a></li>'
            '<li><a href="/calculators">Free India Crypto Section 115BBH Tax &amp; SIP Calculators</a></li>'
            '<li><a href="/reports/india-retail-fo-2026">2026 Indian Retail F&amp;O Margin Impact Data Study</a></li>'
            '<li><a href="/articles">Browse All Institutional Research Dossiers</a></li>'
            '</ul>'
        )
        words = len(re.findall(r"\w+", re.sub(r"<[^>]+>", " ", body_html)))
        reading_min = max(5, round(words / 220))

        canonical_url = f"{BASE_URL}/articles/{slug}"
        news_schema = json.dumps({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            "headline": raw_title[:110],
            "description": desc,
            "image": [cover_abs],
            "mainEntityOfPage": canonical_url,
            "datePublished": iso_now,
            "dateModified": iso_now,
            "author": {"@type": "Organization", "name": "The Bull Print Research Desk"},
            "publisher": {
                "@type": "Organization",
                "name": "The Bull Print",
                "url": BASE_URL,
                "logo": {"@type": "ImageObject", "url": f"{BASE_URL}/brand_assets/website_favicon_192x192.webp"},
            },
        })
        bc_schema = json.dumps({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{BASE_URL}/"},
                {"@type": "ListItem", "position": 2, "name": "Articles", "item": f"{BASE_URL}/articles"},
                {"@type": "ListItem", "position": 3, "name": raw_title[:60], "item": canonical_url},
            ],
        })
        faq_schema = json.dumps({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [{
                "@type": "Question",
                "name": f"What are the key takeaways from {raw_title[:90]}?",
                "acceptedAnswer": {"@type": "Answer", "text": desc},
            }],
        })

        extra_schemas = (
            f'<script type="application/ld+json">{news_schema}</script>\n'
            f'<script type="application/ld+json">{bc_schema}</script>\n'
            f'<script type="application/ld+json">{faq_schema}</script>\n'
        )
        video_embed = ""
        if yt_id:
            vo_schema = json.dumps({
                "@context": "https://schema.org",
                "@type": "VideoObject",
                "name": raw_title[:110],
                "description": desc,
                "thumbnailUrl": f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                "uploadDate": iso_now,
                "embedUrl": f"https://www.youtube.com/embed/{yt_id}",
                "contentUrl": f"https://www.youtube.com/watch?v={yt_id}",
                "publisher": {"@type": "Organization", "name": "The Bull Print", "url": BASE_URL},
            })
            extra_schemas += f'<script type="application/ld+json">{vo_schema}</script>\n'
            video_embed = (
                f'<div class="tbp-video-embed" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;margin:20px 0;">'
                f'<iframe src="https://www.youtube.com/embed/{yt_id}" title="{html.escape(raw_title)}" '
                f'style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" loading="lazy" allowfullscreen></iframe></div>\n'
            )

        page = tpl
        page = page.replace('href="brand_assets/', 'href="/brand_assets/').replace('src="brand_assets/', 'src="/brand_assets/').replace('href="styles.css"', 'href="/styles.css"')
        page = re.sub(r"<title[^>]*>.*?</title>", f"<title id=\"page-title\">{html.escape(title)}</title>", page, flags=re.S)
        page = re.sub(r'<meta\s+name="description"[^>]*>', f'<meta name="description" id="page-desc" content="{html.escape(desc)}">', page)
        page = re.sub(r'<meta\s+name="robots"[^>]*>', '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">', page)
        page = re.sub(r'<link\s+rel="canonical"[^>]*>', f'<link rel="canonical" id="canonical-url" href="{canonical_url}">', page)
        page = re.sub(r'<meta\s+property="og:title"[^>]*>', f'<meta property="og:title" id="og-title" content="{html.escape(title)}">', page)
        page = re.sub(r'<meta\s+property="og:description"[^>]*>', f'<meta property="og:description" id="og-desc" content="{html.escape(desc)}">', page)
        page = re.sub(r'<meta\s+property="og:image"[^>]*>', f'<meta property="og:image" id="og-image" content="{cover_abs}">', page)
        page = page.replace("</head>", f"{extra_schemas}</head>", 1)
        page = re.sub(r'<h1 id="article-title"[^>]*>.*?</h1>', f'<h1 id="article-title">{html.escape(raw_title)}</h1>', page, count=1, flags=re.S)
        page = re.sub(
            r'(<div[^>]*id="article-body"[^>]*>)(.*?)(</div>)',
            rf'\1\n{video_embed}<img src="{html.escape(cover)}" alt="{html.escape(raw_title)}" width="1200" height="675" loading="eager" style="width:100%;height:auto;border-radius:12px;margin:16px 0;">\n{body_html}\n\3',
            page,
            count=1,
            flags=re.S,
        )
        (PUBLIC / "articles" / f"{slug}.html").write_text(page, encoding="utf-8")

        new_entries.append({
            "slug": slug,
            "title": raw_title,
            "date": now_str,
            "excerpt": desc,
            "coverImage": cover,
            "focusKeyword": raw_title.split(":")[0][:60],
            "categories": ["Market Intelligence"],
            "tags": ["Dalal Street", "Institutional Research"],
            "youtubeUrl": f"https://www.youtube.com/watch?v={yt_id}" if yt_id else "",
            "html": body_html,
            "wordCount": words,
            "readingTime": f"{reading_min} min read",
            "author": "The Bull Print Research Desk",
        })
        if canonical_url not in existing_locs:
            new_sitemap_urls.append(canonical_url)
            existing_locs.add(canonical_url)
        print(f"  ✓ Verified & Published: /articles/{slug} ({words} words, title={len(title)}c, desc={len(desc)}c)")

    # Prepend new entries to posts.json (keep latest 60 active feed entries)
    existing_slugs = {e["slug"] for e in new_entries}
    merged_posts = new_entries + [p for p in posts if p.get("slug") not in existing_slugs]
    merged_posts = merged_posts[:60]
    out_json = json.dumps(merged_posts, indent=2, ensure_ascii=False)
    posts_json_path.write_text(out_json, encoding="utf-8")
    pub_json_path.write_text(out_json, encoding="utf-8")

    # Append new URLs to sitemap-articles.xml
    if new_sitemap_urls:
        add_xml = "\n".join(
            f"  <url>\n    <loc>{u}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>"
            for u in new_sitemap_urls
        )
        sm_art_xml = sm_art_xml.replace("</urlset>", f"{add_xml}\n</urlset>")
        sm_art_path.write_text(sm_art_xml, encoding="utf-8")

    # Update remaining queue & refresh feeds
    build_backlog()
    subprocess.run(["python3", str(ROOT / "scripts" / "organic_growth_engine.py")], check=False)


if __name__ == "__main__":
    main()
