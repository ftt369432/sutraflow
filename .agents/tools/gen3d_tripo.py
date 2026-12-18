import json, sys, os, requests, time

args = json.loads(sys.stdin.read() or os.getenv("SUTRA_TOOL_ARGS", "{}"))
prompt = args.get("prompt", "")
style = args.get("style", "realistic")
resolution = args.get("resolution", 1024)
fmt = args.get("format", "glb")

api_key = os.getenv("TRIPO_API_KEY")
if not api_key:
    print(json.dumps({"error": "TRIPO_API_KEY not set. Get key at https://www.tripo3d.ai/"}))
    sys.exit(1)

# Tripo AI API v2
headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

# 1. Create generation task
payload = {
    "prompt": prompt,
    "style": style,
    "texture_resolution": resolution,
    "model_format": fmt
}
r = requests.post("https://api.tripo3d.ai/v2/openapi/task", headers=headers, json=payload)
if r.status_code != 200:
    print(json.dumps({"error": f"Task creation failed: {r.status_code} {r.text}"}))
    sys.exit(1)

task_data = r.json()
task_id = task_data.get("data", {}).get("task_id")
if not task_id:
    print(json.dumps({"error": f"No task_id returned: {task_data}"}))
    sys.exit(1)

# 2. Poll for completion
max_wait = 300  # 5 minutes
start = time.time()
while time.time() - start < max_wait:
    r = requests.get(f"https://api.tripo3d.ai/v2/openapi/task/{task_id}", headers=headers)
    if r.status_code != 200:
        time.sleep(5)
        continue
    data = r.json()
    status = data.get("data", {}).get("status")
    if status == "success":
        model_urls = data.get("data", {}).get("result", {}).get("model_urls", {})
        print(json.dumps({
            "task_id": task_id,
            "prompt": prompt,
            "style": style,
            "model_urls": model_urls
        }))
        sys.exit(0)
    elif status == "failed":
        print(json.dumps({"error": f"Generation failed: {data}"}))
        sys.exit(1)
    time.sleep(5)

print(json.dumps({"error": "Timeout waiting for Tripo generation"}))
sys.exit(1)