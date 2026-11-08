// Med-Legal 2026 Master Suite - Slide-Out Full Chapter & Precedent Reader Drawer (<500 Lines)

// ==========================================================================
        // Med-Legal Practice Suite: Full Chapter Reader & 3,000+ Case Engine
        // ==========================================================================
        let flatChaptersList = [];

        function rebuildFlatChapters() {
            flatChaptersList = [];
            masterDivisions.forEach(d => {
                if (d.chapters) {
                    d.chapters.forEach(c => {
                        flatChaptersList.push({
                            ...c,
                            divNumber: d.number,
                            divTitle: d.title
                        });
                    });
                }
            });
            const navLabel = document.getElementById('navCountLabel');
            if (navLabel) {
                navLabel.innerText = `${masterDivisions.length} Divisions • ${flatChaptersList.length} Chapters`;
            }
        }

        let activeReaderType = 'chapter'; // 'chapter' | 'case' | 'trap'
        let currentChapterIdx = -1;
        let currentCaseIdx = -1;
        let currentTrapIdx = -1;

        function openChapterReader(chId) {
            activeReaderType = 'chapter';
            rebuildFlatChapters();
            let idx = flatChaptersList.findIndex(c => c.id === chId);
            if (idx === -1) {
                const cleanId = chId.toLowerCase().replace(/[^a-z0-9]/g, '');
                idx = flatChaptersList.findIndex(c => c.id.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanId);
            }
            if (idx === -1) {
                showToast('Chapter not found: ' + chId);
                return;
            }
            currentChapterIdx = idx;
            renderCurrentChapter();

            const drawer = document.getElementById('chapterDrawer');
            const overlay = document.getElementById('drawerOverlay');
            if (drawer) drawer.classList.add('open');
            if (overlay) overlay.classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function openCaseReader(caseIdentifier) {
            activeReaderType = 'case';
            if (!caseLawData || caseLawData.length === 0) {
                showToast('No case law data loaded.');
                return;
            }
            let idx = caseLawData.findIndex(c => c.filename === caseIdentifier || c.name === caseIdentifier);
            if (idx === -1) {
                const clean = normalizeText(caseIdentifier);
                idx = caseLawData.findIndex(c => {
                    const cNorm = normalizeText(c.name);
                    const fNorm = normalizeText(c.filename);
                    return cNorm.includes(clean) || clean.includes(cNorm) || fNorm.includes(clean);
                });
            }
            if (idx === -1) {
                showToast('Precedent brief not found: ' + caseIdentifier);
                return;
            }
            currentCaseIdx = idx;
            renderCurrentCase();

            const drawer = document.getElementById('chapterDrawer');
            const overlay = document.getElementById('drawerOverlay');
            if (drawer) drawer.classList.add('open');
            if (overlay) overlay.classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function openTrapReader(trapIdentifier) {
            if (typeof checkFeatureAccess === 'function' && !checkFeatureAccess('argument_builder', 'En Banc Defense Traps & Sanctions Roadmaps')) {
                return;
            }
            activeReaderType = 'trap';
            if (!defenseTraps || defenseTraps.length === 0) {
                showToast('No defense traps loaded.');
                return;
            }
            let idx = defenseTraps.findIndex(t => t.filename === trapIdentifier || t.code === trapIdentifier || t.name === trapIdentifier);
            if (idx === -1) {
                const clean = normalizeText(trapIdentifier);
                idx = defenseTraps.findIndex(t => {
                    const nNorm = normalizeText(t.name);
                    const cNorm = normalizeText(t.code);
                    return nNorm.includes(clean) || cNorm.includes(clean);
                });
            }
            if (idx === -1) {
                showToast('Defense trap not found: ' + trapIdentifier);
                return;
            }
            currentTrapIdx = idx;
            renderCurrentTrap();

            const drawer = document.getElementById('chapterDrawer');
            const overlay = document.getElementById('drawerOverlay');
            if (drawer) drawer.classList.add('open');
            if (overlay) overlay.classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeChapterDrawer() {
            const drawer = document.getElementById('chapterDrawer');
            const overlay = document.getElementById('drawerOverlay');
            if (drawer) drawer.classList.remove('open');
            if (overlay) overlay.classList.remove('open');
            document.body.style.overflow = '';
        }

        function navigateChapter(delta) {
            if (activeReaderType === 'case') {
                const newIdx = currentCaseIdx + delta;
                if (newIdx >= 0 && newIdx < caseLawData.length) {
                    currentCaseIdx = newIdx;
                    renderCurrentCase();
                    const body = document.getElementById('drawerBody');
                    if (body) body.scrollTop = 0;
                }
                return;
            }
            if (activeReaderType === 'trap') {
                const newIdx = currentTrapIdx + delta;
                if (newIdx >= 0 && newIdx < defenseTraps.length) {
                    currentTrapIdx = newIdx;
                    renderCurrentTrap();
                    const body = document.getElementById('drawerBody');
                    if (body) body.scrollTop = 0;
                }
                return;
            }
            if (currentChapterIdx === -1) return;
            const newIdx = currentChapterIdx + delta;
            if (newIdx >= 0 && newIdx < flatChaptersList.length) {
                currentChapterIdx = newIdx;
                renderCurrentChapter();
                const body = document.getElementById('drawerBody');
                if (body) body.scrollTop = 0;
            }
        }

        function renderCurrentChapter() {
            if (currentChapterIdx < 0 || currentChapterIdx >= flatChaptersList.length) return;
            const ch = flatChaptersList[currentChapterIdx];

            document.getElementById('drawerDivBadge').innerText = `DIVISION ${ch.divNumber}`;
            document.getElementById('drawerChBadge').innerText = `CH. ${ch.chapter_number || (currentChapterIdx + 1)}`;
            document.getElementById('drawerChTitle').innerText = ch.title;
            
            const codesStr = Array.isArray(ch.codes) ? ch.codes.join(' • ') : (ch.codes || 'Labor Code & 8 CCR');
            document.getElementById('drawerCodes').innerText = codesStr;

            const body = document.getElementById('drawerBody');
            if (body) {
                const rawContent = ch.full_content || ch.summary || 'No text content available for this chapter.';
                body.innerHTML = parseMarkdownToHtml(rawContent);
            }

            const prog = document.getElementById('drawerProgressIndicator');
            if (prog) {
                prog.innerText = `Chapter ${currentChapterIdx + 1} of ${flatChaptersList.length} (Div. ${ch.divNumber})`;
            }

            const prevBtn = document.getElementById('drawerPrevBtn');
            const nextBtn = document.getElementById('drawerNextBtn');
            if (prevBtn) {
                prevBtn.innerText = '<span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">arrow_back</span> Previous Chapter';
                prevBtn.disabled = (currentChapterIdx <= 0);
            }
            if (nextBtn) {
                nextBtn.innerText = 'Next Chapter →';
                nextBtn.disabled = (currentChapterIdx >= flatChaptersList.length - 1);
            }
        }

        function renderCurrentCase() {
            if (currentCaseIdx < 0 || currentCaseIdx >= caseLawData.length) return;
            const c = caseLawData[currentCaseIdx];

            document.getElementById('drawerDivBadge').innerText = c.court ? `${c.court.toUpperCase()} PRECEDENT` : 'APPELLATE PRECEDENT';
            document.getElementById('drawerChBadge').innerText = `${c.year || '2025'} • ${c.category || 'CASE BRIEF'}`;
            document.getElementById('drawerChTitle').innerText = c.name;
            
            const codesStr = `${c.citation || ''} ${c.authority ? '• ' + c.authority : ''}`;
            document.getElementById('drawerCodes').innerText = codesStr.trim();

            const body = document.getElementById('drawerBody');
            if (body) {
                let content = c.full_content;
                if (!content) {
                    content = `# ${c.name}\n\n**Citation:** ${c.citation} (${c.year})\n**Court:** ${c.court}\n**Authority:** ${c.authority}\n\n### Official Holding\n${c.holding}\n\n${c.quote ? `> "${c.quote}"\n\n` : ''}`;
                }
                body.innerHTML = parseMarkdownToHtml(content);
                body.scrollTop = 0;
            }

            const prog = document.getElementById('drawerProgressIndicator');
            if (prog) {
                prog.innerText = `Precedent Brief ${currentCaseIdx + 1} of ${caseLawData.length}`;
            }

            const prevBtn = document.getElementById('drawerPrevBtn');
            const nextBtn = document.getElementById('drawerNextBtn');
            if (prevBtn) {
                prevBtn.innerText = '<span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">arrow_back</span> Previous Precedent';
                prevBtn.disabled = (currentCaseIdx <= 0);
            }
            if (nextBtn) {
                nextBtn.innerText = 'Next Precedent →';
                nextBtn.disabled = (currentCaseIdx >= caseLawData.length - 1);
            }
        }

        function renderCurrentTrap() {
            if (currentTrapIdx < 0 || currentTrapIdx >= defenseTraps.length) return;
            const t = defenseTraps[currentTrapIdx];

            document.getElementById('drawerDivBadge').innerText = 'DEFENSE TRAP';
            document.getElementById('drawerChBadge').innerText = t.code || 'TACTICAL ALERT';
            document.getElementById('drawerChTitle').innerText = t.name;
            
            document.getElementById('drawerCodes').innerText = `Precedent: ${t.case || 'Labor Code & 8 CCR'}`;

            const body = document.getElementById('drawerBody');
            if (body) {
                let content = t.full_content;
                if (!content) {
                    content = `# ${t.name}\n\n**Trap Code:** ${t.code}\n**Governing Precedent:** ${t.case}\n\n### Triggering Carrier Blunder\n${t.blunder}\n\n### Statutory Consequence & Applicant Remedy\n${t.remedy}\n\n### Tactical Roadmap & Pleadings Guide\n${t.roadmap}`;
                }
                body.innerHTML = parseMarkdownToHtml(content);
                body.scrollTop = 0;
            }

            const prog = document.getElementById('drawerProgressIndicator');
            if (prog) {
                prog.innerText = `Defense Trap ${currentTrapIdx + 1} of ${defenseTraps.length}`;
            }

            const prevBtn = document.getElementById('drawerPrevBtn');
            const nextBtn = document.getElementById('drawerNextBtn');
            if (prevBtn) {
                prevBtn.innerText = '<span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">arrow_back</span> Previous Trap';
                prevBtn.disabled = (currentTrapIdx <= 0);
            }
            if (nextBtn) {
                nextBtn.innerText = 'Next Trap →';
                nextBtn.disabled = (currentTrapIdx >= defenseTraps.length - 1);
            }
        }

        function copyCurrentChapter() {
            if (activeReaderType === 'case') {
                if (currentCaseIdx < 0 || currentCaseIdx >= caseLawData.length) return;
                const c = caseLawData[currentCaseIdx];
                const textToCopy = c.full_content || `# ${c.name}\n${c.citation} (${c.year}) • ${c.court}\nAuthority: ${c.authority}\n\n${c.holding}`;
                navigator.clipboard.writeText(textToCopy).then(() => {
                    showToast('Copied complete case brief markdown to clipboard!');
                });
                return;
            }
            if (activeReaderType === 'trap') {
                if (currentTrapIdx < 0 || currentTrapIdx >= defenseTraps.length) return;
                const t = defenseTraps[currentTrapIdx];
                const textToCopy = t.full_content || `# ${t.name}\n${t.code} • Precedent: ${t.case}\n\nBlunder: ${t.blunder}\nRemedy: ${t.remedy}\n\nRoadmap:\n${t.roadmap}`;
                navigator.clipboard.writeText(textToCopy).then(() => {
                    showToast('Copied defense trap strategy to clipboard!');
                });
                return;
            }
            if (currentChapterIdx < 0 || currentChapterIdx >= flatChaptersList.length) return;
            const ch = flatChaptersList[currentChapterIdx];
            const textToCopy = `# ${ch.title}\nDivision ${ch.divNumber}: ${ch.divTitle}\nAuthorities: ${Array.isArray(ch.codes) ? ch.codes.join(', ') : ch.codes}\n\n${ch.full_content || ch.summary}`;
            navigator.clipboard.writeText(textToCopy).then(() => {
                showToast('Copied complete chapter markdown to clipboard!');
            });
        }

        function copyCurrentCite() {
            if (activeReaderType === 'case') {
                if (currentCaseIdx < 0 || currentCaseIdx >= caseLawData.length) return;
                const c = caseLawData[currentCaseIdx];
                const cite = `${c.name} (${c.year}) ${c.citation}`;
                navigator.clipboard.writeText(cite).then(() => {
                    showToast('Copied case citation to clipboard!');
                });
                return;
            }
            if (activeReaderType === 'trap') {
                if (currentTrapIdx < 0 || currentTrapIdx >= defenseTraps.length) return;
                const t = defenseTraps[currentTrapIdx];
                const cite = `${t.code}: ${t.name}; Precedent: ${t.case}`;
                navigator.clipboard.writeText(cite).then(() => {
                    showToast('Copied trap citation to clipboard!');
                });
                return;
            }
            if (currentChapterIdx < 0 || currentChapterIdx >= flatChaptersList.length) return;
            const ch = flatChaptersList[currentChapterIdx];
            const cite = `${ch.title}, Division ${ch.divNumber}: ${ch.divTitle}, California Workers' Compensation Medical-Legal Practice Treatise (2026 Edition).`;
            navigator.clipboard.writeText(cite).then(() => {
                showToast('Copied formal legal citation!');
            });
        }

        function parseMarkdownToHtml(md) {
            if (!md) return '';
            let html = md;
            html = html.replace(/\r\n/g, '\n');

            if (html.startsWith('---')) {
                const endFm = html.indexOf('---', 3);
                if (endFm !== -1) {
                    html = html.substring(endFm + 3).trim();
                }
            }

            // Tables
            html = html.replace(/((?:\|[^\n]+\|\n)+)/g, function(match) {
                const rows = match.trim().split('\n').map(r => r.trim()).filter(Boolean);
                if (rows.length < 2) return match;
                let tableHtml = '<table>';
                let isHeader = true;
                for (let i = 0; i < rows.length; i++) {
                    const row = rows[i];
                    if (/^\|[-:\s|]+\|$/.test(row)) {
                        isHeader = false;
                        continue;
                    }
                    const cells = row.split('|').slice(1, -1).map(c => c.trim());
                    tableHtml += '<tr>';
                    for (let c of cells) {
                        tableHtml += isHeader ? `<th>${c}</th>` : `<td>${c}</td>`;
                    }
                    tableHtml += '</tr>';
                }
                tableHtml += '</table>';
                return tableHtml;
            });

            html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
            html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
            html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
            html = html.replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>');
            html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');
            html = html.replace(/\*(.*?)\*/gim, '<em>$1</em>');
            html = html.replace(/```([\s\S]*?)```/gim, '<pre><code>$1</code></pre>');
            html = html.replace(/`([^`]+)`/gim, '<code>$1</code>');
            html = html.replace(/^---$/gim, '<hr style="border: none; border-top: 1px solid var(--border); margin: 1.5rem 0;">');
            html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
            html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>');
            html = html.replace(/<\/ul>\s*<ul>/gim, '');

            const paragraphs = html.split(/\n\n+/);
            html = paragraphs.map(p => {
                p = p.trim();
                if (!p) return '';
                if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<ul') || p.startsWith('<blockquote') || p.startsWith('<hr') || p.startsWith('<table')) {
                    return p;
                }
                return '<p>' + p.replace(/\n/g, '<br>') + '</p>';
            }).join('\n');

            // Highlight Legal Authorities
            html = html.replace(/\b(LC\s*§+\s*\d+(?:\.[\da-z]+)?|8\s*CCR\s*§+\s*\d+(?:\.[\da-z]+)?)/gi, '<span class="cite-tag">$1</span>');

            return html;
        }

        // Keyboard handler for Escape and Arrow keys
        document.addEventListener('keydown', function(e) {
            const drawer = document.getElementById('chapterDrawer');
            if (drawer && drawer.classList.contains('open')) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    closeChapterDrawer();
                } else if (e.key === 'ArrowLeft') {
                    navigateChapter(-1);
                } else if (e.key === 'ArrowRight') {
                    navigateChapter(1);
                }
            }
        });
        
        // Ensure flat chapters index is built on startup
        document.addEventListener('DOMContentLoaded', rebuildFlatChapters);
