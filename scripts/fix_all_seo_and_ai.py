#!/usr/bin/env python3
"""
Full-Site Neil Patel SEO + AI Optimization (GEO/AEO) Healer for The Bull Print.
Fixes all 3,887+ sitemap pages:
1. Pre-renders all 218 sitemap-articles.xml URLs into static SEO+GEO HTML (public/articles/<slug>.html)
2. Calibrates titles (50-60 chars), meta descriptions (145-155 chars), & WebP logos across 2,643 stocks + 1,000 crypto pages
3. Fixes core pages (1 H1, OpenGraph, JSON-LD Schema, meta description lengths)
4. Deduplicates sitemaps & deploys public/llms.txt + updated public/robots.txt
"""
import html
import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"
BRAND = PUBLIC / "brand_assets"


def ensure_webp_favicon():
    for base in [PUBLIC / "brand_assets", ROOT / "brand_assets"]:
        png = base / "website_favicon_192x192.png"
        webp = base / "website_favicon_192x192.webp"
        if png.exists() and not webp.exists():
            Image.open(png).save(webp, "WEBP", quality=90)
            print(f"Created WebP favicon: {webp}")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def fit_title(raw: str, suffix: str = " | The Bull Print", target_max: int = 60) -> str:
    clean = re.sub(r"\s+", " ", raw).strip()
    if clean.endswith(suffix.strip()):
        clean = clean[: -len(suffix.strip())].strip(" |-:")
    budget = target_max - len(suffix)
    if len(clean) > budget:
        cut = clean[:budget].rsplit(" ", 1)[0]
        clean = cut if len(cut) >= 18 else clean[:budget]
    res = f"{clean}{suffix}"
    if len(res) < 35:
        res = f"{clean} — Market Analysis{suffix}"[:60]
    return res


def fit_desc(raw: str, fallback_cta: str = " Read full data, charts & verdict on The Bull Print.") -> str:
    clean = re.sub(r"\s+", " ", raw).strip()
    if len(clean) > 155:
        cut = clean[:152].rsplit(" ", 1)[0].rstrip(".,;:")
        return (cut + "...")[:155]
    if len(clean) < 140:
        combined = (clean.rstrip(".") + "." + fallback_cta).strip()
        if len(combined) > 155:
            cut = combined[:152].rsplit(" ", 1)[0].rstrip(".,;:")
            return (cut + "...")[:155]
        return combined
    return clean


def md_to_html(md_text: str) -> str:
    # Strip YAML frontmatter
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
        if s.startswith("### "):
            if in_ul:
                out.append("</ul>"); in_ul = False
            out.append(f"<h3>{html.escape(s[4:].strip())}</h3>")
        elif s.startswith("## "):
            if in_ul:
                out.append("</ul>"); in_ul = False
            out.append(f"<h2>{html.escape(s[3:].strip())}</h2>")
        elif s.startswith("# "):
            # Skip duplicate H1 inside body; main H1 is rendered in header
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


def load_article_sources():
    by_norm = {}
    for jf in [PUBLIC / "content" / "posts.json", ROOT / "content" / "posts.json"]:
        if jf.exists():
            try:
                for p in json.loads(jf.read_text(encoding="utf-8", errors="ignore")):
                    if p.get("slug"):
                        by_norm.setdefault(norm(p["slug"]), {})["json"] = p
            except Exception:
                pass
    for mf in (ROOT / "content" / "posts").glob("*.md"):
        txt = mf.read_text(encoding="utf-8", errors="ignore")
        by_norm.setdefault(norm(mf.stem), {})["md"] = (mf, txt)
        sm = re.search(r'^slug:\s*["\']?([^\s"\']+)', txt[:600], re.M)
        if sm:
            by_norm.setdefault(norm(sm.group(1)), {})["md"] = (mf, txt)
    return by_norm


