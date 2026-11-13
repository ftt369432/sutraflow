---
name: depo-prep
description: Autonomously analyzes case files, notices, and medicals to build a complete cross-examination question matrix and live HTML note-taking dashboard.
---

# Deposition Preparation & Examination Matrix Workflow

## Execution Steps

### Step 1: File Ingestion & Fact Extraction
- Scan the case directory for deposition notices, subpoenas, and attending physician / PTP / QME reports.
- Extract: Deponent names, roles, notice time/location, core allegations, and conflicting medical/wage facts.

### Step 2: Discrepancy & Timeline Mapping
- Create a chronological timeline cross-referencing doctor evaluations against claimant injury history.
- Flag any billing gaps > 60 days, unverified treatment authorizations, or contradictory IME statements.

### Step 3: Question Matrix Construction
- Formulate 4-stage examination tracks:
  1. Background & Qualifications / Employment History
  2. Foundation & Treatment Chronology
  3. Rebuttal of Opposing Physician / IME Contradictions
  4. Impeachment & Specific Fact Bindings (Labor Code & 8 CCR provisions)

### Step 4: Interactive Artifact & Dashboard Generation
- Bundle the entire session into a standalone interactive HTML dashboard.
- Include:
  - Collapsible question sections with interactive checkboxes for each line of questioning.
  - Persistent local note-taking drawer per section (saved to browser `localStorage`).
  - Side drawer displaying key medical exhibit dates and verbatim contradictory quotes.
  - 1-Click action chips: `[Generate Follow-Up Letter]`, `[File Supplemental Brief]`.
