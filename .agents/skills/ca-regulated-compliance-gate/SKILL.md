---
name: ca-regulated-compliance-gate
description: Enforces California regulatory guardrails (SB 574, State Bar 2026 Agentic AI Guidance, AB 3030, SB 1120, CPPA ADMT, and 8 CCR QME/WC rules) as a pre-flight check before any client automation sends, schedules, or finalizes outputs.
---

# California Regulated AI Compliance Gate

Use this skill as a **mandatory pre-flight check** inside every Law Firm, Lien Collections, Doctor, Medical Clinic, and QME Office workflow.

---

## 1. Universal Rule (Non-Attorney / Non-Physician Software Harness)
- SutraFlow is a **software harness only**. It never renders legal advice, medical diagnoses, medical necessity denials, causation opinions, or disability ratings.
- Every regulated output must identify the **licensed human reviewer** responsible for final approval.

---

## 2. Vertical-Specific Compliance Checks

### A. Law Firms & Lien Collections (`CA SB 574` eff. Jan 1, 2027 + `State Bar 2026 Agentic AI`)
- [ ] **No Delegation of Legal Judgment:** Drafts are clearly marked `DRAFT FOR ATTORNEY REVIEW`.
- [ ] **Citation Verification Gate:** Every case/statute/8 CCR citation is flagged for personal attorney verification before filing or arbitration submission.
- [ ] **Confidentiality (Rule 1.6 / Bus. & Prof. Code § 6068.1):** Confirm `Zero-PHI / Zero-Retention` mode is active and no nonpublic client data is sent to unapproved public models.
- [ ] **Court Disclosure Readiness:** Log whether AI assisted in drafting court/arbitration submissions if disclosure is required.

### B. Doctors, Medical Clinics & QME Offices (`CA AB 3030` + `SB 1120` + `HIPAA/CMIA`)
- [ ] **AB 3030 Patient Communication Check:** For any written/digital/audio patient clinical communication, either:
  1. Prepend the required **AB 3030 GenAI disclosure** at the beginning of the communication, **OR**
  2. Route through the **licensed provider read/review/approval gate** before transmission (human-reviewed exemption).
- [ ] **SB 1120 (Physicians Make Decisions):** Block any automated denial, delay, or modification of care based on medical necessity—require licensed physician determination.
- [ ] **Zero-PHI Isolation:** Confirm medical records and QME packets are processed locally (or via client-owned BAA-covered endpoint) with zero vendor retention.
- [ ] **QME / 8 CCR Grounding:** Every extracted medical fact in a QME chronology must carry a source document + page citation; causation/apportionment/WPI remain strictly physician-authored.

### C. Business Privacy & `CPPA ADMT` (`Jan 1, 2026 / Jan 1, 2027`)
- [ ] **Significant Decisions Check:** If automating triage/intake/eligibility that materially impacts healthcare, employment, or financial/legal access, ensure pre-use notice, opt-out path, and human review override are active.
- [ ] **Audit Log (Metadata Only):** Record timestamp, rule version, and human-approver ID in the client's own Vault **without** duplicating sensitive PHI/case payloads.
