---
description: How to audit case dockets and telemetry for adversarial litigation chess opportunities and execute staged approvals
---

# Workflow: Litigation Chess Strategy Audit & Approval Gate

Follow this workflow to audit active Workers' Comp and Civil matters against jurisdictional cliff rules, stage tactical chess moves, and execute counsel approval for automated 28-line deliverable compilation.

---

## ♟️ 1. Concept & Procedural Traps Monitored

The system monitors and stages high-leverage procedural moves under strict human approval gates:
1. **Civil 45-Day Motion to Compel Cliff (CCP § 2030.300(c) / § 2031.310(c)):**
   - 45 calendar days (+2 court days for electronic service under CCP § 1010.6) from receipt of verified responses. Staged 10-day Meet & Confer letter auto-drafted on Day 10.
2. **Defective UR Invalidation (*Dubon II* / LC § 4610):**
   - Procedurally defective or late UR decisions bypass IMR entirely. Staged DWC Form 10252.1 for Expedited Hearing.
3. **90-Day Liability Presumption (LC § 5402(b)):**
   - Failure to reject claim within 90 days presumes injury compensable as a matter of law (*Williams v. WCAB*).
4. **Pre-MSC Evidence Lockdown (*DPR Construction*, 2025):**
   - All medical reports and exhibits must be listed on Pre-Trial Conference Statement prior to MSC closure.
5. **Delinquent TTD / Self-Executing Penalties (LC § 4650(d) & § 5814):**
   - 10% self-executing penalty plus up to 25% unreasonable delay penalty and attorney fees under LC § 5814.5.

---

## 🔍 2. Execution: Auditing a Case for Staged Moves

Run the chess engine on any active case transcript, timeline, or notice:

```powershell
python -c "from src.mcp_servers.litigation_chess_engine import audit_case_chess_strategy; import json; print(json.dumps(audit_case_chess_strategy(open('path/to/case_timeline.txt').read(), case_name='Matter Name'), indent=2))"
```

Or inspect active staged moves across all active cases:

```powershell
python scripts/approve_chess_move.py list
```

---

## ⚡ 3. The Human-in-the-Loop Approval Gate

Under standing legal malpractice standards, the system **never modifies case files silently**. Staged moves are saved in:
`02_OUTPUT/TACTICAL_CHESS_MOVES_<case_name>.md`

To approve a staged move and trigger automatic compilation:

```powershell
python scripts/approve_chess_move.py approve <MOVE_ID>
```

*Example:*
```powershell
python scripts/approve_chess_move.py approve MOVE_45_DAY_MOTION_TO_COMPEL
python scripts/approve_chess_move.py approve MOVE_UR_DUBON_INVALIDATION
```

---

## 📑 4. Automated 4-Step Deliverable Pipeline

Upon counsel approval, the dispatcher automatically executes:
1. **Deliverable Synthesis:** Generates court-ready Markdown deliverable in `AI_GENERATED_DOCS/` and `02_OUTPUT/`.
2. **Anti-Sanction Look-Back:** Audits statutory citations and verbatim blockquotes (`verify_pleading_citations`).
3. **28-Line Legal Pleading Compilation:** Compiles conforming California 28-line legal paper (`.docx`).
4. **Approval Stamping:** Stamps `[APPROVED & EXECUTED on <timestamp>]` directly in the case telemetry manifest.
