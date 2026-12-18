import json, sys, os, requests, time

args = json.loads(sys.stdin.read() or os.getenv("SUTRA_TOOL_ARGS", "{}"))
prompt = args.get("prompt", "")
image_url = args.get("image_url", "")
style = args.get("style", "realistic")
resolution = args.get("resolution", 1024)

api_key = os.getenv("CSM_API_KEY")
if not api_key:
    print(json.dumps({"error": "CSM_API_KEY not set. Get key at https://www.csm.ai/cube"}))
    sys.exit(1)

if not prompt and not image_url:
    print(json.dumps({"error": "Either 'prompt' (text-to-3D) or 'image_url' (image-to-3D) required"}))
    sys.exit(1)

headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

# CSM Cube API
payload = {"style": style, "texture_resolution": resolution}
if prompt:
    payload["prompt"] = prompt
if image_url:
    payload["image_url"] = image_url

r = requests.post("https://api.csm.ai/v1/cube/generate", headers=headers, json=payload)
if r.status_code != 200:
    print(json.dumps({"error": f"Generation request failed: {r.status_code} {r.text}"}))
    sys.exit(1)

task_data = r.json()
task_id = task_data.get("task_id") or task_data.get("id")
if not task_id:
    print(json.dumps({"error": f"No task_id returned: {task_data}"}))
    sys.exit(1)

# Poll for completion
max_wait = 300
start = time.time()
while time.time() - start < max_wait:
    r = requests.get(f"https://api.csm.ai/v1/cube/task/{task_id}", headers=headers)
    if r.status_code != 200:
        time.sleep(5)
        continue
    data = r.json()
    status = data.get("status")
    if status == "completed":
        assets = data.get("assets", {})
        print(json.dumps({
            "task_id": task_id,
            "prompt": prompt,
            "image_url": image_url,
            "model_urls": {
                "glb": assets.get("glb_url"),
                "usdz": assets.get("usdz_url"),
                "thumbnail": assets.get("thumbnail_url")
            }
        }))
        sys.exit(0)
    elif status == "failed":
        print(json.dumps({"error": f"Generation failed: {data}"}))
        sys.exit(1)
    time.sleep(5)

print(json.dumps({"error": "Timeout waiting for CSM generation"}))
sys.exit(1)