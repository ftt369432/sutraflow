---
description: Protocol for conducting an exhaustive forensic audit on client records to compile a persistent Markdown fact manifest (CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md) directly in the client directory.
---

# Persistent Case Fact Manifest & List of Facts Protocol

This workflow defines the mandatory protocol for ingesting all client case files, medical records, billing ledgers, and judicial orders to create and maintain an immutable, persistent Markdown fact file (`CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md` or `CASE_FACTS.md`) directly in that client's directory (e.g. `g:\My Drive\00 ALLEN\<CLIENT_NAME>\` or `AI_GENERATED_DOCS\<CLIENT_NAME>\`).

### // turbo-all

1. **Evidentiary Ingestion & Discovery (Zero Cross-Contamination)**
   - Scan and list all files in the client's directory using `list_dir`.
   - Ingest all authoritative legal and medical documents:
     - Applications for Adjudication of Claim (ADJ numbers, specific & CT injury dates).
     - Notice of Hearings, MSC Minutes of Hearing, and Summary of Evidence.
     - Doctor's First Reports (DFR), PR-2 progress reports, PR-4 / P&S reports.
     - QME, AME, and PQME panel requests and evaluation reports.
     - Itemized billing records, daisyBill / Jopari 277 electronic transmissions, and 835 / EOR explanation of reviews.
     - Utilization Review (UR) determinations and proof of service.
     - Medical Provider Network (MPN) notices and formal practitioner demands.
     - Compromise & Release (C&R), Stipulations with Request for Award, or Findings & Order (F&O).
   - **STRICT EVIDENTIARY ISOLATION:** Rely strictly and exclusively on the actual case files of the subject client. Never introduce or cross-contaminate facts, dates, names, or dollar amounts from other cases.

2. **10-Point Ground-Truth Forensic Manifest Extraction**
   Extract and compile the exhaustive ground-truth facts into the following 10 standardized sections:
   1. **Complete Party & Counsel Directory**:
      - Injured worker name, DOB, residential address, occupational group/title.
      - Employer of record.
      - Applicant Attorney law firm, handling attorney, address, phone, and Uniform Assigned Name (UAN).
      - Defense law firm(s), handling attorney(s), carrier(s), claims administrator(s), claim number(s), and UAN(s).
      - Lien claimant(s), medical provider(s), billing address, and representative UAN.
   2. **Industrial Injury Profile**:
      - Dates of injury (Specific DOI and/or Cumulative Trauma period).
      - All ADJ numbers (master and companion files).
      - Injury mechanics and admitted vs. claimed body parts.
   3. **Applicant Attorney Designation & Representation Files**:
      - Date attorney representation commenced.
      - Formal Primary Treating Physician (PTP) designation dates under LC § 4600 / 8 CCR § 9785.
      - Revocation notices of prior defense medical control.
   4. **Chronological Medical & Treatment History**:
      - Chronological table of all medical evaluations, DFRs, PR-2s, and diagnostic imaging (MRIs, X-rays).
      - PTP diagnoses, Whole Person Impairment (WPI) assessments, and work restrictions.
      - Specialty consultations and treatment referrals.
   5. **Itemized Accounting & Billing Ledger**:
      - Complete date-by-date accounting ledger for every single date of service (DOS).
      - CPT billing codes, unit descriptions, and billed charges.
      - Carrier payments made (date, check number, amount).
      - Remaining balance due, 10% statutory penalty calculation under LC § 4622(a)(1) or § 4603.2, and 7% annual interest.
   6. **Electronic Billing & Timeliness Audit Trail**:
      - daisyBill transmission records, Jopari 277 electronic acceptances.
      - 835 electronic Explanation of Review (EOR) receipt dates.
      - 60-day statutory payment deadline audit under Labor Code § 4622 (*Colamonico v. Secure Transportation*).
   7. **Utilization Review (UR) Chronology**:
      - Requests for Authorization (RFAs) submitted with daisyBill timestamps.
      - Carrier response dates and timeliness audit under LC § 4610 (5-business-day rule under *State Compensation Insurance Fund v. WCAB (Sandhagen)*).
      - Untimely or defective UR determinations resulting in employer forfeiture of medical necessity defenses.
   8. **MPN Compliance & Notice Audit**:
      - Carrier initial MPN notices and verification of compliance with 8 CCR §§ 9767.5, 9767.6, 9767.7, 9767.9.
      - Applicant formal document demands for MPN identification number and provider access.
      - Employer waiver of MPN defense through partial billing payments, failure of notice, or neglect to provide treatment (*McCoy v. IAC*).
   9. **Settlement & C&R Non-Binding Status Audit**:
      - Terms of any Compromise & Release (C&R) or Stipulated Award between Applicant and Defendant.
      - Enforce binding Appeals Board precedent: A private settlement between Applicant and Defendant is strictly non-binding upon medical lien claimants (*Beverly Hills Multispecialty Group v. WCAB*).
   10. **Judicial Orders, Findings & Statutory Deadlines**:
       - Summary of any Minutes of Hearing, Summary of Evidence, or Findings & Order (F&O).
       - Critical statutory deadlines (e.g. 20 days + 5 days for service under LC § 5900 / § 5903 for Petition for Reconsideration).
       - Preserved legal issues and objections.

3. **Compilation & File Placement**
   - Save the finalized Markdown file directly inside the client's working folder:
     `g:\My Drive\00 ALLEN\<CLIENT_NAME>\CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md` (with local copy in `02_OUTPUT\<CLIENT_NAME>\` or `AI_GENERATED_DOCS\<CLIENT_NAME>\`).
   - Broadcast canvas creation event (`genieflow:create-canvas`) so the manifest immediately mounts in the Universal Workbench Deliverable Viewport.
   - Use this persistent manifest as the immutable single source of truth for all subsequent legal drafting (Petitions, Trial Briefs, DORs, Rebuttals).
