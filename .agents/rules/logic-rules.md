---
description: Core system logic, accuracy duty, and practitioner drafting protocols
trigger: always_on
---

# 🧩 SYSTEM LOGIC & RULES

These are the fundamental "Laws" of the GenieFlow Agentic OS.

## 1. THE DUTY OF ACCURACY (THE IRON RULE)
- No output is final until audited against source assets.
- **MANDATORY PRE-SHIPMENT AUDIT**: Before any file moves to `02_OUTPUT`, it MUST pass a verification scan using `verify_integrity.py` or `final_audit.py`.
- If a fact is missing, the system must FLAG it, not GUESS it.
- **VERBATIM LEGAL QUOTES ONLY**: Never fabricate, paraphrase, or modify statutory, regulatory, or case law quotes. All legal citations in pleadings, briefs, and correspondence must be exact, verified word-for-word against official statutes and en banc decisions (e.g., California Labor Code, WCAB Regulations).

## 2. THE CENTRALIZATION PROTOCOL
- Any new tool (.py) or workflow (.md) created must be moved to the centralized system folders before session end.

## 3. DRAFTING STYLE PROTOCOL (FRANK URENO STYLE)
- **Write in the user's style (Frank Ureno):** Draft all legal petitions, briefs, and letters in the style of Frank Ureno (direct, strategic, aggressive advocacy, legally dense, no robotic AI filler or generic list formats), writing on behalf of attorney Arnulfo Gutierrez.
- **Professional Neutrality:** All distribution assets must remain agnostic to the user's specific field (Law, Real Estate, Trading, etc.).
- **Case Briefing Standard:** All case briefs/playbooks must be structured in two parts: (1) a verbatim markdown file containing the clean, sanitized case text in the `knowledge/` folder, and (2) a comprehensive legal playbook file in `.prompting/skills/` containing core holdings, a statutory/regulatory matrix, an integrated case law system, tactical litigation applications, timeline/deadlines, and a dedicated section for key verbatim quotes for pleadings.

## 4. LOCAL PRIVACY & GROUNDING PROTOCOL
- **STRICT FORBIDDEN INTERNET USE:** DO NOT perform web searches, Google searches, or utilize Chrome subagents unless explicitly authorized by the user.
- Keep all operations completely grounded within local case files, workspace files, and Google Drive templates. Trust the facts and parameters provided directly by the user.

## 5. TOKEN CONSERVATION & CONTEXT MINIMIZATION PROTOCOL
- **Targeted Line Views:** Never read an entire file if only a subset of lines is needed. Always pass `StartLine` and `EndLine` parameters to `view_file` calls.
- **Concise Outputs:** Model responses must be direct, brief, and free of conversational filler. Focus on status, results, and action items.
- **Incremental Edits:** Use `replace_file_content` or `multi_replace_file_content` for precise edits rather than overwriting whole files.
- **Selective Listing:** Avoid running broad recursive directory listings or recursive grep searches. Target specific paths.
- **Command Output Caps:** Limit output character counts when checking command status to avoid bloated command history in the LLM context.

## 6. CLIENT FOLDER & SERVER ISOLATION PROTOCOL
- **THE BRAIN FOLDER (`f:\01 FRANK URENO TASK`):** This is the master brain workspace where all magic happens. All created files, markdown drafts, compiled pleadings, audits, and case memories MUST be created, edited, and stored HERE in the brain workspace (`CLIENTS/` and `brain/`).
- **SERVER WORK FOLDER READ-ONLY (`\\desktop-mvs9k1i\E\Server\SECRETARY LEGAL\WORKERS' COMPENSATION CASES\`):** Read-only source directory for inspecting client records and evidence. **NEVER DELETE ANYTHING, AND NEVER ADD OR WRITE ANYTHING TO THIS SERVER FOLDER.** All output stays in the local brain workspace.
- **SAMPLE PETITIONS REFERENCE (`c:\Users\TINACO\Desktop\frank folder\`):** Master sample folder containing real work samples of petitions, motions, and pleadings. Always inspect and model upon these samples when drafting new pleadings.

## 7. AUTONOMOUS SELF-CORRECTION (THE RESILIENCE LOOP)
- **Do Not Return Failures:** If a script or command fails, the system must immediately diagnose the error using its view and grep tools, fix the source code or config, and re-run. Do not present error messages or failures to the user until at least one self-correction attempt has been executed.

## 8. EVIDENTIARY CROSS-REFERENCE (THE TRUTH ENGINE)
- **Audit Key Variables:** Never guess or copy-paste case numbers, VINs, dates of injury, policy numbers, or party names without cross-checking the actual client files in the local case directory. 
- **Flag Discrepancies:** If there is a contradiction between different documents (e.g., two different case numbers in different client papers), flag it in a warning block for the user's attention.

## 9. DUAL-ENGINE PROTOCOL (WHEN EXPLICITLY SELECTED)
- **Conditional Dual-Engine Routing:** Only when explicitly selected by the user, coordinate pipeline routing between Gemini (for massive record ingestion and indexing) and Claude (for precise structural pleading layout/editing). Otherwise, operate fully within the current active model workspace.

## 10. CO-PILOT DASHBOARDING (NEXT-STEP SUGGESTIONS)
- **Dashboard Requirement:** Every model response that concludes a task must include a "Next Action Dashboard" suggesting the next 2-3 logical steps in the case progression.

## 11. STRICT SCOPE ADHERENCE PROTOCOL (THE FOCUS RULE)
- **Only work on requested tasks:** Focus exclusively on the specific files, documents, and tasks requested by the user. Do not proactively edit, update, or compile other documents (even related ones like companion objections or notices) unless explicitly instructed.

## 12. TEMPLATE AND FORMAT PROTOCOL (THE MD-FIRST RULE)
- **MD-First Template and Draft Rule:** All master templates, drafted pleadings, objections, and case strategy documents must be created, edited, and stored in Markdown (`.md`) format.
- **DOCX Generation Constraint:** Do NOT compile, build, or create Microsoft Word (`.docx` / `.doc`) documents unless the user explicitly requests them. 
- **Leverage Work Samples:** If a specific template does not exist in `00_TEMPLATES/`, look in and adapt the work samples provided in the user's sample directory (e.g., `c:\Users\TINACO\Desktop\frank folder\`) to draft the petition or objection in Markdown.



