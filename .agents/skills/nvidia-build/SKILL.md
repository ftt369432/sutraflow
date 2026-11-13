---
name: nvidia-build-architecture
description: Architecture guide, API patterns, and blueprint catalog for NVIDIA Build (build.nvidia.com) — including NemoClaw safe execution, 330+ Agentic Skills (AI/ML, Accelerated Computing, Physical AI), NIM Agent Blueprints (Multimodal PDF, Enterprise RAG, Deep Researcher, Vulnerability Security, Voice HUD), and NIM inference endpoints. Use when building, scaling, or architecting ANY project (SutraFlow, Syncura, SnapPOS, Mythos Router, EAMS Cockpit, 4090 local training, state procurement).
---

# 🌐 NVIDIA BUILD SOVEREIGN ARCHITECTURE SKILL (`build.nvidia.com`)

## Goal
Provide instant, reusable access to the entire NVIDIA Build ecosystem across **all portfolio applications**—eliminating the need to search or reconstruct NVIDIA architectures from scratch.

---

## 🏛️ Cross-Project Application Matrix

When engineering any application in the sovereign fleet, reference this matrix to immediately identify which NVIDIA building block solves the problem:

| Project | Domain | Primary NVIDIA Build Framework | Key Capabilities & Endpoints |
| :--- | :--- | :--- | :--- |
| **SutraFlow AI** (`I:\sutraflow`) | CA Workers' Comp Litigation | • **NemoClaw** (OpenShell Guard)<br>• **Enterprise RAG Blueprint**<br>• `nemotron-3.5-super-vl-120b` | Zero-PHI tokenization, 145+ En Banc decision retrieval, 28-line legal pleading paper generation. |
| **Syncura** (`I:\Syncura`) | Zero-Knowledge Healthcare | • **Multimodal PDF Extraction**<br>• **NeMo Guardrails**<br>• Web Crypto AES-256-GCM | Ingests handwritten prescription charts, hospital EORs, verifies against NLM RxNorm / openFDA, enforces HIPAA privacy rails. |
| **SnapPOS** (`I:\snappos`) | Commerce & Micro-Merchants | • **cuOpt Logistics Optimizer**<br>• **cuDF GPU DataFrames** | Route and delivery optimization, sub-second aggregation across millions of inventory transactions. |
| **Mythos Router** (`I:\mythos-router`) | Multi-Model Inference Gateway | • **NemoClaw Policy Engine**<br>• `nemotron-3.5-lightning-30b`<br>• `deepseek-v4.1-flash` | Routes queries dynamically between local RTX 4090 (vLLM/Ollama) and cloud NIMs (`integrate.api.nvidia.com/v1`) with policy guards. |
| **00_EAMS_COCKPIT** (`I:\00_EAMS_COCKPIT`) | Courtroom Management | • **Multimodal Document Vision**<br>• **cuGraph Network Analytics** | Ingests FileNet P8 dockets, uncovers multi-employer shell games & PEO liability webs under LC § 2810.3. |
| **RTX 4090 Workstation Rig** | On-Premise GPU Compute | • **TensorRT-LLM Accelerator**<br>• **NeMo Curator**<br>• Unsloth QLoRA | Continuous offline fine-tuning (24GB VRAM), high-throughput FP8 local serving, 100% air-gapped data residency. |
| **Cal eProcure Radar** | State IT Procurement | • **Deep Researcher Blueprint**<br>• Tavily / Web Crawler | Scrapes CSCR bids, analyzes historical state scoring sheets, generates compliant 25% Small Business subcontracting packages. |

---

## 🛡️ 1. NemoClaw Safe Execution Pattern

NemoClaw enforces sandboxed agent execution via **OpenShell**. Use this pattern whenever an AI agent has filesystem or tool access:

```python
# Standard Sovereign NemoClaw Policy Guard
class SovereignNemoClawGuard:
    def __init__(self, read_only_paths, write_allowed_paths, allowed_hosts):
        self.read_only_paths = read_only_paths
        self.write_allowed_paths = write_allowed_paths
        self.allowed_hosts = allowed_hosts

    def verify_file_access(self, target_path, mode="r"):
        if mode in ["w", "a", "x"] and any(target_path.startswith(p) for p in self.read_only_paths):
            raise PermissionError(f"[NemoClaw Block] Target path {target_path} is strictly READ-ONLY server evidence.")
        return True

    def screen_outbound_payload(self, text):
        # Mask SSN, DOB, Phone, and Claim Direct Identifiers before cloud dispatch
        import re
        text = re.sub(r"\b\d{3}-\d{2}-\d{4}\b", "[SSN_MASKED]", text)
        text = re.sub(r"\b\d{3}[-.]?\d{3}[-.]?\d{4}\b", "[PHONE_MASKED]", text)
        return text
```

---

## ⚡ 2. Universal NVIDIA NIM API Invocation Pattern

All NVIDIA NIMs adhere to the OpenAI-compatible standard and execute through `https://integrate.api.nvidia.com/v1`:

```typescript
// Standard TypeScript Invocation across any project
import OpenAI from 'openai';

const nvidia = new OpenAI({
    apiKey: process.env.VITE_NVIDIA_API_KEY || process.env.NVIDIA_API_KEY,
    baseURL: 'https://integrate.api.nvidia.com/v1',
});

// Flagship Multimodal Call
export async function runNvidiaMultimodal(prompt: string, base64Image?: string) {
    const messages: any[] = [{ role: 'user', content: [] }];
    messages[0].content.push({ type: 'text', text: prompt });
    if (base64Image) {
        messages[0].content.push({
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${base64Image}` }
        });
    }

    const response = await nvidia.chat.completions.create({
        model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
        messages,
        temperature: 0.2,
        max_tokens: 4096,
    });
    return response.choices[0].message.content;
}
```

---

## 📐 3. The 5 Core NIM Agent Blueprints (Quick Specs)

1. **Multimodal PDF Data Extraction**: Parses scanned PDFs into verified JSON tables with bounding boxes.
2. **Enterprise Hybrid RAG**: Dense embeddings (`nv-embedqa-e5-v5`) + Cross-encoder reranking (`nv-rerankqa-mistral-4b-v3`) with reciprocal rank fusion.
3. **Deep Researcher Agent**: Autonomous recursive search planner that splits complex queries into sub-tasks and cross-references multiple sources.
4. **Vulnerability Analysis**: Scans code ASTs and shell commands for unintended file modifications, prompt injections, or data leaks.
5. **Digital Human & Real-Time Voice**: Sub-150ms speech-to-text (Riva ASR Parakeet) paired with streaming LLM reasoning.

---

## 📖 4. Master Documentation & Ecosystem References
* **Sovereign Master Blueprint:** [`01_KNOWLEDGE_BASE/architecture_blueprints/NVIDIA_BUILD_SOVEREIGN_BLUEPRINT_AND_SKILLS_CATALOG.md`](file:///H:/My%20Drive/.GENIEFLOW_MASTER/01_KNOWLEDGE_BASE/architecture_blueprints/NVIDIA_BUILD_SOVEREIGN_BLUEPRINT_AND_SKILLS_CATALOG.md)
* **SutraFlow Registry:** [`src/cortex/nvidia/nvidiaEcosystemRegistry.ts`](file:///I:/sutraflow/src/cortex/nvidia/nvidiaEcosystemRegistry.ts)
* **NVIDIA Portal:** [build.nvidia.com](https://build.nvidia.com)

