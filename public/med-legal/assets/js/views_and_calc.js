// Med-Legal 2026 Master Suite - View Renderers, 8 CCR 9795 Calculator & Clipboard (<500 Lines)

function renderConcordance() {
            const grid = document.getElementById('crosswalkGrid');
            grid.innerHTML = concordanceRules.map(r => `
                <div class="rule-card" data-search="${r.old_rule} ${r.new_rule} ${r.title} ${r.hammer}">
                    <div class="rule-badge-row">
                        <span class="badge-old">${r.old_rule} (Legacy)</span>
                        <span style="color: var(--text-muted); font-size: 0.8rem;"><span class="material-symbols-outlined" style="color: var(--text-muted); font-size: 0.85rem; vertical-align: -2px;">arrow_forward</span></span>
                        <span class="badge-new">${r.new_rule} (Active 2026)</span>
                    </div>
                    <div class="rule-title">${r.title}</div>
                    <div class="rule-hammer">${r.hammer}</div>
                    <div class="rule-footer">
                        <span>Authority: ${r.authority}</span>
                        <button class="copy-btn" data-cite="${escapeHtmlAttr(r.new_rule + ' [formerly ' + r.old_rule + ']; ' + r.authority)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                    </div>
                </div>
            `).join('');
        }

        function renderCaseLaw() {
            const grid = document.getElementById('caselawGrid');
            grid.innerHTML = caseLawData.map(c => {
                const safeCaseKey = escapeHtmlAttr(c.filename || c.name);
                return `
                <div class="rule-card" data-search="${c.name} ${c.citation} ${c.category} ${c.authority} ${c.holding}">
                    <div class="rule-badge-row">
                        <span class="badge-new">${c.category}</span>
                        <span class="badge-old">${c.year} • ${c.court}</span>
                    </div>
                    <div class="rule-title" style="cursor: pointer;" onclick="openCaseReader('${safeCaseKey}')" title="Click to read full case brief">${c.name}</div>
                    <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--gold-light);">${c.citation} • ${c.authority}</div>
                    <div class="rule-hammer">${c.holding}</div>
                    ${c.quote ? `<div style="font-style: italic; font-size: 0.8rem; color: var(--text-muted);">"${c.quote}"</div>` : ''}
                    <div class="rule-footer">
                        <span>Official Precedent</span>
                        <div style="display: flex; gap: 0.35rem;">
                            <button class="copy-btn" data-cite="${escapeHtmlAttr(c.name + ' ' + c.citation)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                            <button class="read-btn" onclick="openCaseReader('${safeCaseKey}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">menu_book</span> Read Case Brief</button>
                        </div>
                    </div>
                </div>
            `;
            }).join('');
        }

        function renderTraps() {
            const grid = document.getElementById('trapsGrid');
            grid.innerHTML = defenseTraps.map(t => {
                const safeTrapKey = escapeHtmlAttr(t.filename || t.code || t.name);
                return `
                <div class="rule-card" data-search="${t.name} ${t.code} ${t.case} ${t.blunder}">
                    <div class="rule-badge-row">
                        <span class="badge-old" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">DEFENSE TRAP</span>
                        <span class="badge-new">${t.code}</span>
                    </div>
                    <div class="rule-title" style="cursor: pointer;" onclick="openTrapReader('${safeTrapKey}')" title="Click to read strategy brief">${t.name}</div>
                    <div style="font-size: 0.85rem; color: var(--accent-red);"><strong>Triggering Carrier Blunder:</strong> ${t.blunder}</div>
                    <div class="rule-hammer" style="border-left-color: var(--accent-green);">
                        <strong>Statutory Consequence:</strong> ${t.remedy}
                    </div>
                    <div style="font-size: 0.8rem; color: var(--text-secondary); white-space: pre-line;"><strong>Roadmap:</strong>
${t.roadmap}</div>
                    <div class="rule-footer">
                        <span>Precedent: ${t.case}</span>
                        <div style="display: flex; gap: 0.35rem;">
                            <button class="copy-btn" data-cite="${escapeHtmlAttr(t.code + '; ' + t.case)}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                            <button class="read-btn" onclick="openTrapReader('${safeTrapKey}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">shield</span> Read Strategy</button>
                        </div>
                    </div>
                </div>
            `;
            }).join('');
        }

        function renderDivisions() {
            const container = document.getElementById('divisionsList');
            container.innerHTML = masterDivisions.map(d => `
                <div id="division-${d.number}" style="background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;">
                    <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); padding-bottom: 0.75rem;">
                        <h2 class="division-heading" style="font-family: 'Cinzel', serif; color: var(--gold-light);">DIVISION ${d.number}: ${d.title}</h2>
                        ${d.codes ? `<span class="badge-new">${d.codes}</span>` : ''}
                    </div>
                    <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));">
                        ${d.chapters.map(c => {
                            const codesText = Array.isArray(c.codes) ? c.codes.join(' • ') : (c.codes || '');
                            const casesText = Array.isArray(c.key_cases) ? c.key_cases.slice(0, 3).join('; ') : (c.key_cases || '');
                            return `
                            <div class="rule-card" id="card-${c.id}" style="padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between;">
                                <div>
                                    <div style="font-weight: 700; color: var(--text-primary); font-size: 1rem; cursor: pointer;" onclick="openChapterReader('${c.id}')">${c.title}</div>
                                    <div style="font-size: 0.75rem; color: var(--gold); font-family: 'JetBrains Mono', monospace; margin-top: 0.25rem;">${codesText}</div>
                                    <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.5rem; line-height: 1.5;">${c.summary}</div>
                                </div>
                                <div class="rule-footer" style="padding-top: 0.75rem; margin-top: 0.75rem; border-top: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: space-between;">
                                    <span style="font-size: 0.72rem; color: var(--text-muted); max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtmlAttr(casesText)}">Cases: ${casesText || 'See treatise'}</span>
                                    <div style="display: flex; gap: 0.35rem;">
                                        <button class="copy-btn" data-cite="${escapeHtmlAttr(c.title + ' [' + codesText + ']')}" onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> <span class="material-symbols-outlined" style="font-size: 0.9rem; margin-right: 3px;">gavel</span> Copy Cite</button>
                                        <button class="read-btn" onclick="openChapterReader('${c.id}')"><span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">menu_book</span> Read Chapter</button>
                                    </div>
                                </div>
                            </div>
                        `}).join('')}
                    </div>
                </div>
            `).join('');
        }

