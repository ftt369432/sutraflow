---
name: shepardize-case-law
description: Autonomously pulls official verbatim case law, conducts deep Shepardization, verifies binding stare decisis hierarchy and 2020/2026 8 CCR regulatory crosswalks, matches facts to active litigation, and delegates full case briefing and Med-Legal Suite ingestion to ca-case-law-briefing-and-playbook. Use whenever case law is cited, audited, or checked for subsequent history.
---

# ⚖️ SKILL: SHEPARDIZE & AUDIT CALIFORNIA WORKERS' COMP CASE LAW

## Goal
Execute deterministic, verifiable legal precedent Shepardization, subsequent-history verification, 8 CCR regulatory crosswalk auditing, and adversarial distortion detection for California Workers' Compensation litigation.

> **Unified Skill Routing:** When ingesting a full case PDF/opinion to create a permanent Full Text, 6-Part Case Brief, Tactical Playbook, and Med-Legal Suite entry, follow the **6-Stage Pipeline** in [`ca-case-law-briefing-and-playbook`](../ca-case-law-briefing-and-playbook/SKILL.md).

---

## The 5-Pillar Shepardization & Citation Audit Protocol

### 1. Verbatim Grounding & Stare Decisis Hierarchy
- **Zero-Paraphrase Mandate:** Never rely on secondary summaries, headnotes, or unverified memory. Verify every quote word-for-word against the primary opinion in `I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\`.
- **Determine Binding Precedential Weight:**
  1. **California Supreme Court:** Binding on all California courts, the WCAB, and administrative tribunals (*Auto Equity Sales, Inc. v. Superior Court* (1962) 57 Cal.2d 450).
  2. **California Court of Appeal (Published):** Certified for publication under CRC Rule 8.1105/8.1115. Binding statewide *stare decisis* on all WCJs, WCAB panels, and trial courts.
  3. **WCAB En Banc Decision:** Binding precedent on all WCJs and WCAB panels statewide under **Labor Code § 115**, **Government Code § 11425.60(b)**, and **8 CCR § 10325** [formerly 8 CCR § 10341] (*City of Long Beach v. WCAB (Garcia)* (2005) 126 Cal.App.4th 298, 313, fn. 5; *Gee v. WCAB* (2002) 96 Cal.App.4th 1418, 1424, fn. 6).
  4. **WCAB Significant Panel Decision:** Designated by the Appeals Board for broad publication on novel questions; significant persuasive authority.
  5. **WCAB 3-Member Panel Decision / Writ-Denied Summary:** Citeable as persuasive/illustrative authority (*Griffith v. WCAB* (1989) 209 Cal.App.3d 1260; *Guitron v. Santa Fe Extruders* (2011) 76 Cal.Comp.Cases 228 (En Banc)).

### 2. Deep Shepardization & Subsequent History Audit
- **Negative Treatment Check:** Verify if the opinion was depublished, review granted, reversed, modified, or disavowed by subsequent En Banc or appellate decisions (e.g., *Rayo* disavowed in *Chavarria*; *Suon* refining *Maxham* on LC § 4062.3(b) remedies).
- **Legislative & Regulatory Supercession (Pre-2020 vs. Active 2026 8 CCR Rules):**
  - Always check if a pre-2020 case cites legacy WCAB Rules and translate them to active 2026 rules in your argument text:
    - Legacy Rule `10341` → Active **8 CCR § 10325** (En Banc binding authority)
    - Legacy Rule `10348` → Active **8 CCR § 10330** (WCJ authority)
    - Legacy Rule `10414(d)` → Active **8 CCR § 10742(c)** (DOR good-faith meet & confer)
    - Legacy Rule `10451.1` → Active **8 CCR § 10786** (Med-legal expense disputes & 60-day waiver)
    - Legacy Rule `10453` → Active **8 CCR § 10788** (Automatic reassignment of WCJ)
    - Legacy Rule `10505(d)` → Active **8 CCR § 10625** (Proof of service requirements)
    - Legacy Rule `10507` → Active **8 CCR § 10605** (+5 calendar days mailbox extension)
    - Legacy Rule `10608` / `10616` → Active **8 CCR § 10635** (Duty to serve medical reports)
    - Legacy Rule `10622` → Active **8 CCR § 10670** (PTCS documentary evidence exclusion)
    - Legacy Rule `10843(a)` → Active **8 CCR § 10955(a)** (Petition for Removal standard)
    - Legacy Rule `10859` → Active **8 CCR § 10961** (WCJ rescinding/modifying order within 15 days)

### 3. Adversarial Distortion Audit
- Check whether opposing counsel is citing a case for a proposition it does **not** support, or omitting a fatal condition precedent (e.g., Defense citing *Maxham* or *Suon* to strike an Applicant QME after Defense waited until after receiving an unfavorable report—barred by *Suon*'s "first opportunity / reasonable time" waiver rule under *Brenner*, *Waller*, and *Fajardo*!).

### 4. Canonical Vault Locations (`I:\.genieflowai.brain\`)
- **Full Texts & Case Briefs:** `I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\` (`<CASE>_FULL_TEXT.md` and `BRIEF_<CASE>.md`)
- **Tactical Playbooks:** `I:\.genieflowai.brain\.prompting\skills\MASTER_<CASE>_PLAYBOOK.md` and `I:\.genieflowai.brain\knowledge\04_STRATEGIC_PLAYBOOKS\`
- **Citation Databases & Manifests:**
  - `I:\.genieflowai.brain\PRECEDENTS_MANIFEST.md`
  - `I:\.genieflowai.brain\knowledge\04_STRATEGIC_PLAYBOOKS\MASTER_CASE_CITATIONS_INDEX.md`
  - `I:\.genieflowai.brain\knowledge\02_LANDMARK_PRECEDENTS\case_briefs\MASTER_CASE_LAW_DATABASE.md`
- **2026 Med-Legal Master Suite:** `I:\.genieflowai.brain\03_APPS\med_legal_master_suite\content\cases\`
