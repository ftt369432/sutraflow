"""
California Workers' Compensation Reference: Full Content Manifest & Data Builder (2026 Edition)
Compiles:
- 12 Divisions (including Division XII) and all 105 Chapters
- Full Chapter Markdown content for offline sliding-drawer reader
- 17 Modernized 8 CCR Rules (Crosswalked)
- 65 Hero Precedent Cases
- 3,000+ Book Case Citations
- 11 Defense Blunder Traps & Remedies

Outputs:
- content/manifest.json
- content/suite_data.js (for direct file:/// and offline zero-CORS browser execution)
"""

import os
import sys
import json
import re

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONTENT_DIR = os.path.join(BASE_DIR, "content")
MANIFEST_PATH = os.path.join(CONTENT_DIR, "manifest.json")
SUITE_DATA_JS = os.path.join(CONTENT_DIR, "suite_data.js")

CASE_CITE_PATTERN = re.compile(r"([A-Z][A-Za-z0-9\s,\.\'\"]+v\.\s+[A-Z][A-Za-z0-9\s,\.\'\"]+(?:\([^\)]+\))?(?:,\s*\d+[^,\n]+)?)")

def parse_markdown_frontmatter(content):
    frontmatter = {}
    body = content
    if content.startswith("---"):
        parts = content.split("---", 2)
        if len(parts) >= 3:
            raw_fm = parts[1].strip()
            body = parts[2].strip()
            for line in raw_fm.split("\n"):
                if ":" in line:
                    k, v = line.split(":", 1)
                    frontmatter[k.strip()] = v.strip().strip('"').strip("'")
    return frontmatter, body

