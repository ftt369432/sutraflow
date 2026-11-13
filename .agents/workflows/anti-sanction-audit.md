---
description: How to execute the pre-filing anti-sanction look-back audit on California pleadings
---

# Workflow: Anti-Sanction Citation & Verbatim Quote Look-Back Auditor

Follow this workflow to verify all statutory citations, regulatory concordances, and blockquoted judicial opinions before court filing to guarantee immunity from judicial sanctions under **Labor Code § 5813**, **8 CCR § 10421**, and **Cal. Code of Civil Procedure § 128.7**.

---

## 🛡️ 1. Sanction Guardrails Enforced

1. **Labor Code Precision:** Verifies exact California Labor Code sections (e.g., § 4600, § 4622, § 5402, § 5710, § 5814).
2. **8 CCR Modern Concordance:** Detects and blocks citations to repealed pre-2020 rules (e.g., blocks repealed 8 CCR § 10451.1; mandates modern 8 CCR § 10786).
3. **CCP Discovery & Notice Rules:** Audits Code of Civil Procedure provisions (§ 1005, § 1010.6, § 2023.030, § 2030.300, § 2031.310).
4. **Verbatim Quote Match:** Ensures all blockquoted quotes (`> "..."`) are free of hallucinations or placeholder text.
5. **Negative Treatment Radar:** Queries CourtListener to ensure cited cases have not been depublished or overturned.

---

## 🔍 2. Execution: Running the Anti-Sanction Look-Back

Run the audit on any draft legal brief or pleading before compilation:

```powershell
python -c "from src.mcp_servers.litigation_chess_engine import verify_pleading_citations; import json; print(json.dumps(verify_pleading_citations(open('path/to/pleading.md', encoding='utf-8').read()), indent=2))"
```

*Expected Verification Output:*
```json
{
  "status": "APPROVED FOR COURT FILING",
  "sanction_risk_level": "ZERO (0.0%)",
  "verified_statutes_count": 9,
  "verified_statutes": [
    "CCP § 2030.300 (Civil Procedure Code)",
    "CCP § 1005(b) (Civil Procedure Code)",
    "CCP § 2023.030(a) (Civil Procedure Code)",
    "CCP § 1010.6 (Civil Procedure Code)"
  ],
  "critical_sanction_risks_count": 0,
  "governing_rules": "Labor Code § 5813 & 8 CCR § 10421 (Sanctions for Bad Faith & Fabrications)"
}
```

---

## 🚀 3. Integrated Compilation Gate

When using `compile_markdown_to_pleading.py` or `scripts/approve_chess_move.py`, this verification runs automatically. If critical defects or repealed rules are detected, compilation generates an explicit alert for practitioner review prior to submission to EAMS or California Superior Court.
