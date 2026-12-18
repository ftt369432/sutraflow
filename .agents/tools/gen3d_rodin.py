import json, sys, os, requests, time

args = json.loads(sys.stdin.read() or os.getenv("SUTRA_TOOL_ARGS", "{}"))
prompt = args.get("prompt", "")
image_url = args.get("image_url", "")
quality = args.get("quality", "high")
fmt = args.get("format", "glb")

api_key = os.getenv("RODIN_API_KEY")
if not api_key:
    print(json.dumps({"error": "RODIN_API_KEY not set. Get key at https://www.deemos.com/rodin"}))
    sys.exit(1)

if not prompt and not image_url:
    print(json.dumps({"error": "Either 'prompt' (text-to-3D) or 'image_url' (image-to-3D) required"}))
    sys.exit(1)

headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}

# Rodin API
payload = {"quality": quality, "format": fmt}
if prompt:
    payload["prompt"] = prompt
if image_url:
    payload["image_url"] = image_url

r = requests.post("https://api.deemos.com/v1/rodin/generate", headers=headers, json=payload)
if r.status_code != 200:
    print(json.dumps({"error": f"Generation request failed: {r.status_code} {r.text}"}))
    sys.exit(1)

task_data = r.json()
task_id = task_data.get("task_id") or task_data.get("id")
if not task_id:
    print(json.dumps({"error": f"No task_id returned: {task_data}"}))
    sys.exit(1)

# Poll for completion
max_wait = 600  # Rodin can take longer for ultra quality
start = time.time()
while time.time() - start < max_wait:
    r = requests.get(f"https://api.deemos.com/v1/rodin/task/{task_id}", headers=headers)
    if r.status_code != 200:
        time.sleep(10)
        continue
    data = r.json()
    status = data.get("status")
    if status == "completed":
        result = data.get("result", {})
        model_urls = result.get("model_urls", {})
        pbr_maps = result.get("pbr_maps", {})
        print(json.dumps({
            "task_id": task_id,
            "prompt": prompt,
            "image_url": image_url,
            "model_urls": model_urls,
            "pbr_maps": pbr_maps
        }))
        sys.exit(0)
    elif status == "failed":
        print(json.dumps({"error": f"Generation failed: {data}"}))
        sys.exit(1)
    time.sleep(10)

print(json.dumps({"error": "Timeout waiting for Rodin generation"}))
sys.exit(1)