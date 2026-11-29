#!/usr/bin/env python3
"""
Forensic Community Syndicator for Dalal Street & Crypto Communities:
Generates authentic, high-reputation, non-spammy forensic breakdown packages for:
1. Reddit: r/IndianStreetBets, r/IndiaInvestments, r/CryptoCurrency, r/solana, r/stocks
2. X / Crypto Twitter: Viral high-authority threads tagging protocols, analysts, and statutory bodies.
"""

import json
import os
import sys
from pathlib import Path
from datetime import datetime

ROOT = Path(__file__).resolve().parent.parent
SYNDICATION_DIR = ROOT / "content" / "syndication"
SYNDICATION_DIR.mkdir(parents=True, exist_ok=True)

SYNDICATION_TEMPLATES = [
    {
        "id": "crypto_tax_115bbh",
        "title": "How Much Tax on ₹1 Lakh Crypto Profit in India? Section 115BBH & 194S Complete Forensic Guide",
        "reddit_subs": ["r/IndianStreetBets", "r/IndiaInvestments", "r/CryptoIndia"],
        "reddit_title": "[Forensic DD] The Section 115BBH Trap: Why ₹1L Profit on BTC + ₹60k Loss on ETH Leaves You With ₹31,200 Tax and No Set-Off (Full Math & Schedule VDA Breakdown)",
        "reddit_content": """### Background & Why Most Retail Crypto Traders Get It Wrong

With tax filing deadlines and AIS reporting becoming fully automated with Indian exchanges (CoinDCX, WazirX, CoinSwitch), there is a massive misconception among Indian retail traders regarding how crypto gains are taxed under the Income Tax Act, 1961.

Many traders assume: *"I bought BTC, made ₹1,00,000. I bought ETH, lost ₹60,000. My net gain is ₹40,000, so I pay tax on ₹40,000."*

**Under Section 115BBH, that calculation is illegal and will trigger an automated scrutiny notice from the IT department.**

Here is the exact forensic math, statutory sub-clauses, and how to file Schedule VDA without getting penalized.

---

### 1. The Statutory Iron Curtain: Section 115BBH(2)

Under Section 115BBH(1), any income arising from the transfer of a Virtual Digital Asset (VDA) is taxed at a flat rate of **30%** plus a **4% Health & Education cess**, bringing the baseline effective rate to **31.20%**.

The trap lies in **Section 115BBH(2)**:
1. **Zero Deduction Except Cost of Acquisition**: You cannot claim brokerage, exchange withdrawal fees, gas fees, depreciation, internet bills, or electricity. Only the purchase price is deductible.
2. **Zero Loss Set-Off**: Loss from the transfer of one VDA cannot be set off against income from another VDA.
3. **Zero Loss Carry Forward**: VDA losses cannot be carried forward to subsequent financial years.
4. **No Basic Exemption Shield**: Even if your total annual income is below ₹3,00,000 (New Regime), your crypto gains are taxed at 30% from rupee one.

---

### 2. The Forensic Ledger: 3 Scenarios Calculated

| Parameter | Scenario A: Pure ₹1L Gain | Scenario B: ₹1L Gain + ₹60k Loss | Scenario C: Equity Equivalent (LTCG) |
| :--- | :--- | :--- | :--- |
| **Gross Profit (BTC)** | +₹1,00,000 | +₹1,00,000 | +₹1,00,000 |
| **Gross Loss (ETH)** | ₹0 | -₹60,000 | -₹60,000 |
| **Taxable Income** | **₹1,00,000** | **₹1,00,000** *(Loss Disallowed)* | **₹40,000** *(Loss Offset Allowed)* |
| **Base Tax** | ₹30,000 (30%) | ₹30,000 (30%) | ₹0 *(Under ₹1.25L Exemption)* |
| **4% Cess** | ₹1,200 | ₹1,200 | ₹0 |
| **Total Tax Payable** | **₹31,200** | **₹31,200** | **₹0** |
| **Net In Hand Post-Tax**| **₹68,800** | **₹8,800** *(Real Net Profit)* | **₹40,000** |
| **Effective Tax on In-Hand Profit** | 31.2% | **78.0%** | **0.0%** |

Notice Scenario B: Your actual wallet profit was ₹40,000 (₹1L gain minus ₹60k loss). But because the ₹60,000 ETH loss is quarantined and disallowed under 115BBH(2)(b), you must hand over ₹31,200 to the government. **You keep just ₹8,800—an effective tax rate of 78% on your net gains!**

*Full forensic guide on @TheBullPrint: https://bullprintmedia.com/posts/how-much-tax-on-1-lakh-crypto-profit-in-india-section-115bbh*""",
        "x_thread": [
            "1/8 🚨 The ₹1,00,000 Crypto Tax Trap in India:\n\nIf you made ₹1,00,000 on $BTC but lost ₹60,000 on $ETH this year, you might think your taxable profit is ₹40,000.\n\nWrong. Under Section 115BBH, your taxable profit is still ₹1,00,000. And your tax bill is ₹31,200.\n\nHere is the brutal forensic breakdown 🧵👇",
            "2/8 ⚖️ Statutory Framework (Finance Act Section 115BBH):\n\nVirtual Digital Assets (VDAs) are taxed at a flat 30% + 4% cess = 31.20% flat.\n\nUnlike equities on the NSE which get ₹1.25L tax-free LTCG under 112A, crypto has ZERO basic exemption shield.\n\nEven if your salary is ₹0, crypto is taxed from Rupee One.",
            "3/8 🚫 The 'Zero Set-Off' Iron Curtain:\n\nSection 115BBH(2)(b) strictly prohibits setting off loss from one crypto against gain from another.\n\n• Gain on Bitcoin: +₹1,00,000\n• Loss on Ethereum: -₹60,000\n• Taxable Gain: ₹1,00,000\n• Tax Due: ₹31,200\n• Real Cash Kept: ₹8,800\n\nEffective tax rate on your net in-hand profit: 78.0%!",
            "4/8 🎯 Section 194S (1% TDS):\n\nIndian exchanges deduct 1% TDS on the GROSS transaction value—not profit.\n\nThis TDS is mapped directly to your PAN in Form 26AS and AIS (Code E-28). The tax department already knows your trades."
        ]
    },
    {
        "id": "sebi_fo_margin_framework",
        "title": "SEBI New F&O Margin Framework & Weekly Index Expiry Rules",
        "reddit_subs": ["r/IndianStreetBets", "r/IndiaInvestments"],
        "reddit_title": "[Forensic DD] SEBI's New F&O Framework: Why Contract Size Surge to ₹15 Lakhs and Single Weekly Expiry Decimates Retail Option Buying",
        "reddit_content": """### The Structural End of Daily 0DTE Expiry Gambling

SEBI's circular (SEBI/HO/MRD/MRD-PoD-2/P/CIR/2024/132) has fundamentally rewritten the rules for Dalal Street derivatives.

With retail losses surpassing **₹1.81 Lakh Crore** across FY22-FY24, the regulator implemented 6 non-negotiable structural measures:
1. Minimum contract size tripled to ₹15L–₹20L.
2. Weekly contracts restricted to 1 benchmark per exchange (NSE Nifty & BSE Sensex).
3. 2% additional Extreme Loss Margin (ELM) on expiry day.
4. Upfront option premium collection mandatory.

Here is the options Greeks breakdown and capital requirements for retail traders.

*Full forensic model on @TheBullPrint: https://bullprintmedia.com/posts/sebi-new-fo-margin-framework-weekly-expiry-rules-retail-traders*""",
        "x_thread": [
            "1/8 🚨 Dalal Street F&O Rule Changes Explained:\n\nSEBI's landmark derivatives framework is now live. Minimum contract size has jumped to ₹15-20 Lakhs, and daily expiry gambling is dead.\n\nHere is how institutional proprietary desks trade this vs retail 🧵👇",
            "2/8 📉 The ₹1.81 Lakh Crore Toll:\n\nSEBI's empirical study revealed that 93% of retail option traders lose money. Average loss: ₹1.25 Lakhs per trader.\n\nTransaction costs (STT, GST, brokerage) added another 30% drag.",
            "3/8 🛡️ Single Expiry Rule:\n\nNo more Bank Nifty Wednesdays, Nifty Thursdays, Sensex Fridays. Expiries are capped at ONE benchmark per exchange. Capital churning has been structurally throttled.",
            "4/8 📊 Full Greek & margin analysis on @TheBullPrint: https://bullprintmedia.com/posts/sebi-new-fo-margin-framework-weekly-expiry-rules-retail-traders"
        ]
    },
    {
        "id": "strait_of_hormuz_freight",
        "title": "Strait of Hormuz Crude Tanker Freight Rate Spikes",
        "reddit_subs": ["r/stocks", "r/energy", "r/IndianStreetBets"],
        "reddit_title": "[Energy Forensics] Strait of Hormuz Choke-Point: How a JWC War-Risk Breach Triggers 700% Hull Insurance Spikes and VLCC Freight Surges",
        "reddit_content": """### Choke-Point Logistics & Refining Margin Compression

21 million barrels of crude pass through the 21-nautical-mile Strait of Hormuz daily.

When Lloyd's Joint War Committee (JWC) declares an active breach:
- Additional War Risk Premiums (AWRP) spike from 0.025% to 0.75% of hull value ($900,000 surcharge per voyage).
- VLCC spot freight rates jump from WS 55 to WS 150+.
- Landed freight cost increases by $3.80/barrel, compressing refiner Gross Refining Margins (GRMs) across Asia.

*Full logistics breakdown on @TheBullPrint: https://bullprintmedia.com/posts/strait-of-hormuz-crude-tanker-freight-rates-war-risk-insurance*""",
        "x_thread": [
            "1/7 🛢️ Strait of Hormuz Underwriting Breakdown:\n\n20% of global oil flows through a 21-mile strait. When war risk alerts fire, supertanker insurance costs explode by 2,900% overnight.\n\nHere is the maritime logistics math 🧵👇",
            "2/7 🚢 The $120M VLCC Vulnerability:\n\nA standard supertanker costs ~$120M. Peace-time hull insurance is $30,000/week. JWC breach war risk escalates to $900,000 per 7-day voyage.",
            "3/7 🇮🇳 Refiner Impact:\n\nIndian refiners (Reliance, IOCL) import 55%+ of crude through Hormuz. A $4/bbl freight surge directly erodes domestic refining economics.",
            "4/7 📊 Full report on @TheBullPrint: https://bullprintmedia.com/posts/strait-of-hormuz-crude-tanker-freight-rates-war-risk-insurance"
        ]
    },
    {
        "id": "annuity_vs_swp_irr",
        "title": "Fixed Annuity IRR vs Mutual Fund SWP Payout Forensics",
        "reddit_subs": ["r/IndiaInvestments", "r/personalfinance"],
        "reddit_title": "[Retirement Math] The Annuity Mirage: Why 'Guaranteed 6.5%' Annuities Deliver Negative Real Returns (-1.85%) vs Mutual Fund SWP",
        "reddit_content": """### Don't Confuse Cash Flow Yield With Investment Return

Insuring your retirement with immediate annuities guarantees one thing: real purchasing power loss.

- Insurer pitch: 'Guaranteed 6.5% for life.'
- Actual nominal IRR with Return of Purchase Price: **5.72%**.
- After 30% slab tax and 6.5% inflation: **Real IRR = -1.85%**.

In contrast, a balanced equity-debt SWP taxed at 12.5% LTCG provides 3.4x greater terminal wealth to heirs over 25 years.

*Full 25-year cash flow table on @TheBullPrint: https://bullprintmedia.com/posts/annuity-irr-calculation-vs-mutual-fund-swp-payout-forensics*""",
        "x_thread": [
            "1/7 🚨 The Retirement Annuity Trap:\n\nFinancial agents love pitching 'Guaranteed 6.5% Income for Life' annuities to retirees.\n\nHere is why the actual real return is NEGATIVE 1.85% post-tax and inflation 🧵👇",
            "2/7 🔢 Yield vs Return:\n\nAnnuities pay out from your own principal. Nominal IRR is only 5.4% to 5.7%.\n\nAnnuity payouts are taxed as 'Income from Other Sources' at up to 39% slab rate.",
            "3/7 📈 The SWP Alternative:\n\nA Mutual Fund SWP taxes only the capital gains component at 12.5% LTCG. The rest is tax-free return of capital.",
            "4/7 🎯 Full 25-year comparison model on @TheBullPrint: https://bullprintmedia.com/posts/annuity-irr-calculation-vs-mutual-fund-swp-payout-forensics"
        ]
    },
    {
        "id": "ai_nuclear_smr_ppa",
        "title": "AI Data Center SMR Nuclear Power Purchase Agreements",
        "reddit_subs": ["r/stocks", "r/hardware", "r/energy"],
        "reddit_title": "[Deep Tech Forensics] Nuclear Baseload for AI: Why Big Tech Is Paying a 75% Power Premium ($125/MWh) for SMR PPAs",
        "reddit_content": """### Megawatts Are the New Floating-Point Operations

A single 100k GPU cluster of Nvidia Blackwell GB200 NVL72 racks draws 130 MW of continuous power.

With US utility interconnection queues delayed by 5-7 years, hyperscalers (Microsoft, Amazon, Google) are going 'behind-the-meter' with Small Modular Nuclear Reactors (SMRs).

- Utility Grid LCOE: $65/MWh (5-7 yr wait).
- Nuclear SMR LCOE: $115-$145/MWh (On-site 24/7 five-nines baseload).

*Full levelized cost of electricity breakdown on @TheBullPrint: https://bullprintmedia.com/posts/ai-data-center-power-agreements-small-modular-nuclear-reactors-smr*""",
        "x_thread": [
            "1/7 ⚡ The AI Energy Collision:\n\nCompute cannot outpace megawatts. A 100k Nvidia Blackwell cluster pulls 130 MW—enough to power 100,000 homes.\n\nHere is why Big Tech is turning to nuclear SMRs 🧵👇",
            "2/7 ⏳ The 7-Year Grid Lock:\n\nInterconnection queues in PJM and ERCOT are frozen for 5 to 7 years. Hyperscalers cannot wait for local utilities to build transmission lines.",
            "3/7 ⚛️ SMR Economics:\n\nMicrosoft, Amazon, and Google are signing 20-year PPAs at $115-$145/MWh—a 75% premium over grid power—to guarantee clean, 24/7 on-site baseload.",
            "4/7 📊 Full levelized cost analysis on @TheBullPrint: https://bullprintmedia.com/posts/ai-data-center-power-agreements-small-modular-nuclear-reactors-smr"
        ]
    }
]

def generate_syndication_files():
    for item in SYNDICATION_TEMPLATES:
        item_id = item["id"]
        today = datetime.now().strftime("%Y%m%d")
        
        # 1. Save Reddit Post
        reddit_file = SYNDICATION_DIR / f"{today}_{item_id}_reddit.md"
        with open(reddit_file, "w", encoding="utf-8") as f:
            f.write(f"# TARGET SUBREDDITS: {', '.join(item.get('reddit_subs', []))}\n")
            f.write(f"# TITLE: {item.get('reddit_title')}\n\n")
            f.write(item.get("reddit_content", ""))
        print(f"[+] Saved Reddit DD post to: {reddit_file}")
        
        # 2. Save X Thread
        if "x_thread" in item:
            x_file = SYNDICATION_DIR / f"{today}_{item_id}_x_thread.md"
            with open(x_file, "w", encoding="utf-8") as f:
                f.write(f"# X / TWITTER THREAD: {item.get('title')}\n\n")
                for tweet in item["x_thread"]:
                    f.write(f"{tweet}\n\n---\n\n")
            print(f"[+] Saved X Thread to: {x_file}")

if __name__ == "__main__":
    generate_syndication_files()
