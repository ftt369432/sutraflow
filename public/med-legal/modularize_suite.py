#!/usr/bin/env python3
"""Modularizes the Med-Legal 2026 Master Suite under the 500-Line Limit."""
import os
import shutil

SUITE_DIR = r"I:\.genieflowai.brain\03_APPS\med_legal_master_suite"
INDEX_PATH = os.path.join(SUITE_DIR, "index.html")
TPL_PATH = os.path.join(SUITE_DIR, "index_template.html")
DASHBOARD_HTML_PATH = r"I:\.genieflowai.brain\dashboards\MED_LEGAL_2026_MASTER_SUITE.html"
SUTRAFLOW_MED_LEGAL_DIR = r"I:\sutraflow\public\med-legal"

def main():
    with open(TPL_PATH, "r", encoding="utf-8") as f:
        html = f.read()

    with open(INDEX_PATH, "w", encoding="utf-8") as f:
        f.write(html)
    print("[OK] Wrote modular index.html")

    dashboard_html = (
        html
        .replace('href="assets/', 'href="../03_APPS/med_legal_master_suite/assets/')
        .replace('src="assets/', 'src="../03_APPS/med_legal_master_suite/assets/')
        .replace('src="content/suite_data.js"', 'src="../03_APPS/med_legal_master_suite/content/suite_data.js"')
    )
    with open(DASHBOARD_HTML_PATH, "w", encoding="utf-8") as f:
        f.write(dashboard_html)
    print("[OK] Wrote modular dashboard HTML")

    if os.path.exists(SUTRAFLOW_MED_LEGAL_DIR):
        with open(os.path.join(SUTRAFLOW_MED_LEGAL_DIR, "index.html"), "w", encoding="utf-8") as f:
            f.write(html)
        sutra_assets = os.path.join(SUTRAFLOW_MED_LEGAL_DIR, "assets")
        if os.path.exists(sutra_assets):
            shutil.rmtree(sutra_assets)
        shutil.copytree(os.path.join(SUITE_DIR, "assets"), sutra_assets)
        shutil.copy2(os.path.join(SUITE_DIR, "content", "suite_data.js"), os.path.join(SUTRAFLOW_MED_LEGAL_DIR, "content", "suite_data.js"))
        print("[OK] Synced modular suite to SutraFlow public dir")

if __name__ == "__main__":
    main()
