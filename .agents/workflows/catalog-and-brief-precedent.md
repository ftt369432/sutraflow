---
description: How to ingest raw legal precedent PDFs, run OCR, structure verbatim grounding files, compile precedent briefs, and formulate tactical litigation playbooks.
---

# 📚 CASE LAW CATALOGING AND PRECEDENT BRIEFING PROTOCOL
**The Authoritative Playbook for Ingesting, Briefing, and Weaponizing Judicial Precedents**

This workflow establishes a strict, repeatable firm-wide protocol to process raw judicial precedent files (searchable or scanned PDFs) and convert them into high-fidelity legal assets that ground the AI and provide trial-ready leverage.

---

### // turbo-all

## 🗺️ THE THREE-PART ARCHITECTURE

Every legal precedent introduced into the firm's library must be cataloged in a **dual-structure framework** consisting of three distinct assets:

```mermaid
graph TD
    A[Raw Case PDF] --> B[Part 1: Verbatim Grounding Asset<br>knowledge/CASE_NAME_FULL_TEXT.md]
    A --> C[Part 2: Grounding Brief<br>knowledge/BRIEF_CASE_NAME.md]
    C --> D[Part 3: Master Playbook<br>.prompting/skills/MASTER_SUBJECT_PLAYBOOK.md]
```

*   **Part 1: Verbatim Grounding Asset (`knowledge/*_FULL_TEXT.md`):** An exact, sanitized, full-text transcript of the decision. No paraphrasing, no summaries.
*   **Part 2: Grounding Brief (`knowledge/BRIEF_*.md`):** A standardized IRAC brief mapping the holdings, facts, a comprehensive matrix of *internal* citations (cases/statutes cited within the decision), key quotes, and litigation applications.
*   **Part 3: Master Playbook (`.prompting/skills/MASTER_*_PLAYBOOK.md`):** A consolidated litigation prompt skill mapping statutory rules, applicant/defense tactics, and pleading-ready blocks across related cases (e.g., Labor Code § 4660.1).

---

## 🛠️ STEP-BY-STEP EXECUTION PROTOCOL

### STEP 1: Text Ingestion & Extraction (The Raw Audit)
1.  **Locate Source PDF:** Identify the target case file in the `knowledge/` folder (e.g., `Deborah Larsen v Securitas Security WCAB CA.pdf`).
2.  **Verify Searchability:** Attempt a text read. If the file is scanned/image-only, execute the Python OCR extraction script:
    `python "scratch/extract_all_pdfs.py"`
3.  **Output Raw File:** Save the raw extracted text as `[CASE_NAME]_extracted.txt` in a temporary scratch folder. Do not write draft files to production directories.

### STEP 2: Write Part 1: Verbatim Grounding Asset
1.  **Create Markdown File:** Create `knowledge/[CASE_NAME]_FULL_TEXT.md`.
2.  **Define Standard Header:** Begin the document with the following metadata block:
    ```markdown
    # [CASE NAME] (Verbatim Text)
    **CITATION:** [Official citation, e.g., (2016) 81 Cal.Comp.Cases 770]
    **COURT:** [e.g., Workers' Compensation Appeals Board (Board Panel)]
    **DECISION DATE:** [Month Day, Year]
    ```
3.  **Sanitize Text:** Clean all OCR alignment issues, spelling errors, line-wrap issues, and remove extraneous page headers/footers. Keep the text 100% true to the original court reporter copy.

### STEP 3: Write Part 2: Grounding & Precedent Brief (The Keifer Standard)
Create a companion file named `knowledge/BRIEF_[CASE_NAME].md` using the exact sections below:

1.  **Metadata Block:**
    ```markdown
    # GENIEFLOW LAW LIBRARY — GROUNDING & PRECEDENT BRIEF
    **CASE NAME:** [Case Name]
    **CITATION:** [Citations]
    **COURT:** [Court Level]
    **LEVEL:** [Binding vs. Persuasive Level]
    **DECISION DATE:** [Date]
    **SYSTEM PROTECTION:** GROUNDING PRECEDENT (SYSTEM-PROTECTED ASSET)
    ```
2.  **🚦 Core Legal Holdings (IRAC Summary):**
    *   *Rule:* The abstract legal rule of law established.
    *   *Application:* How that rule is applied to the facts.
3.  **📝 Case Factual Background & Procedural History:** Detailed summary of the injuries, trials, lower court rulings, and appellate actions.
4.  **🔍 Comprehensive Law & Citation Matrix (Cited Within Case):**
    *   Map **every single** statute, regulation, and case cited within the decision.
    *   For each citation, list:
        *   **Original Usage:** Why the court cited it and what point it supported.
        *   **Exact Quote:** The word-for-word quote from the decision's text containing the citation.
        *   **Strategic Application:** How our firm can use that specific citation to support our pleadings or defeat defense arguments.
5.  **🎯 Key Verbatim Quotes:** Blockquotes of the most powerful rulings in the case.
6.  **⚖️ Strategic Litigation Application (Sword & Shield):** Actionable guide on how to use the case as a weapon (the Sword) or defense barrier (the Shield).

### STEP 4: Write Part 3: Centralized Prompt Playbook (Skills Integration)
If the precedent establishes a major defense-defeating strategy or governs a specific statutory section (e.g., Labor Code § 4660.1), integrate it into a master playbook in `.prompting/skills/` (e.g., `MASTER_LABOR_CODE_4660.1_PLAYBOOK.md`):

1.  **Consolidate Holdings:** Combine the rules of all related cases into a unified litigation system.
2.  **Pleading-Ready Blocks:** Include verbatim quotes under clear headers (e.g., "On Crushing Machinery as a Violent Act").
3.  **Defense Defeat Standard:** Lay out the step-by-step cross-examination questions, discovery demands, and pleading structures to defeat carrier objections.

### STEP 5: Integrity Verification & System Registration
1.  **MANDATORY NO-HALLUCINATION AUDIT:**
    *   Verify all case numbers, citations, dates, and party names against the verbatim full-text file.
    *   *Rule:* If you cannot verify a quote in the full-text file, DO NOT use it in the brief or playbook.
2.  **Register Assets in Manifests:**
    *   Open `MASTER_MANIFEST.md`.
    *   Add the new files (`knowledge/BRIEF_*.md`, `knowledge/*_FULL_TEXT.md`, and `.prompting/skills/MASTER_*.md`) to the authoritative index with direct links.
    *   Ensure all links use relative paths: `[brief.md](./knowledge/brief.md)`.
3.  **Clean Up Working Directory:** Delete all temporary OCR scratch text files and Word lockfiles from client folders to keep the environment production-ready.
