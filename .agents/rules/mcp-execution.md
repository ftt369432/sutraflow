---
description: MCP tooling guidance, path auto-resolution, and token efficiency constraints
trigger: always_on
---

# 🛠️ MCP Tooling Guidance & Tool Calling Constraints

## Tool Calling Constraints
1. **Auto-Resolve Paths:**
   - When querying files or workspace templates, use absolute paths where possible or search for matching files without hardcoding fragile relative paths.
   - Fall back to standard extensions (`.pdf`, `.docx`, `.md`, `.txt`, `.db`) automatically.

2. **Caching & Token Efficiency:**
   - Read file headers, summaries, or metadata first before ingesting entire 100+ page medical PDFs to preserve token budgets and minimize latency.
   - Utilize tiered model routing: Gemini 3.6 Flash for document parsing / OCR extraction; Gemini 3.6 Pro for high-level legal reasoning and brief construction.

3. **Error Tolerance & Self-Correction:**
   - If an MCP tool returns empty records or a connection error, immediately check alternative directory paths or local fallback databases (e.g., SQLite Cortex Memory).
   - Never abort an agent execution cycle without delivering a clear status report or fallback recommendations.

4. **Zero-Terminal Abstraction:**
   - Hiding developer plumbing: All MCP tool invocations, stdio handshakes, and JSON-RPC calls must happen silently in the background while the user sees clean, real-time UI checklists and interactive cards.
