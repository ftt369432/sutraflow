// Med-Legal 2026 Master Suite - Core State & Omnisearch Engine (<500 Lines)
let concordanceRules = (window.SUITE_DATA && window.SUITE_DATA.rules) ? window.SUITE_DATA.rules : [];
let caseLawData = (window.SUITE_DATA && window.SUITE_DATA.hero_cases) ? window.SUITE_DATA.hero_cases : [];
let defenseTraps = (window.SUITE_DATA && window.SUITE_DATA.traps) ? window.SUITE_DATA.traps : [];
let masterDivisions = (window.SUITE_DATA && window.SUITE_DATA.divisions) ? window.SUITE_DATA.divisions : [];
let allBookCases = (window.SUITE_DATA && window.SUITE_DATA.case_citations) ? window.SUITE_DATA.case_citations : [];

// Global Search State
        let activeOmniFilter = 'all';
        let currentSearchQuery = '';
        let lastActiveTab = 'crosswalk';
        let cachedOmniMatches = {
            cases: [],
            rules: [],
            traps: [],
            chapters: []
        };

        // Lazy Render State & Pre-Computed Full-Text Search Index
        const renderedTabs = { crosswalk: false, caselaw: false, traps: false, divisions: false };
        let searchIndexBuilt = false;

        function buildSearchIndex() {
            if (searchIndexBuilt) return;
            caseLawData.forEach(c => {
                c._norm = normalizeText(`${c.name} ${c.citation} ${c.category} ${c.authority} ${c.holding} ${c.quote || ''} ${c.court} ${c.year} ${c.full_content || ''}`);
            });
            allBookCases.forEach(bc => {
                bc._norm = normalizeText(`${bc.case_name} ${bc.division || ''} ${bc.chapter_title || ''} ${bc.context || ''}`);
            });
            concordanceRules.forEach(r => {
                r._norm = normalizeText(`${r.old_rule} ${r.new_rule} ${r.title} ${r.hammer} ${r.authority}`);
            });
            defenseTraps.forEach(t => {
                t._norm = normalizeText(`${t.name} ${t.code} ${t.case} ${t.blunder} ${t.remedy} ${t.roadmap} ${t.full_content || ''}`);
            });
            masterDivisions.forEach(d => {
                const dCodes = Array.isArray(d.codes) ? d.codes.join(' ') : (d.codes || '');
                d.chapters.forEach(c => {
                    const cCodes = Array.isArray(c.codes) ? c.codes.join(' ') : (c.codes || '');
                    c._norm = normalizeText(`Division ${d.number} ${d.title} ${dCodes} ${c.title} ${cCodes} ${c.key_cases || ''} ${c.summary || ''} ${c.full_content || ''}`);
                });
            });
            searchIndexBuilt = true;
        }

        function ensureTabRendered(tabId) {
            if (tabId === 'crosswalk' && !renderedTabs.crosswalk) {
                renderConcordance();
                renderedTabs.crosswalk = true;
            } else if (tabId === 'caselaw' && !renderedTabs.caselaw) {
                renderCaseLaw();
                renderedTabs.caselaw = true;
            } else if (tabId === 'traps' && !renderedTabs.traps) {
                renderTraps();
                renderedTabs.traps = true;
            } else if (tabId === 'divisions' && !renderedTabs.divisions) {
                renderDivisions();
                renderedTabs.divisions = true;
            }
        }

        // Initialize App (Render active tab immediately; defer heavy tabs & index to idle)
        document.addEventListener('DOMContentLoaded', () => {
            ensureTabRendered('crosswalk');
            updateCalc();
            if (typeof updateLienPenaltyCalc === 'function') updateLienPenaltyCalc();
            renderRecentSearches();
            const idleFn = window.requestIdleCallback || ((cb) => setTimeout(cb, 80));
            idleFn(() => {
                buildSearchIndex();
                ensureTabRendered('caselaw');
                ensureTabRendered('traps');
                ensureTabRendered('divisions');
            });
        });

        function switchTab(tabId, clickedBtn) {
            ensureTabRendered(tabId);
            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
            
            const targetPane = document.getElementById('tab-' + tabId);
            if (targetPane) targetPane.classList.add('active');

            if (clickedBtn) {
                clickedBtn.classList.add('active');
            } else {
                const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`) || 
                            Array.from(document.querySelectorAll('.tab-btn')).find(b => b.getAttribute('onclick') && b.getAttribute('onclick').includes(tabId));
                if (btn) btn.classList.add('active');
            }
            
            if (tabId !== 'omnisearch') {
                lastActiveTab = tabId;
            }
        }

        function toggleTheme() {
            const current = document.documentElement.getAttribute('data-theme');
            document.documentElement.setAttribute('data-theme', current === 'light' ? 'dark' : 'light');
        }

        // Dynamic Recent Searches Storage & Rendering
        const RECENT_SEARCHES_KEY = 'wcab_recent_searches_history';
        const DEFAULT_RECENT_SEARCHES = ['DPR Construction', 'take applicant as you find them', 'lien', 'Escobedo', 'Dubon', 'scattershot'];

        function getRecentSearches() {
            try {
                const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
                }
            } catch(e) {}
            return DEFAULT_RECENT_SEARCHES;
        }

        function saveRecentSearch(term) {
            if (!term || typeof term !== 'string') return;
            const clean = term.trim();
            if (clean.length < 2) return;
            let list = getRecentSearches();
            list = list.filter(item => item.toLowerCase() !== clean.toLowerCase());
            list.unshift(clean);
            if (list.length > 8) list = list.slice(0, 8);
            try {
                localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
            } catch(e) {}
            renderRecentSearches();
        }

        function clearRecentSearches() {
            try {
                localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([]));
            } catch(e) {}
            renderRecentSearches();
        }

        function renderRecentSearches() {
            const container = document.getElementById('recentSearchesChips');
            const clearBtn = document.getElementById('clearRecentBtn');
            if (!container) return;
            const list = getRecentSearches();
            if (list.length === 0) {
                container.innerHTML = '<span style="font-size: 0.72rem; color: var(--text-muted); font-style: italic; padding: 0.25rem 0;">No recent searches</span>';
                if (clearBtn) clearBtn.style.display = 'none';
                return;
            }
            if (clearBtn) clearBtn.style.display = 'inline-block';
            container.innerHTML = list.map(item => `
                <button class="chip" onclick="quickSearch('${escapeHtmlAttr(item)}')"><span class="material-symbols-outlined" style="font-size: 0.8rem; vertical-align: -1px; margin-right: 2px;">history</span> ${escapeHtmlAttr(item)}</button>
            `).join('');
        }

        // Quick Search Chip Handler
        function quickSearch(phrase) {
            if (typeof checkSearchQuota === 'function' && !checkSearchQuota(phrase)) {
                return;
            }
            const input = document.getElementById('searchInput');
            input.value = phrase;
            saveRecentSearch(phrase);
            if (typeof recordFreeSearchQuery === 'function') recordFreeSearchQuery(phrase);
            doOmnisearch();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        // Clear Search Handler
        function clearSearch() {
            const input = document.getElementById('searchInput');
            input.value = '';
            document.getElementById('clearSearchBtn').style.display = 'none';
            document.getElementById('omniTabBtn').style.display = 'none';
            currentSearchQuery = '';
            switchTab(lastActiveTab || 'crosswalk');
            renderNavTree();
        }

        // Text Matching Utility
        function normalizeText(txt) {
            return String(txt || '')
                .toLowerCase()
                .replace(/[^a-zA-Z0-9]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function normMatches(h, normalizedQ, cleanTokens) {
            if (!h || !normalizedQ) return false;
            if (h.includes(normalizedQ)) return true;
            return cleanTokens.every(tok => h.includes(tok));
        }

        function textMatches(haystack, query) {
            if (!haystack || !query) return false;
            const h = normalizeText(haystack);
            const normalizedQ = normalizeText(query);
            const cleanTokens = normalizedQ.split(' ').filter(Boolean);
            return normMatches(h, normalizedQ, cleanTokens);
        }

        function escapeHtmlAttr(str) {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        function highlightMatch(text, query) {
            if (!query || !text) return text || '';
            const terms = query.split(/\s+/).filter(t => t.length > 1);
            if (terms.length === 0) return text;
            try {
                const escaped = terms.map(t => t.replace(/[^a-zA-Z0-9]/g, '')).filter(t => t.length > 1);
                if (escaped.length === 0) return text;
                const regex = new RegExp('(' + escaped.join('|') + ')', 'gi');
                return String(text).replace(regex, '<mark class="hl">$1</mark>');
            } catch(e) {
                return text;
            }
        }

        // Fluid Omnisearch Engine (140ms Debounced + Pre-Indexed Full-Text Search)
        let searchDebounceTimer = null;
        let omniRenderTimer = null;

        function scheduleOmnisearch() {
            const input = document.getElementById('searchInput');
            const q = input ? input.value.trim() : '';
            const clearBtn = document.getElementById('clearSearchBtn');
            if (clearBtn) clearBtn.style.display = q.length > 0 ? 'block' : 'none';
            clearTimeout(omniRenderTimer);
            if (q.length === 0) {
                clearSearch();
                return;
            }
            omniRenderTimer = setTimeout(doOmnisearch, 140);
        }

        function doOmnisearch() {
            const input = document.getElementById('searchInput');
            const q = input.value.trim();
            const clearBtn = document.getElementById('clearSearchBtn');
            clearBtn.style.display = q.length > 0 ? 'block' : 'none';

            if (q.length === 0) {
                clearSearch();
                return;
            }

            clearTimeout(searchDebounceTimer);
            if (q.length >= 2) {
                if (typeof checkSearchQuota === 'function' && !checkSearchQuota(q)) {
                    return;
                }
                searchDebounceTimer = setTimeout(() => {
                    saveRecentSearch(q);
                    if (typeof recordFreeSearchQuery === 'function') recordFreeSearchQuery(q);
                }, 750);
            }

            currentSearchQuery = q;
            const activePane = document.querySelector('.tab-pane.active')?.id.replace('tab-', '');
            if (activePane && activePane !== 'omnisearch') {
                lastActiveTab = activePane;
            }

            // Show and switch to Omnisearch Tab
            const omniBtn = document.getElementById('omniTabBtn');
            omniBtn.style.display = 'inline-flex';
            switchTab('omnisearch', omniBtn);

            buildSearchIndex();
            const normalizedQ = normalizeText(q);
            const cleanTokens = normalizedQ.split(' ').filter(Boolean);

            // Filter Across All 4 Data Stores (Using Pre-Indexed Full Text)
            cachedOmniMatches.cases = caseLawData.filter(c => normMatches(c._norm, normalizedQ, cleanTokens));
            cachedOmniMatches.bookCases = allBookCases.filter(bc => normMatches(bc._norm, normalizedQ, cleanTokens));
            cachedOmniMatches.rules = concordanceRules.filter(r => normMatches(r._norm, normalizedQ, cleanTokens));
            cachedOmniMatches.traps = defenseTraps.filter(t => normMatches(t._norm, normalizedQ, cleanTokens));

            cachedOmniMatches.chapters = [];
            masterDivisions.forEach(d => {
                d.chapters.forEach(c => {
                    if (normMatches(c._norm, normalizedQ, cleanTokens)) {
                        cachedOmniMatches.chapters.push({
                            ...c,
                            divisionNumber: d.number,
                            divisionTitle: d.title
                        });
                    }
                });
            });

            const total = cachedOmniMatches.cases.length + cachedOmniMatches.bookCases.length + cachedOmniMatches.rules.length + cachedOmniMatches.traps.length + cachedOmniMatches.chapters.length;

            // Update Counts in UI
            document.getElementById('omniTotalCount').innerText = total;
            document.getElementById('countAll').innerText = total;
            document.getElementById('countCases').innerText = cachedOmniMatches.cases.length + cachedOmniMatches.bookCases.length;
            document.getElementById('countRules').innerText = cachedOmniMatches.rules.length;
            document.getElementById('countTraps').innerText = cachedOmniMatches.traps.length;
            document.getElementById('countChapters').innerText = cachedOmniMatches.chapters.length;

            document.getElementById('omniHeading').innerText = `${total} Result${total === 1 ? '' : 's'} for "${q}"`;
            document.getElementById('omniSubheading').innerText = `Instant matches across ${cachedOmniMatches.cases.length} En Banc Precedents, ${cachedOmniMatches.bookCases.length} Treatise Book Cases, ${cachedOmniMatches.rules.length} 8 CCR Rules, ${cachedOmniMatches.traps.length} Defense Traps, and ${cachedOmniMatches.chapters.length} Practice Chapters.`;

            // Filter nav tree in sidebar
            renderNavTree(q);

            // Render Omnisearch Cards
            renderOmniCards(q);
        }

        function filterOmniCategory(cat, btn) {
            activeOmniFilter = cat;
            document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
            renderOmniCards(currentSearchQuery);
        }

        function renderOmniCards(q) {
            const grid = document.getElementById('omniResultsGrid');
            const cat = activeOmniFilter;
            let cards = [];

            // Case Law Cards (Hero Precedents + Treatise Citations)
            if (cat === 'all' || cat === 'cases') {
                cachedOmniMatches.cases.forEach(c => {
                    const safeCaseKey = escapeHtmlAttr(c.filename || c.name);
                    cards.push(`
                        <div class="rule-card">
                            <div class="rule-badge-row">
                                <span class="badge-new">EN BANC PRECEDENT • ${c.category}</span>
                                <span class="badge-old">${c.year} • ${c.court}</span>
                            </div>
                            <div class="rule-title" style="cursor: pointer;" onclick="openCaseReader('${safeCaseKey}')" title="Click to read full case brief">${highlightMatch(c.name, q)}</div>
                            <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--gold-light);">
                                ${highlightMatch(c.citation, q)} • ${highlightMatch(c.authority, q)}
                            </div>
                            <div class="rule-hammer">${highlightMatch(c.holding, q)}</div>
                            ${c.quote ? `<div style="font-style: italic; font-size: 0.8rem; color: var(--text-muted);">${highlightMatch(c.quote, q)}</div>` : ''}
                            <div class="rule-footer">
                                <span>Official Precedent</span>
                                <div style="display: flex; gap: 0.35rem;">
                                    <button class="copy-btn" data-cite="${escapeHtmlAttr(c.name + ' ' + c.citation)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                                    <button class="read-btn" onclick="openCaseReader('${safeCaseKey}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">menu_book</span> Read Case Brief</button>
                                </div>
                            </div>
                        </div>
                    `);
                });

                if (cachedOmniMatches.bookCases) {
                    cachedOmniMatches.bookCases.slice(0, 60).forEach(bc => {
                        cards.push(`
                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-old" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8;">TREATISE AUTHORITY</span>
                                    <span class="badge-new">${bc.division_number ? 'Div. ' + bc.division_number : 'Treatise'}</span>
                                </div>
                                <div class="rule-title" style="cursor: pointer;" onclick="openChapterReader('${bc.chapter_id}')">${highlightMatch(bc.case_name, q)}</div>
                                <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.35rem;">
                                    <strong>Source:</strong> ${highlightMatch(bc.chapter_title || bc.division, q)}
                                </div>
                                <div class="rule-footer" style="margin-top: 0.75rem;">
                                    <span>California WCAB Citation</span>
                                    <div style="display: flex; gap: 0.35rem;">
                                        <button class="copy-btn" data-cite="${escapeHtmlAttr(bc.case_name)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                                        <button class="read-btn" onclick="openChapterReader('${bc.chapter_id}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">menu_book</span> Open Chapter</button>
                                    </div>
                                </div>
                            </div>
                        `);
                    });
                }
            }

            // Regulatory Rules Cards
            if (cat === 'all' || cat === 'rules') {
                cachedOmniMatches.rules.forEach(r => {
                    cards.push(`
                        <div class="rule-card">
                            <div class="rule-badge-row">
                                <span class="badge-old">${highlightMatch(r.old_rule, q)} (Legacy)</span>
                                <span style="color: var(--text-muted); font-size: 0.8rem;"><span class="material-symbols-outlined" style="color: var(--text-muted); font-size: 0.85rem; vertical-align: -2px;">arrow_forward</span></span>
                                <span class="badge-new">${highlightMatch(r.new_rule, q)} (Active 2026)</span>
                            </div>
                            <div class="rule-title">${highlightMatch(r.title, q)}</div>
                            <div class="rule-hammer">${highlightMatch(r.hammer, q)}</div>
                            <div class="rule-footer">
                                <span>Authority: ${highlightMatch(r.authority, q)}</span>
                                <button class="copy-btn" data-cite="${escapeHtmlAttr(r.new_rule + ' [formerly ' + r.old_rule + ']; ' + r.authority)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                            </div>
                        </div>
                    `);
                });
            }

            // Defense Traps Cards
            if (cat === 'all' || cat === 'traps') {
                cachedOmniMatches.traps.forEach(t => {
                    const safeTrapKey = escapeHtmlAttr(t.filename || t.code || t.name);
                    cards.push(`
                        <div class="rule-card">
                            <div class="rule-badge-row">
                                <span class="badge-old" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">DEFENSE TRAP</span>
                                <span class="badge-new">${highlightMatch(t.code, q)}</span>
                            </div>
                            <div class="rule-title" style="cursor: pointer;" onclick="openTrapReader('${safeTrapKey}')" title="Click to read tactical strategy brief">${highlightMatch(t.name, q)}</div>
                            <div style="font-size: 0.85rem; color: var(--accent-red);">
                                <strong>Carrier Blunder:</strong> ${highlightMatch(t.blunder, q)}
                            </div>
                            <div class="rule-hammer" style="border-left-color: var(--accent-green);">
                                <strong>Statutory Consequence:</strong> ${highlightMatch(t.remedy, q)}
                            </div>
                            <div style="font-size: 0.8rem; color: var(--text-secondary); white-space: pre-line;">
                                <strong>Roadmap:</strong>
${highlightMatch(t.roadmap, q)}
                            </div>
                            <div class="rule-footer">
                                <span>Precedent: ${highlightMatch(t.case, q)}</span>
                                <div style="display: flex; gap: 0.35rem;">
                                    <button class="copy-btn" data-cite="${escapeHtmlAttr(t.code + '; ' + t.case)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                                    <button class="read-btn" onclick="openTrapReader('${safeTrapKey}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">shield</span> Read Strategy</button>
                                </div>
                            </div>
                        </div>
                    `);
                });
            }

            // Chapters Cards
            if (cat === 'all' || cat === 'chapters') {
                cachedOmniMatches.chapters.forEach(ch => {
                    cards.push(`
                        <div class="rule-card">
                            <div class="rule-badge-row">
                                <span class="badge-new">DIVISION ${ch.divisionNumber} • PRACTICE CHAPTER</span>
                                <span class="badge-old">${highlightMatch(Array.isArray(ch.codes) ? ch.codes.join(', ') : (ch.codes || ''), q)}</span>
                            </div>
                            <div class="rule-title" style="cursor: pointer;" onclick="openChapterReader('${ch.id}')">${highlightMatch(ch.title, q)}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">Div. ${ch.divisionNumber}: ${ch.divisionTitle}</div>
                            <div class="rule-hammer">${highlightMatch(ch.summary, q)}</div>
                            <div class="rule-footer">
                                <span>Key Cases: ${highlightMatch(ch.key_cases, q)}</span>
                                <div style="display: flex; gap: 0.35rem;">
                                    <button class="copy-btn" onclick="jumpToDivision('${ch.divisionNumber}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">account_tree</span> View Division</button>
                                    <button class="read-btn" onclick="openChapterReader('${ch.id}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">menu_book</span> Read Chapter</button>
                                </div>
                            </div>
                        </div>
                    `);
                });
            }

            if (cards.length === 0) {
                grid.innerHTML = `
                    <div style="grid-column: 1 / -1; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 3rem 2rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1.25rem;">
                        <h2 style="font-family: 'Cinzel', serif; color: var(--gold-light);">No Direct Matches Found for "${q}"</h2>
                        <p style="color: var(--text-secondary); max-width: 600px;">Try searching broader legal topics, section numbers without symbols, or click any of the popular litigation doctrine shortcuts below:</p>
                        <div class="search-chips" style="justify-content: center; max-width: 700px;">
                            <button class="chip" onclick="quickSearch('DPR Construction')">DPR Construction (LC § 5502)</button>
                            <button class="chip" onclick="quickSearch('take applicant as you find them')">Take Applicant As You Find Them (Lamb)</button>
                            <button class="chip" onclick="quickSearch('scattershot')">Scattershot Defense Objections (Garcia)</button>
                            <button class="chip" onclick="quickSearch('lien')">Liens & 60-Day Waiver (8 CCR § 10786)</button>
                            <button class="chip" onclick="quickSearch('Dubon')">Untimely UR Hammer (Dubon II)</button>
                            <button class="chip" onclick="quickSearch('Escobedo')">Apportionment (Escobedo / Brodie)</button>
                            <button class="chip" onclick="quickSearch('100% PTD')">100% Total Disability (LeBoeuf)</button>
                            <button class="chip" onclick="quickSearch('5814')">5814 Penalties & 5814.5 Fees</button>
                        </div>
                    </div>
                `;
            } else {
                grid.innerHTML = cards.join('');
            }
        }
