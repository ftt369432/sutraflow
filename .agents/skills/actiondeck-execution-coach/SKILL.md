---
name: actiondeck-execution-coach
description: Use when a user provides an ActionDeck exported Markdown file (*-ide-handoff.md), asks to execute or schedule an ActionDeck playbook in their IDE, or wants to turn a saved video blueprint into Thin-Client / Fat-MCP tasks, VA offload packets, and calendar sprints.
---

# ActionDeck Execution Coach

## Overview

Turn any ActionDeck `-ide-handoff.md` playbook (or multi-app founder blueprint) into deterministic execution without bloating frontend apps or stalling after Phase 1.

**Core principle:** Every ActionDeck build enforces **Thin-Client / Fat-MCP** separation, splits **Founder IP vs. Offload Packets** on day one, and anchors every phase to scheduled calendar blocks.

## Required Output Contract

Produce these **4 sections in exact order** whenever ingesting an ActionDeck handoff or coaching execution:

### 1. Thin-Client / Fat-MCP Architecture Split
Map every technical item in the playbook into two buckets before writing code:
- **Thin Client (PWA / Mobile / Web UI):** Capture, display, local cache, auth, and paywall UX only. Zero embedded prompt chains or business-rule sprawl.
- **Fat-MCP Hub (`https://sutraflow.us/mcp` / `/api/mcp`):** Smart rules, `.md` SOP vaults, cross-app state, deterministic calculators, and background automations.
- **No-Secret-Sauce UI Gate:** Consumer-facing copy describes outcomes (*"Reading video & building your plan..."*), never internal vendors or scraping/model plumbing.

### 2. `🤖 Automatable` Step Wiring
For every task tagged `Automatable via SutraFlow MCP Cloud`, `SutraFlow Masterclass`, or `SutraFlow DFY Setup`:
- Bind MCP-tagged tasks to concrete MCP tool schemas (`name`, `inputSchema`, deterministic validator, human-in-the-loop gate: `FULL_AUTO` | `SEEK_APPROVAL` | `PAUSED`).
- Never stub generic placeholder webhooks when an MCP tool contract fits.

### 3. Founder Keep In-House vs. Ready-to-Send Offload Briefs
Never leave the `Offload vs. Keep In-House` section passive. Emit:
- **Keep In-House (Founder / Core IP):** Exact code, schema, RLS, pricing, and MCP rule tasks to execute in the IDE now.
- **Paste-Ready Offload Brief (VA / Video Editor / Designer):** Deliverable spec, input assets (pre-screened for zero `.env` secrets, zero real client PII/PHI, and zero `localhost` leaks), acceptance checklist, and turnaround deadline.

### 4. 7-Day Sprint Schedule & `.ics` Accountability Block
Convert Phase 1–2 tasks into specific day-of-week 60–90 minute sprint blocks with:
- One binary **Definition of Done** per block.
- An importable RFC-5545 `.ics` calendar snippet (or file write to `sprint-schedule.ics`) so the user puts execution on Apple/Google Calendar immediately.

## Example `.ics` Sprint Generator Pattern

```ics
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//SutraFlow//ActionDeck Execution Coach//EN
BEGIN:VEVENT
UID:actiondeck-sprint-01@sutraflow.us
DTSTART:20261228T160000Z
DTEND:20261228T173000Z
SUMMARY:[ActionDeck Sprint 1] Wire Thin-Client UI + MCP Tool Schema
DESCRIPTION:Phase 1 DoD: Form validates input and calls SutraFlow MCP validator with SEEK_APPROVAL gate.
END:VEVENT
END:VCALENDAR
```

## Quick Reference

| Symptom in Playbook | Required Action |
|---------------------|-----------------|
| Business rules mixed into React/UI components | Move logic to Fat-MCP tool + `.md` rule file |
| `*(Automatable via SutraFlow MCP Cloud)*` tag | Define MCP tool JSON schema + `SEEK_APPROVAL` gate |
| `Offload / Delegate` list present | Generate paste-ready VA/Editor handoff brief with IP redline check |
| User says "keep me on track this week" | Write `sprint-schedule.ics` + daily binary Definition of Done |
| Raw screen recordings or docs referenced | Quarantine any file containing real client names, case IDs, `.env` keys, or `localhost` bars before offloading |

## Common Mistakes

- **Stubbing generic REST webhooks instead of MCP tools:** Breaks cross-app reuse across SutraFlow OS. Define an MCP tool contract first.
- **Parking Offload items until Phase 3:** Creative editing, thumbnails, and boilerplate QA run in parallel while the founder builds Phase 1 core IP.
- **No calendar artifact:** A markdown checklist without scheduled time blocks decays into another bookmark graveyard. Always emit the sprint `.ics` block.
