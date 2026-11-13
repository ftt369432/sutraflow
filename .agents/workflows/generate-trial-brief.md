---
description: How to generate a 'Bitchen' Lien Claimant Trial Brief
---

This workflow outlines the precise steps to generate a high-performance, legally reinforced Lien Claimant Trial Brief using the MASTER_BITCHEN_TRIAL_BRIEF_VERBATIM_TEMPLATE.

### // turbo-all

1. **Information Gathering (The Factual Audit)**
   To reach the final product, the agent MUST have the following data points. If any are missing, ASK THE USER IMMEDIATELY:
   - **Case Identifiers:** ADJ Number(s), Applicant Name, Employer, Insurance Carrier.
   - **Timeline of Claim:** Date of Injury (DOI) and Date of Served Application.
   - **The Delay/Denial Gap:** Date of Delay Letter vs. Date of Full Denial (Critical for LC 5402 arguments).
   - **PTP Election:** Date Dr. Omid Haghighinia (or other) was elected and date of initial eval.
   - **The DFR:** Date of Doctor's First Report and specifically if it remains UNPAID.
   - **The Med-Legal:** Date of the comprehensive Medical-Legal report and status of payment.
   - **PQME Findings:** PQME Name, Date of Report, and the VERBATIM findings on causation (usually around Page 26).
   - **RFA Failures:** Total number of RFAs ignored by Defendants (Critical for Dubon II).
   - **Settlement Status:** Date of Compromise & Release (C&R) and Date of Order Approving (OSCAR).
   - **The Sham Payment Audit (CRITICAL):** Date of billing receipt vs. date BHH/Defendant finally made payments; audit if they unilaterally downcoded the Med-Legal comprehensive report to a PTP office visit (e.g., $261.37) right before/during trial, paid other progress PR-2 office visits late, omitted all penalties/interest, and ignored subsequent Second Bill Reviews (SBR).

2. **Drafting the Fact Framework (11-Point System)**
   - Use the `MASTER_BITCHEN_TRIAL_BRIEF_VERBATIM_TEMPLATE.md` structure.
   - Create a chronological narrative (Points 1-11) ensuring absolute "Duty of Candor" accuracy.
   - Explicitly separate the **unpaid/late-paid treatment** from the **downcoded medical-legal** to prevent defense credit and waiver claims.
   - Cite **Lien Claimant's Electronic Footprint / Ledger Exhibit** (typically the DaisyBill or clearinghouse ledger, e.g., page 7 to page 9 of the bill ledger) to establish the nearly 2-year delay and downcoding scheme in black and white.

3. **Injecting Legal Arguments (The Verbatim Nukes)**
   - Deploy Argument 1: PQME Substantial Evidence (Citing specific page/text).
   - Deploy Argument 2: Loss of Medical Control (*McCoy/Knight*).
   - Deploy Argument 3: Mandatory Progress Reports (**CCR 9785(f)(8)**).
   - Deploy Argument 4: Duty to Administer Upon PQME (**LC 4063/CCR 10109**).
   - Deploy Argument 5: Waiver of Objections (**CCR 10786/Colamonico**).
   - Deploy Argument 6: Sham Payments & Downcoding (Neutralizing Defendant's late payments and downcoding as bad-faith, non-curing tactics using `MASTER_SHAM_PAYMENT_DOWNCODING_LOGIC_V4.md`).
   - Deploy Argument 7: Bad Faith Penalties and Costs (**LC 5813/Tito Torres**).

4. **Legal Citation & Duty of Candor Audit (CRITICAL)**
   - **Accuracy Check:** Verify all cited Labor Codes (§§ 4600, 4603.2, 4622, 5402, 5813, 4060, 4063) are active and correctly applied to the specific case facts.
   - **CCR Verification:** Ensure all California Code of Regulations citations (CCR 10786, 10682, 10109, 9785(f)(8)) match the current procedural requirements.
   - **Case Law Pulse:** Confirm the application of *McCoy*, *Knight*, *Colamonico*, *Dubon II*, *Tito Torres*, and *Young Lee* aligns with the specific factual scenario.
   - **Automatic Penalty Accrual Rule:** Ensure the brief emphasizes that statutory penalties (LC 4622(a)(1) & LC 4603.2(b)(1)) automatically accrue and cannot be stayed by SBR or cured by subsequent late payment.
   - **Duty of Candor:** Cross-reference all medical findings (DFR vs. PQME) to ensure no misstatements of medical evidence.

5. **Review and Refine**
   - Verify all body parts mentioned in the Facts match the PQME report exactly.
   - Ensure the Bad Faith Costs are calculated (Standard: 6hrs @ $250/hr + hearing time = $1,900.00+ due to the complexity of the downcoding litigation).

6. **Final Export**
   - Save the final markdown file.
   - Convert to `.docx` using the centralized tool (this automatically applies the **Master Pleading Paper** format):
     `python "src/md_to_docx.py" "[INPUT_PATH]"`
   - Cleanup any "draft" or "template" versions in the folder to keep it clean.
