---
name: sop-to-agent-builder
description: Playbook that converts raw client SOPs, Loom video transcripts, spreadsheets, checklists, or email threads into deterministic SutraFlow AI Employees, MCP tool schemas, verification hooks, and human-in-the-loop approval gates.
---

# SOP-to-Agent Builder Playbook

Use this skill whenever the user provides a **raw Standard Operating Procedure (SOP)**, **Loom/Zoom walkthrough transcript**, **onboarding checklist**, **spreadsheet macro logic**, or **messy email thread** and wants it transformed into a **deterministic SutraFlow AI Employee**, **MCP tool specification**, or **executable automation pipeline**.

---

## 1. Deconstruction Pipeline (From Messy Prose to State Machine)

Human SOPs fail in production agents when copied verbatim because humans rely on implicit tribal knowledge. Deconstruct every raw SOP through five forensic passes:

1. **Trigger & Input Contract Pass:**
   - What exact event starts this workflow? (Webhook, inbound email, file dropped in watched directory, scheduled cron, manual Workbench prompt).
   - What required fields must exist before step 1 runs? Define explicit missing-input fallback behavior (halt & request clarification vs. default lookup).
2. **Tribal Knowledge Extraction Pass:**
   - Flag ambiguous phrases in the raw SOP (*"check if the account looks good"*, *"route to the right rep"*, *"clean up the spreadsheet"*) and convert each into an explicit boolean or numeric rule (e.g., `annual_revenue >= 250000 && country == 'US'`).
3. **Deterministic Code vs. LLM Reasoning Split:**
   - **Never use LLM tokens for deterministic math, date arithmetic, CSV parsing, regex validation, or schema formatting.** Offload deterministic steps to Python/TypeScript scripts (`write_to_file` + `run_command`) or typed MCP tools.
   - Reserve LLM reasoning strictly for unstructured classification, entity extraction, summarization, and contextual drafting.
4. **Exception & Edge-Case Matrix:**
   - Enumerate failure modes (API timeout, malformed PDF, duplicate CRM record, conflicting numbers) and define exact retry/escalation rules.
5. **Human-in-the-Loop (HITL) Approval Gates:**
   - Any irreversible external side effect (sending external client emails, modifying production billing/CRM records, filing regulatory documents, deleting files) **MUST** pause at a staged approval gate with a diff/preview payload.

---

## 2. Canonical SutraFlow AI Employee Specification Schema

For every SOP converted, produce a complete, deployment-ready specification with the following sections:

### A. Persona & System Directive (`Soul` Definition)
```yaml
agent_id: "<kebab-case-id>"
role_title: "<Clear Operational Job Title>"
domain_pack: "business-agentification"
privacy_layer: "local-first | auto | cloud-first"
mission: "<Single-sentence deterministic objective>"
hard_prohibitions:
  - "Never fabricate missing client fields, invoice totals, or external IDs."
  - "Never execute external write/send actions before HITL gate approval."
```

### B. Typed MCP Tool Schemas (JSON Schema Draft-07)
Define crisp, minimal-privilege JSON schemas for each custom tool the agent requires:
```json
{
  "type": "function",
  "function": {
    "name": "validate_and_stage_onboarding_packet",
    "description": "Validates extracted client intake fields against mandatory onboarding rules and stages CRM payload for review.",
    "parameters": {
      "type": "object",
      "properties": {
        "client_legal_name": { "type": "string" },
        "contract_value_usd": { "type": "number" },
        "service_tier": { "type": "string", "enum": ["starter", "growth", "enterprise"] },
        "missing_documents": { "type": "array", "items": { "type": "string" } }
      },
      "required": ["client_legal_name", "contract_value_usd", "service_tier"]
    }
  }
}
```

### C. Step-by-Step ReAct Execution Graph
Map each step as `Step N: [Input] -> [Tool / Script] -> [Verification Check] -> [Next State]`:
- **Pre-Flight Check:** Schema & credential readiness check.
- **Execution Steps:** Exact sequence of `view_file`, `extract_web_page`, custom MCP tools, or Python helper scripts.
- **Self-Verification Hook (`CognitiveReflector` Rules):** Deterministic assertions that must pass before presenting output (e.g., line-item sum equals invoice total; every required section heading present; zero unresolved `[TBD]` tokens).
- **HITL Approval Gate:** Exact preview card fields shown to the human operator (`Approve & Dispatch`, `Edit Draft`, `Reject`).

---

## 3. Build & Verification Mandate

Whenever workspace write access is desired by the user:
1. Write helper validation/transformation scripts in Python or TypeScript using `write_to_file`.
2. Execute a live smoke test on sample or synthetic fixture data via `run_command` to prove the parser, validator, and formatter execute with exit code `0`.
3. Save the resulting AI Employee blueprint and entity relationships into `create_entities` / `add_observations` so the agent definition is immediately reusable across sessions.