// Fee Schedule Calculator
        function updateCalc() {
            const code = document.getElementById('calcCode').value;
            const pages = parseInt(document.getElementById('calcPages').value) || 0;
            const hours = parseFloat(document.getElementById('calcHours').value) || 0;
            const additional = parseFloat(document.getElementById('calcAdditional').value) || 0;

            const hoursGroup = document.getElementById('hoursGroup');
            if (code === '204' || code === '205') {
                hoursGroup.style.display = 'flex';
            } else {
                hoursGroup.style.display = 'none';
            }

            let baseFee = 0;
            let pageFee = 0;
            let hourlyFee = 0;

            if (code === '201') baseFee = 2015.00;
            else if (code === '202') baseFee = 1315.00;
            else if (code === '203') baseFee = 650.00;
            else if (code === '204' || code === '205') {
                hourlyFee = hours * 455.00;
            }

            if (pages > 200 && (code === '201' || code === '202' || code === '203')) {
                pageFee = (pages - 200) * 3.00;
            }

            const total = baseFee + pageFee + hourlyFee + additional;
            document.getElementById('totalFeeDisplay').innerText = '$' + total.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});

            document.getElementById('feeBreakdown').innerHTML = `
                <div style="display: flex; justify-content: space-between;">
                    <span>Base Evaluation Fee (ML ${code}):</span>
                    <strong>$${baseFee.toFixed(2)}</strong>
                </div>
                ${pageFee > 0 ? `
                <div style="display: flex; justify-content: space-between; color: var(--accent-green);">
                    <span>Record Review Pages (${pages - 200} excess pgs @ $3.00/pg):</span>
                    <strong>+$${pageFee.toFixed(2)}</strong>
                </div>` : ''}
                ${hourlyFee > 0 ? `
                <div style="display: flex; justify-content: space-between;">
                    <span>Hourly Fee (${hours} hrs @ $455/hr):</span>
                    <strong>+$${hourlyFee.toFixed(2)}</strong>
                </div>` : ''}
                ${additional > 0 ? `
                <div style="display: flex; justify-content: space-between;">
                    <span>Additional Certified Expenses:</span>
                    <strong>+$${additional.toFixed(2)}</strong>
                </div>` : ''}
            `;

            // Update Attestation Text
            document.getElementById('attestationBox').innerText = 
