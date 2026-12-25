/**
 * Universal Executive Command Dashboard Generator
 *
 * Generates a self-contained, zero-dependency interactive HTML Command Dashboard
 * (KPIs + Actionable To-Do Checklist with localStorage persistence + Auto-saving
 * Notes Scratchpad + Quick Action Links + Light/Dark toggle) for ANY client,
 * project, case load, or business workflow — zero industry hardcoding.
 */

export interface CommandDashboardLink {
  label: string;
  href?: string;
  highlight?: boolean;
}

export interface CommandDashboardKpi {
  label: string;
  value: string | number;
  subtitle?: string;
  tone?: 'blue' | 'emerald' | 'rose' | 'amber' | 'slate';
}

export interface CommandDashboardTodo {
  id?: string;
  title: string;
  detail?: string;
  done?: boolean;
  linkLabel?: string;
  linkHref?: string;
}

export interface CommandDashboardSpec {
  id?: string;
  title: string;
  subtitle?: string;
  updatedLabel?: string;
  quickLinks?: CommandDashboardLink[];
  kpis: CommandDashboardKpi[];
  todos?: CommandDashboardTodo[];
  scratchpadTitle?: string;
  scratchpadPlaceholder?: string;
  footerNote?: string;
}

export interface PinnedCommandDashboardRecord {
  id: string;
  title: string;
  subtitle: string;
  filePath: string;
  updatedAt: string;
  autoOpenOnLaunch: boolean;
  html: string;
}

export const PINNED_DASHBOARD_STORAGE_KEY = 'sutraflow_pinned_command_dashboard_v1';

