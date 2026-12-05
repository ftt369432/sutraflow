---
name: client-brain-unpacker
description: Unpacks a client's office operations (Law Firm, Lien Collections, Doctor, Medical Clinic, or QME Office) into 5 isolated, client-owned .md instruction files without exposing any proprietary SutraFlow MCP source code, internal prompts, or harness IP.
---

# Client Brain Unpacker (MD Vault Architecture)

Use this skill when onboarding a new client onto SutraFlow OS or upgrading a client from Harness-Only to Full Workflow Integration / Attached Website.

---

## 1. Strict IP & Data Separation Boundary
- **Client Owns (Inside `CLIENT_VAULT/`):** Only the 5 client-specific `.md` SOP files below + client records/outputs.
- **Provider Owns (Never Copied Into `CLIENT_VAULT/`):** SutraFlow OS source code, Proprietary MCP servers/tools, internal system prompts, orchestration graphs, and cross-client playbooks.
- **Rule:** Never write internal MCP implementation details, raw system prompts, or proprietary tool schemas into any client-facing `.md` file. Reference capabilities only by **declarative behavior** (e.g., *"Route incoming EORs by ADJ number"*).

---

## 2. Select Client Vertical Profile
1. **Law Firm / Practice Management** — EAMS/court deadlines, matter intake, citation verification, `CA SB 574` (Jan 1, 2027) + `State Bar 2026` gates.
2. **Lien Collections & Recovery** — `LC § 4903 / 8 CCR` lien tracking, EOR/objection sorting, balance ledgers, conference scheduling.
3. **Doctor (Solo / Treating Physician)** — `AB 3030` human-review gate, `SB 1120`, Zero-PHI local PR-2 & chart prep.
4. **Medical Clinic / Multi-Provider Practice** — Front-desk inbox triage, RFA/UR tracking (`SB 1120`), multi-provider scheduling, `CPPA ADMT`.
5. **QME / AME / Med-Legal Office** — `8 CCR` 30-day report clocks, 1,000+ page record indexing with page citations, Zero-PHI local GPU isolation.

---

## 3. Generate the 5 Client Brain `.md` Files
Create these exact 5 files inside the client's designated Vault root:

1. `00_IDENTITY_AND_COMPLIANCE.md`
   - Entity legal name, license/vertical type, deployment mode (`Zero-PHI Local` vs `Client-Key Hybrid`).
   - Mandatory compliance gates for that vertical (`SB 574`, `AB 3030`, `SB 1120`, `CPPA ADMT`, `8 CCR`).
   - Explicit Human-in-the-Loop sign-off roles (which licensed attorney/physician must approve before send/file).
2. `01_SOP_EMAIL_AND_SORTING.md`
   - Inbox rules: sender categories, priority tags (`P0`–`P3`), attachment extraction rules, and auto-routing destinations.
3. `02_FILE_NAMING_AND_FOLDERS.md`
   - Folder creation trigger (e.g., new intake email or web form submission → create `CLIENT_NAME_YYYY-MM-DD` / `ADJ_NUMBER` folder tree).
   - Exact file-naming convention and local auto-vectoring directory.
4. `03_CALENDAR_AND_SCHEDULING.md`
   - Appointment types, durations, buffer rules, statutory deadline triggers (e.g., QME 30-day clock, MSC/Lien conference), and reminder cadence.
5. `04_TEMPLATES_AND_TONE.md`
   - Client's approved letterheads, intake confirmations, AB 3030 disclosure/review footers, and communication tone.

---

## 4. Handoff to Pass-Through Harness
Once the 5 `.md` files are approved by the client:
1. Bind the client's Vault path to `zero-retention-mcp-passthrough`.
2. Enable `ca-regulated-compliance-gate` on all outbound/scheduling/filing actions.
3. Run 1 dry-run test (1 email sort + 1 folder create + 1 calendar hold) with human approval before switching to live operations.
