---
name: intake-audit-and-form-fill
description: Drops a folder of PDFs to auto-extract client wage/injury data, pre-fill state WCAB claim forms, and run 1-click audit checks.
---

# Intake Audit & Automated Form Filling Workflow

## Execution Steps

### Step 1: Folder Intake & OCR Parsing
- Accept raw PDF/scanned documents from the intake drop zone.
- Run fast OCR extraction via Gemini 3.6 Flash parsing service.
- Extract applicant demographic data, employer info, insurer claim number, date of injury, body parts, and AWW (Average Weekly Wage).

### Step 2: Validation & Discrepancy Detection
- Reconcile wage stubs against declared AWW. Flag any difference > $50.
- Verify statute of limitations (Labor Code § 5405) against injury date and treatment records.
- Detect missing signatures, incomplete employer responses, or unserved DWC-1 forms.

### Step 3: State Form Pre-Filling
- Populate standard WCAB templates (Application for Adjudication of Claim, DWC-1, Representation Agreement, Fee Agreement).
- Generate a side-by-side interactive preview card for operator verification before submission.

### Step 4: Proactive Elicitation
- Present visual checklist:
  - `[x] Extracted applicant and wage data`
  - `[!] Wage calculation differs by $120 from prior employer report`
  - `[x] Pre-filled DWC Application & Representation Agreement`
- Offer 1-click next steps:
  - `[1] Push Form Packet to EAMS Submission Queue`
  - `[2] Send Client Status & Signature Request Email`
