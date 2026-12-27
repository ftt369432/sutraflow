---
name: sovereign-4090-gtm-pipeline
description: Use when turning raw screen recordings or app demos into vertical TikTok, Instagram Reels, or YouTube Shorts, offloading video or social tasks to a VA/editor, training a local GPU/Ollama/QLoRA model on SutraFlow protocols, or scheduling automated multi-platform social posts.
---

# Sovereign Local GPU GTM & Video-to-Social Pipeline

## Overview

Turn raw screen recordings across multiple apps into sanitized vertical shorts, VA offload packets, local GPU protocol models, and scheduled omnichannel posts without leaking PII, internal stack plumbing, or unapproved posts.

**Core principle:** **NEVER upload raw recordings to a VA or auto-publish to social platforms before passing the P0 Privacy & Compliance Quarantine Gate and a `SEEK_APPROVAL` human sign-off.**

## Required 5-Stage Pipeline Contract

Execute and output these **5 stages in order**:

### Stage 1 — P0 Privacy, Stack & Vertical Compliance Gate (`privacy_gate.py`)
Before rendering, uploading to Google Drive/Frame.io, or sending to any external editor/VA, scan every clip, transcript, caption, and overlay:
- **Hard Quarantine (`QUARANTINED_PII_DO_NOT_RENDER`):** Block any file showing real client/party names, case IDs (`ADJ\d+`), medical PHI, personal biometric IDs, `.env` keys (`AIza`, `sk_live_`, `apify_api_`, `sbp_`), or logged-in inbox tabs. Replace with a 30-second synthetic `John Doe Demo Case` capture.
- **Top-Bar Strip (`crop_top_px: 88`):** Always crop browser URL/tab bars (`localhost:*`, bookmarks, internal tabs) locally BEFORE a VA ever receives footage.
- **No-Secret-Sauce Copy Filter:** Strip internal vendor/plumbing names (`Apify`, `Supabase`, `clockworks~tiktok`, raw model IDs) from public hooks, captions, and overlays. Sell outcomes, never plumbing.
- **Mandatory Vertical Disclaimers:**
  - **Trading / Finance:** Burn on-screen footer `"Simulated / Paper-Trading Workstation Demo — Non-RIA · Not Financial Advice"`.
  - **Legal / Med-Legal:** Burn on-screen footer `"Synthetic Demo Case · Attorney-in-the-Loop Drafting Aid · Not Legal Advice"`.

### Stage 2 — Universal Local GPU Render (NVIDIA / AMD / Intel / Apple) & Whisper Captions (`render_vertical_shorts_4090.py`)
Render rough cuts locally on the user's own GPU ($0 cloud credits) before any external handoff:
- **Universal FFmpeg Hardware Auto-Detect (Master Build Protocol Rule #12):** Auto-detects **NVIDIA (`h264_nvenc -preset p6 -cq 19`)** -> **AMD Radeon/Ryzen (`h264_amf` / `h264_vaapi`)** -> **Intel Arc/QuickSync (`h264_qsv`)** -> **Apple Silicon (`h264_videotoolbox`)** -> **Universal CPU fallback (`libx264`)**. Never hard-lock to NVIDIA-only. If `ffmpeg` is missing on Windows, install via `winget install --id Gyan.FFmpeg --source winget`.
- **9:16 Safe-Zone Composition (`1080x1920`):** Dark blurred canvas + sharp centered cropped viewport + bold `0–3s` hook in the **center 60%** safe zone + timed 2-line on-screen caption cards (`render_ready_to_post_4090.py`) + speed-ramp over loading spinners + trim screen-recorder start/stop popups.
- **Word-Level Captions:** `faster-whisper` (`large-v3`, `device="cuda"` on NVIDIA or `int8` CPU fallback on AMD/Intel/Apple).

### Stage 3 — Local GPU Protocol Training (`export_4090_protocol_dataset.py`)
Train the local GPU (NVIDIA CUDA or AMD ROCm) in two layers:
1. **Immediate Local Agent (`Ollama`):** Compile `Modelfile.sutraflow-4090` embedding Universal Deck Protocol `v1.2`, Thin-Client / Fat-MCP boundaries, keyword CTA routing (`DECK`, `SAVOR`, `VAULT`, `BRAIN`, `MCP`, `SETUP`, `LEGAL`, `TRADE`), and No-Secret-Sauce rules (`ollama create sutraflow-director:4090 -f Modelfile.sutraflow-4090`). Works on NVIDIA CUDA, AMD ROCm, and Apple Metal out of the box.
2. **4-Bit QLoRA Fine-Tune (`Unsloth` / ROCm):** Export verified playbooks, architecture splits, and high-retention scripts into ChatML JSONL (`sutraflow_protocols_sft.jsonl`) for periodic local QLoRA fine-tuning — zero cloud training cost.

### Stage 4 — Sanitized VA / Editor Offload Packet
Send VAs and editors **only pre-cropped, `privacy_gate`-approved outputs** (`output/renders/`), never the raw `Videos\RecForth` folder:
- Include exact timestamp cut-sheet, center-60% hook text, keyword CTA, ManyChat DM reply map, and 24–48h binary acceptance checklist.

### Stage 5 — `SEEK_APPROVAL` Omnichannel Queue (`post_queue_dispatcher.py`)
- Default every scheduled post across TikTok Content Posting API, IG Graph API, YouTube Shorts, and Make/n8n/Postiz webhooks to **`status: "SEEK_APPROVAL"`** (or TikTok Inbox Draft mode).
- Rotate multi-app posts (`ActionDeck` -> `SavorDeck` -> `FormVault` -> `SutraFlow MCP / Legal / Trading`) so every front-door app feeds recurring SutraFlow MCP Cloud subscriptions.

## Red Flags — Stop Immediately If You See These

| Red Flag | Mandatory Correction |
|----------|----------------------|
| "Auto-upload raw recordings folder to Drive/Frame.io for the VA" | STOP. Run `privacy_gate.py` + local top-bar crop FIRST; never expose raw screen captures |
| Auto-publishing directly from folder-watcher without human gate | Set queue state to `SEEK_APPROVAL` (or platform Draft Inbox) before live blast |
| Trading PnL or Legal Case demo queued without compliance banner | Attach mandatory Non-RIA / Synthetic Attorney-in-the-Loop overlay |
| Public script mentions `Apify`, `Supabase`, or `localhost` | Rewrite to outcome language and crop top 88px browser chrome |
| Local GPU engine hardcoded to NVIDIA-only (`h264_nvenc` / CUDA) | Use Universal GPU Auto-Detector: NVIDIA -> AMD (`h264_amf`/ROCm) -> Intel (`h264_qsv`) -> Apple (`h264_videotoolbox`) -> CPU |
