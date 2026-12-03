#!/usr/bin/env python3
"""
Deep AI Optimization Scan (GEO, AEO, LLMO, AIO, AI SEO, AISO, GAIO, GSO)
across all 3,884 sitemap pages of The Bull Print.
"""
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path("/Users/apple/Documents/Antigravity/untitled folder")
PUBLIC = ROOT / "public"

SITEMAPS = {
    "core": PUBLIC / "sitemap-core.xml",
    "articles": PUBLIC / "sitemap-articles.xml",
    "stocks": PUBLIC / "sitemap-stocks.xml",
    "crypto": PUBLIC / "sitemap-crypto.xml",
}


def resolve_local(url_path: str):
    p = url_path.strip("/")
    if not p:
        return PUBLIC / "index.html"
    for c in [PUBLIC / f"{p}.html", PUBLIC / p / "index.html", PUBLIC / p]:
        if c.is_file():
            return c
    return None


def main():
    stats = defaultdict(Counter)
    total = 0

    for bucket, sm in SITEMAPS.items():
        locs = re.findall(r"<loc>(.*?)</loc>", sm.read_text(encoding="utf-8", errors="ignore"))
        for u in locs:
            total += 1
            stats[bucket]["total"] += 1
            f = resolve_local(urlparse(u).path)
            if not f:
                stats[bucket]["missing_file"] += 1
                continue
            s = f.read_text(encoding="utf-8", errors="ignore")
            sl = s.lower()

            # 1. GEO / GAIO / GSO: Factual/numeric density, dateModified/datePublished, Author/Publisher
            has_dates = ("datepublished" in sl or "datemodified" in sl)
            has_publisher = ("publisher" in sl or "organization" in sl)
            text_only = re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", s, flags=re.S | re.I)
            stat_hits = len(re.findall(r"(?:₹|\$|%|\b202[4-7]\b|\b115bbh\b|\bsebi\b|\brbi\b|\bnse\b)", text_only, re.I))
            has_stats = stat_hits >= 3

            # 2. AEO: FAQPage schema, Question headings / Q&A, Tables/Lists
            has_faq_schema = "faqpage" in sl
            has_table_or_list = ("<table" in sl or "<ul" in sl or "<ol" in sl)
            has_summary_or_qa = ("key takeaway" in sl or "faq" in sl or "frequently asked" in sl or "verdict" in sl or "?" in text_only[:2500])

            # 3. LLMO: Clean H1/H2 hierarchy, BreadcrumbList, Rich Entity Schema
            has_h1 = "<h1" in sl
            has_h2 = "<h2" in sl
            has_breadcrumb = "breadcrumblist" in sl
            has_entity_schema = any(t in sl for t in ("newsarticle", "financialproduct", "dataset", "corporation", "webpage", "webapplication", "softwareapplication", "collectionpage"))

            # 4. AIO / AI SEO / AISO: No noai/noindex meta directive, canonical, og tags
            blocked_ai = bool(re.search(r'<meta[^>]+(?:name=["\']robots["\'][^>]+content=["\'][^"\']*(?:noindex|noai|noimageai))', sl))
            has_canonical = 'rel="canonical"' in sl or "rel='canonical'" in sl

            if has_dates: stats[bucket]["geo_dates"] += 1
            if has_publisher: stats[bucket]["geo_publisher"] += 1
            if has_stats: stats[bucket]["geo_stat_density"] += 1
            if has_faq_schema: stats[bucket]["aeo_faq_schema"] += 1
            if has_table_or_list: stats[bucket]["aeo_tables_lists"] += 1
            if has_summary_or_qa: stats[bucket]["aeo_qa_or_summary"] += 1
            if has_h1 and has_h2: stats[bucket]["llmo_headings"] += 1
            if has_breadcrumb: stats[bucket]["llmo_breadcrumb"] += 1
            if has_entity_schema: stats[bucket]["llmo_entity_schema"] += 1
            if not blocked_ai and has_canonical: stats[bucket]["aio_indexable"] += 1

    # Check site-wide AI infra
    robots = (PUBLIC / "robots.txt").read_text(errors="ignore")
    llms_exists = (PUBLIC / "llms.txt").exists()
    llms_full_exists = (PUBLIC / "llms-full.txt").exists()
    ai_bots = [b for b in ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"] if b in robots]

    print(json.dumps({
        "total_pages": total,
        "site_ai_infra": {
            "llms_txt": llms_exists,
            "llms_full_txt": llms_full_exists,
            "robots_allowed_ai_bots": ai_bots,
        },
        "buckets": {b: dict(c) for b, c in stats.items()},
    }, indent=2))


if __name__ == "__main__":
    main()
