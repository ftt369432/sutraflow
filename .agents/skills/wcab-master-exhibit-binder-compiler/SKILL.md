---
name: wcab-master-exhibit-binder-compiler
description: Standardized protocol and automation engine for compiling multi-exhibit California Workers' Compensation Appeals Board (WCAB) trial binders with conformed firm letterhead, zero-narration simple separators, PDF encryption repair, and 100% pagination integrity.
---

# ⚖️ SKILL: WCAB MASTER EXHIBIT BINDER COMPILER

This skill governs the compilation of master consolidated exhibit binders for trial, mandatory settlement conferences (MSC), and priority conferences before the California Workers' Compensation Appeals Board (WCAB) pursuant to **8 CCR § 10635, 8 CCR § 10682, and 8 CCR § 10759**.

---

## 🏛️ COURT STANDARDS & RULES

1. **Simple Separator Standard (Zero Narration):**
   * Separators must feature top firm letterhead (**Law Offices of Arnulfo F. Gutierrez, A.P.L.C.**), horizontal dividing rule, bold centered exhibit designation (`EXHIBIT 1`, `EXHIBIT 2`), and crisp document metadata.
   * **Strictly Barred:** Lengthy argumentative narratives or editorial characterizations on separator sheets. Let the primary evidence speak for itself.

2. **Sequential Integrity & Conformance:**
   * Exhibits must strictly match the numbering in the conformed `EXHIBIT SHEET` (e.g. Exhibits 1 through 15).
   * Standalone Separators PDF must always be compiled in parallel (`09.28.2026_EXHIBIT_SEPARATORS_[NAME].pdf`) for single-page e-filing needs.

3. **PDF Encryption & Stream Repair:**
   * When importing medical diagnostic reports or encrypted records (e.g. SimonMed, Inland MRI, PVHMC), always pass `links=False` in `insert_pdf()` to bypass encrypted annotation object corruption.
   * Locked-file handling: If a previously compiled PDF is locked by a running viewer (Acrobat/Edge), write to `_15_EXHIBITS.pdf` or alternate conformed path without halting the pipeline.

---

## 🛠️ THE 4-STEP COMPILATION PIPELINE

```mermaid
graph TD
    A["1. Exhibit Inventory Audit<br/>(Map paths against conformed EXHIBIT SHEET)"] --> B["2. Simple Separator Generation<br/>(Gutierrez Letterhead + Clean Centered Numbers)"]
    B --> C["3. PyMuPDF Insertion Loop<br/>(Separator Page + Primary PDF Document links=False)"]
    C --> D["4. Final Consolidated Binder Export<br/>(Master Complete Binder + Standalone Separators)"]
```

---

## 🐍 PYTHON COMPILATION TEMPLATE

```python
import os
import fitz

def create_simple_separator(ex_num, title, provider, date_str):
    doc = fitz.open()
    page = doc.new_page(width=612, height=792)
    # Firm Letterhead
    page.insert_text(fitz.Point(72, 54), "LAW OFFICES OF ARNULFO F. GUTIERREZ, A.P.L.C.", fontsize=11, fontname="hebo", color=(0.06, 0.09, 0.16))
    page.insert_text(fitz.Point(72, 68), "1137 W. Mission Boulevard, Pomona, CA 91766 | Tel: (909) 469-9977 | Fax: (909) 469-9907", fontsize=8, fontname="helv", color=(0.39, 0.45, 0.55))
    page.draw_line(fitz.Point(72, 78), fitz.Point(540, 78), color=(0.8, 0.84, 0.88), width=1)
    # Centered Exhibit Title
    page.insert_text(fitz.Point(72, 250), ex_num, fontsize=28, fontname="hebo", color=(0.08, 0.12, 0.22))
    page.insert_text(fitz.Point(72, 280), title, fontsize=12, fontname="hebo", color=(0.18, 0.24, 0.36))
    if provider:
        page.insert_text(fitz.Point(72, 305), f"Provider: {provider}", fontsize=10, fontname="helv", color=(0.35, 0.40, 0.50))
    if date_str:
        page.insert_text(fitz.Point(72, 322), f"Date of Service / Notice: {date_str}", fontsize=9.5, fontname="helv", color=(0.40, 0.45, 0.55))
    return doc
```

