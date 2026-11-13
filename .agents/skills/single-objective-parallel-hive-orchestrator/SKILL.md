---
name: single-objective-parallel-hive-orchestrator
description: Architectural engine for executing a Single Macro Objective into an autonomous, concurrent Multi-Agent Parallel Hive. Solves UI bottlenecks, eliminates sequential waterfalls, dynamically routes frontier reasoning vs. fast verifier models, and beats Grok Bot and Claude Cowork.
---

# ⚡ SKILL: SINGLE-OBJECTIVE PARALLEL HIVE ORCHESTRATOR

This skill governs the autonomous multi-agent execution pipeline inside **GenieFlow OS / SutraFlow Workbench**, designed to beat existing monolithic chatbots, Grok Bot, and Claude Cowork.

---

## 🏛️ ARCHITECTURAL PHILOSOPHY: SINGLE INPUT ➔ MULTI-AGENT PARALLEL HIVE

Users must never be forced to micromanage 5 separate chats or wait in sequential queues. 
**A single macro objective enters the Workbench, and the system autonomously spins up specialized parallel workers that execute simultaneously.**

```mermaid
graph TD
    User["User Macro Directive<br/>(e.g., 'Prepare complete trial packet for Beltran')"] --> CoS["⚡ Chief of Staff (Tier 1: Frontier Reasoning Model)<br/>Decomposes Goal into Concurrent Micro-Tasks"]
    
    subgraph Parallel_Hive ["PARALLEL WORKER HIVE (Concurrent Non-Blocking Threads)"]
        direction LR
        W1["Worker 1: Legal Drafter<br/>28-Line Pleading (.docx)"]
        W2["Worker 2: Exhibit Builder<br/>Subpoena / Bates Merger"]
        W3["Worker 3: Calculation Engine<br/>AWW / Penalty Python Script"]
        W4["Worker 4: Service Clerk<br/>POS & Electronic Service Log"]
    end
    
    CoS -->|Async Thread 1| W1
    CoS -->|Async Thread 2| W2
    CoS -->|Async Thread 3| W3
    CoS -->|Async Thread 4| W4
    
    W1 --> QA["🛡️ Quality Gatekeeper (Tier 2: Fast Verifier)<br/>Zero-Placeholder & PII Firewall Audit"]
    W2 --> QA
    W3 --> QA
    W4 --> QA
    
    QA --> HUD["🖥️ Workbench Viewport Tabs<br/>(Every deliverable mounted live with 1-click approval)"]
```

---

## 🚀 THE 4 ADVANTAGES OVER GROK BOT & CLAUDE COWORK

| Feature | Grok Bot / Claude Cowork | GenieFlow Parallel Hive |
| :--- | :--- | :--- |
| **Execution Flow** | Single chat turn loop. Even subagents report back sequentially to a single master thread. | **Full Concurrency:** Dispatches multiple independent worker processes simultaneously via `asyncio` or subagent workers. |
| **UI Integration** | Single chat bubble feed; user must scroll through miles of text. | **Multi-Tab Artifact Viewport:** Deliverables appear live in dedicated UI tabs (Pleading Tab, Exhibit Tab, Audit Tab). |
| **Model Cost & Latency** | Burns expensive frontier tokens for trivial verification and regex checks. | **Asymmetric Tiering:** Frontier reasoning for Chief of Staff; ultra-fast local 4090 or Groq for Gatekeeper. Zero waste. |
| **Domain Grounding** | Generic text responses. User has to format output. | **Conformed California Pleading Standard:** Compiles directly to Word `.docx` 28-line legal paper and bookmarked PDFs. |

---

## 🛠️ THE WORKBENCH IMPLEMENTATION BLUEPRINT

1. **Workbench Prompt Input:**
   * Receives: `"Draft trial brief and assemble master exhibit packet for Beltran."`
2. **Decomposition & Parallel Dispatch:**
   * Orchestrator calls `HierarchicalOrchestrator.decomposeMacroGoal()`.
   * Splits into:
     - Workstream A: Pleading drafter (`APPLICANT_TRIAL_BRIEF.docx`)
     - Workstream B: Subpoena designation compiler (`DESIGNATION_OF_SUBPOENAED_RECORDS.pdf`)
     - Workstream C: Master exhibit binder assembler (`00_MASTER_EXHIBIT_BINDER.pdf`)
3. **Concurrent Execution:**
   * Uses `Promise.all()` in TypeScript / `asyncio.gather()` in Python.
   * Neither worker blocks the other.
4. **Gatekeeper Audit:**
   * Automated pass/fail checks: Zero-placeholder scan (`\[.*?\]`), Social Security Number redaction, citation crosswalk.
5. **Multi-Tab Mount:**
   * Files mount into `workbenchDeliverableTabs` for instant 1-click preview and download.

