---
name: ca-case-law-briefing-and-playbook
description: Master end-to-end California Workers' Compensation Case Law Analysis, Shepardization, Verbatim Extraction, 6-Part Case Briefing, Internal Cited-Case Matrix Auditing, Tactical Playbook Compilation, and 2026 Med-Legal Master Suite Ingestion Pipeline. Use whenever the user provides a judicial decision PDF/text, asks to brief or analyze a case, or asks to add a precedent to the brain and Med-Legal Suite.
---

# ⚖️ SKILL: MASTER CALIFORNIA CASE LAW BRIEFING, SHEPARDIZATION & MED-LEGAL SUITE COMPILER

This master skill consolidates and governs the complete 6-stage lifecycle for converting raw California Workers' Compensation judicial decisions (California Supreme Court, Court of Appeal, WCAB En Banc, Significant Panel, and 3-Member Panel Decisions) into permanent, cite-checked legal weaponry across the GenieFlow AI Brain and the **2026 Med-Legal Master Suite**.

---

## 🏛️ CARDINAL RULES & STARE DECISIS HIERARCHY

1. **Zero-Paraphrase Verbatim Mandate:**
   * Never fabricate, paraphrase, or alter statutory, regulatory, or judicial quotations. All block quotes and pinpoint citations must match the official slip opinion or reporter word-for-word.
2. **Stare Decisis & Binding Precedential Weight:**
   * **California Supreme Court:** Binding on all courts, the WCAB, and all WCJs (*Auto Equity Sales, Inc. v. Superior Court* (1962) 57 Cal.2d 450).
   * **California Court of Appeal (Published):** Binding statewide *stare decisis* on all WCJs and WCAB panels.
   * **WCAB En Banc Decision:** Binding precedent on all WCAB panels and WCJs statewide under **Labor Code § 115**, **Government Code § 11425.60(b)**, and **8 CCR § 10325** [formerly 8 CCR § 10341] (*City of Long Beach v. WCAB (Garcia)* (2005) 126 Cal.App.4th 298, 313, fn. 5; *Gee v. WCAB* (2002) 96 Cal.App.4th 1418, 1424, fn. 6).
   * **WCAB Significant Panel Decision:** Persuasive authority designated for broad publication on novel issues.
   * **WCAB 3-Member Panel Decision / Writ-Denied Summary:** Citeable as persuasive/illustrative authority (*Griffith v. WCAB* (1989) 209 Cal.App.3d 1260; *Guitron v. Santa Fe Extruders* (2011) 76 Cal.Comp.Cases 228 (En Banc)).
3. **Mandatory Pre-2020 to Active 2026 8 CCR Regulatory Crosswalk:**
   * Any decision issued prior to January 1, 2020 cites legacy pre-2020 WCAB Rules (e.g., Rule `10341`, `10414(d)`, `10451.1`, `10505(d)`, `10608`, `10622`, `10843(a)`, `10859`).
   * Preserve the legacy rule number inside verbatim quotes, but **always include a Pre-2020 to Active 2026 8 CCR Regulatory Concordance Table** in the Case Brief and Playbook so modern pleadings cite the active 2026 rule (e.g., `8 CCR § 10625 [formerly Rule 10505(d)]`).

---

## 🛠️ THE 6-STAGE MASTER EXECUTION PIPELINE

```mermaid
flowchart TD
    A["Input: Case PDF / Reporter Text / Citation"] --> B["Stage 1: 100% Verbatim Full Text<br/>knowledge/02_LANDMARK_PRECEDENTS/case_briefs/<CASE>_FULL_TEXT.md"]
    B --> C["Stage 2: 6-Part Case Brief + Internal Cited-Cases Audit<br/>knowledge/02_LANDMARK_PRECEDENTS/case_briefs/BRIEF_<CASE>.md"]
    C --> D["Stage 3: Tactical Litigation Playbook & Verbatim Clause Bank<br/>.prompting/skills/MASTER_<CASE>_PLAYBOOK.md<br/>+ knowledge/04_STRATEGIC_PLAYBOOKS/"]
    D --> E["Stage 4: Citation Database & Manifest Sync<br/>PRECEDENTS_MANIFEST.md + MASTER_CASE_CITATIONS_INDEX.md + MASTER_CASE_LAW_DATABASE.md"]
    E --> F["Stage 5: 2026 Med-Legal Master Suite Ingestion<br/>03_APPS/med_legal_master_suite/content/cases/CASE_<Name>.md<br/>+ Run build_manifest.py & inject_trial_manual.py"]
    F --> G["Stage 6: Google Drive H: & SutraFlow Mirror Sync"]
```

---

### STAGE 1: 100% VERBATIM FULL-TEXT EXTRACTION
* **Target Path:** `I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\<CASE>_FULL_TEXT.md`
* Transcribe every single page (`[PAGE 1]` through `[PAGE N]`) and every footnote (`Footnote 1` through `Footnote N`) word-for-word from the source PDF or reporter text.
* Never summarize or truncate middle pages.

