---
name: designation-of-subpoenaed-records
description: Protocol for inspecting subpoena packets, extracting Custodian Affidavits, isolating medical or wage records by Bates numbers, generating 28-line conformed Designation pleadings with the 5-column Avruscio grid, and compiling a final self-authenticating evidence PDF packet.
---

# ⚖️ SKILL: DESIGNATION OF SUBPOENAED RECORDS & EVIDENCE PACKET COMPILER

This skill governs the automated extraction, indexing, drafting, and PDF packet assembly for **Designation of Subpoenaed Records** before the California Workers' Compensation Appeals Board (WCAB) pursuant to **8 CCR § 10759(c)(1)** and **Labor Code §§ 4453, 5703, 5708, 5709**.

---

## 🏛️ STATUTORY & REGULATORY FOUNDATION

1. **8 CCR § 10759(c)(1) (Designation Requirement):**
   * Parties offering records obtained pursuant to Subpoena Duces Tecum (SDT) must serve and file a formal **Designation of Subpoenaed Records** specifying the provider/location, record title, date range, author, and exact page numbers.
   * Dumping entire raw subpoena packets (with irrelevant personnel forms, invoices, or duplicates) is improper and subject to evidentiary objections.

2. **Evidence Code §§ 1560, 1561, 1562 (Self-Authentication):**
   * The **Affidavit / Certificate of Custodian of Records (Bates 0001 & 0002)** MUST always be attached directly following the Designation pleading and preceding the records to maintain evidentiary self-authentication without requiring live custodian testimony.

---

## 🛠️ THE 5-STEP EXECUTION WORKFLOW

```mermaid
graph TD
    A["1. Inspect Raw Subpoena PDF"] --> B["2. Isolate Custodian Affidavit (Bates 0001-0002)"]
    A --> C["3. Filter Target Records by Bates Number<br/>(Medical Only or Wage/Check Registers Only)"]
    B --> D["4. Generate Avruscio 5-Column Grid Pleading (.docx)"]
    C --> D
    D --> E["5. Compile Final Evidence PDF<br/>(Pleading on Top + Custodian Affidavit + Cleaned Records)"]
    
    style A fill:#1E293B,stroke:#38BDF8,stroke-width:2px,color:#fff
    style B fill:#0F172A,stroke:#10B981,stroke-width:2px,color:#fff
    style C fill:#1E1E38,stroke:#A855F7,stroke-width:2px,color:#fff
    style D fill:#31102F,stroke:#EC4899,stroke-width:2px,color:#fff
    style E fill:#172554,stroke:#60A5FA,stroke-width:2px,color:#fff
```

---

## 📐 THE AVRUSCIO 5-COLUMN GRID SPECIFICATION

When compiling the Word (`.docx`) pleading, the Designation Table MUST conform to the exact 5-column Avruscio layout:

| Column | Width (Inches / dxa) | Alignment | Content Description |
| :--- | :--- | :--- | :--- |
| **Col 0 (Item #)** | `0.50 in` / `720 dxa` | Center (Bold) | `1.`, `2.`, `3.`, etc. |
| **Col 1 (Title)** | `2.40 in` / `3456 dxa` | Left | Document Title, Facility Name, Diagnoses/Details |
| **Col 2 (Date Range)** | `0.95 in` / `1368 dxa` | Center | Date of Service / Pay Period End Dates |
| **Col 3 (Author)** | `1.65 in` / `2376 dxa` | Left | Physician, Specialist, or Payroll Department |
| **Col 4 (Page Numbers)** | `0.90 in` / `1296 dxa` | Center | Subpoena Bates Numbers (e.g. `0007-0010`) |

### XML Styling Requirements:
* **Header Row:** Light-grey background (`#F2F2F2`), bold 11pt Times New Roman, centered.
* **Borders:** Top/Bottom `#D3D3D3` (sz=6), Inside Horizontal `#E5E5E5` (sz=4), Zero Vertical Lines.
* **Header Repeat:** `<w:tblHeader/>` enabled on row 0.
* **Cell Padding:** `<w:tcMar>` top=40, bottom=40, left=50, right=50 dxa.

---

## 🐍 MASTER AUTOMATION SCRIPT (`src/generate_subpoena_designation_packet.py`)

Run this universal command in any case:
```powershell
python "src/generate_subpoena_designation_packet.py" \
  --subpoena "path/to/subpoena.pdf" \
  --type "medical" \  # or "wage"
  --client "ARIAS, HILDA" \
  --case_nos "ADJ18660626; ADJ18660627" \
  --output_dir "CLIENTS/ARIAS, HILDA"
```
