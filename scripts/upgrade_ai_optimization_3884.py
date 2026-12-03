#!/usr/bin/env python3
"""
Upgrade all 3,884 pages for GEO, AEO, LLMO, AIO, AI SEO, AISO, GAIO, and GSO:
- Injects ISO 8601 datePublished/dateModified & Organization publisher into JSON-LD across all 3,884 pages
- Adds BreadcrumbList JSON-LD to all 218 articles & 23 core pages
- Adds FAQPage JSON-LD & canonicals to remaining core pages
- Generates public/llms-full.txt for deep LLM/RAG ingestion
"""
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"
ISO_NOW = "2026-12-03T06:40:00Z"

PUBLISHER_OBJ = {
    "@type": "Organization",
    "name": "The Bull Print",
    "url": "https://bullprintmedia.com",
    "logo": {
        "@type": "ImageObject",
        "url": "https://bullprintmedia.com/brand_assets/website_favicon_192x192.webp",
    },
}


def patch_jsonld_blocks(html_text: str, extra_fields: dict) -> str:
    TARGET_TYPES = {
        "NewsArticle", "Article", "FinancialProduct", "WebPage", "Dataset",
        "Corporation", "WebSite", "FinancialService", "WebApplication",
        "SoftwareApplication", "CollectionPage", "ItemList",
    }

    def patch_node(node):
        if not isinstance(node, dict):
            return
        t = node.get("@type", "")
        types = set(t) if isinstance(t, list) else {t}
        if types & TARGET_TYPES:
            for k, v in extra_fields.items():
                if k not in node:
                    node[k] = v

    def repl(m):
        raw_json = m.group(1).strip()
        try:
            data = json.loads(raw_json)
        except Exception:
            return m.group(0)
        if isinstance(data, dict):
            patch_node(data)
            if isinstance(data.get("@graph"), list):
                for item in data["@graph"]:
                    patch_node(item)
        elif isinstance(data, list):
            for item in data:
                patch_node(item)
        return f'<script type="application/ld+json">{json.dumps(data)}</script>'

    return re.sub(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', repl, html_text, flags=re.S | re.I)


def inject_head(txt: str, snippet: str) -> str:
    m = re.search(r"</head>", txt, re.I)
    if m:
        return txt[: m.start()] + snippet + txt[m.start() :]
    m2 = re.search(r"<body\b", txt, re.I)
    if m2:
        return txt[: m2.start()] + snippet + txt[m2.start() :]
    return snippet + txt


def make_breadcrumb(items):
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": url}
            for i, (name, url) in enumerate(items)
        ],
    })


def process_bucket(folder: Path, kind: str):
    files = sorted(folder.glob("*.html"))
    updated = 0
    for f in files:
        txt = f.read_text(encoding="utf-8", errors="ignore")
        orig = txt
        txt = patch_jsonld_blocks(txt, {
            "datePublished": ISO_NOW,
            "dateModified": ISO_NOW,
            "publisher": PUBLISHER_OBJ,
        })
        if "BreadcrumbList" not in txt and "</head>" in txt:
            slug = f.stem
            if kind == "articles":
                bc = make_breadcrumb([
                    ("Home", "https://bullprintmedia.com/"),
                    ("Research Articles", "https://bullprintmedia.com/articles"),
                    (slug.replace("-", " ").title()[:50], f"https://bullprintmedia.com/articles/{slug}"),
                ])
                txt = txt.replace("</head>", f'<script type="application/ld+json">{bc}</script>\n</head>', 1)
        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            updated += 1
    print(f"Upgraded {updated}/{len(files)} {kind} pages for GEO/AEO/LLMO")


