---
description: How to analyze a medical PDF exhibit packet, extract metadata, and generate a chronological exhibit sheet and summary report.
---

This workflow outlines the precise steps to process a large PDF medical exhibit packet and transform it into a structured, chronological legal product.

### // turbo-all

1. **Information Gathering & Ingestion**
   - **Target File:** Identify the full PDF exhibit packet (e.g., `MARTHA_CRUZ_RODRIGUEZ_EXHIBITS.pdf`).
   - **Case Info:** Ensure the Case Name and ADJ Number are known for header generation.
   - **OCR Check:** If the PDF is not text-searchable, trigger the OCR tool immediately.

2. **Exhibit Segmentation (The Multi-Volume Split)**
   - Segment the PDF into individual medical reports or provider visits.
   - Look for coversheets, "Qualified Medical Evaluation" headers, or "Primary Treating Physician" titles.
   - Logical breaks should be saved as individual files if possible, or indexed by page range.

3. **Medical Metadata Extraction (The Data Audit)**
   - For EACH segment/exhibit, extract the following:
     - **Date of Service (DOS):** The exact date the patient was seen.
     - **Provider Name:** The facility or physician name.
     - **Document Type:** (e.g., PTP PR-2, PTP PR-4, PQME Report, AME Supplemental, Physical Therapy).
     - **Key Findings:** Verbatim impressions or body parts addressed.
     - **UR Status:** Note if RFAs were generated or if treatment was denied.

4. **Chronological Sorting & Exhibit Indexing**
   - Sort the extracted metadata by **Date of Service**.
   - Generate a master `EXHIBIT_SHEET.md` with a clean table:
     | Exhibit # | DOS | Provider | Description | Key Findings |
     |-----------|-----|----------|-------------|--------------|
     | A-1       | ... | ...      | ...         | ...          |

5. **Clinical Synthesis (The Summary Report)**
   - Draft a `MEDICAL_SUMMARY.md` that synthesizes all reports.
   - **Section 1: Injuries:** List all DOI-related body parts.
   - **Section 2: Treatment History:** Narrative of the care flow.
   - **Section 3: Priority Gaps:** Identify any missing DFRs or skipped months of treatment.
   - **Section 4: Permanent Disability:** Highlight any whole-person impairment (WPI) ratings.

6. **Final Export & Formatting**
   - Convert both `EXHIBIT_SHEET.md` and `MEDICAL_SUMMARY.md` to `.docx`.
   - Use the master pleading tool for consistent legal formatting:
     `python "src/md_to_docx.py" "[INPUT_PATH]"`
   - Archive the original PDF and the processed markdown in the case folder.
