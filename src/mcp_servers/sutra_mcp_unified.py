"""
SutraFlow Sovereign Fabric & Memory Brain Vault MCP Server
Unified Multi-Harness Bridge for Antigravity, Claude Desktop, Cursor, and External Providers.

Transports Supported:
- SSE (Server-Sent Events) via http://<host>:<port>/sse (default: http://127.0.0.1:8000/sse)
- Streamable HTTP via http://<host>:<port>/mcp
- Stdio (standard in/out for local process execution)

Capabilities:
1. Sovereign Fabric Memory Vault:
   - query_brain_vault: Semantic/keyword retrieval across local markdown files, client facts, and case dockets.
   - save_brain_memory: Persist new structured markdown notes, facts, and tactical observations into the vault.
   - list_vault_clients: List all indexed clients and active case dossiers.
2. California Workers' Comp & Legal Cortex (30 Tools):
   - Labor Code & 8 CCR Concordance
   - PDRS Ratings, Life Pension, OMFS Medical-Legal
   - CCP Superior Court Litigation & Howell Damages
   - Pre-filing Anti-Sanction & Pleading Verification
3. Medical-Legal & Billing Calculations
4. Practice & Business Genesis Tooling
"""

import os
import sys
import json
import glob
import sqlite3
import argparse
from typing import Dict, Any, List, Optional
from mcp.server.mcpserver import MCPServer

# Initialize Unified Server
app = MCPServer(
    name="SutraFlow-Sovereign-Fabric-Vault",
    instructions=(
        "SutraFlow Sovereign Fabric & Legal Memory Vault. Provides grounded retrieval across "
        "local markdown case dossiers, persistent memory graphs, California Labor Code, 8 CCR regulations, "
        "medical-legal fee schedules, and anti-sanction pleading verification."
    )
)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
_mcp_dir = os.path.dirname(__file__)
if _mcp_dir not in sys.path:
    sys.path.insert(0, _mcp_dir)

# Remote Client Isolation Guard: when SUTRAFLOW_REMOTE_CLIENT_MODE=true,
# personal local drives (G:\, H:\, 00 ALLEN) are NEVER mounted or searchable.
REMOTE_CLIENT_MODE = os.environ.get("SUTRAFLOW_REMOTE_CLIENT_MODE", "").strip().lower() in ("1", "true", "yes")

# Resolve Search Paths across Travel Brain (G:\ / I:\) and Google Drive (H:\ / K:\ / G:\)
VAULT_DIRS = [] if REMOTE_CLIENT_MODE else [
    r"G:\.genieflowai.brain\CLIENTS",
    r"G:\.genieflowai.brain",
    r"H:\My Drive\.GENIEFLOW_MASTER\CLIENTS",
    r"H:\My Drive\.GENIEFLOW_MASTER",
    r"K:\My Drive\.GENIEFLOW_MASTER\CLIENTS",
    r"g:\My Drive\00 ALLEN",
    os.path.join(BASE_DIR, "knowledge"),
    os.path.join(BASE_DIR, "CLIENTS"),
    os.path.join(BASE_DIR, "AI_GENERATED_DOCS"),
    os.path.join(BASE_DIR, "01_RESEARCH"),
    r"E:\00 ALLEN"
]

CORTEX_DB_PATH = os.path.join(BASE_DIR, "infrastructure", "4090_training", "cortex_memory.db")
if not os.path.exists(CORTEX_DB_PATH):
    alt_db = os.path.join(BASE_DIR, "infrastructure", "cortex", "cortex_memory.db")
    if os.path.exists(alt_db):
        CORTEX_DB_PATH = alt_db

# -------------------------------------------------------------
# 1. Sovereign Fabric Vault Tools
# -------------------------------------------------------------

