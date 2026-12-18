// Med-Legal 2026 Master Suite - Sidebar Navigation & 3-Mode Controller (<500 Lines)

// Sidebar State & Management
        let currentSidebarMode = localStorage.getItem('suite_sidebar_mode') || 'toc';
        let expandedDivisions = JSON.parse(localStorage.getItem('suite_expanded_divisions') || '["I"]');

        function setSidebarMode(mode) {
            currentSidebarMode = mode;
            localStorage.setItem('suite_sidebar_mode', mode);

            const btnToc = document.getElementById('btnModeToc');
            const btnList = document.getElementById('btnModeList');
            const btnTrial = document.getElementById('btnModeTrial');
            const navTree = document.getElementById('navTree');
            const navListOrder = document.getElementById('navListOrder');
            const navTrialManual = document.getElementById('navTrialManual');
            const tocControls = document.getElementById('tocControlsBar');

            if (btnToc) btnToc.classList.toggle('active', mode === 'toc');
            if (btnList) btnList.classList.toggle('active', mode === 'list');
            if (btnTrial) btnTrial.classList.toggle('active', mode === 'trial');

            if (navTree) navTree.style.display = (mode === 'toc') ? 'flex' : 'none';
            if (navListOrder) navListOrder.style.display = (mode === 'list') ? 'flex' : 'none';
            if (navTrialManual) navTrialManual.style.display = (mode === 'trial') ? 'flex' : 'none';
            if (tocControls) tocControls.style.display = (mode === 'toc') ? 'flex' : 'none';

            if (mode === 'trial') {
                switchTab('trialmanual');
            }

            renderNavTree(document.getElementById('searchInput')?.value.trim());
        }

        function toggleSidebar() {
            const aside = document.getElementById('suiteSidebar');
            const resizer = document.getElementById('sidebarResizer');
            const floatBtn = document.getElementById('floatingSidebarToggle');
            if (!aside) return;

            const isCollapsed = aside.classList.toggle('collapsed');
            localStorage.setItem('suite_sidebar_collapsed', isCollapsed);

            if (resizer) resizer.style.display = isCollapsed ? 'none' : 'block';
            if (floatBtn) floatBtn.style.display = isCollapsed ? 'inline-flex' : 'none';
        }

        function setSidebarWidth(w) {
            const aside = document.getElementById('suiteSidebar');
            if (!aside) return;
            aside.style.width = w + 'px';
            localStorage.setItem('suite_sidebar_width', w);
            showToast('Sidebar width set to ' + w + 'px');
        }

        function initSidebarResizer() {
            const aside = document.getElementById('suiteSidebar');
            const resizer = document.getElementById('sidebarResizer');
            if (!aside || !resizer) return;

            let isResizing = false;

            resizer.addEventListener('mousedown', function(e) {
                isResizing = true;
                document.body.style.cursor = 'col-resize';
                document.body.style.userSelect = 'none';
                resizer.classList.add('resizing');
            });

            document.addEventListener('mousemove', function(e) {
                if (!isResizing) return;
                const containerRect = document.querySelector('.app-container').getBoundingClientRect();
                let newWidth = e.clientX - containerRect.left;
                if (newWidth < 260) newWidth = 260;
                if (newWidth > 720) newWidth = 720;
                aside.style.width = newWidth + 'px';
                localStorage.setItem('suite_sidebar_width', newWidth);
            });

            document.addEventListener('mouseup', function() {
                if (isResizing) {
                    isResizing = false;
                    document.body.style.cursor = '';
                    document.body.style.userSelect = '';
                    resizer.classList.remove('resizing');
                }
            });

            resizer.addEventListener('dblclick', function() {
                const curW = parseInt(aside.style.width) || 380;
                const targetW = curW > 450 ? 340 : 540;
                setSidebarWidth(targetW);
            });

            // Restore saved width
            const savedW = localStorage.getItem('suite_sidebar_width');
            if (savedW) {
                aside.style.width = savedW + 'px';
            }

            // Restore collapsed state
            const savedCollapsed = localStorage.getItem('suite_sidebar_collapsed');
            if (savedCollapsed === 'true') {
                aside.classList.add('collapsed');
                if (resizer) resizer.style.display = 'none';
                const floatBtn = document.getElementById('floatingSidebarToggle');
                if (floatBtn) floatBtn.style.display = 'inline-flex';
            }
        }

        function toggleDivisionExpand(divNum, event) {
            if (event) event.stopPropagation();
            const divEl = document.getElementById('toc-div-' + divNum);
            if (!divEl) return;

            const isExpanded = divEl.classList.toggle('expanded');
            if (isExpanded) {
                if (!expandedDivisions.includes(divNum)) expandedDivisions.push(divNum);
            } else {
                expandedDivisions = expandedDivisions.filter(n => n !== divNum);
            }
            localStorage.setItem('suite_expanded_divisions', JSON.stringify(expandedDivisions));
        }

        function expandAllDivisions() {
            masterDivisions.forEach(d => {
                const el = document.getElementById('toc-div-' + d.number);
                if (el) el.classList.add('expanded');
                if (!expandedDivisions.includes(d.number)) expandedDivisions.push(d.number);
            });
            localStorage.setItem('suite_expanded_divisions', JSON.stringify(expandedDivisions));
            showToast('All divisions expanded');
        }

        function collapseAllDivisions() {
            masterDivisions.forEach(d => {
                const el = document.getElementById('toc-div-' + d.number);
                if (el) el.classList.remove('expanded');
            });
            expandedDivisions = [];
            localStorage.setItem('suite_expanded_divisions', JSON.stringify(expandedDivisions));
            showToast('All divisions collapsed');
        }

        function jumpToChapter(chId, divNum) {
            // Open parent division if not already expanded
            const divEl = document.getElementById('toc-div-' + divNum);
            if (divEl && !divEl.classList.contains('expanded')) {
                divEl.classList.add('expanded');
                if (!expandedDivisions.includes(divNum)) expandedDivisions.push(divNum);
                localStorage.setItem('suite_expanded_divisions', JSON.stringify(expandedDivisions));
            }

            // Highlight in sidebar
            document.querySelectorAll('.toc-chapter-item, .list-chapter-card').forEach(el => el.classList.remove('active'));
            const tocItem = document.getElementById('toc-ch-' + chId);
            if (tocItem) tocItem.classList.add('active');
            const listItem = document.getElementById('list-ch-' + chId);
            if (listItem) listItem.classList.add('active');

            // 1-Click UX: Immediately open the full Chapter Reader Drawer
            if (typeof openChapterReader === 'function') {
                openChapterReader(chId);
                return;
            }

            // Fallback: Switch to Master Chapters & Tactics tab and scroll to card
            switchTab('divisions');
            setTimeout(() => {
                const card = document.getElementById('card-' + chId);
                if (card) {
                    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    card.classList.remove('card-highlight-pulse');
                    void card.offsetWidth;
                    card.classList.add('card-highlight-pulse');
                }
            }, 50);
        }

        function renderNavTree(filterQuery) {
            const navTree = document.getElementById('navTree');
            const navListOrder = document.getElementById('navListOrder');
            const q = filterQuery ? filterQuery.toLowerCase() : '';

            // 1. Render TOC Tree View
            if (navTree) {
                navTree.innerHTML = masterDivisions.map((d) => {
                    let divisionMatching = false;
                    let matchingChaptersCount = 0;

                    const chapterItemsHtml = d.chapters.map(c => {
                        const codesStr = Array.isArray(c.codes) ? c.codes.join(' ') : (c.codes || '');
                        const s = `${d.title} ${c.title} ${codesStr} ${c.key_cases || ''} ${c.summary || ''}`.toLowerCase();
                        const isMatch = !q || s.includes(q);
                        if (isMatch && q) matchingChaptersCount++;

                        const firstCode = Array.isArray(c.codes) 
                            ? (c.codes[0] || '') 
                            : (c.codes ? String(c.codes).split(',')[0].trim() : '');

                        return `
                            <div class="toc-chapter-item" id="toc-ch-${c.id}" onclick="jumpToChapter('${c.id}', '${d.number}')" style="${q && !isMatch ? 'display: none;' : ''}">
                                <div style="display: flex; align-items: center; justify-content: space-between;">
                                    <span class="toc-ch-id">${c.id.toUpperCase().replace('CH', 'Ch. ')}</span>
                                    ${firstCode ? `<span class="toc-ch-code">${firstCode}</span>` : ''}
                                </div>
                                <div class="toc-ch-title">${highlightQuery(c.title, q)}</div>
                            </div>
                        `;
                    }).join('');

                    if (q) {
                        divisionMatching = d.title.toLowerCase().includes(q) || matchingChaptersCount > 0;
                    }

                    // Auto-expand if active search matches this division
                    const isExpanded = q ? divisionMatching : expandedDivisions.includes(d.number);

                    return `
                        <div class="toc-division ${isExpanded ? 'expanded' : ''}" id="toc-div-${d.number}" style="${q && !divisionMatching ? 'opacity: 0.35;' : ''}">
                            <div class="toc-div-header" onclick="toggleDivisionExpand('${d.number}', event)">
                                <span class="toc-chevron">▶</span>
                                <div class="toc-div-info">
                                    <span class="toc-div-number">Division ${d.number}</span>
                                    <span class="toc-div-title" title="${d.title}">${highlightQuery(d.title, q)}</span>
                                </div>
                                <span class="toc-div-badge" onclick="jumpToDivision('${d.number}'); event.stopPropagation();" title="Jump to Division in Main View">
                                    ${q && matchingChaptersCount > 0 ? matchingChaptersCount + ' match' : d.chapters.length + ' ch'}
                                </span>
                            </div>
                            <div class="toc-div-chapters" id="chapters-div-${d.number}">
                                ${chapterItemsHtml}
                            </div>
                        </div>
                    `;
                }).join('');
            }

            // 2. Render Sequential List Order View
            if (navListOrder) {
                let sequentialIndex = 1;
                const allChapters = [];
                masterDivisions.forEach(d => {
                    d.chapters.forEach(c => {
                        allChapters.push({
                            ...c,
                            divNumber: d.number,
                            divTitle: d.title,
                            seqIndex: sequentialIndex++
                        });
                    });
                });

                const listCardsHtml = allChapters.map(c => {
                    const codesStr = Array.isArray(c.codes) ? c.codes.join(' ') : (c.codes || '');
                    const s = `Chapter ${c.seqIndex} Division ${c.divNumber} ${c.divTitle} ${c.title} ${codesStr} ${c.key_cases || ''} ${c.summary || ''}`.toLowerCase();
                    const isMatch = !q || s.includes(q);

                    const codesDisplay = Array.isArray(c.codes) ? c.codes.join(', ') : (c.codes || '');

                    return `
                        <div class="list-chapter-card" id="list-ch-${c.id}" onclick="jumpToChapter('${c.id}', '${c.divNumber}')" style="${q && !isMatch ? 'display: none;' : ''}">
                            <div class="list-ch-top">
                                <span class="list-ch-num-badge">Ch. ${c.seqIndex}</span>
                                <span class="list-ch-div-badge">Div. ${c.divNumber}</span>
                            </div>
                            <div class="list-ch-title">${highlightQuery(c.title, q)}</div>
                            ${codesDisplay ? `<div class="list-ch-codes">${highlightQuery(codesDisplay, q)}</div>` : ''}
                        </div>
                    `;
                }).join('');

                navListOrder.innerHTML = listCardsHtml;
            }
        }

        function highlightQuery(text, q) {
            return highlightMatch(text, q);
        }

        function jumpToDivision(divNum, navItem) {
            switchTab('divisions');
            document.querySelectorAll('.nav-item, .toc-division').forEach(el => el.classList.remove('active'));
            const divEl = document.getElementById('toc-div-' + divNum);
            if (divEl) {
                divEl.classList.add('active', 'expanded');
                if (!expandedDivisions.includes(divNum)) expandedDivisions.push(divNum);
                localStorage.setItem('suite_expanded_divisions', JSON.stringify(expandedDivisions));
            }
            const target = document.getElementById('division-' + divNum);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }

// Initialize Resizer & Mode on page load
        document.addEventListener('DOMContentLoaded', function() {
            initSidebarResizer();
            setSidebarMode(currentSidebarMode);
        });

        // Keyboard Shortcuts: '[' or 'Ctrl+B' to toggle sidebar; '/' or 'Ctrl+K' to focus Omnisearch
        document.addEventListener('keydown', function(e) {
            const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName);
            if ((e.key === '[' && !inInput) || (e.ctrlKey && e.key.toLowerCase() === 'b')) {
                e.preventDefault();
                toggleSidebar();
            } else if ((e.key === '/' && !inInput) || (e.ctrlKey && e.key.toLowerCase() === 'k')) {
                e.preventDefault();
                const sInput = document.getElementById('searchInput');
                if (sInput) {
                    sInput.focus();
                    sInput.select();
                }
            }
        });