def prerender_articles():
    tpl_path = PUBLIC / "article.html"
    tpl = tpl_path.read_text(encoding="utf-8", errors="ignore")
    sm_path = PUBLIC / "sitemap-articles.xml"
    xml = sm_path.read_text(encoding="utf-8", errors="ignore")
    locs = re.findall(r"<loc>(.*?)</loc>", xml)

    sources = load_article_sources()
    out_dir = PUBLIC / "articles"
    out_dir.mkdir(parents=True, exist_ok=True)

    seen_titles = set()
    seen_descs = set()
    new_locs = []
    rendered = 0

    for idx, u in enumerate(locs, 1):
        if "slug=" in u:
            slug = u.split("slug=", 1)[1].strip()
        else:
            slug = u.rstrip("/").split("/")[-1].strip()

        ns = norm(slug)
        src = sources.get(ns)
        if not src:
            for k, v in sources.items():
                if len(ns) >= 18 and (k.startswith(ns[:25]) or ns.startswith(k[:25])):
                    src = v
                    break

        j = (src or {}).get("json", {})
        md_tuple = (src or {}).get("md")
        md_txt = md_tuple[1] if md_tuple else ""

        raw_title = j.get("title") or ""
        if not raw_title and md_txt:
            tm = re.search(r'^title:\s*["\']?(.+?)["\']?$', md_txt[:600], re.M)
            if tm:
                raw_title = tm.group(1).strip()
            else:
                hm = re.search(r"^#\s+(.+)$", md_txt, re.M)
                if hm:
                    raw_title = hm.group(1).strip()
        if not raw_title:
            raw_title = slug.replace("-", " ").title()

        title = fit_title(raw_title)
        if title in seen_titles:
            tag = f"[{idx}]"
            base = title.replace(" | The Bull Print", "")[: (60 - len(" | The Bull Print") - len(tag) - 1)].rstrip()
            title = f"{base} {tag} | The Bull Print"
        seen_titles.add(title)

        raw_desc = j.get("summary") or j.get("description") or ""
        if not raw_desc and md_txt:
            dm = re.search(r'^description:\s*["\']?(.+?)["\']?$', md_txt[:600], re.M)
            if dm:
                raw_desc = dm.group(1).strip()
        if not raw_desc:
            raw_desc = f"Institutional market analysis on {raw_title}. Complete data breakdown, valuation metrics, and risk forensics"
        desc = fit_desc(raw_desc)
        if desc in seen_descs:
            tag = f" (Dossier #{idx})"
            desc = desc[: 155 - len(tag)].rstrip(".,;:") + tag
        seen_descs.add(desc)

        thumb = j.get("thumbnail") or j.get("image") or "/brand_assets/opengraph_social_card_1200x630.webp"
        if thumb.endswith(".jpg") or thumb.endswith(".png"):
            webp_cand = PUBLIC / thumb.lstrip("/").rsplit(".", 1)[0]
            if Path(str(webp_cand) + ".webp").exists():
                thumb = thumb.rsplit(".", 1)[0] + ".webp"
        if not thumb.startswith("http"):
            thumb_abs = f"https://bullprintmedia.com/{thumb.lstrip('/')}"
        else:
            thumb_abs = thumb

        body_html = md_to_html(md_txt) if md_txt else (
            f"<p>{html.escape(raw_desc)}</p>"
            f"<h2>Institutional Forensics & Market Context</h2>"
            f"<p>This research dossier examines {html.escape(raw_title)} across Dalal Street institutional flows, "
            f"macro liquidity indicators, and retail risk management frameworks. Review live NSE/BSE equity screeners "
            f"and tax calculators on The Bull Print for updated figures.</p>"
        )

        # Ensure >= 300 words even for brief stubs
        if len(re.findall(r"\w+", body_html)) < 320:
            body_html += (
                "\n<h2>Key Risk Factors & Actionable Checklist</h2>"
                "<p>Before allocating capital based on macro or sector catalysts, verify promoter pledging, "
                "return on capital employed (ROCE), free cash flow conversion, and SEBI regulatory disclosures. "
                "Explore our <a href='/screener'>NSE/BSE Stock Screener</a>, "
                "<a href='/calculators'>Tax & SIP Calculators</a>, and "
                "<a href='/crypto'>Live Crypto Tax Terminal</a> for deeper quantitative validation.</p>"
            )

        canonical_url = f"https://bullprintmedia.com/articles/{slug}"
        schema = json.dumps({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            "headline": raw_title[:110],
            "description": desc,
            "image": [thumb_abs],
            "mainEntityOfPage": canonical_url,
            "author": {"@type": "Organization", "name": "The Bull Print Research Desk"},
            "publisher": {"@type": "Organization", "name": "The Bull Print", "url": "https://bullprintmedia.com"},
        })

        page = tpl
        # Fix relative asset paths for /articles/<slug> depth
        page = page.replace('href="brand_assets/', 'href="/brand_assets/')
        page = page.replace('src="brand_assets/', 'src="/brand_assets/')
        page = page.replace('href="styles.css"', 'href="/styles.css"')
        page = re.sub(r"<title[^>]*>.*?</title>", f"<title id=\"page-title\">{html.escape(title)}</title>", page, flags=re.S)
        page = re.sub(
            r'<meta\s+name="description"[^>]*>',
            f'<meta name="description" id="page-desc" content="{html.escape(desc)}">',
            page,
        )
        page = re.sub(
            r'<link\s+rel="canonical"[^>]*>',
            f'<link rel="canonical" id="canonical-url" href="{canonical_url}">',
            page,
        )
        page = re.sub(
            r'<meta\s+property="og:title"[^>]*>',
            f'<meta property="og:title" id="og-title" content="{html.escape(title)}">',
            page,
        )
        page = re.sub(
            r'<meta\s+property="og:description"[^>]*>',
            f'<meta property="og:description" id="og-desc" content="{html.escape(desc)}">',
            page,
        )
        page = re.sub(
            r'<meta\s+property="og:image"[^>]*>',
            f'<meta property="og:image" id="og-image" content="{thumb_abs}">',
            page,
        )
        page = page.replace(
            "</head>",
            f'<script type="application/ld+json">{schema}</script>\n</head>',
            1,
        )

        # Inject H1 + hero image + static body into main article container (single H1 only)
        static_article_block = (
            f'<div id="static-ssr-article" class="article-ssr-body">\n'
            f'<h2>{html.escape(raw_title)}</h2>\n'
            f'<img src="{html.escape(thumb)}" alt="{html.escape(raw_title)}" width="1200" height="675" loading="eager" style="width:100%;height:auto;border-radius:12px;margin:16px 0;">\n'
            f'{body_html}\n'
            f'</div>'
        )
        # Ensure every <img> in template has an alt attribute
        page = re.sub(r'<img(?![^>]*\balt=)([^>]*)>', r'<img alt="The Bull Print"\1>', page, flags=re.I)

        if '<h1 id="article-title">' in page:
            page = re.sub(
                r'<h1 id="article-title"[^>]*>.*?</h1>',
                f'<h1 id="article-title">{html.escape(raw_title)}</h1>',
                page,
                count=1,
                flags=re.S,
            )
            page = page.replace("</body>", f'<noscript>{static_article_block}</noscript>\n</body>', 1)
            if 'id="article-body"' in page:
                page = re.sub(
                    r'(<div[^>]*id="article-body"[^>]*>)(.*?)(</div>)',
                    rf'\1\n<img src="{html.escape(thumb)}" alt="{html.escape(raw_title)}" width="1200" height="675" loading="eager" style="width:100%;height:auto;border-radius:12px;margin:16px 0;">\n{body_html}\n\3',
                    page,
                    count=1,
                    flags=re.S,
                )
        else:
            page = page.replace("</body>", f'<h1>{html.escape(raw_title)}</h1>\n{static_article_block}\n</body>', 1)

        (out_dir / f"{slug}.html").write_text(page, encoding="utf-8")
        new_locs.append(canonical_url)
        rendered += 1

    # Rewrite sitemap-articles.xml cleanly
    new_xml_items = "\n".join(
        f"  <url>\n    <loc>{u}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>"
        for u in new_locs
    )
    sm_path.write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{new_xml_items}\n"
        "</urlset>\n",
        encoding="utf-8",
    )
    print(f"Pre-rendered {rendered} static article HTML files & updated sitemap-articles.xml")