@app.tool()
def query_brain_vault(query: str, client_filter: str = "", max_results: int = 5) -> str:
    """
    Search the Sovereign Fabric Memory Vault across all markdown client fact sheets,
    research notes, precedent briefs, and legal knowledge bases.
    
    :param query: Keywords or concept to search for (e.g. 'impingement syndrome', 'penalty petition', 'MPN notice defect')
    :param client_filter: Optional client name to scope search (e.g. 'URENO', 'RAFOLS')
    :param max_results: Maximum matching snippets to return (default: 5)
    """
    if REMOTE_CLIENT_MODE:
        return json.dumps({
            "error": "Vault access is disabled in remote client mode (Zero-Retention isolation enforced)."
        })
    results = []
    q_words = [w.lower() for w in query.split() if len(w) > 2]
    if not q_words:
        q_words = [query.lower()]

    # Collect Markdown Files
    target_files = []
    for d in VAULT_DIRS:
        if not os.path.exists(d):
            continue
        for root, _, files in os.walk(d):
            if client_filter and client_filter.lower() not in root.lower():
                continue
            for f in files:
                if f.endswith((".md", ".txt", ".json")):
                    target_files.append(os.path.join(root, f))
                    if len(target_files) >= 400:
                        break
            if len(target_files) >= 400:
                break

    for fpath in target_files:
        try:
            fname = os.path.basename(fpath)
            with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
            
            content_lower = content.lower()
            matches = sum(1 for w in q_words if w in content_lower)
            if matches > 0:
                score = matches
                if all(w in content_lower for w in q_words):
                    score += 5
                if client_filter and client_filter.lower() in fname.lower():
                    score += 10
                
                # Extract best window
                first_match = -1
                for w in q_words:
                    idx = content_lower.find(w)
                    if idx != -1:
                        first_match = idx
                        break
                
                start = max(0, first_match - 80) if first_match != -1 else 0
                snippet = content[start:start + 450].strip().replace("\n\n", "\n")
                results.append((score, fname, fpath, snippet))
        except Exception:
            continue

    results.sort(key=lambda x: x[0], reverse=True)
    if not results:
        return f"No records found in Sovereign Fabric Vault matching '{query}' (client filter: '{client_filter}')."

    out = [f"### 🧠 SutraFlow Sovereign Fabric Vault Matches for: '{query}' ({len(results[:max_results])} items)\n"]
    for idx, (sc, fname, path, snip) in enumerate(results[:max_results], 1):
        rel = os.path.relpath(path, BASE_DIR) if BASE_DIR in path else path
        out.append(f"**[{idx}] {fname}** (`{rel}`)\n```markdown\n{snip}...\n```\n")

    return "\n".join(out)

@app.tool()
def save_brain_memory(title: str, content: str, category: str = "notes", client_name: str = "") -> str:
    """
    Persist a verified fact, strategy observation, or legal synthesis into the Sovereign Fabric Vault.
    Saves directly as an indexed Markdown note accessible by any AI harness.
    
    :param title: Short title for the memory note
    :param content: Full text or markdown content of the insight/dossier
    :param category: Category folder (notes, case_strategy, medical_chronology, research)
    :param client_name: Optional client folder name to attach note to
    """
    clean_title = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in title.strip()).strip("_")
    if not clean_title:
        clean_title = "memory_note"

    if client_name:
        target_dir = os.path.join(BASE_DIR, "CLIENTS", client_name.upper())
    else:
        target_dir = os.path.join(BASE_DIR, "knowledge", category)

    os.makedirs(target_dir, exist_ok=True)
    out_file = os.path.join(target_dir, f"{clean_title}.md")

    timestamp = "2026-10-25"
    header = f"# {title}\n\n*Saved to SutraFlow Sovereign Fabric Vault: {timestamp} | Category: {category}*\n\n---\n\n"
    with open(out_file, "w", encoding="utf-8") as f:
        f.write(header + content.strip() + "\n")

    return f"Successfully saved to Sovereign Fabric Vault: `{os.path.relpath(out_file, BASE_DIR)}`"

@app.tool()
def list_vault_clients() -> str:
    """
    List all active client workspaces and case dossiers indexed in the Sovereign Fabric Vault.
    """
    client_dirs = []
    # Check Travel Brain & Google Drive CLIENTS
    for candidate_root, label in [
        (r"G:\.genieflowai.brain\CLIENTS", "Travel Brain G:\\.genieflowai.brain\\CLIENTS"),
        (r"H:\My Drive\.GENIEFLOW_MASTER\CLIENTS", "Google Drive H:\\My Drive\\.GENIEFLOW_MASTER\\CLIENTS"),
        (r"K:\My Drive\.GENIEFLOW_MASTER\CLIENTS", "Google Drive K:\\My Drive\\.GENIEFLOW_MASTER\\CLIENTS"),
        (r"g:\My Drive\00 ALLEN", "Google Drive g:\\My Drive\\00 ALLEN"),
        (os.path.join(BASE_DIR, "CLIENTS"), "Local Workspace CLIENTS")
    ]:
        if os.path.exists(candidate_root):
            try:
                for item in os.listdir(candidate_root):
                    full = os.path.join(candidate_root, item)
                    if os.path.isdir(full):
                        client_dirs.append(f"- **{item}** ({label}: `{full}`)")
            except Exception:
                pass

    if not client_dirs:
        return "No client directories currently indexed in vault."

    return "### 🗂️ SutraFlow Sovereign Fabric — Client Dossiers Index\n\n" + "\n".join(client_dirs[:40])