function escHtml(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const TONE_COLOR: Record<string, string> = {
  blue: '#2563eb',
  emerald: '#059669',
  rose: '#dc2626',
  amber: '#d97706',
  slate: '#0f172a',
};

export function renderCommandDashboardHtml(spec: CommandDashboardSpec): string {
  const slug = (spec.id || spec.title || 'command_dashboard')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);

  const updated =
    spec.updatedLabel ||
    `Updated ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const subtitle = [spec.subtitle, updated].filter(Boolean).join(' • ');

  const quickLinksHtml = (spec.quickLinks || [])
    .map((ql) => {
      const cls = ql.highlight ? 'pill pill-highlight' : 'pill';
      if (ql.href) {
        return `<a class="${cls}" href="${escHtml(ql.href)}" target="_blank" rel="noopener noreferrer">${escHtml(ql.label)}</a>`;
      }
      return `<span class="${cls}">${escHtml(ql.label)}</span>`;
    })
    .join('\n          ');

  const kpisHtml = (spec.kpis || [])
    .slice(0, 6)
    .map((k) => {
      const color = TONE_COLOR[k.tone || 'blue'] || TONE_COLOR.blue;
      return `
      <div class="kpi-card">
        <div class="kpi-label">${escHtml(k.label)}</div>
        <div class="kpi-value" style="color:${color}">${escHtml(k.value)}</div>
        ${k.subtitle ? `<div class="kpi-sub">${escHtml(k.subtitle)}</div>` : ''}
      </div>`;
    })
    .join('\n');

  const todosJson = JSON.stringify(
    (spec.todos || []).map((t, i) => ({
      id: t.id || `todo_${i + 1}`,
      title: t.title,
      detail: t.detail || '',
      done: Boolean(t.done),
      linkLabel: t.linkLabel || '',
      linkHref: t.linkHref || '',
    }))
  );

  const scratchTitle = spec.scratchpadTitle || `${spec.title} Notes Scratchpad`;
  const scratchPlaceholder =
    spec.scratchpadPlaceholder ||
    'Type notes, follow-ups, call reminders, or decisions here (auto-saved locally)…';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escHtml(spec.title)}</title>
<style>
  :root {
    --bg: #f1f5f9;
    --card: #ffffff;
    --text: #0f172a;
    --muted: #64748b;
    --border: #e2e8f0;
    --hero-a: #0c3b82;
    --hero-b: #0a2d66;
    --input-bg: #f8fafc;
  }
  body.dark {
    --bg: #0b1120;
    --card: #111827;
    --text: #f8fafc;
    --muted: #94a3b8;
    --border: #1f2937;
    --hero-a: #0f2557;
    --hero-b: #081533;
    --input-bg: #0f172a;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.45;
  }
  .hero {
    background: linear-gradient(135deg, var(--hero-a), var(--hero-b));
    color: #fff;
    padding: 22px 26px 24px;
  }
  .hero h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .hero-sub { margin: 4px 0 14px; font-size: 12.5px; color: rgba(255,255,255,0.82); }
  .pill-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 700;
    color: #e2e8f0; background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.22); text-decoration: none; cursor: pointer;
  }
  .pill:hover { background: rgba(255,255,255,0.2); }
  .pill-highlight {
    color: #fde68a; background: rgba(245,158,11,0.18); border-color: rgba(251,191,36,0.55);
  }
  .container { max-width: 1240px; margin: 0 auto; padding: 20px 22px 36px; }
  .kpi-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 14px; margin-bottom: 20px;
  }
  .kpi-card {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 16px 18px; box-shadow: 0 2px 10px rgba(15,23,42,0.04);
  }
  .kpi-label { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  .kpi-value { font-size: 28px; font-weight: 900; margin: 6px 0 4px; letter-spacing: -0.02em; }
  .kpi-sub { font-size: 12px; color: var(--muted); }
  .main-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: 16px; }
  @media (max-width: 860px) { .main-grid { grid-template-columns: 1fr; } }
  .panel {
    background: var(--card); border: 1px solid var(--border); border-radius: 16px;
    padding: 18px 20px; box-shadow: 0 2px 10px rgba(15,23,42,0.04);
  }
  .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  .panel-title { font-size: 15px; font-weight: 800; margin: 0; }
  .panel-meta { font-size: 12px; color: var(--muted); font-weight: 600; }
  .todo-item {
    display: flex; align-items: flex-start; gap: 10px; padding: 11px 12px;
    border-radius: 11px; border: 1px solid var(--border); margin-bottom: 10px;
    background: var(--input-bg); transition: opacity 0.15s;
  }
  .todo-item.done { opacity: 0.55; }
  .todo-item input[type="checkbox"] { margin-top: 3px; width: 16px; height: 16px; cursor: pointer; accent-color: #2563eb; }
  .todo-title { font-size: 13px; font-weight: 700; }
  .todo-detail { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .todo-link { color: #2563eb; font-weight: 700; text-decoration: none; margin-left: 6px; }
  .todo-link:hover { text-decoration: underline; }
  textarea.scratch {
    width: 100%; min-height: 220px; border-radius: 12px; border: 1px solid var(--border);
    background: var(--input-bg); color: var(--text); padding: 12px 14px;
    font-family: inherit; font-size: 13px; resize: vertical; outline: none;
  }
  textarea.scratch:focus { border-color: #2563eb; }
  .footer-note { margin-top: 10px; font-size: 11.5px; color: var(--muted); }
</style>
</head>
<body>
  <header class="hero">
    <h1>${escHtml(spec.title)}</h1>
    <div class="hero-sub">${escHtml(subtitle)}</div>
    <div class="pill-row">
      ${quickLinksHtml}
      <button type="button" class="pill" id="themeBtn">Light / Dark</button>
    </div>
  </header>

  <main class="container">
    <section class="kpi-grid">${kpisHtml}
    </section>

    <section class="main-grid">
      <div class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Actionable To-Do List</h2>
          <span class="panel-meta" id="todoCounter">0 / 0 done</span>
        </div>
        <div id="todoList"></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2 class="panel-title">${escHtml(scratchTitle)}</h2>
          <span class="panel-meta" id="saveStatus">Saved locally</span>
        </div>
        <textarea class="scratch" id="scratchpad" placeholder="${escHtml(scratchPlaceholder)}"></textarea>
        ${spec.footerNote ? `<div class="footer-note">${escHtml(spec.footerNote)}</div>` : '<div class="footer-note">Powered by SutraFlow OS · Auto-saved locally in your browser</div>'}
      </div>
    </section>
  </main>

<script>
(function() {
  const SLUG = ${JSON.stringify(slug)};
  const TODO_KEY = 'sutra_dash_todos_' + SLUG;
  const NOTE_KEY = 'sutra_dash_notes_' + SLUG;
  const THEME_KEY = 'sutra_dash_theme_' + SLUG;
  const INITIAL_TODOS = ${todosJson};

  if (localStorage.getItem(THEME_KEY) === 'dark') document.body.classList.add('dark');
  document.getElementById('themeBtn').addEventListener('click', function() {
    document.body.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, document.body.classList.contains('dark') ? 'dark' : 'light');
  });

  let savedDone = {};
  try { savedDone = JSON.parse(localStorage.getItem(TODO_KEY) || '{}'); } catch {}
  const todos = INITIAL_TODOS.map(function(t) {
    return Object.assign({}, t, { done: savedDone[t.id] !== undefined ? savedDone[t.id] : t.done });
  });

  function renderTodos() {
    const root = document.getElementById('todoList');
    const doneCount = todos.filter(function(t) { return t.done; }).length;
    document.getElementById('todoCounter').textContent = doneCount + ' / ' + todos.length + ' done';
    if (todos.length === 0) {
      root.innerHTML = '<div style="font-size:12.5px;color:var(--muted)">All clear — no open action items.</div>';
      return;
    }
    root.innerHTML = '';
    todos.forEach(function(t) {
      const row = document.createElement('div');
      row.className = 'todo-item' + (t.done ? ' done' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!t.done;
      cb.addEventListener('change', function() {
        t.done = cb.checked;
        savedDone[t.id] = t.done;
        localStorage.setItem(TODO_KEY, JSON.stringify(savedDone));
        renderTodos();
      });
      const body = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'todo-title';
      title.textContent = t.title;
      if (t.linkHref && t.linkLabel) {
        const a = document.createElement('a');
        a.className = 'todo-link';
        a.href = t.linkHref;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = t.linkLabel;
        title.appendChild(a);
      }
      body.appendChild(title);
      if (t.detail) {
        const det = document.createElement('div');
        det.className = 'todo-detail';
        det.textContent = t.detail;
        body.appendChild(det);
      }
      row.appendChild(cb);
      row.appendChild(body);
      root.appendChild(row);
    });
  }
  renderTodos();

  const pad = document.getElementById('scratchpad');
  const status = document.getElementById('saveStatus');
  pad.value = localStorage.getItem(NOTE_KEY) || '';
  pad.addEventListener('input', function() {
    localStorage.setItem(NOTE_KEY, pad.value);
    status.textContent = 'Saved locally';
  });
})();
</script>
</body>
</html>`;
}

export function getPinnedCommandDashboard(): PinnedCommandDashboardRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PINNED_DASHBOARD_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PinnedCommandDashboardRecord) : null;
  } catch {
    return null;
  }
}

export function savePinnedCommandDashboard(record: PinnedCommandDashboardRecord | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!record) {
      localStorage.removeItem(PINNED_DASHBOARD_STORAGE_KEY);
    } else {
      localStorage.setItem(PINNED_DASHBOARD_STORAGE_KEY, JSON.stringify(record));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sutraflow:pinned-dashboard-changed', { detail: record }));
    }
  } catch {}
}