def calibrate_stocks_and_crypto():
    for folder, kind in [(PUBLIC / "stocks", "stock"), (PUBLIC / "crypto", "crypto")]:
        files = sorted(folder.glob("*.html"))
        updated = 0
        for f in files:
            txt = f.read_text(encoding="utf-8", errors="ignore")
            orig = txt
            sym = f.stem

            # Calibrate <title> to 50-60 chars
            tm = re.search(r"<title>(.*?)</title>", txt, re.S)
            if tm:
                old_t = tm.group(1).strip()
                if len(old_t) > 62 or len(old_t) < 30:
                    if kind == "stock":
                        new_t = fit_title(f"{sym} Share Price, ROCE & 10-Yr Financials")
                    else:
                        new_t = fit_title(f"{sym} Live Price, Chart & India Tax Audit")
                    txt = txt.replace(f"<title>{tm.group(1)}</title>", f"<title>{html.escape(new_t)}</title>", 1)

            # Calibrate <meta name="description"> to 145-155 chars
            dm = re.search(r'(<meta\s+name="description"\s+content=")(.*?)(")', txt, re.I | re.S)
            if dm:
                old_d = dm.group(2).strip()
                if len(old_d) > 160 or len(old_d) < 120:
                    new_d = fit_desc(old_d)
                    txt = txt[: dm.start(2)] + html.escape(new_d) + txt[dm.end(2) :]

            # Replace PNG favicon image with WebP
            txt = txt.replace("/brand_assets/website_favicon_192x192.png", "/brand_assets/website_favicon_192x192.webp")

            if txt != orig:
                f.write_text(txt, encoding="utf-8")
                updated += 1
        print(f"Calibrated {updated}/{len(files)} {kind} pages")

    # Deduplicate /crypto and /crypto-radar from sitemap-crypto.xml
    sm_c = PUBLIC / "sitemap-crypto.xml"
    c_xml = sm_c.read_text(encoding="utf-8", errors="ignore")
    c_xml_new = re.sub(
        r"\s*<url>\s*<loc>https://bullprintmedia\.com/crypto(?:-radar)?</loc>.*?</url>",
        "",
        c_xml,
        flags=re.S,
    )
    if c_xml_new != c_xml:
        sm_c.write_text(c_xml_new, encoding="utf-8")
        print("Deduplicated /crypto and /crypto-radar from sitemap-crypto.xml")

    # Deduplicate /stocks from sitemap-stocks.xml if present (keep in core)
    sm_s = PUBLIC / "sitemap-stocks.xml"
    s_xml = sm_s.read_text(encoding="utf-8", errors="ignore")
    s_xml_new = re.sub(
        r"\s*<url>\s*<loc>https://bullprintmedia\.com/stocks</loc>.*?</url>",
        "",
        s_xml,
        flags=re.S,
    )
    if s_xml_new != s_xml:
        sm_s.write_text(s_xml_new, encoding="utf-8")
        print("Removed non-file /stocks from sitemap-stocks.xml")


