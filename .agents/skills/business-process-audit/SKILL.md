---
name: business-process-audit
description: Step-by-step playbook for auditing any business across intake, operations, finance, fulfillment, and customer support, scoring manual bottlenecks by weekly hours and error risk, mapping Local-GPU vs Cloud privacy tiers, and generating an executive AI Agentification Blueprint & 90-Day ROI Roadmap.
---

# Business Process Audit & 90-Day AI Agentification Playbook

Use this skill whenever the user asks to **audit a company or department**, **identify automation bottlenecks**, **quantify AI ROI**, **design a Local-GPU vs Cloud data governance architecture**, or **produce an executive AI Agentification Blueprint & 90-Day Roadmap**.

---

## 1. Execution Protocol (SutraFlow ReAct Loop)

1. **Ingest Source Evidence First:**
   - Inspect workspace documents, exported CSVs, org charts, SOP folders, or client websites using `list_dir`, `view_file`, `grep_search`, and `extract_web_page`.
   - Query `read_graph` / `search_nodes` for any existing client metrics, software stack records, or stakeholder constraints before asking redundant questions.
2. **Map the 5 Core Value-Stream Pillars:**
   Audit every business systematically across five operational pillars:
   - **Pillar A — Lead & Client Intake:** Inbound inquiries, qualification speed-to-lead, CRM data entry, conflict/eligibility screening, scheduling, proposal generation.
   - **Pillar B — Core Operations & Project Routing:** Task handoffs, status chasing, document intake/classification, QA checklists, vendor coordination.
   - **Pillar C — Finance, Billing & Revenue Recovery:** Time/expense capture, invoice generation, accounts receivable (AR) follow-up, reconciliation, fee/margin leakage.
   - **Pillar D — Service / Product Fulfillment:** Deliverable drafting, data transformation, compliance verification, client portal updates, recurring reporting.
   - **Pillar E — Customer Support & Retention:** Tier-1/Tier-2 ticket triage, FAQ deflection, SLA monitoring, churn risk signals, NPS/review follow-up.

---

## 2. Deterministic Bottleneck Scoring Formula

Score every candidate workflow quantitatively so prioritization is mathematical rather than subjective:

### Input Metrics per Workflow
- $H_w$: Manual human hours spent per week across the team
- $C_h$: Fully loaded hourly labor cost (\$/hr)
- $E_r$: Error / rework / SLA-miss risk score ($1.0$ = low, $1.25$ = moderate, $1.5$ = high regulatory/revenue impact)
- $A_f$: Automation feasibility factor ($0.50$ = human-heavy judgment, $0.75$ = hybrid copilot + approval gate, $0.90$ = deterministic rule/API/MCP pipeline)
- $I_c$: Implementation complexity effort in engineering days

### Priority & Annualized ROI Equations
- **Weekly Recoverable Hours:** $H_{\text{saved}} = H_w \times A_f$
- **Annualized Gross Savings (\$):** $\text{Savings}_{\text{yr}} = H_{\text{saved}} \times C_h \times 52 \times E_r$
- **Priority Index (0–100+):**
  $$\text{Priority Score} = \frac{H_{\text{saved}} \times C_h \times E_r}{\max(I_c, 1)}$$

Rank workflows into three waves:
- **Wave 1 (Days 1–30 — Quick Wins):** High Priority Score, $I_c \le 5$ days, zero core-system replacement required.
- **Wave 2 (Days 31–60 — Core Agentic Pipelines):** Multi-step MCP tool integrations, CRM/ERP bi-directional sync, human-in-the-loop (HITL) approval queues.
- **Wave 3 (Days 61–90 — Autonomous Intelligence & KPI Command):** Cross-department orchestration, predictive exception alerts, executive telemetry dashboards.

---

## 3. Local-GPU vs. Cloud Layering & Privacy Matrix

Assign every workflow an explicit compute & data-sovereignty tier aligned with SutraFlow's hybrid architecture:

| Privacy Tier | Data Sensitivity | Compute Target | SutraFlow Configuration |
| :--- | :--- | :--- | :--- |
| **Tier 0 — Air-Gapped / Zero-PHI Sovereign** | SSNs, patient charts (HIPAA), privileged legal strategy, raw tax/payroll ledgers, M&A financials | **Local GPU Only** (`Ollama` / `vLLM` / `LM Studio` on RTX/ROCm) | `Layering: Local GPU First` + Zero-PHI Egress Shield |
| **Tier 1 — Redacted Hybrid Layered** | Contracts, internal SOPs, vendor invoices, CRM notes containing PII | **Tokenized Cloud or Local GPU** (PII/PHI stripped locally prior to cloud reasoning) | `Layering: Auto-Layered` + `sanitizer.ts` tokenization |
| **Tier 2 — Cloud Frontier Scale** | Public market research, competitor web extraction, outbound marketing copy, non-sensitive code/SQL | **Frontier Cloud Models** (NVIDIA NIM, Claude, Gemini, Groq) | `Layering: Cloud First` or `Auto-Layered` |

---

## 4. Mandatory Persistence & Deliverable Structure

1. **Persist Audit Entities in Memory Graph:**
   Call `create_entities` and `create_relations` to store the client organization, its top 3–5 bottlenecks, current software stack, and baseline weekly hours so downstream skills (`sop-to-agent-builder` and `client-ops-automation`) inherit full context.
2. **Compile the Executive Deliverable:**
   Render a clean, executive-ready **AI Agentification Blueprint & 90-Day ROI Roadmap** containing:
   - **Executive Summary Table:** Current Weekly Manual Hours, Projected Hours Reclaimed, Annualized Dollar Impact, Estimated Payback Period (in weeks).
   - **Ranked Bottleneck Matrix:** Workflow name, Pillar, $H_w$, Error Risk, Automation Feasibility ($A_f$), Privacy Tier (Local GPU vs. Cloud), Priority Score.
   - **Target AI Employee Roster:** Named SutraFlow agents to deploy, exact MCP tools required, and Human-in-the-Loop approval gates.
   - **30 / 60 / 90-Day Implementation Schedule:** Concrete milestones, acceptance criteria, and KPI baselines to track post-launch.