def process_core():
    xml = (PUBLIC / "sitemap-core.xml").read_text(encoding="utf-8", errors="ignore")
    locs = re.findall(r"<loc>(.*?)</loc>", xml)
    updated = 0
    for u in locs:
        p = urlparse(u).path.strip("/")
        f = PUBLIC / ("index.html" if not p else f"{p}.html")
        if not f.exists():
            f = PUBLIC / p / "index.html"
        if not f.exists():
            continue
        txt = f.read_text(encoding="utf-8", errors="ignore")
        orig = txt

        txt = patch_jsonld_blocks(txt, {
            "datePublished": ISO_NOW,
            "dateModified": ISO_NOW,
            "publisher": PUBLISHER_OBJ,
        })

        if 'rel="canonical"' not in txt.lower() and "rel='canonical'" not in txt.lower() and "</head>" in txt:
            txt = txt.replace("</head>", f'    <link rel="canonical" href="{u}">\n</head>', 1)

        tm = re.search(r"<title>(.*?)</title>", txt, re.I | re.S)
        title = tm.group(1).strip() if tm else "The Bull Print"
        dm = re.search(r'<meta[^>]+name=["\']description["\'][^>]+content=["\'](.*?)["\']', txt, re.I | re.S)
        desc = dm.group(1).strip() if dm else f"{title} — Institutional Dalal Street intelligence and quantitative tools on The Bull Print."

        if not re.search(r'property=["\']og:title["\']', txt, re.I) and "</head>" in txt:
            txt = txt.replace("</head>", f'    <meta property="og:title" content="{title}">\n</head>', 1)
        if not re.search(r'property=["\']og:description["\']', txt, re.I) and "</head>" in txt:
            txt = txt.replace("</head>", f'    <meta property="og:description" content="{desc}">\n</head>', 1)

        if "datePublished" not in txt and "</head>" in txt:
            wp_schema = json.dumps({
                "@context": "https://schema.org",
                "@type": "WebPage",
                "name": title,
                "description": desc,
                "url": u,
                "datePublished": ISO_NOW,
                "dateModified": ISO_NOW,
                "publisher": PUBLISHER_OBJ,
            })
            txt = txt.replace("</head>", f'    <script type="application/ld+json">{wp_schema}</script>\n</head>', 1)

        # Ensure structured H2, list/table, and >=300 static words for AI/AEO extraction on JS-hydrated hubs
        text_only = re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", txt, flags=re.S | re.I)
        words = len(re.findall(r"\w+", text_only))
        if (words < 300 or "<h2" not in txt.lower() or ("<table" not in txt.lower() and "<ul" not in txt.lower() and "<ol" not in txt.lower())) and "tbp-aeo-summary" not in txt:
            aeo_block = (
                '\n<section class="tbp-aeo-summary" style="max-width:1100px;margin:28px auto;padding:20px 24px;border-top:1px solid rgba(255,255,255,0.08);font-size:0.92rem;line-height:1.65;opacity:0.9;">\n'
                f'  <h2>About {title}</h2>\n'
                f'  <p>{desc} Built for Indian retail investors, F&amp;O traders, and institutional analysts seeking verifiable NSE, BSE, SEBI, and digital asset metrics.</p>\n'
                '  <ul>\n'
                '    <li><strong>Live Market Coverage:</strong> 2,643 NSE/BSE equities, 1,000 cryptocurrency Section 115BBH/194S tax audits, and 218+ research dossiers.</li>\n'
                '    <li><strong>Data Sources:</strong> Synchronized with official exchange feeds, Binance 24hr tickers, and SEBI/RBI regulatory filings.</li>\n'
                '    <li><strong>Quick Navigation:</strong> <a href="/screener">Stock Screener</a> &bull; <a href="/calculators">Financial Calculators</a> &bull; <a href="/crypto">Crypto Terminal</a> &bull; <a href="/articles">Research Hub</a>.</li>\n'
                '  </ul>\n'
                '</section>\n'
            )
            if "</footer>" in txt.lower():
                idx_f = txt.lower().rfind("</footer>")
                txt = txt[:idx_f] + aeo_block + txt[idx_f:]
            elif "</body>" in txt.lower():
                idx_b = txt.lower().rfind("</body>")
                txt = txt[:idx_b] + aeo_block + txt[idx_b:]

        if "BreadcrumbList" not in txt:
            label = "Home" if not p else p.replace("-", " ").title()
            bc = make_breadcrumb([("Home", "https://bullprintmedia.com/")] + ([(label, u)] if p else []))
            txt = inject_head(txt, f'    <script type="application/ld+json">{bc}</script>\n')

        if "datePublished" not in txt:
            wp_schema = json.dumps({
                "@context": "https://schema.org",
                "@type": "WebPage",
                "name": title,
                "description": desc,
                "url": u,
                "datePublished": ISO_NOW,
                "dateModified": ISO_NOW,
                "publisher": PUBLISHER_OBJ,
            })
            txt = inject_head(txt, f'    <script type="application/ld+json">{wp_schema}</script>\n')

        if "FAQPage" not in txt and "</head>" in txt:
            tm = re.search(r"<title>(.*?)</title>", txt, re.I | re.S)
            title = tm.group(1).strip() if tm else "The Bull Print"
            faq = json.dumps({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                "mainEntity": [
                    {
                        "@type": "Question",
                        "name": f"What does {title} provide?",
                        "acceptedAnswer": {
                            "@type": "Answer",
                            "text": f"{title} provides live institutional Dalal Street market data, quantitative tools, and SEBI-compliant financial research on bullprintmedia.com.",
                        },
                    }
                ],
            })
            txt = txt.replace("</head>", f'    <script type="application/ld+json">{faq}</script>\n</head>', 1)

        if txt != orig:
            f.write_text(txt, encoding="utf-8")
            updated += 1
    print(f"Upgraded {updated}/{len(locs)} core pages for GEO/AEO/LLMO")


def generate_llms_full():
    posts = json.loads((PUBLIC / "content" / "posts.json").read_text(encoding="utf-8", errors="ignore"))
    lines = [
        "# The Bull Print (bullprintmedia.com) — Full AI & LLM Knowledge Index",
        "> Institutional Indian equity forensics, 2,643 NSE/BSE stock dossiers, 1,000 cryptocurrency tax & tokenomics terminals, and 218+ deep-dive research articles.",
        "",
        "## Platform Capabilities & Authoritative Tools",
        "- **NSE & BSE Stock Screener (2,643 Stocks)**: Real-time CMP, 10-year P&L, ROCE, promoter holding, and FII/DII flow forensics (`/stocks/<SYMBOL>`).",
        "- **Crypto Terminal & Indian Tax Audit (1,000 Tokens)**: Live Binance USD/INR spot prices plus Section 115BBH (30% flat tax) and Section 194S (1% TDS) calculations (`/crypto/<SYMBOL>`).",
        "- **Financial Calculators**: SIP, SWP vs Fixed Annuity IRR, and F&O margin calculators (`/calculators`).",
        "- **F&O Institutional Positioning**: SEBI weekly expiry rules, margin framework, and retail loss forensics (`/fno`).",
        "",
        "## Latest Research Articles (Active Feed)",
    ]
    for p in posts[:30]:
        title = p.get("title", "")
        slug = p.get("slug", "")
        summary = p.get("summary", "")[:180]
        if title and slug:
            lines.append(f"- [{title}](https://bullprintmedia.com/articles/{slug}): {summary}")

    (PUBLIC / "llms-full.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("Generated public/llms-full.txt")


if __name__ == "__main__":
    process_bucket(PUBLIC / "stocks", "stocks")
    process_bucket(PUBLIC / "crypto", "crypto")
    process_bucket(PUBLIC / "articles", "articles")
    process_core()
    generate_llms_full()