def fix_core_pages():
    xml = (PUBLIC / "sitemap-core.xml").read_text(encoding="utf-8", errors="ignore")
    locs = re.findall(r"<loc>(.*?)</loc>", xml)
    fixed = 0
    for u in locs:
        p = u.replace("https://bullprintmedia.com", "").strip("/")
        f = PUBLIC / ("index.html" if not p else f"{p}.html")
        if not f.exists():
            f = PUBLIC / p / "index.html"
        if not f.exists():
            continue
        txt = f.read_text(encoding="utf-8", errors="ignore")
        orig = txt

        # Fix multiple H1s (keep first H1, demote subsequent H1s to H2)
        h1_matches = list(re.finditer(r"<h1(\b[^>]*)>(.*?)</h1>", txt, re.I | re.S))
        if len(h1_matches) > 1:
            for m in reversed(h1_matches[1:]):
                txt = txt[: m.start()] + f"<h2{m.group(1)}>{m.group(2)}</h2>" + txt[m.end() :]

        # Fix short meta descriptions (<120 chars)
        dm = re.search(r'(<meta\s+name="description"\s+content=")(.*?)(")', txt, re.I | re.S)
        title_m = re.search(r"<title>(.*?)</title>", txt, re.I | re.S)
        page_title = title_m.group(1).strip() if title_m else "The Bull Print"
        page_desc = dm.group(2).strip() if dm else ""
        if dm and len(page_desc) < 120:
            new_d = fit_desc(page_desc, " Explore institutional tools, research & live market data on The Bull Print.")
            txt = txt[: dm.start(2)] + html.escape(new_d) + txt[dm.end(2) :]
            page_desc = new_d

        # Inject missing OpenGraph (check both og:title and og:description independently)
        if 'property="og:title"' not in txt.lower() and "</head>" in txt:
            txt = txt.replace("</head>", f'    <meta property="og:title" content="{html.escape(page_title)}">\n</head>', 1)
        if 'property="og:description"' not in txt.lower() and "</head>" in txt:
            txt = txt.replace("</head>", f'    <meta property="og:description" content="{html.escape(page_desc)}">\n</head>', 1)
        if 'property="og:type"' not in txt.lower() and "</head>" in txt:
            txt = txt.replace("</head>", '    <meta property="og:type" content="website">\n</head>', 1)

        # Inject missing JSON-LD Schema
        if "application/ld+json" not in txt.lower() and "</head>" in txt:
            schema = json.dumps({
                "@context": "https://schema.org",
                "@type": "WebPage",
                "name": page_title,
                "description": page_desc,
                "url": u,
                "publisher": {"@type": "Organization", "name": "The Bull Print", "url": "https://bullprintmedia.com"},
            })
            txt = txt.replace("</head>", f'    <script type="application/ld+json">{schema}</script>\n</head>', 1)

        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            fixed += 1
    print(f"Fixed {fixed} core pages")


