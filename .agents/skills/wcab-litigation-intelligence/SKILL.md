---
name: wcab-litigation-intelligence
description: >-
  Provides strategic California workers' compensation litigation playbooks, conformed panel precedent cross-references, statutory calculation rules, and pleading standards for GenieFlow AI.
---
# WCAB Litigation Intelligence & Sovereign Playbook Skill

Use this skill when drafting trial briefs, petitions for penalties/sanctions, medical-legal objections, cross-examining QMEs, or analyzing California workers' comp issues.

## 🏛️ Centralized Knowledge Architecture

All legal assets reside in `g:\My Drive\.GENIEFLOW_MASTER\knowledge\`:
- `01_FIRM_WON_DECISIONS/`: Conformed panel decisions won by the firm (Brenda Gonzalez, Luque, Diaz, Verdeja, Rico, Tapia, Sanchez, Quartemont, Osuna, Alcaraz, Ambriz, Toro Servin, Hayes, Gilliland, Bautista, Rafols).
- `02_LANDMARK_PRECEDENTS/`: Binding California Supreme Court, Appellate, and En Banc precedents (*Costa*, *Dubon I & II*, *Hamilton En Banc*, *Braewood*, *Stephens*, *Fruehauf*, *Escobedo*, *Willette*, *Batten*, *Egan*).
- `03_STATUTES_AND_REGULATIONS/`: 303 KB clean Markdown of 8 CCR regulations (`WCAB-Rules-of-Practice-and-Procedure-Clean-Copy.md`), litigation guides, and concordance.
- `04_STRATEGIC_PLAYBOOKS/`: 26 comprehensive tactical litigation playbooks.

## 📜 Standard Litigation Protocols & Cross-References

### 1. Rebutting Speculative "False History" Defenses
- **Firm Precedent:** *Brenda Gonzalez v. Insource* (ADJ20228986)
- **Binding Rule:** 8 CCR § 10803(b) (automatic admission of medicals post-C&R).
- **Strategy:** Strike employer risk manager testimony when no live job-site eyewitnesses are produced.

### 2. Out-of-MPN Self-Procured Treatment on Denied Claims
- **Firm Precedent:** *Lupe Elena Luque v. Commerce Casino* (ADJ15134490)
- **Binding Rule:** *Braewood Convalescent Hospital v. WCAB* (1983) 34 Cal.3d 159; LC § 4603.2.
- **Strategy:** If a claim is denied, the worker has an absolute right to self-procure treatment outside the MPN with mandatory 15% penalty and 10% interest.

### 3. Duty to Develop the Medical Record
- **Firm Precedent:** *Natalie Verdeja v. Target* (ADJ15691107); *Francisco Tapia Pacheco* (ADJ12519102)
- **Binding Rule:** *Costa v. Hardy Diagnostic* (2006) 71 CCC 1797 (En Banc); *Tyler v. WCAB* (1997); LC §§ 5701, 5906.
- **Strategy:** Incomplete or clerical errors in PTP/QME reporting require record development, never lien or claim dismissal.

### 4. Untimely Utilization Review (UR) & WCAB Jurisdiction
- **Firm Precedent:** *Martha Diaz v. Walmart* (ADJ15816713)
- **Binding Rule:** *Dubon II* (2014) (En Banc); *Willette v. Au Electric Corp* (2004) (En Banc).
- **Strategy:** Untimely UR decisions forfeit IMR exclusivity, returning medical necessity jurisdiction to the WCJ.

### 5. LC § 4660.1(c)(2) Violent Act & Catastrophic Injury Exceptions
- **Precedent:** *Larsen* (crushing force); *Guerrero* (loss of limb / machinery crush); *Wilson* (En Banc).
- **Strategy:** Overcome the psychiatric, sleep, and sexual dysfunction rating bar.

## 🛠️ Tooling & Compilers
- Pleading Compiler: `src/compile_markdown_to_pleading.py` (28-line format with firm graphics)
- Exhibit Binder Compiler: `src/compile_exhibit_binder.py`
- MCP Legal Tools: `src/mcp_servers/legal_mcp.py` (PD ratings, commutation, life pensions)
