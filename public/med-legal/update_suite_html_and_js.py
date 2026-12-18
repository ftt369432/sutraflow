"""
Synchronize manifest.json into suite_data.js and embed 111 cases into index.html and MED_LEGAL_2026_MASTER_SUITE.html
"""
import os
import sys
import json
import re

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

BASE_DIR = r"g:\My Drive\.GENIEFLOW_MASTER\03_APPS\med_legal_master_suite"
CONTENT_DIR = os.path.join(BASE_DIR, "content")
MANIFEST_PATH = os.path.join(CONTENT_DIR, "manifest.json")
SUITE_DATA_PATH = os.path.join(CONTENT_DIR, "suite_data.js")
INDEX_HTML = os.path.join(BASE_DIR, "index.html")
DASHBOARD_HTML = r"g:\My Drive\.GENIEFLOW_MASTER\dashboards\MED_LEGAL_2026_MASTER_SUITE.html"

def update_suite():
    print("Reading manifest.json...")
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    
    cases = manifest.get("cases", [])
    rules = manifest.get("rules", [])
    traps = manifest.get("traps", [])
    divisions = manifest.get("divisions", [])
    
    print(f"Total Cases:     {len(cases)}")
    print(f"Total Rules:     {len(rules)}")
    print(f"Total Traps:     {len(traps)}")
    print(f"Total Divisions: {len(divisions)}")
    
    # 1. Generate suite_data.js
    suite_data_payload = {
        "version": manifest.get("version", "2026.2"),
        "last_updated": manifest.get("last_updated", "2026-10-13"),
        "stats": {
            "total_cases": len(cases),
            "total_rules": len(rules),
            "total_traps": len(traps),
            "total_divisions": len(divisions)
        },
        "cases": cases,
        "rules": rules,
        "traps": traps,
        "divisions": divisions
    }
    with open(SUITE_DATA_PATH, "w", encoding="utf-8") as f:
        f.write(f"window.SUITE_DATA = {json.dumps(suite_data_payload, indent=2)};\n")
    print(f"✅ Generated: {SUITE_DATA_PATH}")

    # 2. Update index.html
    update_html_file(INDEX_HTML, cases, rules, traps)
    
    # 3. Update dashboard copy
    if os.path.exists(DASHBOARD_HTML):
        update_html_file(DASHBOARD_HTML, cases, rules, traps)

def update_html_file(filepath, cases, rules, traps):
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}")
        return
        
    with open(filepath, "r", encoding="utf-8") as f:
        html = f.read()

    # Format cases JSON
    cases_json = json.dumps(cases)
    
    # Match const caseLawData = [...]; using regex match boundaries
    pattern = r'const caseLawData\s*=\s*\[[\s\S]*?\];'
    match = re.search(pattern, html)
    
    if match:
        replacement = f'const caseLawData = {cases_json};'
        html = html[:match.start()] + replacement + html[match.end():]
        print(f"  + Injected {len(cases)} cases into {os.path.basename(filepath)}")
    else:
        print(f"  ! Warning: Could not find caseLawData pattern in {filepath}")

    # Update search header counts
    html = re.sub(r'Searching across all \d+ Precedents', f'Searching across all {len(cases)} Precedents', html)
    
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(html)
        
    print(f"✅ Updated {filepath}")

if __name__ == "__main__":
    update_suite()
