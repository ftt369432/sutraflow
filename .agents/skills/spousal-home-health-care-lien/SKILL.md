---
name: spousal-home-health-care-lien
description: Protocol and deterministic calculator for auditing, valuing, and compiling California Workers' Compensation Home Health Care and Spousal Attendant Care Liens, Demands, and Petitions under Labor Code § 4600 and Henson v. WCAB (1972) 37 CCC 564.
---

# 🏥 SKILL: SPOUSAL ATTENDANT CARE & HOME HEALTH LIEN AUDIT & COMPILER

This skill governs the legal valuation, itemization, and pleading generation for **Home Health Care & Spousal Attendant Care Liens** before the California Workers' Compensation Appeals Board (WCAB) pursuant to **Labor Code § 4600(a)** and controlling precedent ***Henson v. WCAB* (1972) 27 Cal.App.3d 452, 37 CCC 564**.

---

## 🏛️ STATUTORY & LEGAL FOUNDATION

1. **Labor Code § 4600(a) (Mandatory Nursing & Care Services):**
   * Medical treatment encompasses nursing, medicines, and attendant care reasonably required to cure or relieve from the effects of the industrial injury.
   * When the employer/carrier fails to provide agency care despite notice of need, the employer is liable for self-procured attendant care at reasonable market replacement rates (*Braewood Convalescent Hosp. v. WCAB (Bolton)* (1983) 34 Cal.3d 159).

2. **The Three-Prong *Henson* Test (*Henson v. WCAB*):**
   * **Prong 1 (Extraordinary Services):** Duties exceed normal marital domestic obligations (e.g. personal hygiene, bathing, dressing, wound care, tube/tracheostomy maintenance, physical transfers, turning, medication management, fall-risk supervision).
   * **Prong 2 (Notice & Neglect):** Defendant had notice of the injured worker's severe incapacitation (discharge orders, PTP/QME reporting, demand) and failed to furnish required attendant care.
   * **Prong 3 (Medical Necessity):** The care was clinically necessary and prevented costlier institutionalization or hospital readmission.

3. **Lost Opportunity Cost:**
   * Resignation from outside employment or unpaid family leave provides strong corroborating proof of the severity of dependency and extraordinary sacrifice.

---

## 🛠️ THE 4-PHASE STEP-DOWN MONETIZATION MODEL

To maintain bulletproof credibility before Workers' Compensation Judges (WCJs) and combat defense claims of inflated hours, care is structured into a clinical **Step-Down Model**:

| Phase | Clinical State | Typical Hours / Day | Market Rate / Hour | Description |
| :--- | :--- | :---: | :---: | :--- |
| **Phase 1: Acute / Post-Discharge** | Total Dependency / Bedridden | `24 hrs / day` | `$35.00 - $55.00` | Full on-call supervision, vital checks, physical transfers, hygiene. |
| **Phase 2: Sub-Acute / Transitional** | Partial Mobility / Recovery | `8 - 12 hrs / day` | `$32.00 - $40.00` | Morning/evening assistance, dressing, meal prep assistance, therapy transport. |
| **Phase 3: Intermediate Rehabilitation** | Ambulatory with Deficits | `4 - 6 hrs / day` | `$28.00 - $35.00` | Activities of Daily Living (ADLs), medication administration, mobility oversight. |
| **Phase 4: Long-Term Maintenance** | Chronic Residual Impairment | `2 - 4 hrs / day` | `$25.00 - $35.00` | Daily safety checks, heavy lifting assistance, symptom management. |

---

## 📐 EXECUTION WORKFLOW

```mermaid
graph TD
    A["1. Ingest Dates of Injury, Discharge & PTP/QME Reports"] --> B["2. Verify Spousal Resignation / Opportunity Cost Evidence"]
    B --> C["3. Execute Step-Down Calculation (calculate_spousal_lien.py)"]
    C --> D["4. Generate Itemized Bill of Services (DWC Form 6 Attachment)"]
    D --> E["5. Compile Supporting Pleading / Declaration of Caregiver Spouse"]
    
    style A fill:#1E293B,stroke:#38BDF8,stroke-width:2px,color:#fff
    style B fill:#0F172A,stroke:#10B981,stroke-width:2px,color:#fff
    style C fill:#1E1E38,stroke:#A855F7,stroke-width:2px,color:#fff
    style D fill:#31102F,stroke:#EC4899,stroke-width:2px,color:#fff
    style E fill:#172554,stroke:#60A5FA,stroke-width:2px,color:#fff
```

---

## 💻 CLI & SCRIPT USAGE

To calculate an itemized lien audit and generate the DWC Form 6 attachment markdown table:

```powershell
python ".agents/skills/spousal-home-health-care-lien/scripts/calculate_spousal_lien.py" `
    --applicant "[APPLICANT NAME]" `
    --spouse "[CARE/SPOUSE NAME]" `
    --defendant "[DEFENDANT / CARRIER]" `
    --adj "[ADJ NUMBER]" `
    --rate 35.0
```

---

## 📑 REQUIRED EVIDENTIARY PACKET CHECKLIST

1. **DWC Form 6 (Notice and Request for Allowance of Lien)**.
2. **Itemized Statement of Services / Bill of Services** (Generated via Step-Down Calculator).
3. **Formal Declaration of Caregiver Spouse** under penalty of perjury detailing daily log of care tasks.
4. **Resignation Letter / Proof of Lost Employment** (if spouse left job to provide care).
5. **Treating Physician (PTP) / Panel QME Medical Reports** validating severe functional impairment and medical necessity.
6. **Formal Meet & Confer Demand Letter** served on defense counsel with 10-business-day cure notice pursuant to **8 CCR § 10761** and **Labor Code § 4063 / 5814**.