`DECLARATION AND ATTESTATION UNDER 8 CCR § 9795(c)
I declare under penalty of perjury under the laws of the State of California that:
1. I received and reviewed a total of ${pages} pages of records in connection with this evaluation under code ML ${code}.
2. Of these, ${Math.max(0, pages - 200)} pages exceed the 200-page threshold and are billed at $3.00 per page ($${pageFee.toFixed(2)}).
3. The total fee claimed for this comprehensive medical-legal service is $${total.toFixed(2)} in accordance with the Official Medical-Legal Fee Schedule (8 CCR § 9795).
Executed in the State of California.`;
        }

        function copyAttestation(btn) {
            const text = document.getElementById('attestationBox').innerText;
            copyText(text, btn);
        }

        // Lien Penalty, Interest & Costs Calculator (LC § 4603.2(b) & LC § 4622)
        function updateLienPenaltyCalc() {
            const txEl = document.getElementById('lienTxPrincipal');
            if (!txEl) return;
            const txPrincipal = parseFloat(txEl.value) || 0;
            const mlPrincipal = parseFloat(document.getElementById('lienMlPrincipal')?.value) || 0;
            const daysDelayed = parseInt(document.getElementById('lienDaysDelayed')?.value, 10) || 0;
            const costsAmt = parseFloat(document.getElementById('lienCostsAmt')?.value) || 1650;
            const includeFilingFee = document.getElementById('lienIncludeFilingFee')?.checked !== false;

            const txIncrease15 = txPrincipal * 0.15;
            const txInterest10 = txPrincipal * 0.10 * (daysDelayed / 365.0);
            const mlPenalty10 = mlPrincipal * 0.10;
            const mlInterest7 = mlPrincipal * 0.07 * (daysDelayed / 365.0);
            const filingFee = includeFilingFee ? 150.00 : 0.00;

            const grandTotal = txPrincipal + txIncrease15 + txInterest10 + mlPrincipal + mlPenalty10 + mlInterest7 + costsAmt + filingFee;

            const totalEl = document.getElementById('lienTotalRecoveryDisplay');
            if (totalEl) {
                totalEl.innerText = '$' + grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            }

            const bdEl = document.getElementById('lienPenaltyBreakdown');
            if (bdEl) {
                bdEl.innerHTML = `
                    <div style="display: flex; justify-content: space-between;"><span>Treatment OMFS Principal:</span><strong>$${txPrincipal.toFixed(2)}</strong></div>
                    <div style="display: flex; justify-content: space-between; color: var(--accent-green);"><span>+ 15% Statutory Increase (LC § 4603.2(b)):</span><strong>+$${txIncrease15.toFixed(2)}</strong></div>
                    <div style="display: flex; justify-content: space-between; color: var(--accent-green);"><span>+ 10% p.a. Treatment Interest (${daysDelayed} days):</span><strong>+$${txInterest10.toFixed(2)}</strong></div>
                    ${mlPrincipal > 0 ? `
                    <div style="display: flex; justify-content: space-between; margin-top: 0.35rem;"><span>Med-Legal OMFS Principal:</span><strong>$${mlPrincipal.toFixed(2)}</strong></div>
                    <div style="display: flex; justify-content: space-between; color: var(--accent-green);"><span>+ 10% Med-Legal Penalty (LC § 4622(a)(1)):</span><strong>+$${mlPenalty10.toFixed(2)}</strong></div>
                    <div style="display: flex; justify-content: space-between; color: var(--accent-green);"><span>+ 7% p.a. Med-Legal Interest (${daysDelayed} days):</span><strong>+$${mlInterest7.toFixed(2)}</strong></div>
                    ` : ''}
                    <div style="display: flex; justify-content: space-between; margin-top: 0.35rem;"><span>LC § 5813 Litigation Costs & Fees:</span><strong>+$${costsAmt.toFixed(2)}</strong></div>
                    ${filingFee > 0 ? `<div style="display: flex; justify-content: space-between;"><span>LC § 4903.07 Lien Filing Fee:</span><strong>+$${filingFee.toFixed(2)}</strong></div>` : ''}
                `;
            }

            const prayerEl = document.getElementById('lienPrayerBox');
            if (prayerEl) {
                const lines = [
                    `WHEREFORE, Lien Claimant respectfully prays for the following:`,
                    `1. Full reimbursement for Medical Treatment according to the OMFS in the amount of $${txPrincipal.toFixed(2)};`,
                    `2. Medical Treatment statutory increase of 15% pursuant to Labor Code § 4603.2(b)(2) in the amount of $${txIncrease15.toFixed(2)};`,
                    `3. Statutory Interest at 10% per annum pursuant to Labor Code § 4603.2(b)(2) (${daysDelayed} days = $${txInterest10.toFixed(2)});`
                ];
                if (mlPrincipal > 0) {
                    lines.push(`4. Full reimbursement of Medical-Legal Services according to the OMFS in the amount of $${mlPrincipal.toFixed(2)}, plus mandatory 10% penalty ($${mlPenalty10.toFixed(2)}) and 7% interest per annum ($${mlInterest7.toFixed(2)}) pursuant to Labor Code § 4622(a)(1);`);
                }
                lines.push(`${mlPrincipal > 0 ? '5' : '4'}. Lien Claimant be awarded costs and sanctions in the amount of $${costsAmt.toFixed(2)} pursuant to Labor Code § 5813 and 8 CCR §§ 10421, 10786(i);`);
                if (filingFee > 0) {
                    lines.push(`${mlPrincipal > 0 ? '6' : '5'}. Lien Claimant be awarded reimbursement of its lien filing fee in the amount of $150.00.`);
                }
                lines.push(`TOTAL STATUTORY DEMAND: $${grandTotal.toFixed(2)}`);
                prayerEl.innerText = lines.join('\n');
            }
        }

        function copyLienPrayer(btn) {
            const text = document.getElementById('lienPrayerBox')?.innerText || '';
            copyText(text, btn);
        }

        function copyFromBtn(btn) {
            if (!btn) return;
            const txt = btn.getAttribute('data-cite');
            copyText(txt, btn);
        }

        function copyText(txt, btn) {
            if (!txt) return;
            if (typeof checkFeatureAccess === 'function' && !checkFeatureAccess('copy_paste', '1-Click Pleading & Citation Copy')) {
                return;
            }

            let success = false;
            // Primary method: invisible textarea + execCommand (works 100% reliably in local file:/// and iframe contexts)
            try {
                const ta = document.createElement('textarea');
                ta.value = txt;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.top = '-9999px';
                ta.style.left = '-9999px';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                success = document.execCommand('copy');
                document.body.removeChild(ta);
            } catch (e) {
                success = false;
            }

            // Secondary method: navigator.clipboard API fallback
            if (!success && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => {
                    showCopyFeedback(btn, txt);
                }).catch(() => {
                    prompt('Copy citation manually:', txt);
                });
                return;
            }

            showCopyFeedback(btn, txt);
        }

        function showCopyFeedback(btn, txt) {
            if (btn) {
                const origHtml = btn.getAttribute('data-orig-html') || btn.innerHTML;
                if (!btn.getAttribute('data-orig-html')) {
                    btn.setAttribute('data-orig-html', origHtml);
                }
                btn.innerHTML = '<span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">check</span> Copied!';
                btn.classList.add('copied');
                
                setTimeout(() => {
                    btn.innerHTML = btn.getAttribute('data-orig-html') || '<span class="material-symbols-outlined" style="font-size: 0.85rem; vertical-align: -1px; margin-right: 3px;">content_copy</span> Copy Cite';
                    btn.classList.remove('copied');
                }, 2200);
            }

            showToast('Copied to clipboard: ' + (txt.length > 55 ? txt.substring(0, 55) + '...' : txt));
        }

        function showToast(msg) {
            let t = document.getElementById('toastNotification');
            if (!t) {
                t = document.createElement('div');
                t.id = 'toastNotification';
                t.className = 'toast-notification';
                document.body.appendChild(t);
            }
            t.innerHTML = msg;
            t.classList.add('show');
            clearTimeout(window.__toastTimeout);
            window.__toastTimeout = setTimeout(() => {
                t.classList.remove('show');
            }, 2600);
        }