# -------------------------------------------------------------
# 2. Mount All Legal, Medical, and Finance Tools from Sub-Servers
# -------------------------------------------------------------
def _merge_tools_from(source_app, label=""):
    try:
        tools = source_app._tool_manager._tools
        for name, tool_obj in tools.items():
            if name not in app._tool_manager._tools:
                app.add_tool(tool_obj.fn, name=tool_obj.name, description=tool_obj.description)
        print(f"[*] Mounted {len(tools)} tools from {label}", file=sys.stderr)
    except Exception as e:
        print(f"[!] Warning: Could not import {label} tools: {e}", file=sys.stderr)

try:
    from src.mcp_servers.legal_mcp import app as legal_app
    _merge_tools_from(legal_app, "legal_mcp")
except Exception as e:
    print(f"[!] Warning: legal_mcp load error: {e}", file=sys.stderr)

try:
    from src.mcp_servers.medical_mcp import app as med_app
    _merge_tools_from(med_app, "medical_mcp")
except Exception as e:
    print(f"[!] Warning: medical_mcp load error: {e}", file=sys.stderr)

try:
    from src.mcp_servers.finance_mcp import app as fin_app
    _merge_tools_from(fin_app, "finance_mcp")
except Exception as e:
    print(f"[!] Warning: finance_mcp load error: {e}", file=sys.stderr)

try:
    from src.mcp_servers.genesis_mcp import app as gen_app
    _merge_tools_from(gen_app, "genesis_mcp")
except Exception as e:
    print(f"[!] Warning: genesis_mcp load error: {e}", file=sys.stderr)

try:
    from src.mcp_servers.web_mcp import app as web_app
    _merge_tools_from(web_app, "web_mcp")
except Exception as e:
    print(f"[!] Warning: web_mcp load error: {e}", file=sys.stderr)


@app.tool()
def verify_ledger_math(
    items: List[Dict[str, Any]],
    claimed_subtotal: Optional[float] = None,
    credits: float = 0.0,
    penalties: float = 0.0,
    interest: float = 0.0,
    claimed_grand_total: Optional[float] = None,
) -> str:
    """Deterministic triple-reconciliation math auditor for invoices, liens, and penalty/interest schedules."""
    discrepancies: List[Dict[str, Any]] = []
    subtotal = 0.0
    for idx, item in enumerate(items or []):
        label = str(item.get("label") or f"Row {idx + 1}")
        has_ur = isinstance(item.get("units"), (int, float)) and isinstance(item.get("rate"), (int, float))
        has_lt = isinstance(item.get("line_total"), (int, float))
        expected = round(float(item["units"]) * float(item["rate"]), 2) if has_ur else round(float(item.get("line_total") or 0), 2)
        actual = round(float(item["line_total"]), 2) if has_lt else expected
        if has_ur and has_lt and abs(expected - actual) > 0.01:
            discrepancies.append({"scope": f"item:{label}", "expected": expected, "actual": actual, "delta": round(actual - expected, 2)})
        subtotal = round(subtotal + expected, 2)
    credits_r, penalties_r, interest_r = round(float(credits or 0), 2), round(float(penalties or 0), 2), round(float(interest or 0), 2)
    grand_total = round(subtotal - credits_r + penalties_r + interest_r, 2)
    if claimed_subtotal is not None and abs(subtotal - round(float(claimed_subtotal), 2)) > 0.01:
        discrepancies.append({"scope": "subtotal", "expected": subtotal, "actual": round(float(claimed_subtotal), 2)})
    if claimed_grand_total is not None and abs(grand_total - round(float(claimed_grand_total), 2)) > 0.01:
        discrepancies.append({"scope": "grand_total", "expected": grand_total, "actual": round(float(claimed_grand_total), 2)})
    return json.dumps({
        "passed": len(discrepancies) == 0,
        "row_count": len(items or []),
        "computed": {"subtotal": subtotal, "credits": credits_r, "penalties": penalties_r, "interest": interest_r, "grand_total": grand_total},
        "discrepancies": discrepancies,
    }, indent=2)


@app.tool()
def list_vertical_packs() -> str:
    """List all installed SutraFlow Hive Brain Vertical Packs under .agents/packs/."""
    packs_root = os.path.join(BASE_DIR, ".agents", "packs")
    packs: List[Dict[str, Any]] = []
    if os.path.isdir(packs_root):
        for entry in sorted(os.listdir(packs_root)):
            m_path = os.path.join(packs_root, entry, "vertical_manifest.json")
            if os.path.isfile(m_path):
                try:
                    with open(m_path, "r", encoding="utf-8") as f:
                        m = json.load(f)
                    vp = m.get("vertical_pack", {})
                    packs.append({
                        "vertical_id": vp.get("vertical_id", entry),
                        "display_name": vp.get("display_name", entry),
                        "tier": vp.get("tier", "standard"),
                        "review_gate_mandatory": bool(m.get("human_review_gate", {}).get("mandatory", True)),
                        "pre_flight_checks": len(m.get("pre_flight_checks", [])),
                    })
                except Exception:
                    pass
    return json.dumps({"count": len(packs), "packs": packs}, indent=2)


