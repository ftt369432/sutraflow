---
description: Mandatory asset discovery and reuse directives before generating new code or dashboards
trigger: always_on
---

# Standing Rule: Mandatory Asset Discovery & Zero Re-invention

## Directive
Before generating any new UI dashboard, HTML template, Python script, or workflow, the AI agent MUST perform an explicit asset search across:
1. `H:\My Drive\.GENIEFLOW_MASTER\`
2. `D:\.genieflowai.brain\` and `D:\.GENIEFLOW_MASTER\`
3. `C:\.APPS\GENIEFLOW_WEBAPP\src\`

## Mandatory Search Protocol
1. **Search Existing HTML/TSX Dashboards**: Check if a dashboard already exists (e.g. `WITNESS_DEPOSITION_DASHBOARD.html`, `DEPO_AI_RADAR_SCREEN_2.html`, `generate_depo_hud.py`).
2. **Reuse & Extend First**: If an existing dashboard or script is found, extend or embed it into the app harness rather than building a duplicate from scratch.
3. **Register New Assets**: Every newly created dashboard or tool must be indexed in `MASTER_ASSET_REGISTRY.md`.
