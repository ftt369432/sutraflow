"""
Sutra Web, Search & Browser Automation MCP Server
Unified Stdio/SSE sub-server providing DuckDuckGo Search, Perplexity Research,
Playwright Browser Automation, and Clean Web Fetch.
"""

import os
import re
import json
import html
import httpx
from mcp.server.mcpserver import MCPServer

app = MCPServer(name="Sutra-Web-Hub")


def _strip_html(raw_html: str) -> str:
    text = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", raw_html)
    text = re.sub(r"(?s)<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


@app.tool()
def web_search_duckduckgo(query: str, max_results: int = 8) -> str:
    """Search the live web using DuckDuckGo (no API key required)."""
    try:
        try:
            from ddgs import DDGS
        except ImportError:
            from duckduckgo_search import DDGS

        results = list(DDGS().text(query, max_results=max(1, min(max_results, 20))))
        if not results:
            return f"No DuckDuckGo results found for: {query}"

        lines = [f"### DuckDuckGo Results for: `{query}`\n"]
        for idx, item in enumerate(results, 1):
            title = item.get("title", "Untitled")
            href = item.get("href") or item.get("link") or ""
            body = item.get("body") or item.get("snippet") or ""
            lines.append(f"{idx}. **{title}**\n   - URL: {href}\n   - {body}")
        return "\n".join(lines)
    except Exception as e:
        return f"DuckDuckGo search error: {e}"


@app.tool()
def perplexity_research(query: str, model: str = "sonar-pro") -> str:
    """Run cited deep web research via Perplexity API (requires PERPLEXITY_API_KEY)."""
    api_key = os.environ.get("PERPLEXITY_API_KEY") or os.environ.get("VITE_PERPLEXITY_API_KEY") or ""
    if not api_key:
        return (
            "PERPLEXITY_API_KEY is not set in the environment or .env. "
            "Set PERPLEXITY_API_KEY to enable Perplexity Sonar research, or use web_search_duckduckgo."
        )
    try:
        resp = httpx.post(
            "https://api.perplexity.ai/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": [{"role": "user", "content": query}],
            },
            timeout=60.0,
        )
        resp.raise_for_status()
        data = resp.json()
        answer = data.get("choices", [{}])[0].get("message", {}).get("content", "")
        citations = data.get("citations", [])
        if citations:
            cite_block = "\n\n**Citations:**\n" + "\n".join(f"- {c}" for c in citations)
            return f"{answer}{cite_block}"
        return answer or json.dumps(data)
    except Exception as e:
        return f"Perplexity research error: {e}"


@app.tool()
def web_fetch_markdown(url: str, max_chars: int = 12000) -> str:
    """Fetch a web page via HTTP and return clean readable text."""
    try:
        resp = httpx.get(
            url,
            follow_redirects=True,
            timeout=20.0,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SutraFlow/2.0"},
        )
        resp.raise_for_status()
        text = _strip_html(resp.text)
        if len(text) > max_chars:
            text = text[:max_chars] + "\n...[truncated]"
        return f"### Fetched: {url}\n\n{text}"
    except Exception as e:
        return f"Web fetch error for {url}: {e}"


@app.tool()
def playwright_browse(url: str, selector: str = "", wait_ms: int = 1500) -> str:
    """Render a JS-heavy page with headless Playwright Chromium and extract text (falls back to HTTP fetch if Playwright is not installed)."""
    try:
        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            if wait_ms > 0:
                page.wait_for_timeout(min(wait_ms, 10000))
            title = page.title()
            if selector:
                loc = page.locator(selector).first
                content = loc.inner_text(timeout=5000)
            else:
                content = page.inner_text("body")
            browser.close()
            return f"### {title}\nURL: {url}\n\n{content[:12000]}"
    except ImportError:
        return (
            "Python `playwright` package is not installed (`pip install playwright && playwright install chromium`). "
            "Falling back to static HTTP fetch:\n\n" + web_fetch_markdown(url)
        )
    except Exception as e:
        return f"Playwright browse error for {url}: {e}"


if __name__ == "__main__":
    app.run()
