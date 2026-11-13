#!/usr/bin/env python3
"""
SutraFlow Sovereign Desktop & Web App Server (Port 3001)
Serves the active SutraFlow React application with:
1. SPA routing fallback (/workbench, /hq, /dashboard, etc.)
2. File system bridge API (/api/fs/write, /api/fs/read, /api/fs/list, /api/fs/mkdir, /api/fs/find)
3. Direct NVIDIA Build API Proxy with server-side key injection & CORS bypass (/api/nvidia/*)
4. Local model / Ollama fallback (/api/ollama/*, /v1/*)
"""
import http.server
import socketserver
import os
import sys
import json
import re
import urllib.request
import urllib.parse
import urllib.error
import subprocess

PORT = 3001
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BUILD_DIR = os.path.join(BASE_DIR, 'build')
AI_DOCS_DIR = os.path.join(BASE_DIR, 'AI_GENERATED_DOCS')

os.makedirs(AI_DOCS_DIR, exist_ok=True)

# Load environment variables from .env
ENV_VARS = {}
env_path = os.path.join(BASE_DIR, '.env')
if os.path.exists(env_path):
    with open(env_path, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                ENV_VARS[k.strip()] = v.strip().strip('"').strip("'")

NVIDIA_API_KEY = ENV_VARS.get('VITE_NVIDIA_API_KEY') or ENV_VARS.get('NVIDIA_API_KEY') or os.environ.get('VITE_NVIDIA_API_KEY') or ''

def sanitize_path(raw_path):
    if not raw_path:
        return raw_path
    p = raw_path.strip()

    # 0. If path already exists directly on this system, return immediately
    if os.path.exists(p):
        return os.path.abspath(p)

    # 1. Master manifest direct intercept
    if 'master_manifest.md' in p.lower():
        candidates = [
            '/media/ftt369/Lexar/.genieflowai.brain/MASTER_MANIFEST.md',
            '/media/ftt369/Lexar/.GENIEFLOW_MASTER/MASTER_MANIFEST.md',
            '/media/ftt369/Lexar/.sutraflow/MASTER_MANIFEST.md',
            os.path.join(BASE_DIR, 'MASTER_MANIFEST.md')
        ]
        for c in candidates:
            if os.path.exists(c):
                return os.path.abspath(c)

    # 2. XPRIZE or workflows direct intercept
    if 'xprize' in p.lower() and 'architecture' in p.lower():
        candidates = [
            os.path.join(BASE_DIR, '.agents', 'workflows', 'XPRIZE Sovereign Autonomous System Architecture.md'),
            '/media/ftt369/Lexar/.genieflowai.brain/.agents/workflows/XPRIZE Sovereign Autonomous System Architecture.md',
            '/media/ftt369/Lexar/.GENIEFLOW_MASTER/.agents/workflows/XPRIZE Sovereign Autonomous System Architecture.md'
        ]
        for c in candidates:
            if os.path.exists(c):
                return os.path.abspath(c)

    # 3. Clean Windows user paths
    p = re.sub(r'^[A-Za-z]:[\\\/]Users[\\\/][^\\\/]+[\\\/]genieflowai', str(AI_DOCS_DIR), p, flags=re.I)
    p = re.sub(r'^[A-Za-z]:[\\\/]Users[\\\/][^\\\/]+', os.path.expanduser('~'), p, flags=re.I)

    # 4. Clean Windows drive prefixes (G:, E:, H:, I:, C:, etc.)
    travel_drive = '/media/ftt369/Lexar'
    drive_match = re.match(r'^([A-Za-z]):[\\\/](.*)', p)
    if drive_match:
        drive_letter, rest = drive_match.groups()
        # Strip "My Drive/" if present from Google Drive paths
        rest = re.sub(r'^(My Drive[\\\/])', '', rest, flags=re.I)
        
        norm_rest = rest.replace('\\', '/').lstrip('/')
        candidates = [
            os.path.join(travel_drive, norm_rest),
            os.path.join(travel_drive, '.genieflowai.brain', norm_rest),
            os.path.join(travel_drive, '.GENIEFLOW_MASTER', norm_rest),
            os.path.join(travel_drive, '.sutraflow', norm_rest),
            os.path.join(BASE_DIR, norm_rest)
        ]
        for c in candidates:
            if os.path.exists(c):
                return os.path.abspath(c)
        p = os.path.join(travel_drive, norm_rest)
    elif p.startswith('\\'):
        parts = [seg for seg in re.split(r'[\\\/]+', p) if seg]
        p = os.path.join(travel_drive, *parts)
    elif p.startswith('/'):
        if not os.path.exists(p):
            parts = [seg for seg in re.split(r'\/+', p) if seg]
            if len(parts) > 0 and parts[0] not in ['media', 'home', 'tmp', 'usr', 'var', 'opt', 'etc']:
                p = os.path.join(travel_drive, *parts)
    elif not os.path.isabs(p):
        norm = p.replace('\\', '/')
        candidates = [
            os.path.join(BASE_DIR, norm),
            os.path.join('/media/ftt369/Lexar/.genieflowai.brain', norm),
            os.path.join('/media/ftt369/Lexar/.GENIEFLOW_MASTER', norm),
            os.path.join('/media/ftt369/Lexar/.sutraflow', norm)
        ]
        for c in candidates:
            if os.path.exists(c):
                return os.path.abspath(c)
        p = os.path.join(BASE_DIR, norm)

    abs_p = os.path.abspath(p)
    if not os.path.exists(abs_p):
        base_name = os.path.basename(abs_p)
        wf_candidates = [
            os.path.join(BASE_DIR, '.agents', 'workflows', base_name),
            os.path.join('/media/ftt369/Lexar/.genieflowai.brain/.agents/workflows', base_name),
            os.path.join('/media/ftt369/Lexar/.GENIEFLOW_MASTER/.agents/workflows', base_name)
        ]
        for c in wf_candidates:
            if os.path.exists(c):
                return os.path.abspath(c)
    return abs_p

class SutraFlowSPAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BUILD_DIR, **kwargs)

    def send_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-API-Key, x-api-key, *')
        self.send_header('Access-Control-Max-Age', '86400')

    def send_json(self, data, status=200):
        body = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def do_HEAD(self):
        clean_path = self.path.split('?')[0].split('#')[0]
        full_disk_path = os.path.join(BUILD_DIR, clean_path.lstrip('/'))
        if not (os.path.exists(full_disk_path) and not os.path.isdir(full_disk_path)):
            self.path = '/index.html'
        return super().do_HEAD()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self):
        # 1. NVIDIA Proxy
        if self.path.startswith('/api/nvidia'):
            return self.proxy_nvidia('GET')

        # 2. Ollama Local GPU Proxy
        if self.path.startswith('/api/ollama'):
            return self.proxy_ollama('GET')

        # 3. FS Read API
        if self.path.startswith('/api/fs/read'):
            parsed = urllib.parse.urlparse(self.path)
            params = urllib.parse.parse_qs(parsed.query)
            target = params.get('path', [''])[0]
            if not target:
                return self.send_json({'success': False, 'error': 'Path required'}, status=400)
            target_path = sanitize_path(target)
            if not os.path.exists(target_path):
                return self.send_json({'success': False, 'error': 'File not found'}, status=404)
            if os.path.isdir(target_path):
                return self.send_json({'success': False, 'error': 'Target is a directory'}, status=400)
            try:
                with open(target_path, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                return self.send_json({'success': True, 'content': content, 'path': target_path})
            except Exception as e:
                return self.send_json({'success': False, 'error': str(e)}, status=500)

        # 3. FS List API
        if self.path.startswith('/api/fs/list'):
            parsed = urllib.parse.urlparse(self.path)
            params = urllib.parse.parse_qs(parsed.query)
            target = params.get('path', [''])[0]
            if not target or target == 'AI_GENERATED_DOCS':
                target_path = AI_DOCS_DIR
            else:
                target_path = sanitize_path(target)

            if not os.path.exists(target_path):
                return self.send_json({'success': False, 'error': 'Path not found', 'files': []})
            if not os.path.isdir(target_path):
                return self.send_json({'success': False, 'error': 'Target is not a directory', 'files': []})

            try:
                files = []
                for entry in os.scandir(target_path):
                    try:
                        st = entry.stat()
                        files.append({
                            'name': entry.name,
                            'path': entry.path,
                            'isDirectory': entry.is_dir(),
                            'size': st.st_size if not entry.is_dir() else 0,
                            'lastModified': st.st_mtime
                        })
                    except Exception:
                        pass
                return self.send_json({'success': True, 'files': files})
            except Exception as e:
                return self.send_json({'success': False, 'error': str(e), 'files': []})

        # 4. FS Find API
        if self.path.startswith('/api/fs/find'):
            parsed = urllib.parse.urlparse(self.path)
            params = urllib.parse.parse_qs(parsed.query)
            raw_root = params.get('root', [''])[0]
            root = sanitize_path(raw_root or AI_DOCS_DIR)
            tokens = [t.lower() for t in (params.get('q', [''])[0]).split() if t]
            exts = [e.strip().lower() for e in (params.get('ext', [''])[0]).split(',') if e.strip()]
            any_mode = params.get('any', ['0'])[0] == '1'
            limit = min(int(params.get('limit', ['200'])[0]), 500)

            found = []
            if os.path.exists(root) and os.path.isdir(root):
                for dirpath, dirnames, filenames in os.walk(root):
                    # Prune massive and irrelevant directories to keep search blazing fast
                    dirnames[:] = [
                        d for d in dirnames
                        if d.lower() not in (
                            'node_modules', '.git', '$recycle.bin',
                            'system volume information', '.venv', '__pycache__',
                            'dist', 'build', '.cache', '.turbo'
                        )
                    ]
                    for f in filenames:
                        f_lower = f.lower()
                        name_ok = True
                        if tokens:
                            if any_mode:
                                name_ok = any(t in f_lower for t in tokens)
                            else:
                                name_ok = all(t in f_lower for t in tokens)
                        ext_ok = True
                        if exts:
                            ext_ok = any(f_lower.endswith(e) for e in exts)
                        if name_ok and ext_ok:
                            fp = os.path.join(dirpath, f)
                            try:
                                st = os.stat(fp)
                                found.append({
                                    'name': f,
                                    'path': fp,
                                    'isDirectory': False,
                                    'size': st.st_size,
                                    'lastModified': st.st_mtime
                                })
                                if len(found) >= limit:
                                    break
                            except Exception:
                                pass
                    if len(found) >= limit:
                        break
            return self.send_json({'success': True, 'files': found})

        # 5. Local Ollama/vLLM Models probe fallback
        if self.path.startswith('/api/tags') or self.path.startswith('/v1/models'):
            return self.send_json({'models': [], 'data': []})

        # 6. Static files with SPA fallback
        clean_path = self.path.split('?')[0].split('#')[0]
        full_disk_path = os.path.join(BUILD_DIR, clean_path.lstrip('/'))

        if os.path.exists(full_disk_path) and not os.path.isdir(full_disk_path):
            return super().do_GET()

        # SPA client route fallback
        self.path = '/index.html'
        return super().do_GET()

    def do_POST(self):
        # 1. FS Write API
        if self.path.startswith('/api/fs/write'):
            length = int(self.headers.get('Content-Length', 0))
            raw_body = self.rfile.read(length).decode('utf-8')
            try:
                data = json.loads(raw_body)
                raw_target = data.get('path', '')
                content = data.get('content', '')
                if not raw_target:
                    return self.send_json({'success': False, 'error': 'Path required'}, status=400)

                target_path = sanitize_path(raw_target)
                os.makedirs(os.path.dirname(target_path), exist_ok=True)
                with open(target_path, 'w', encoding='utf-8') as f:
                    f.write(content)
                return self.send_json({
                    'success': True,
                    'path': target_path,
                    'size': len(content.encode('utf-8'))
                })
            except Exception as e:
                return self.send_json({'success': False, 'error': str(e)}, status=500)

        # 2. FS Mkdir API
        if self.path.startswith('/api/fs/mkdir'):
            length = int(self.headers.get('Content-Length', 0))
            raw_body = self.rfile.read(length).decode('utf-8')
            try:
                data = json.loads(raw_body)
                raw_target = data.get('path', '')
                if not raw_target:
                    return self.send_json({'success': False, 'error': 'Path required'}, status=400)
                target_path = sanitize_path(raw_target)
                os.makedirs(target_path, exist_ok=True)
                return self.send_json({'success': True, 'path': target_path})
            except Exception as e:
                return self.send_json({'success': False, 'error': str(e)}, status=500)

        # 3. Shell Exec API
        if self.path.startswith('/api/shell/exec'):
            length = int(self.headers.get('Content-Length', 0))
            raw_body = self.rfile.read(length).decode('utf-8')
            try:
                data = json.loads(raw_body)
                cmd = data.get('command', '')
                cwd = data.get('cwd', BASE_DIR)
                res = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True, timeout=30)
                return self.send_json({
                    'success': res.returncode == 0,
                    'stdout': res.stdout,
                    'stderr': res.stderr,
                    'exitCode': res.returncode
                })
            except Exception as e:
                return self.send_json({'success': False, 'error': str(e)}, status=500)

        # 4. NVIDIA Proxy
        if self.path.startswith('/api/nvidia'):
            return self.proxy_nvidia('POST')

        # 5. Ollama Local RTX 4090 Proxy
        if self.path.startswith('/api/ollama'):
            return self.proxy_ollama('POST')

        # 6. Local v1 chat completions fallback -> route to Ollama
        if self.path.startswith('/v1/chat/completions') or self.path.startswith('/api/chat'):
            return self.proxy_ollama('POST', custom_subpath='/v1/chat/completions')

        return self.send_json({'error': f'Unsupported POST endpoint: {self.path}'}, status=404)

    def proxy_ollama(self, method, custom_subpath=None):
        if custom_subpath:
            sub_path = custom_subpath
        else:
            sub_path = self.path.split('/api/ollama', 1)[1] if '/api/ollama' in self.path else ''
        
        target_url = f'http://127.0.0.1:11434{sub_path}'

        req_body = None
        if method == 'POST':
            content_length = int(self.headers.get('Content-Length', 0))
            req_body = self.rfile.read(content_length)
            try:
                data = json.loads(req_body.decode('utf-8'))
                model = data.get('model', '')
                if not model or model in ['default', 'local', 'expert']:
                    data['model'] = 'genieflow-expert:14b'
                    req_body = json.dumps(data).encode('utf-8')
            except Exception:
                pass

        headers = {'Content-Type': 'application/json'}
        req = urllib.request.Request(target_url, data=req_body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                resp_body = resp.read()
                self.send_response(resp.status)
                self.send_header('Content-Type', resp.headers.get('Content-Type', 'application/json'))
                self.send_cors_headers()
                self.end_headers()
                self.wfile.write(resp_body)
        except urllib.error.HTTPError as e:
            err_body = e.read()
            self.send_response(e.code)
            self.send_header('Content-Type', 'application/json')
            self.send_cors_headers()
            self.end_headers()
            self.wfile.write(err_body)
        except Exception as e:
            self.send_json({'error': f'Ollama Proxy Error: {str(e)}'}, status=502)

    def proxy_nvidia(self, method, custom_subpath=None):
        if custom_subpath:
            sub_path = custom_subpath
        else:
            sub_path = self.path.split('/api/nvidia', 1)[1] if '/api/nvidia' in self.path else '/chat/completions'
        
        target_url = f'https://integrate.api.nvidia.com/v1{sub_path}'

        req_body = None
        if method == 'POST':
            content_length = int(self.headers.get('Content-Length', 0))
            req_body = self.rfile.read(content_length)
            try:
                data = json.loads(req_body.decode('utf-8'))
                model = data.get('model', '')
                if not model or 'nemotron-3-super-120b' in model:
                    data['model'] = 'nvidia/nemotron-3.5-lightning-30b-a3b'
                    req_body = json.dumps(data).encode('utf-8')
            except Exception:
                pass

        headers = {'Content-Type': 'application/json'}
        auth_header = self.headers.get('Authorization')
        if auth_header:
            headers['Authorization'] = auth_header
        elif NVIDIA_API_KEY:
            headers['Authorization'] = f'Bearer {NVIDIA_API_KEY}'

        req = urllib.request.Request(target_url, data=req_body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                resp_body = resp.read()
                self.send_response(resp.status)
                self.send_header('Content-Type', resp.headers.get('Content-Type', 'application/json'))
                self.send_cors_headers()
                self.end_headers()
                self.wfile.write(resp_body)
        except urllib.error.HTTPError as e:
            err_body = e.read()
            # If NVIDIA fails (404, 429, 5xx), gracefully fallback to local RTX 4090 Ollama
            if req_body and (e.code == 404 or e.code == 429 or e.code >= 500):
                try:
                    data = json.loads(req_body.decode('utf-8'))
                    data['model'] = 'genieflow-expert:14b'
                    ollama_body = json.dumps(data).encode('utf-8')
                    ollama_req = urllib.request.Request(
                        'http://127.0.0.1:11434/v1/chat/completions',
                        data=ollama_body,
                        headers={'Content-Type': 'application/json'},
                        method='POST'
                    )
                    with urllib.request.urlopen(ollama_req, timeout=90) as o_resp:
                        o_body = o_resp.read()
                        self.send_response(o_resp.status)
                        self.send_header('Content-Type', 'application/json')
                        self.send_cors_headers()
                        self.end_headers()
                        self.wfile.write(o_body)
                        return
                except Exception:
                    pass
            self.send_response(e.code)
            self.send_header('Content-Type', 'application/json')
            self.send_cors_headers()
            self.end_headers()
            self.wfile.write(err_body)
        except Exception as e:
            # On connection or DNS failure, failover to local RTX 4090 Ollama
            if req_body:
                try:
                    data = json.loads(req_body.decode('utf-8'))
                    data['model'] = 'genieflow-expert:14b'
                    ollama_body = json.dumps(data).encode('utf-8')
                    ollama_req = urllib.request.Request(
                        'http://127.0.0.1:11434/v1/chat/completions',
                        data=ollama_body,
                        headers={'Content-Type': 'application/json'},
                        method='POST'
                    )
                    with urllib.request.urlopen(ollama_req, timeout=90) as o_resp:
                        o_body = o_resp.read()
                        self.send_response(o_resp.status)
                        self.send_header('Content-Type', 'application/json')
                        self.send_cors_headers()
                        self.end_headers()
                        self.wfile.write(o_body)
                        return
                except Exception:
                    pass
            self.send_json({'error': f'NVIDIA Gateway Proxy Error: {str(e)}'}, status=502)

    def end_headers(self):
        self.send_cors_headers()
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

    def log_message(self, format, *args):
        pass

if __name__ == '__main__':
    os.chdir(BUILD_DIR)
    print('=' * 60)
    print('  SutraFlow Sovereign Intelligence — Active Backend Server')
    print(f'  Target: {BUILD_DIR}')
    print(f'  Live Server: http://localhost:{PORT}/workbench')
    print(f'  NVIDIA Proxy: Enabled (Key: {"Found" if NVIDIA_API_KEY else "Not Set"})')
    print('=' * 60)

    class ReusableTCPServer(socketserver.TCPServer):
        allow_reuse_address = True

    with ReusableTCPServer(('0.0.0.0', PORT), SutraFlowSPAHandler) as httpd:
        print(f'[OK] Server running on http://localhost:{PORT}/')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('[STOPPED] SutraFlow server terminated.')
            sys.exit(0)
