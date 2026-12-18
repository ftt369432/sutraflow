#!/usr/bin/env python3
"""
Seeds the Supabase PostgreSQL `public.treatise_items` table from `content/manifest.json`
or exports a ready-to-run JSONL / SQL seed payload for commercial SaaS deployment.
"""

import json
import os
import urllib.request

SUITE_DIR = r"I:\.genieflowai.brain\03_APPS\med_legal_master_suite"
MANIFEST_PATH = os.path.join(SUITE_DIR, "content", "manifest.json")
SEED_JSON_OUT = os.path.join(SUITE_DIR, "supabase", "treatise_items_seed.json")


def build_seed_rows(manifest: dict) -> list:
    rows = []

    # 1. 8 CCR Concordance Rules (Free Preview = True)
    for r in manifest.get("rules", []):
        slug = r.get("filename", r.get("new_rule", "rule")).replace(".md", "").lower()
        rows.append({
            "item_type": "rule",
            "slug": f"rule_{slug}",
            "title": r.get("title", ""),
            "division_number": None,
            "chapter_number": None,
            "citation": f"{r.get('new_rule', '')} (formerly {r.get('old_rule', '')})",
            "codes": r.get("authority", ""),
            "is_free_preview": True,
            "summary_json": {"old_rule": r.get("old_rule"), "new_rule": r.get("new_rule"), "hammer": r.get("hammer")},
            "full_markdown": r.get("full_content") or r.get("hammer", "")
        })

    # 2. Hero En Banc & Appellate Cases (First 10 Free Preview, Rest Pro Tier)
    for idx, c in enumerate(manifest.get("hero_cases", [])):
        slug = c.get("filename", f"case_{idx}").replace(".md", "").lower()
        rows.append({
            "item_type": "case",
            "slug": slug,
            "title": c.get("name", ""),
            "division_number": None,
            "chapter_number": None,
            "citation": c.get("citation", ""),
            "codes": c.get("authority", ""),
            "is_free_preview": idx < 10,
            "summary_json": {"category": c.get("category"), "court": c.get("court"), "year": c.get("year"), "holding": c.get("holding"), "quote": c.get("quote")},
            "full_markdown": c.get("full_content") or c.get("holding", "")
        })

    # 3. Defense Traps (First 2 Free Preview, Rest Pro Tier)
    for idx, t in enumerate(manifest.get("traps", [])):
        slug = t.get("filename", f"trap_{idx}").replace(".md", "").lower()
        rows.append({
            "item_type": "trap",
            "slug": slug,
            "title": t.get("name", ""),
            "division_number": None,
            "chapter_number": None,
            "citation": t.get("case", ""),
            "codes": t.get("code", ""),
            "is_free_preview": idx < 2,
            "summary_json": {"blunder": t.get("blunder"), "remedy": t.get("remedy"), "roadmap": t.get("roadmap")},
            "full_markdown": t.get("full_content") or t.get("remedy", "")
        })

    # 4. 13 Master Divisions & 115 Tactical Chapters (Chapter 1 & 116 Free Preview, Rest Pro Tier)
    for div in manifest.get("divisions", []):
        div_num = div.get("number", "")
        for ch in div.get("chapters", []):
            ch_id = ch.get("id", "")
            ch_num = ch.get("chapter_number")
            codes = ", ".join(ch.get("codes", [])) if isinstance(ch.get("codes"), list) else str(ch.get("codes", ""))
            rows.append({
                "item_type": "chapter",
                "slug": f"div_{div_num}_{ch_id}".lower(),
                "title": ch.get("title", ""),
                "division_number": div_num,
                "chapter_number": ch_num,
                "citation": div.get("title", ""),
                "codes": codes,
                "is_free_preview": ch_id in ("ch1", "ch116"),
                "summary_json": {"summary": ch.get("summary"), "key_cases": ch.get("key_cases")},
                "full_markdown": ch.get("full_content") or ch.get("summary", "")
            })

    return rows


def main():
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    rows = build_seed_rows(manifest)
    with open(SEED_JSON_OUT, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2, ensure_ascii=False)
    print(f"[OK] Built {len(rows)} Supabase treatise_items seed records -> {SEED_JSON_OUT}")

    supa_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    supa_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if supa_url and supa_key:
        req = urllib.request.Request(
            f"{supa_url}/rest/v1/treatise_items?on_conflict=slug",
            data=json.dumps(rows).encode("utf-8"),
            headers={
                "apikey": supa_key,
                "Authorization": f"Bearer {supa_key}",
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates"
            },
            method="POST"
        )
        with urllib.request.urlopen(req) as resp:
            print(f"[OK] Pushed {len(rows)} rows to Supabase REST API (HTTP {resp.status})")


if __name__ == "__main__":
    main()

