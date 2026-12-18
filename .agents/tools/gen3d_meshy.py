#!/usr/bin/env python3
"""
Custom tool: gen3d_meshy
Generate 3D models (GLB/OBJ/USDZ) via Meshy.ai API.
Reads JSON args from stdin or SUTRA_TOOL_ARGS env var.
Outputs JSON with model_url, thumbnail_url, task_id.
"""
import json
import sys
import os
import time
import requests

def main():
    # Read arguments
    raw = sys.stdin.read() or os.getenv("SUTRA_TOOL_ARGS", "{}")
    try:
        args = json.loads(raw)
    except json.JSONDecodeError:
        args = {}

    prompt = args.get("prompt", "")
    style = args.get("style", "realistic")
    resolution = args.get("resolution", 512)
    enable_pbr = args.get("enable_pbr", True)
    wait_timeout = args.get("wait_timeout", 300)

    if not prompt:
        print(json.dumps({"error": "prompt is required"}))
        return

    api_key = os.getenv("MESHY_API_KEY")
    if not api_key:
        print(json.dumps({"error": "MESHY_API_KEY environment variable not set"}))
        return

    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

    # 1. Create generation task
    create_resp = requests.post(
        "https://api.meshy.ai/v2/text-to-3d",
        headers=headers,
        json={"prompt": prompt, "style": style, "resolution": resolution, "enable_pbr": enable_pbr},
        timeout=30
    )
    if create_resp.status_code != 200:
        print(json.dumps({"error": f"Create failed: {create_resp.status_code} {create_resp.text}"}))
        return

    task_id = create_resp.json().get("result")
    if not task_id:
        print(json.dumps({"error": f"No task_id in response: {create_resp.text}"}))
        return

    # 2. Poll for completion
    start = time.time()
    while time.time() - start < wait_timeout:
        poll_resp = requests.get(f"https://api.meshy.ai/v2/text-to-3d/{task_id}", headers=headers, timeout=15)
        if poll_resp.status_code != 200:
            time.sleep(3)
            continue

        data = poll_resp.json()
        status = data.get("status")

        if status == "SUCCEEDED":
            model_urls = data.get("model_urls", {})
            result = {
                "task_id": task_id,
                "status": "SUCCEEDED",
                "model_url": model_urls.get("glb") or model_urls.get("obj") or model_urls.get("usdz"),
                "glb_url": model_urls.get("glb"),
                "obj_url": model_urls.get("obj"),
                "usdz_url": model_urls.get("usdz"),
                "thumbnail_url": data.get("thumbnail_url"),
                "prompt": prompt,
                "style": style,
                "resolution": resolution
            }
            print(json.dumps(result))
            return

        elif status == "FAILED":
            print(json.dumps({"error": f"Generation failed: {data.get('error', 'Unknown error')}", "task_id": task_id}))
            return

        progress = data.get("progress", 0)
        print(json.dumps({"task_id": task_id, "status": status, "progress": progress}), file=sys.stderr)
        time.sleep(3)

    print(json.dumps({"error": "Timeout waiting for generation", "task_id": task_id}))

if __name__ == "__main__":
    main()