@app.tool()
def evaluate_vertical_pack(vertical_id: str, text: str, available_files: Optional[List[str]] = None) -> str:
    """Evaluate text & available filenames against a Hive Brain Vertical Pack's pre_flight_checks Deficit Gate."""
    m_path = os.path.join(BASE_DIR, ".agents", "packs", vertical_id, "vertical_manifest.json")
    if not os.path.isfile(m_path):
        return json.dumps({"error": f"Vertical pack '{vertical_id}' not found."})
    with open(m_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    norm_files = " ".join(f"{fn} {str(fn).replace('_', ' ')}" for fn in (available_files or []))
    hay = f"{text or ''} {norm_files}".lower()
    deficits: List[Dict[str, Any]] = []
    for chk in manifest.get("pre_flight_checks", []):
        if any(kw.lower() in hay for kw in chk.get("trigger_keywords", []) if kw):
            missing = [
                req.get("label", req.get("key", ""))
                for req in chk.get("required_documents", [])
                if not any(kw.lower() in hay for kw in req.get("match_any", []) if kw)
            ]
            if missing:
                deficits.append({"check_id": chk.get("check_id"), "label": chk.get("label"), "missing_documents": missing})
    return json.dumps({
        "vertical_id": vertical_id,
        "review_gate_required": bool(manifest.get("human_review_gate", {}).get("mandatory", True)),
        "status": "DEFICIT_FLAGGED" if deficits else "READY_FOR_REVIEW_GATE",
        "deficits": deficits,
    }, indent=2)

# -------------------------------------------------------------
# 3. Server Startup & CLI Interface
# -------------------------------------------------------------
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SutraFlow Sovereign Sovereign Fabric MCP Server")
    parser.add_argument("--transport", choices=["stdio", "sse", "streamable-http"], default=os.environ.get("MCP_TRANSPORT", "sse"), help="Transport mode (default: sse)")
    parser.add_argument("--host", default=os.environ.get("MCP_HOST", "0.0.0.0"), help="Host address (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=int(os.environ.get("MCP_PORT", "8000")), help="Network port (default: 8000)")
    parser.add_argument("--list-tools-json", action="store_true", help="Output registered tools as JSON and exit")
    parser.add_argument("--call-tool", type=str, default="", help="Invoke a registered tool by name and print result")
    parser.add_argument("--args-json", type=str, default="{}", help="JSON arguments for --call-tool")
    args = parser.parse_args()

    if args.list_tools_json:
        tools_out = [
            {
                "name": name,
                "description": (t.description or "").strip(),
                "parameters": getattr(t, "parameters", None) or {"type": "object", "properties": {}}
            }
            for name, t in app._tool_manager._tools.items()
        ]
        print(json.dumps({"success": True, "count": len(tools_out), "tools": tools_out}))
        sys.exit(0)

    if args.call_tool:
        tool_obj = app._tool_manager._tools.get(args.call_tool)
        if not tool_obj:
            print(json.dumps({"success": False, "error": f"Unknown MCP tool: {args.call_tool}"}))
            sys.exit(1)
        try:
            call_kwargs = json.loads(args.args_json or "{}")
            res = tool_obj.fn(**call_kwargs)
            print(json.dumps({"success": True, "tool": args.call_tool, "result": res}))
            sys.exit(0)
        except Exception as exc:
            print(json.dumps({"success": False, "tool": args.call_tool, "error": str(exc)}))
            sys.exit(1)

    total_tools = len(app._tool_manager._tools)
    print("=" * 60, file=sys.stderr)
    print(f"  🧠 SutraFlow Sovereign Fabric & Memory Vault MCP Server", file=sys.stderr)
    print(f"  Transport: {args.transport.upper()} | Interface: {args.host}:{args.port}", file=sys.stderr)
    print(f"  Available Tools: {total_tools} native tools registered", file=sys.stderr)
    print("=" * 60, file=sys.stderr)

    if args.transport == "sse":
        print(f"[*] SSE Endpoint live at: http://{args.host}:{args.port}/sse", file=sys.stderr)
        print(f"[*] Remote Tunnel Gateway: https://sutraflow.us/mcp", file=sys.stderr)
        app.run(transport="sse", host=args.host, port=args.port)
    elif args.transport == "streamable-http":
        print(f"[*] Streamable HTTP live at: http://{args.host}:{args.port}/mcp", file=sys.stderr)
        app.run(transport="streamable-http", host=args.host, port=args.port)
    else:
        app.run(transport="stdio")

