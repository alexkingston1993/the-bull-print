#!/usr/bin/env python3
"""
Embed static YouTube <iframe> + VideoObject JSON-LD into public/articles/*.html
for Google Video Indexing & Search video thumbnails.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"
ISO_NOW = "2026-12-03T09:45:00Z"


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def build_yt_index():
    idx = {}
    for jf in [PUBLIC / "content" / "posts.json", ROOT / "content" / "posts.json"]:
        if jf.exists():
            try:
                for p in json.loads(jf.read_text(encoding="utf-8", errors="ignore")):
                    slug = p.get("slug", "")
                    yt = p.get("youtube_id") or p.get("video_id") or ""
                    if not yt and p.get("video_url"):
                        m = re.search(r"(?:youtu\.be/|v=|embed/|shorts/)([A-Za-z0-9_-]{11})", p["video_url"])
                        if m:
                            yt = m.group(1)
                    if slug and yt:
                        idx[norm(slug)] = (yt, p.get("title", slug), p.get("summary", ""))
            except Exception:
                pass
    for mf in (ROOT / "content" / "posts").glob("*.md"):
        txt = mf.read_text(encoding="utf-8", errors="ignore")
        sm = re.search(r'^slug:\s*["\']?([^\s"\']+)', txt[:600], re.M)
        tm = re.search(r'^title:\s*["\']?(.+?)["\']?$', txt[:600], re.M)
        ym = re.search(r'(?:youtube_id|video_id):\s*["\']?([A-Za-z0-9_-]{11})', txt[:800], re.M)
        if not ym:
            ym = re.search(r'(?:youtu\.be/|youtube\.com/(?:watch\?v=|shorts/|embed/))([A-Za-z0-9_-]{11})', txt)
        if ym:
            key = norm(sm.group(1) if sm else mf.stem)
            if key not in idx:
                idx[key] = (ym.group(1), tm.group(1).strip() if tm else mf.stem, "")
    return idx


def main():
    yt_idx = build_yt_index()
    files = sorted((PUBLIC / "articles").glob("*.html"))
    embedded = 0

    for f in files:
        ns = norm(f.stem)
        hit = yt_idx.get(ns)
        if not hit:
            for k, v in yt_idx.items():
                if len(ns) >= 18 and (k.startswith(ns[:25]) or ns.startswith(k[:25])):
                    hit = v
                    break
        if not hit:
            continue

        yt_id, title, summary = hit
        txt = f.read_text(encoding="utf-8", errors="ignore")
        orig = txt

        # 1. Inject VideoObject JSON-LD
        if '"VideoObject"' not in txt and "</head>" in txt:
            vo = json.dumps({
                "@context": "https://schema.org",
                "@type": "VideoObject",
                "name": title[:110],
                "description": (summary or f"Video analysis: {title}")[:200],
                "thumbnailUrl": f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                "uploadDate": ISO_NOW,
                "embedUrl": f"https://www.youtube.com/embed/{yt_id}",
                "contentUrl": f"https://www.youtube.com/watch?v={yt_id}",
                "publisher": {
                    "@type": "Organization",
                    "name": "The Bull Print",
                    "url": "https://bullprintmedia.com",
                },
            })
            txt = txt.replace("</head>", f'<script type="application/ld+json">{vo}</script>\n</head>', 1)

        # 2. Inject static YouTube <iframe> in article body
        if f"youtube.com/embed/{yt_id}" not in txt:
            iframe_block = (
                f'<div class="tbp-video-embed" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;margin:20px 0;">'
                f'<iframe src="https://www.youtube.com/embed/{yt_id}" title="{html.escape(title)}" '
                f'style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" '
                f'loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>'
                f'</div>'
            )
            if 'id="article-body">' in txt:
                txt = txt.replace('id="article-body">', f'id="article-body">\n{iframe_block}', 1)
            elif "</body>" in txt:
                txt = txt.replace("</body>", f"{iframe_block}\n</body>", 1)

        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            embedded += 1

    print(f"Embedded YouTube iframe + VideoObject JSON-LD in {embedded}/{len(files)} articles")


if __name__ == "__main__":
    main()
