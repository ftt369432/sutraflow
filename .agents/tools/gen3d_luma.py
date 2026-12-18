import json, sys, os, requests, time

args = json.loads(sys.stdin.read() or os.getenv("SUTRA_TOOL_ARGS", "{}"))
prompt = args.get("prompt", "")
style = args.get("style", "realistic")

api_key = os.getenv("LUMA_API_KEY")
if not api_key:
    print(json.dumps({"error": "LUMA_API_KEY not set. Get key at https://lumalabs.ai/genie"}))
    sys.exit(1)

headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

# Luma Genie API
full_prompt = f"{prompt}, {style} style" if style != "realistic" else prompt
payload = {"prompt": full_prompt}

r = requests.post("https://api.lumalabs.ai/v1/genie/generate", headers=headers, json=payload)
if r.status_code != 200:
    print(json.dumps({"error": f"Generation request failed: {r.status_code} {r.text}"}))
    sys.exit(1)

task_data = r.json()
task_id = task_data.get("id") or task_data.get("task_id")
if not task_id:
    print(json.dumps({"error": f"No task_id returned: {task_data}"}))
    sys.exit(1)

# Poll for completion
max_wait = 300
start = time.time()
while time.time() - start < max_wait:
    r = requests.get(f"https://api.lumalabs.ai/v1/genie/task/{task_id}", headers=headers)
    if r.status_code != 200:
        time.sleep(5)
        continue
    data = r.json()
    status = data.get("status")
    if status == "completed":
        assets = data.get("assets", [])
        glb_url = None
        for asset in assets:
            if asset.get("format") == "glb":
                glb_url = asset.get("url")
                break
        print(json.dumps({
            "task_id": task_id,
            "prompt": prompt,
            "model_urls": {"glb": glb_url} if glb_url else {}
        }))
        sys.exit(0)
    elif status == "failed":
        print(json.dumps({"error": f"Generation failed: {data}"}))
        sys.exit(1)
    time.sleep(5)

print(json.dumps({"error": "Timeout waiting for Luma Genie generation"}))
sys.exit(1)