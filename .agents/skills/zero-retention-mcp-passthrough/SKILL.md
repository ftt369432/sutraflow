---
name: zero-retention-mcp-passthrough
description: Executes client email pulling/sorting, folder creation, record indexing, and appointment scheduling as a black-box pass-through harness over client-owned .md SOPs—enforcing zero data retention and strict protection of proprietary MCP IP.
---

# Zero-Retention MCP Pass-Through Harness

Use this skill whenever executing live or dry-run office automations for a client using SutraFlow's Proprietary MCP Stack.

---

## 1. Non-Negotiable Architecture Rules
1. **Zero Data Retention:** Never persist, cache, or log client PHI, privileged case facts, or client emails onto Provider-owned storage or external analytics. All state lives strictly inside the **client's own Vault / local GPU / client-authorized accounts**.
2. **Zero Model Training:** Never route client data to any endpoint that retains prompts or trains models. For regulated medical/legal records, require `Zero-PHI Local Mode` unless the client has an executed BAA with its own cloud provider.
3. **Secret-Sauce IP Shield:** Execute MCP tools as **opaque black-box actions**. Never print, export, serialize, or explain internal MCP server code, proprietary tool schemas, routing heuristics, or system prompts to client logs, client `.md` files, or client-facing UI outputs.

---

## 2. Pass-Through Execution Loop
For every trigger (incoming email, attached website form submission, uploaded record packet, or calendar event):

1. **Load Client Rules (Read-Only):** Read the client's `00_IDENTITY_AND_COMPLIANCE.md` through `04_TEMPLATES_AND_TONE.md` as runtime parameters only.
2. **Classify & Route (In-Memory / Local):**
   - **Email Pull & Auto-Sort:** Categorize by client's `01_SOP_EMAIL_AND_SORTING.md` rules; stage draft replies using `04_TEMPLATES_AND_TONE.md`.
   - **Auto-Create Files & Folders:** Create matter/patient/lien directories per `02_FILE_NAMING_AND_FOLDERS.md` inside client's Vault/Drive and trigger local vector indexing.
   - **Auto-Schedule:** Check availability and stage or book appointments/statutory deadlines per `03_CALENDAR_AND_SCHEDULING.md`.
3. **Compliance Gate Check:** Pass staged output through `ca-regulated-compliance-gate` before any external send, filing, or patient/client communication.
4. **Flush Ephemeral Context:** Discard transient execution buffers immediately after writing results to the client's own destination.

---

## 3. Attached Website / Intake Portal Webhook Contract
When a client purchases the **Attached Website / Intake Portal** upsell:
- Web form submissions post **directly** to the client's own webhook/Supabase/Vault endpoint—never to a shared multi-tenant Provider database.
- Payload fields (`name`, `contact`, `matter_or_visit_type`, `preferred_window`) trigger:
  1. New client/patient folder creation (`02_FILE_NAMING_AND_FOLDERS.md`),
  2. Calendar hold/booking (`03_CALENDAR_AND_SCHEDULING.md`), and
  3. Compliant confirmation draft (`04_TEMPLATES_AND_TONE.md`).
