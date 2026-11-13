---
name: ca-case-audit-and-strategic-triggers
description: Autonomous litigation intelligence skill for auditing workers' comp records against the 10 Strategic Litigation Triggers (specialty deferrals, diagnostic needs, defective UR denials, TTD/SJDV defaults, spousal care liens, CVC/Almaraz ratings, penalties under LC 5814, late QME strikes, 132a/S&W misconduct, and non-medical record exclusions under Hegglin and Maxham).
---

# ⚖️ SKILL: CALIFORNIA WORKERS' COMP CASE AUDIT & STRATEGIC TRIGGER ENGINE

This skill governs the automated auditing of medical reports, UR decisions, carrier correspondence, and WCAB filings to detect litigation leverage, enforce statutory deadlines, and stage aggressive applicant pleadings.

---

## 🏛️ STATUTORY & REGULATORY FOUNDATION
1. **Labor Code § 4062.3 & 8 CCR § 35.5:** QME record exchange, 20-day service, 10-day objection, and *Maxham* / *Suon* en banc compliance.
2. **8 CCR § 31.7 & § 31.7(b):** Additional QME panel procedures for specialty deferrals.
3. **Labor Code § 4610 & *Dubon II* En Banc:** Defective UR audits and MTUS compliance.
4. **Labor Code § 4600 & *Henson v. WCAB*:** Attendant/spousal care prescription and lien quantification.
5. **Labor Code §§ 5814, 5800, 5814.5, 5813:** Penalties, mandatory 10% interest, attorney fees, and sanctions for unreasonable delay.
6. **Labor Code §§ 4660, 4660.1 & *Hegglin* / *Almaraz-Guzman*:** Impairment stringing, Multiple Disabilities Schedule (CVC), and rating analogies.

---

## 🛠️ THE 10-POINT CASE AUDIT WORKFLOW

```mermaid
flowchart TD
    A["Ingest Case Records / New Documents"] --> B["Run 10-Point Strategic Trigger Audit"]
    
    B --> C1{"PQME Deferral?"}
    C1 -- Yes --> D1["Draft 10-Day Meet & Confer<br/>+ Petition for Add. PQME (8 CCR 37.1b)"]
    
    B --> C2{"Diagnostics Needed?"}
    C2 -- Yes --> D2["Issue 10-Day Auth Demand<br/>or Send to Lien DX Facility + LC 5814"]
    
    B --> C3{"UR Denial Received?"}
    C3 -- Yes --> D3["Audit 5-day rule & MTUS<br/>-> File Dubon II Petition to Invalidate"]
    
    B --> C4{"TTD 104 Wks / MMI?"}
    C4 -- Yes --> D4["Audit 60-day job offer<br/>-> Demand $6k SJDV + $5k Penalty"]
    
    B --> C5{"Family Providing ADLs?"}
    C5 -- Yes --> D5["Obtain PTP Prescription<br/>-> File Henson Spousal Care Lien ($50k-$200k)"]
    
    B --> C6{"WPI Evaluated?"}
    C6 -- Yes --> D6["Compute CVC String + Almaraz Analogy<br/>+ Life Pension Check (70%+)"]
    
    B --> C7{"Late Settlement / Benefits?"}
    C7 -- Yes --> D7["File LC 5814 25% Penalty<br/>+ LC 5800 10% Interest Petition"]
    
    B --> C8{"Late / Ex Parte QME?"}
    C8 -- Yes --> D8["File Petition to Strike QME (Suon)<br/>or Form 31.5 Replacement Request"]
    
    B --> C9{"Employer Retaliation?"}
    C9 -- Yes --> D9["File LC 132a ($10k) + LC 4553 S&W (+50%)"]
    
    B --> C10{"Non-Medical Evidence to QME?"}
    C10 -- Yes --> D10["Serve LC 4062.3b 10-Day Objection<br/>-> File Hegglin/Maxham Trial Brief"]
```

---

## ⚡ EXECUTION PROTOCOL FOR ACTIVE CLIENT FOLDERS

Whenever this skill is triggered for an active client file (`CLIENTS/<CLIENT_NAME>/`):
1. **Audit Case Memory (`<client_name>.md`):** Cross-reference ADJ numbers, DOIs, PQMEs, and current case posture.
2. **Generate Targeted Deliverable:** 
   * Draft the corresponding markdown pleading (`.md`) directly in the client folder.
   * Compile to conformed 28-line pleading paper or letterhead (`.docx`) using system python compilers.
3. **Update Master Manifest:** Register the newly staged pleading in [`MASTER_MANIFEST.md`](../../MASTER_MANIFEST.md).
4. **Log Action in Memory Vault:** Append the staged action and timeline deadlines to `<client_name>.md`.
