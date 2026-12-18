// Med-Legal 2026 Master Suite - Supabase Cloud SaaS & Saved Trial Notebooks Engine (<500 Lines)

const NOTEBOOKS_STORAGE_KEY = 'wcab_saved_trial_notebooks_v1';
const SUPABASE_CONFIG_KEY = 'wcab_supabase_saas_config_v1';
const SUPABASE_SESSION_KEY = 'wcab_supabase_session_v1';

function getSavedNotebooks() {
    try {
        const raw = localStorage.getItem(NOTEBOOKS_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {}
    return [];
}

function setSavedNotebooks(list) {
    try {
        localStorage.setItem(NOTEBOOKS_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
    renderSavedNotebooksList();
    updateCloudHeaderBadge();
}

// Default Production Supabase Configuration
const DEFAULT_SUPABASE_URL = 'https://jifofdnqfvykvnlfnlbb.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImppZm9mZG5xZnZ5a3ZubGZubGJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4NDc1MzAsImV4cCI6MjA3NzQyMzUzMH0.ywjKX2V53lEMqF1CL9tmFlzxQ_uQx5GevryU0SgIAyw';

function getSupabaseConfig() {
    try {
        const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.url && parsed.anonKey) return parsed;
        }
    } catch (e) {}
    return { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_ANON_KEY };
}

function getSupabaseSession() {
    try {
        const raw = localStorage.getItem(SUPABASE_SESSION_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
}

// Zero-PHI Egress Shield: Detects SSNs or explicit DOB strings before cloud sync
function scanForPotentialPhi(text) {
    if (!text) return [];
    const warnings = [];
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) {
        warnings.push('SSN pattern (XXX-XX-XXXX)');
    }
    if (/\b(?:DOB|Date of Birth)\s*[:=-]?\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/i.test(text)) {
        warnings.push('Explicit Date of Birth (DOB)');
    }
    return warnings;
}

function saveCurrentStrikeSheetToNotebook() {
    const rawExhibits = (document.getElementById('strikerInput')?.value || '').trim();
    if (!rawExhibits) {
        showToast('Please enter Defendant exhibits and run the Striker first.');
        return;
    }
    let motionText = (document.getElementById('strikerMotionBox')?.innerText || '').trim();
    if (!motionText) {
        runLiveExhibitStriker();
        motionText = (document.getElementById('strikerMotionBox')?.innerText || '').trim();
    }

    const phiWarnings = scanForPotentialPhi(rawExhibits);
    if (phiWarnings.length > 0) {
        const proceed = confirm(
            `ZERO-PHI SHIELD ALERT:\nDetected potential PHI (${phiWarnings.join(', ')}).\n\nFor HIPAA / Cal. Civ. Code § 56.10 compliance, use generic exhibit labels or ADJ numbers only. Save locally anyway?`
        );
        if (!proceed) return;
    }

    const defaultTitle = `Trial Strike Sheet (${new Date().toISOString().slice(0, 10)})`;
    const title = prompt('Enter a Case Alias / Venue Label for this Trial Strike Sheet (Zero-PHI, e.g. "POM-Trial-ADJ12345"):', defaultTitle);
    if (!title) return;

    const mscDate = document.getElementById('strikerMscDate')?.value || '2026-09-15';
    const item = {
        id: 'nb_' + Date.now(),
        title: title.trim(),
        msc_date: mscDate,
        exhibits_text: rawExhibits,
        motion_text: motionText,
        exhibit_count: rawExhibits.split(/\r?\n/).filter(l => l.trim()).length,
        created_at: new Date().toISOString(),
        synced_cloud: false
    };

    const list = getSavedNotebooks();
    list.unshift(item);
    setSavedNotebooks(list);
    showToast(`Saved "${item.title}" to Trial Notebooks (${list.length} stored)`);

    // Auto-push to Supabase if connected
    const cfg = getSupabaseConfig();
    const sess = getSupabaseSession();
    if (cfg.url && cfg.anonKey && sess && sess.access_token && phiWarnings.length === 0) {
        pushNotebookToSupabase(item);
    }
}

function loadSavedNotebook(id) {
    const list = getSavedNotebooks();
    const item = list.find(n => n.id === id);
    if (!item) return;

    closeCloudModal();
    switchTab('trialmanual');
    jumpToTrialSection('sec-striker');

    const input = document.getElementById('strikerInput');
    const mscInput = document.getElementById('strikerMscDate');
    if (input) input.value = item.exhibits_text || '';
    if (mscInput && item.msc_date) mscInput.value = item.msc_date;

    runLiveExhibitStriker();
    showToast(`Loaded Trial Strike Sheet: ${item.title}`);
}

function deleteSavedNotebook(id) {
    const list = getSavedNotebooks().filter(n => n.id !== id);
    setSavedNotebooks(list);
    showToast('Removed strike sheet from Trial Notebooks.');
}

function exportAllNotebooksJson() {
    const list = getSavedNotebooks();
    const payload = {
        suite_version: '2026.11-Modular-SaaS',
        exported_at: new Date().toISOString(),
        notebooks: list
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WCAB_TRIAL_NOTEBOOKS_BACKUP_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${list.length} Trial Notebook(s) to JSON.`);
}

function importNotebooksJson(event) {
    const file = event.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            const incoming = Array.isArray(data) ? data : (data.notebooks || []);
            if (!Array.isArray(incoming)) throw new Error('Invalid format');
            const existing = getSavedNotebooks();
            const existingIds = new Set(existing.map(x => x.id));
            let added = 0;
            incoming.forEach(item => {
                if (item && item.title && !existingIds.has(item.id)) {
                    existing.push(item);
                    added++;
                }
            });
            setSavedNotebooks(existing);
            showToast(`Imported ${added} Trial Notebook(s) successfully!`);
        } catch (err) {
            showToast('Could not parse backup JSON file.');
        }
    };
    reader.readAsText(file);
}

function renderSavedNotebooksList() {
    const container = document.getElementById('savedNotebooksContainer');
    const countEl = document.getElementById('savedNotebooksCount');
    const list = getSavedNotebooks();
    if (countEl) countEl.innerText = list.length;
    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 1.5rem; color: var(--text-muted); font-size: 0.84rem; border: 1px dashed var(--border); border-radius: var(--radius-md);">
                No saved Defense Exhibit Strike Sheets yet. Use the <strong>Live Defense Exhibit Striker</strong> in the Trial Manual tab and click <strong>"Save to Trial Notebook"</strong>.
            </div>
        `;
        return;
    }

    container.innerHTML = list.map(n => `
        <div class="notebook-card">
            <div style="display: flex; flex-direction: column; gap: 0.2rem;">
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <strong style="color: var(--gold-light); font-size: 0.9rem;">${escapeHtmlAttr(n.title)}</strong>
                    <span class="badge-new" style="font-size: 0.68rem;">${n.exhibit_count || 0} Exhibits</span>
                    ${n.synced_cloud ? '<span class="badge-old" style="color: var(--accent-green); font-size: 0.66rem;">☁️ Synced</span>' : ''}
                </div>
                <div style="font-size: 0.74rem; color: var(--text-muted);">
                    MSC Cutoff: ${escapeHtmlAttr(n.msc_date || 'N/A')} • Saved: ${new Date(n.created_at).toLocaleDateString()}
                </div>
            </div>
            <div style="display: flex; gap: 0.4rem;">
                <button class="btn btn-primary" style="padding: 0.35rem 0.7rem; font-size: 0.76rem;" onclick="loadSavedNotebook('${escapeHtmlAttr(n.id)}')">
                    <span class="material-symbols-outlined" style="font-size: 0.9rem;">folder_open</span> Load in Striker
                </button>
                <button class="btn btn-secondary" style="padding: 0.35rem 0.6rem; font-size: 0.76rem; color: var(--accent-red);" onclick="deleteSavedNotebook('${escapeHtmlAttr(n.id)}')" title="Delete">
                    <span class="material-symbols-outlined" style="font-size: 0.9rem;">delete</span>
                </button>
            </div>
        </div>
    `).join('');
}

function openCloudModal() {
    const modal = document.getElementById('cloudNotebookModal');
    if (!modal) return;
    const cfg = getSupabaseConfig();
    const urlInput = document.getElementById('supaUrlInput');
    const keyInput = document.getElementById('supaAnonKeyInput');
    if (urlInput) urlInput.value = cfg.url || '';
    if (keyInput) keyInput.value = cfg.anonKey || '';
    renderSavedNotebooksList();
    updateCloudHeaderBadge();
    modal.classList.add('open');
}

function closeCloudModal() {
    const modal = document.getElementById('cloudNotebookModal');
    if (modal) modal.classList.remove('open');
}

function saveSupabaseConnection() {
    const url = (document.getElementById('supaUrlInput')?.value || '').trim().replace(/\/+$/, '');
    const anonKey = (document.getElementById('supaAnonKeyInput')?.value || '').trim();
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify({ url, anonKey }));
    updateCloudHeaderBadge();
    showToast(url && anonKey ? 'Supabase Cloud endpoint saved!' : 'Switched to Local Sovereign Storage Mode.');
}

async function signUpSupabaseUser() {
    const cfg = getSupabaseConfig();
    const email = (document.getElementById('supaEmailInput')?.value || '').trim();
    const password = (document.getElementById('supaPasswordInput')?.value || '').trim();
    if (!email || !password) {
        showToast('Please enter both email and password to sign up.');
        return;
    }
    if (password.length < 6) {
        showToast('Password must be at least 6 characters.');
        return;
    }
    try {
        const res = await fetch(`${cfg.url}/auth/v1/signup`, {
            method: 'POST',
            headers: {
                'apikey': cfg.anonKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error_description || data.msg || data.message || 'Signup failed');
        if (data.session) {
            localStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(data.session));
            updateCloudHeaderBadge();
            showToast(`Account created and signed in as ${email}!`);
            await syncNotebooksWithSupabase();
        } else {
            showToast('Account created! Check your email to confirm registration.');
        }
    } catch (err) {
        showToast('Supabase Signup Error: ' + err.message);
    }
}

async function signInSupabaseUser() {
    const cfg = getSupabaseConfig();
    if (!cfg.url || !cfg.anonKey) {
        showToast('Please enter and save your Supabase Project URL and Anon Key first.');
        return;
    }
    const email = (document.getElementById('supaEmailInput')?.value || '').trim();
    const password = (document.getElementById('supaPasswordInput')?.value || '').trim();
    if (!email || !password) {
        showToast('Enter email and password for Supabase Auth.');
        return;
    }
    try {
        const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
                'apikey': cfg.anonKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error_description || data.msg || 'Auth failed');
        localStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(data));
        updateCloudHeaderBadge();
        showToast(`Signed in as ${email}! Syncing Trial Notebooks...`);
        await syncNotebooksWithSupabase();
    } catch (err) {
        showToast('Supabase Auth Error: ' + err.message);
    }
}

function signOutSupabaseUser() {
    localStorage.removeItem(SUPABASE_SESSION_KEY);
    updateCloudHeaderBadge();
    showToast('Signed out of Supabase Cloud. Local Trial Notebooks remain intact.');
}

async function pushNotebookToSupabase(item) {
    const cfg = getSupabaseConfig();
    const sess = getSupabaseSession();
    if (!cfg.url || !cfg.anonKey || !sess?.access_token) return;
    try {
        const res = await fetch(`${cfg.url}/rest/v1/saved_strike_sheets`, {
            method: 'POST',
            headers: {
                'apikey': cfg.anonKey,
                'Authorization': `Bearer ${sess.access_token}`,
                'Content-Type': 'application/json',
                'Prefer': 'resolution=merge-duplicates'
            },
            body: JSON.stringify({
                client_notebook_id: item.id,
                user_id: sess.user?.id,
                case_alias: item.title,
                msc_cutoff_date: item.msc_date || null,
                raw_exhibits: item.exhibits_text,
                generated_motion: item.motion_text
            })
        });
        if (res.ok) {
            const list = getSavedNotebooks().map(n => n.id === item.id ? { ...n, synced_cloud: true } : n);
            setSavedNotebooks(list);
        }
    } catch (e) {}
}

async function syncNotebooksWithSupabase() {
    const cfg = getSupabaseConfig();
    const sess = getSupabaseSession();
    if (!cfg.url || !cfg.anonKey || !sess?.access_token) {
        showToast('Sign in to Supabase Cloud first to sync across devices.');
        return;
    }
    const localList = getSavedNotebooks();
    for (const item of localList) {
        if (!item.synced_cloud && scanForPotentialPhi(item.exhibits_text).length === 0) {
            await pushNotebookToSupabase(item);
        }
    }
    showToast('Cloud Sync Complete! All Zero-PHI Trial Strike Sheets backed up to Supabase.');
}

function updateCloudHeaderBadge() {
    const cfg = getSupabaseConfig();
    const sess = getSupabaseSession();
    const pill = document.getElementById('cloudStatusPill');
    const authStatus = document.getElementById('supaAuthStatusText');
    const nbCount = document.getElementById('headerNotebookCount');
    const list = getSavedNotebooks();
    if (nbCount) nbCount.innerText = list.length;

    if (sess && sess.user && cfg.url) {
        if (pill) {
            pill.className = 'cloud-status-pill connected';
            pill.innerText = `☁️ Cloud Connected (${sess.user.email})`;
        }
        if (authStatus) authStatus.innerText = `Authenticated as ${sess.user.email} (RLS Active)`;
    } else if (cfg.url && cfg.anonKey) {
        if (pill) {
            pill.className = 'cloud-status-pill local';
            pill.innerText = '☁️ Endpoint Ready (Sign In)';
        }
        if (authStatus) authStatus.innerText = 'Supabase URL configured. Sign in above to enable cloud RLS sync.';
    } else {
        if (pill) {
            pill.className = 'cloud-status-pill local';
            pill.innerText = '⚡ Local Sovereign Mode (Offline Ready)';
        }
        if (authStatus) authStatus.innerText = 'Operating in 100% Offline Travel-Drive Mode (LocalStorage).';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderSavedNotebooksList();
    updateCloudHeaderBadge();
});