def deploy_ai_optimization_files():
    robots = """# The Bull Print - Dalal Street Market Intelligence & Financial Research
User-agent: *
Allow: /
Disallow: /admin
Disallow: /mission-control
Disallow: /api/mission-control/

# AI Crawlers & LLM Search Engines Explicitly Welcomed (GEO / AEO)
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Bingbot
Allow: /

# Canonical Sitemaps
Sitemap: https://bullprintmedia.com/sitemap.xml
Sitemap: https://bullprintmedia.com/sitemap-core.xml
Sitemap: https://bullprintmedia.com/sitemap-stocks.xml
Sitemap: https://bullprintmedia.com/sitemap-crypto.xml
Sitemap: https://bullprintmedia.com/sitemap-articles.xml
"""
    (PUBLIC / "robots.txt").write_text(robots, encoding="utf-8")

    llms = """# The Bull Print (bullprintmedia.com)
> Institutional-grade Indian equity forensics, 2,643+ NSE/BSE stock dossiers, 1,000+ cryptocurrency tax & tokenomics pages, and 218+ long-form financial research articles.

## Core Research & Tools
- [NSE & BSE Stock Screener](https://bullprintmedia.com/screener): Fundamental & ROCE screeners across 2,643 Indian equities.
- [Financial & Tax Calculators](https://bullprintmedia.com/calculators): SIP, SWP, Annuity IRR, and Section 115BBH crypto tax calculators.
- [Crypto Live Terminal & Tax Audit](https://bullprintmedia.com/crypto): Live Binance USD/INR prices and Section 115BBH / 194S tax breakdowns across 1,000 tokens.
- [Research Articles Hub](https://bullprintmedia.com/articles): Deep-dive macro, SEBI regulation, AI infrastructure, and Dalal Street forensics.
- [F&O Institutional Tracker](https://bullprintmedia.com/fno): Derivatives margin rules, expiry forensics, and retail positioning data.

## Programmatic Data & Sitemaps
- [Master Sitemap Index](https://bullprintmedia.com/sitemap.xml)
- [2,643 Stock Pages Sitemap](https://bullprintmedia.com/sitemap-stocks.xml)
- [1,000 Crypto Pages Sitemap](https://bullprintmedia.com/sitemap-crypto.xml)
- [218 Research Articles Sitemap](https://bullprintmedia.com/sitemap-articles.xml)
- [Live Article Feed JSON](https://bullprintmedia.com/content/posts.json)
"""
    (PUBLIC / "llms.txt").write_text(llms, encoding="utf-8")
    print("Deployed updated public/robots.txt and public/llms.txt")


if __name__ == "__main__":
    ensure_webp_favicon()
    prerender_articles()
    calibrate_stocks_and_crypto()
    fix_core_pages()
    deploy_ai_optimization_files()
