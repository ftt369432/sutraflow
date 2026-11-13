---
description: How to ingest a verbatim case law PDF, convert it to text, generate a professional case brief, and synchronize the entire legal knowledge ecosystem.
---

This workflow defines the precise steps to ingest, convert, and integrate a new workers' compensation case law precedent into the GenieFlow Legal Knowledge base.

### // turbo-all

1. **Source Ingestion & Detection**
   - **Target File:** Identify the verbatim case law file in `00_INBOX/` or `knowledge/` (e.g., `Willette_v_Au_Electric_Corp_FULL_TEXT.pdf`).
   - **Format Check:** Verify if the file is PDF, DOCX, or plain text.

2. **Conversion & Extracting Text (PDF to Markdown)**
   - If the file is a PDF:
     - Run `python src/tools/convert_pdfs.py "[INPUT_PATH]" "[OUTPUT_TXT_PATH]"` to extract raw text content.
     - If the PDF is scanned or the output text is empty, run the OCR engine:
       `python src/tools/ocr_pdf.py` (which uses Tesseract/fitz to extract text from images).
   - If the file is a DOCX:
     - Run `python src/tools/read_docx.py` or `python src/tools/convert_docs.py` to extract text.
   - Save the raw text output to `knowledge/` with the extension `.txt` (e.g., `willette_text.txt`).

3. **Core Case Analysis (The IRAC Extraction)**
   - Read the extracted text and isolate the key legal metadata:
     - **Case Name & Citations:** Citation, Court, Decision Date.
     - **Core Holdings:** Formulate the legal rules in an IRAC (Issue, Rule, Analysis, Conclusion) format.
     - **Facts & Chronology:** Chronological facts of the dispute and procedural history.
     - **Verbatim Quotes:** Extract the key passages from the court's opinion (such as the breaking point, statutory interpretations, or evidentiary rules).
     - **Strategic Application:** Determine how the case is used as an offensive weapon (Sword) or defensive shield (Shield) in workers' comp litigation.

4. **Brief Assembly (The Gold-Standard Brief)**
   - Draft a new `BRIEF_[CASE_NAME].md` file in the `knowledge/` directory (e.g., `BRIEF_FIREMANS_FUND.md`).
   - Follow the exact structure of `BRIEF_ROBERSON.md`:
     - Header & Citations
     - `## 🚦 CORE LEGAL HOLDINGS (IRAC SUMMARY)`
     - `## 📝 CASE FACTUAL BACKGROUND & PROCEDURAL HISTORY`
     - `## 🎯 KEY VERBATIM QUOTES (SYSTEM GROUNDING ASSETS)`
     - `## ⚖️ STRATEGIC LITIGATION APPLICATION (GENIEFLOW SWORD & SHIELD)`

5. **Ecosystem Synchronization**
   - **Update Case Law Master:** Open `h:/My Drive/.GENIEFLOW_MASTER/.prompting/packs/legal/references/California_Case_Law_Master.md`. Insert the brief summary as the next numbered entry in the reference file.
   - **Update Case Law Manifest:** Open `California_Case_Law_Master_Manifest.md`. Add the case to the appropriate section of the navigation table and the main body text.
   - **Update Master Manifest:** Open `MASTER_MANIFEST.md`. Register the new brief in Section 6 (Knowledge & Grounding Oracle) to protect it.
   - Run `python src/verify_integrity.py` to verify no links are broken.