### STAGE 2: 6-PART MASTER CASE BRIEF & INTERNAL CITED-CASE AUDIT
* **Target Path:** `I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\BRIEF_<CASE>.md`
* Must contain all **6 Standardized Sections**:
  1. **I. Case Caption & Identifiers:** Full title, official citations, tribunal/district office, ADJ numbers, sitting Justices/Commissioners, date decided, and exact procedural disposition.
  2. **II. Facts & Procedural Background:** Chronological breakdown of claims, DOIs, medical evaluators, service/notice timelines, trial issues, and WCJ findings.
  3. **III. Dispositive Holdings:** Numbered verbatim or near-verbatim holdings with pinpoint page citations.
  4. **IV. Verbatim Judicial & Statutory Quotations:** Block quotes of the key legal standards with exact page/footnote markers.
  5. **V. Pre-2020 to Active 2026 8 CCR Regulatory Concordance Table:** Maps any legacy 8 CCR rules cited in the opinion to their active 2026 equivalents.
  6. **VI. Complete Audit Matrix of All Cases Cited Inside the Opinion:** A markdown table listing **every single case cited inside the decision** (main text + footnotes), the pinpoint page where it appears, the exact legal proposition it was cited for, and how our firm deploys that cited case in pleadings and trials.

### STAGE 3: TACTICAL LITIGATION PLAYBOOK & VERBATIM CLAUSE BANK
* **Target Paths:**
  * `I:\.genieflowai.brain\.prompting\skills\MASTER_<CASE>_PLAYBOOK.md`
  * `I:\.genieflowai.brain\knowledge\04_STRATEGIC_PLAYBOOKS\MASTER_<CASE>_PLAYBOOK.md`
* Must include:
  1. **Core Holdings & Operational Mechanics** (how the case interacts with related precedents like *Maxham*, *Hegglin*, *Escobedo*, *Dubon II*, *Colamonico*).
  2. **Mermaid Decision Tree** for courtroom/discovery decision-making.
  3. **Offensive Strategies:** Step-by-step protocols for Applicant Counsel / Lien Claimants to strike defense evidence, compel panels, or obtain sanctions.
  4. **Defensive / Neutralization Strategies:** How to avoid procedural traps (such as waiver/inaction bars) or distinguish defense-favorable language.
  5. **Verbatim 28-Line Pleadings Clause Bank:** Copy-ready legal paragraphs formatted for immediate insertion into 28-line WCAB pleadings.

### STAGE 4: MANIFEST & CITATION DATABASE SYNCHRONIZATION
* Run `python "I:\.genieflowai.brain\src\extract_case_citations.py" "<path_to_FULL_TEXT.md>"` or update directly:
  1. [`I:\.genieflowai.brain\PRECEDENTS_MANIFEST.md`](../../PRECEDENTS_MANIFEST.md)
  2. [`I:\.genieflowai.brain\MASTER_MANIFEST.md`](../../MASTER_MANIFEST.md)
  3. [`I:\.genieflowai.brain\knowledge\04_STRATEGIC_PLAYBOOKS\MASTER_CASE_CITATIONS_INDEX.md`](../../knowledge/04_STRATEGIC_PLAYBOOKS/MASTER_CASE_CITATIONS_INDEX.md)
  4. [`I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\MASTER_CASE_LAW_DATABASE.md`](../../knowledge/02_LANDMARK_PRECEDENTS/case_briefs/MASTER_CASE_LAW_DATABASE.md)

### STAGE 5: 2026 MED-LEGAL MASTER SUITE INGESTION (`OPEN_MED_LEGAL_2026_SUITE.bat`)
* Every newly briefed landmark or En Banc case MUST be added to the interactive **2026 Med-Legal Master Suite**:
  1. Create `I:\.genieflowai.brain\03_APPS\med_legal_master_suite\content\cases\CASE_<Case_Name>.md` with YAML frontmatter (`title`, `citation`, `court`, `year`, `category`, `authority`) and full markdown content (holdings, verbatim quotes, tactical application, and cited-case matrix).
  2. If the case introduces a new 8 CCR concordance rule or Defense Trap, add it to the relevant `DIVISION_*.md` in `03_APPS/med_legal_master_suite/content/divisions/`.
  3. Execute the suite compiler and sync scripts:
     ```powershell
     python "I:\.genieflowai.brain\03_APPS\med_legal_master_suite\build_manifest.py"
     python "I:\.genieflowai.brain\03_APPS\med_legal_master_suite\inject_trial_manual.py"
     ```

### STAGE 6: CROSS-DRIVE MIRROR SYNC
* Sync updated files to `H:\My Drive\.GENIEFLOW_MASTER\` and `I:\sutraflow\public\med-legal\` so all workstations and web apps reflect the new authority immediately.