def build_all():
    print("[*] Starting Med-Legal Master Suite Full Compiler...")

    # 1. Rules (8 CCR Concordance)
    rules = []
    rules_dir = os.path.join(CONTENT_DIR, "rules")
    if os.path.exists(rules_dir):
        for f in sorted(os.listdir(rules_dir)):
            if f.endswith(".md"):
                fp = os.path.join(rules_dir, f)
                with open(fp, "r", encoding="utf-8", errors="ignore") as fh:
                    txt = fh.read()
                fm, body = parse_markdown_frontmatter(txt)
                hammer_match = re.search(r'## 🔨 The Practice Hammer\s*([\s\S]*?)(?=##|\Z)', body)
                hammer = hammer_match.group(1).strip() if hammer_match else ""
                auth_match = re.search(r'## ⚖️ Controlling Authority\s*([\s\S]*?)(?=##|\Z)', body)
                auth = auth_match.group(1).strip() if auth_match else fm.get("authority", "")
                rules.append({
                    "old_rule": fm.get("old_rule", ""),
                    "new_rule": fm.get("new_rule", f.replace(".md", "").replace("RULE_", "").replace("_", " ")),
                    "title": fm.get("title", f),
                    "hammer": hammer,
                    "authority": auth
                })

    # 2. Hero Precedent Cases
    hero_cases = []
    cases_dir = os.path.join(CONTENT_DIR, "cases")
    if os.path.exists(cases_dir):
        for f in sorted(os.listdir(cases_dir)):
            if f.endswith(".md"):
                fp = os.path.join(cases_dir, f)
                with open(fp, "r", encoding="utf-8", errors="ignore") as fh:
                    txt = fh.read()
                fm, body = parse_markdown_frontmatter(txt)
                q_match = re.search(r'> ([\s\S]*?)$', body)
                quote = q_match.group(1).strip() if q_match else ""
                h_match = re.search(r'## 🏛️ Holding & Principle\s*([\s\S]*?)(?=##|\Z)', body)
                holding = h_match.group(1).strip() if h_match else ""
                hero_cases.append({
                    "filename": f,
                    "name": fm.get("title", f.replace(".md", "").replace("_", " ")),
                    "citation": fm.get("citation", ""),
                    "court": fm.get("court", ""),
                    "year": fm.get("year", ""),
                    "category": fm.get("category", "General"),
                    "authority": fm.get("authority", ""),
                    "holding": holding,
                    "quote": quote,
                    "full_content": txt
                })

    # 3. Defense Traps
    traps = []
    traps_dir = os.path.join(CONTENT_DIR, "traps")
    if os.path.exists(traps_dir):
        for f in sorted(os.listdir(traps_dir)):
            if f.endswith(".md"):
                fp = os.path.join(traps_dir, f)
                with open(fp, "r", encoding="utf-8", errors="ignore") as fh:
                    txt = fh.read()
                fm, body = parse_markdown_frontmatter(txt)
                blunder = ""
                remedy = ""
                roadmap = ""
                b_m = re.search(r'## 🚨 The Defense Blunder\s*([\s\S]*?)(?=##|\Z)', body)
                if b_m: blunder = b_m.group(1).strip()
                r_m = re.search(r'## ⚖️ The Statutory Remedy\s*([\s\S]*?)(?=##|\Z)', body)
                if r_m: remedy = r_m.group(1).strip()
                rd_m = re.search(r'## 📋 Practice Roadmap\s*([\s\S]*?)(?=##|\Z)', body)
                if rd_m: roadmap = rd_m.group(1).strip()
                traps.append({
                    "filename": f,
                    "name": fm.get("title", f.replace(".md", "").replace("_", " ")),
                    "blunder": blunder,
                    "remedy": remedy,
                    "roadmap": roadmap,
                    "full_content": txt
                })

    # 4. Divisions & Chapters Parsing
    divisions = []
    div_dir = os.path.join(CONTENT_DIR, "divisions")
    all_raw_cases = set()

    division_map = {
        "1": {"number": "I", "title": "Injury Causation & Compensability"},
        "01": {"number": "I", "title": "Injury Causation & Compensability"},
        "2": {"number": "II", "title": "Medical Treatment & Expenses"},
        "02": {"number": "II", "title": "Medical Treatment & Expenses"},
        "3": {"number": "III", "title": "QME & AME Medical-Legal Evaluations"},
        "03": {"number": "III", "title": "QME & AME Medical-Legal Evaluations"},
        "4": {"number": "IV", "title": "Permanent Disability, Rating & Apportionment"},
        "04": {"number": "IV", "title": "Permanent Disability, Rating & Apportionment"},
        "5": {"number": "V", "title": "Discovery, Depositions & Subpoenas"},
        "05": {"number": "V", "title": "Discovery, Depositions & Subpoenas"},
        "6": {"number": "VI", "title": "Settlements (C&R, Stipulations, MSAs & Liens)"},
        "06": {"number": "VI", "title": "Settlements (C&R, Stipulations, MSAs & Liens)"},
        "7": {"number": "VII", "title": "Pre-Trial, MSC & Discovery Cutoff"},
        "07": {"number": "VII", "title": "Pre-Trial, MSC & Discovery Cutoff"},
        "8": {"number": "VIII", "title": "Trial, Evidence & Duty to Develop Record"},
        "08": {"number": "VIII", "title": "Trial, Evidence & Duty to Develop Record"},
        "9": {"number": "IX", "title": "Attorney's Fees, Costs & Sanctions (LC § 5813, 5814, 5814.5)"},
        "09": {"number": "IX", "title": "Attorney's Fees, Costs & Sanctions (LC § 5813, 5814, 5814.5)"},
        "10": {"number": "X", "title": "Post-Award Proceedings, Reconsideration & Writs"},
        "11": {"number": "XI", "title": "Medical Treatment & Medical-Legal Liens"},
        "12": {"number": "XII", "title": "General Liability, S&W, UEBTF, SIBTF & Exclusive Remedy"}
    }

    if os.path.exists(div_dir):
        for f in sorted(os.listdir(div_dir)):
            if f.endswith(".md"):
                fp = os.path.join(div_dir, f)
                with open(fp, "r", encoding="utf-8", errors="ignore") as fh:
                    raw_text = fh.read()

                num_match = re.search(r'DIVISION_(\d+)', f)
                div_num_str = num_match.group(1) if num_match else "0"
                info = division_map.get(div_num_str, {"number": div_num_str, "title": f.replace(".md", "")})

                # Split into chapters
                chapter_blocks = re.split(r'\n(?=##\s+CHAPTER\s+\d+[:\s]|\n#\s+CHAPTER\s+\d+[:\s])', raw_text)
                parsed_chapters = []
                
                for idx, block in enumerate(chapter_blocks):
                    block_clean = block.strip()
                    if not block_clean:
                        continue
                    
                    title_m = re.search(r'^(?:#+|##)\s*(CHAPTER\s+\d+[^:\n]*[:\s\-\–]*[^\n]*)', block_clean, re.MULTILINE)
                    if title_m:
                        chap_title = title_m.group(1).strip()
                    else:
                        first_line = block_clean.split("\n")[0].strip("# \t\r")
                        chap_title = first_line if first_line else f"Chapter {idx+1}"

                    codes = []
                    codes += re.findall(r'LC\s*§+\s*\d+(?:\.\d+)?(?:\([a-z0-9]+\))*', block_clean)
                    codes += re.findall(r'8\s*CCR\s*§+\s*\d+(?:\.\d+)?(?:\([a-z0-9]+\))*', block_clean)
                    codes += re.findall(r'Labor\s*Code\s*§+\s*\d+(?:\.\d+)?', block_clean)
                    unique_codes = sorted(list(set(codes)))

                    chap_cases = []
                    for match in CASE_CITE_PATTERN.findall(block_clean):
                        c_str = match.strip()
                        if len(c_str) > 10 and not c_str.startswith("See ") and not c_str.startswith("In "):
                            chap_cases.append(c_str)
                            all_raw_cases.add(c_str)
                    
                    summary_lines = []
                    for l in block_clean.split("\n")[:30]:
                        l_s = l.strip()
                        if l_s and not l_s.startswith("#") and not l_s.startswith("---") and not l_s.startswith("|"):
                            summary_lines.append(l_s)
                        if len(summary_lines) >= 3:
                            break
                    summary = " ".join(summary_lines)[:280]

                    chap_num_m = re.search(r'CHAPTER\s+(\d+)', chap_title, re.IGNORECASE)
                    chap_num = chap_num_m.group(1) if chap_num_m else str(idx + 1)

                    parsed_chapters.append({
                        "id": f"div{div_num_str}_ch{chap_num}",
                        "chapter_number": chap_num,
                        "title": chap_title,
                        "codes": unique_codes[:10],
                        "summary": summary,
                        "key_cases": sorted(list(set(chap_cases)))[:25],
                        "full_content": block_clean
                    })

                divisions.append({
                    "number": info["number"],
                    "title": info["title"],
                    "filename": f,
                    "chapter_count": len(parsed_chapters),
                    "chapters": parsed_chapters
                })

    # Build unique book cases list
    clean_book_cases = []
    for c in sorted(list(all_raw_cases)):
        name_part = c.split(",")[0].strip()
        cite_part = c[len(name_part):].strip(", ") if len(c) > len(name_part) else ""
        clean_book_cases.append({
            "name": name_part,
            "citation": cite_part,
            "full_cite": c
        })

    # Prepare manifest (metadata only, without full text, for lightweight transfers)
    light_divisions = []
    for d in divisions:
        light_chaps = []
        for ch in d["chapters"]:
            light_chaps.append({
                "id": ch["id"],
                "chapter_number": ch["chapter_number"],
                "title": ch["title"],
                "codes": ch["codes"],
                "summary": ch["summary"],
                "key_cases": ch["key_cases"]
            })
        light_divisions.append({
            "number": d["number"],
            "title": d["title"],
            "filename": d["filename"],
            "chapter_count": d["chapter_count"],
            "chapters": light_chaps
        })

    manifest = {
        "version": "2026.3",
        "last_updated": "2026-10-11",
        "total_divisions": len(divisions),
        "total_chapters": sum(d["chapter_count"] for d in divisions),
        "total_cases_indexed": len(clean_book_cases),
        "total_hero_cases": len(hero_cases),
        "total_rules": len(rules),
        "total_traps": len(traps),
        "divisions": light_divisions,
        "hero_cases": hero_cases,
        "rules": rules,
        "traps": traps
    }

    # Write manifest.json
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    
    # Write suite_data.js (with full text and all cases for instant local execution)
    full_data = {
        "rules": rules,
        "hero_cases": hero_cases,
        "case_citations": clean_book_cases,
        "traps": traps,
        "divisions": divisions
    }

    with open(SUITE_DATA_JS, "w", encoding="utf-8") as f:
        f.write("window.SUITE_DATA = ")
        json.dump(full_data, f, indent=None, ensure_ascii=False)
        f.write(";\n")

    print(f"✅ Extracted:")
    print(f"   - Rules:           {len(rules)}")
    print(f"   - Hero Cases:      {len(hero_cases)}")
    print(f"   - Book Cases (v.): {len(clean_book_cases)}")
    print(f"   - Traps:           {len(traps)}")
    print(f"   - Divisions:       {len(divisions)}")
    print(f"   - Total Chapters:  {sum(d['chapter_count'] for d in divisions)}")
    print(f"✅ Written: {MANIFEST_PATH} ({os.path.getsize(MANIFEST_PATH):,} bytes)")
    print(f"✅ Written: {SUITE_DATA_JS} ({os.path.getsize(SUITE_DATA_JS):,} bytes)")

if __name__ == "__main__":
    build_all()
