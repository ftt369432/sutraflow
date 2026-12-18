// Med-Legal 2026 Master Suite - Trial Manual Template Part 1 (Sections 1-4 & Striker) (<500 Lines)
window.TRIAL_MANUAL_PART1_HTML = `
                <!-- Print-Only Treatise Title Header -->
                <div class="print-only-header">
                    <h1 style="font-size: 18pt; margin: 0 0 4pt 0; font-family: 'Cinzel', Georgia, serif;">THE CALIFORNIA WCAB TRIAL ATTORNEY MASTER MANUAL & BENCH WALKTHROUGH</h1>
                    <div style="font-size: 10.5pt; font-weight: bold;">Evidentiary Objections, Witness Control, Shutting Down Bill Reviewers, Policing the Record & Closing Summaries</div>
                    <div style="font-size: 9pt; margin-top: 4pt;">2026 California Workers' Compensation Litigation Edition • Labor Code §§ 5502, 5708, 5709 • 8 CCR §§ 10670, 10787 • California Evidence Code</div>
                </div>

                <!-- Hero Banner (Screen) -->
                <div class="hero-banner no-print-manual">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1.25rem;">
                        <div style="flex: 1; min-width: 300px;">
                            <div style="display: inline-flex; align-items: center; gap: 0.4rem; background: rgba(212, 175, 55, 0.15); border: 1px solid rgba(212, 175, 55, 0.4); color: var(--gold-light); padding: 0.25rem 0.65rem; border-radius: 4px; font-size: 0.72rem; font-weight: 700; margin-bottom: 0.6rem; text-transform: uppercase; letter-spacing: 0.8px;">
                                <span class="material-symbols-outlined" style="font-size: 0.9rem;">gavel</span> Courtroom Bench Manual & Automated Exhibit Striker
                            </div>
                            <h1>California WCAB Trial Attorney Master Manual</h1>
                            <p>Complete courtroom playbook covering Evidence Code incorporation, striking unlisted defense exhibits, policing the Judge's Minutes of Hearing, controlling witnesses under <strong>Evid. Code § 766</strong>, confining <strong>Defense Bill Reviewers</strong> strictly to fee schedule arithmetic under <strong>Evid. Code §§ 720 & 801</strong>, and auditing post-trial Summaries of Evidence.</p>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 0.5rem; min-width: 240px;">
                            <button class="btn btn-primary" onclick="printTrialManualOnly()" style="justify-content: center;">
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">print</span> Print / Save Manual to PDF
                            </button>
                            <button class="btn btn-secondary" onclick="jumpToTrialSection('sec-striker')" style="justify-content: center; border-color: var(--gold); color: var(--gold-light);">
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">bolt</span> Live Defense Exhibit Striker
                            </button>
                            <button class="btn btn-secondary" onclick="window.open('WCAB_TRIAL_EVIDENTIARY_OBJECTIONS_MATRIX.html', '_blank')" style="justify-content: center; border-color: var(--gold); color: var(--gold-light);">
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">table_chart</span> Objections Matrix & Field Table
                            </button>
                            <button class="btn btn-secondary" onclick="window.open('LIEN_CLAIMANT_TRIAL_WALKTHROUGH_CHEATSHEET.html', '_blank')" style="justify-content: center; border-color: var(--blue); color: #bae6fd;">
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">rule</span> Lien Trial Walkthrough Cheat Sheet
                            </button>
                            <button class="btn btn-secondary" onclick="openChapterReader('ch116')" style="justify-content: center;">
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">menu_book</span> Open Division XIII Reader
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Quick Filter Pills (Screen) -->
                <div class="omni-filter-bar no-print-manual">
                    <button class="filter-pill active" onclick="filterTrialManual('all', this)">All 10 Sections (Full Manual)</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-striker', this)">⚡ Live Exhibit Striker</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-4', this)">🛡️ 12 Golden Exhibit Objections</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-6', this)">🛑 Shutting Down Bill Reviewers (Voir Dire + 7 Tricks)</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-2', this)">🚫 Unlisted Defense Exhibits (PTCS)</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-3', this)">⚖️ Policing the Judge & Record (MOH)</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-5', this)">🎯 Cross-Exam & § 766 Control</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-8', this)">📝 Closing Summaries & SOE Audit</button>
                    <button class="filter-pill" onclick="filterTrialManual('sec-10', this)">📋 Pull-Out Cheatsheets</button>
                </div>

                <div class="trial-manual-container">

                    <!-- MASTER TABLE OF CONTENTS -->
                    <div class="trial-section-block" id="sec-toc" data-manual-sec="all">
                        <div class="trial-section-header">
                            <h2><span class="material-symbols-outlined" style="vertical-align: -3px; margin-right: 6px;">toc</span> Master Table of Contents</h2>
                            <span class="badge-new">10 Courtroom Sections • Ch. 116–125</span>
                        </div>
                        <div class="trial-toc-grid">
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-1')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 1 • EVIDENTIARY PARADOX</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Why Evidence Code Rules Control Despite LC §§ 5708–5709 (Due Process, Substantial Evidence, Privileges)</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-2')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 2 • PRE-TRIAL & MSC VIGILANCE</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Watching Defense Counsel for Unlisted Exhibits, Catch-All Reservations & Post-MSC Supplementation</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-3')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 3 • POLICING THE JUDGE & RECORD</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Forcing PTCS Issues into the MOH (*Hamilton*), Going On the Record (8 CCR § 10787) & Offers of Proof</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-4')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 4 • 12 GOLDEN EXHIBIT OBJECTIONS</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Standard Documentary Objections, Foundation Checklists & Defeating "Goes to Weight, Not Admissibility"</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-5')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 5 • WITNESS CONTROL ON THE STAND</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Direct Exam (*Garza*), 7 Iron Rules of Cross-Examination & Evid. Code § 766 Non-Responsive Strikes</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-6')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 6 • SHUTTING DOWN BILL REVIEWERS</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Mandatory Evid. Code § 720 Voir Dire Script + 7 Concrete Examples of Bill Reviewer Tricks & Strikes</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-7')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 7 • 20 SPOKEN TRIAL OBJECTIONS</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Rapid-Fire Courtroom Matrix for Hearsay, Foundation, Speculation, Legal Conclusions & Narrative</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-8')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 8 • CLOSING SUMMARIES & SOE AUDIT</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Opening Stipulations Dictation, Post-Trial Brief Architecture, Proposed F&A & Auditing the Judge's SOE</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-9')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 9 • RECONSIDERATION VS. REMOVAL</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">The 25-Day Post-Trial War (LC § 5900 Final Orders vs. LC § 5310 Interlocutory Evidentiary Rulings)</span>
                            </div>
                            <div class="trial-toc-card" onclick="jumpToTrialSection('sec-10')">
                                <strong style="color: var(--gold-light); font-size: 0.85rem;">SECTION 10 • PULL-OUT BENCH CHEATSHEETS</strong>
                                <span style="font-size: 0.8rem; color: var(--text-secondary);">Trial Day Master Checklist & 60-Second Spoken Emergency Scripts for the Counsel Table</span>
                            </div>
                        </div>
                    </div>

                    <!-- INTERACTIVE LIVE DEFENSE EXHIBIT STRIKER -->
                    <div class="striker-panel no-print-manual" id="sec-striker" data-manual-sec="sec-striker">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                            <div>
                                <div style="display: flex; align-items: center; gap: 0.5rem;">
                                    <span class="material-symbols-outlined" style="color: var(--gold); font-size: 1.5rem;">bolt</span>
                                    <h2 style="font-family: 'Cinzel', serif; color: var(--gold-light); margin: 0; font-size: 1.35rem;">Interactive Defense Exhibit Striker & Motion in Limine Generator</h2>
                                </div>
                                <p style="color: var(--text-secondary); font-size: 0.85rem; margin-top: 0.35rem;">Paste Defendant's Pre-Trial Conference Statement (PTCS) exhibit list below. The engine automatically detects evidentiary defects and generates verbatim courtroom objections plus a copy-ready Motion in Limine.</p>
                            </div>
                            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                                <button class="btn btn-secondary" onclick="loadSampleDefenseExhibits()">
                                    <span class="material-symbols-outlined" style="font-size: 0.95rem;">playlist_add</span> Load Sample Defense Exhibits
                                </button>
                                <button class="btn btn-primary" onclick="runLiveExhibitStriker()">
                                    <span class="material-symbols-outlined" style="font-size: 0.95rem;">gavel</span> Strike Defense Exhibits
                                </button>
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 260px; gap: 1rem; align-items: start;">
                            <div>
                                <label style="font-size: 0.78rem; font-weight: 700; color: var(--gold-light); text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 0.4rem;">Defendant's Listed / Proffered Exhibits (One per line):</label>
                                <textarea id="strikerInput" class="striker-textarea" placeholder="Exhibit A: PQME Report of Dr. John Smith dated 10/25/2026 (served after MSC)&#10;Exhibit B: Sub Rosa Surveillance Video taken 08/14/2026 (withheld from PTCS)&#10;Exhibit C: Bill Review Audit / Retrospective Fee Analysis by Jane Doe, CPC&#10;Exhibit D: Any and all medical records from Kaiser Permanente..."></textarea>
                            </div>
                            <div style="display: flex; flex-direction: column; gap: 0.85rem; background: rgba(0,0,0,0.25); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                                <div class="form-group">
                                    <label style="font-size: 0.78rem; color: var(--text-secondary);">MSC Discovery Cutoff Date (Optional)</label>
                                    <input type="date" id="strikerMscDate" value="2026-09-15" style="padding: 0.55rem; font-size: 0.85rem;">
                                </div>
                                <div style="font-size: 0.76rem; color: var(--text-muted); line-height: 1.45;">
                                    <strong style="color: var(--gold-light);">Active Detection Rules:</strong><br>
                                    • LC § 5502(d)(3) Post-MSC Cutoff<br>
                                    • 8 CCR § 10670 Catch-All / Unlisted<br>
                                    • <em>Hardesty</em> Sub Rosa Ambush<br>
                                    • <em>Hegglin / Escobedo</em> Medical Defects<br>
                                    • LC § 4062.2 / <em>Batten</em> Private Expert<br>
                                    • Evid. Code §§ 720, 801 Bill Review<br>
                                    • <em>Dubon II</em> Untimely UR<br>
                                    • <em>Brodie</em> Unapportioned Prior Records
                                </div>
                            </div>
                        </div>

                        <div id="strikerOutputContainer" style="display: none; flex-direction: column; gap: 1.25rem; border-top: 1px solid var(--border); padding-top: 1.25rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                                <h3 style="font-family: 'Cinzel', serif; color: var(--accent-green); margin: 0; font-size: 1.1rem;" id="strikerSummaryHeading">Forensic Audit Results</h3>
                                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                                    <button class="btn btn-secondary" onclick="saveCurrentStrikeSheetToNotebook()" style="border-color: var(--gold); color: var(--gold-light);">
                                        <span class="material-symbols-outlined" style="font-size: 0.95rem;">bookmark_add</span> Save to Trial Notebook
                                    </button>
                                    <button class="btn btn-secondary" onclick="exportStrikeSheetMarkdown()">
                                        <span class="material-symbols-outlined" style="font-size: 0.95rem;">download</span> Download .MD Motion
                                    </button>
                                    <button class="btn btn-primary" onclick="copyText(document.getElementById('strikerMotionBox').innerText, this)">
                                        <span class="material-symbols-outlined" style="font-size: 0.95rem;">content_copy</span> Copy Motion in Limine
                                    </button>
                                </div>
                            </div>
                            <div id="strikerCardsGrid" class="card-grid"></div>
                            <div>
                                <div class="section-label">Generated Motion in Limine / Trial Brief Section (Copy-Ready for 28-Line Pleading):</div>
                                <div id="strikerMotionBox" class="pleading-box" style="max-height: 340px; overflow-y: auto;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- SECTION 1: THE EVIDENTIARY PARADOX -->
                    <div class="trial-section-block" id="sec-1" data-manual-sec="sec-1">
                        <div class="trial-section-header">
                            <h2>Section 1: The Evidentiary Paradox in Workers' Compensation</h2>
                            <span class="badge-new">LC §§ 5708–5709 • Evid. Code § 910</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.92rem;">In every California WCAB courtroom, defense attorneys and hurried Judges repeat the same cliché: <em>"Counsel, the technical rules of evidence do not apply in workers' compensation under Labor Code §§ 5708 and 5709."</em> <strong>That statement is a trap for the untrained and a weapon for the master trial attorney.</strong></p>

                        <table class="trial-table">
                            <thead>
                                <tr>
                                    <th>Evidentiary Pillar</th>
                                    <th>Controlling Statute / Precedent</th>
                                    <th>How the Evidence Code Binds the WCJ</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><strong>1. Constitutional Procedural Due Process</strong></td>
                                    <td>U.S. Const. Amend. XIV; Cal. Const. art. I, § 7; <em>Pence v. IAC</em> (1965) 63 Cal.2d 48; <em>Hegglin v. WCAB</em> (1971) 4 Cal.3d 162</td>
                                    <td>Relaxation of technical rules <strong>never</strong> permits denial of fundamental due process: notice, opportunity to be heard, right to cross-examine authors of reports, and right to rebut adverse evidence.</td>
                                </tr>
                                <tr>
                                    <td><strong>2. The Substantial Evidence Mandate</strong></td>
                                    <td>LC § 5952(d); <em>LeVesque v. WCAB</em> (1970) 1 Cal.3d 627; <em>Skip Fordyce, Inc. v. WCAB</em> (1983) 149 Cal.App.3d 915</td>
                                    <td>While uncorroborated hearsay may be physically admitted into the file, an Award or finding <strong>cannot</strong> rest on speculative, conjectural, or untrustworthy hearsay. Evidence Code foundations (Evid. Code §§ 702, 720, 801, 1400) determine whether an exhibit has any probative weight.</td>
                                </tr>
                                <tr>
                                    <td><strong>3. Statutory Privileges Apply 100% Strictly</strong></td>
                                    <td><strong>Cal. Evid. Code § 910(a)</strong>; LC § 4055.2; <em>Allison v. WCAB</em> (1999) 72 Cal.App.4th 654</td>
                                    <td>Evidence Code Division 8 privileges (Attorney-Client § 954, Work Product CCP § 2018.030, Physician-Patient § 994, Psychotherapist-Patient § 1014) apply with <strong>full force</strong> in WCAB proceedings. LC § 5708 cannot override Evid. Code § 910.</td>
                                </tr>
                                <tr>
                                    <td><strong>4. Express Labor Code & 8 CCR Exclusionary Bars</strong></td>
                                    <td>LC § 5502(d)(3); LC §§ 4061(i), 4062.2; LC § 4610; 8 CCR §§ 10635, 10670</td>
                                    <td>Where the Legislature enacted a specific admissibility bar (MSC cutoff, privately retained medical reports, untimely UR, unserved sub rosa), Labor Code § 5709 <strong>cannot</strong> be used to forgive the violation.</td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="spoken-script-box">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                                <strong style="color: var(--accent-green); font-size: 0.8rem; text-transform: uppercase;">🔊 Verbatim Bench Rebuttal When Judge Cites LC § 5708 / § 5709:</strong>
                                <button class="copy-btn" data-cite="Your Honor, while Labor Code sections 5708 and 5709 relax technical common-law rules of evidence, they do not override mandatory statutory exclusionary bars under Labor Code section 5502(d)(3) and 8 CCR section 10670, nor do they permit a finding to rest on unauthenticated, speculative, or non-substantial evidence under LeVesque v. WCAB (1970) 1 Cal.3d 627 and Skip Fordyce, Inc. v. WCAB (1983) 149 Cal.App.3d 915." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                            </div>
                            <em>"Your Honor, while Labor Code §§ 5708 and 5709 relax technical common-law rules of evidence, they do not override mandatory statutory exclusionary bars under Labor Code § 5502(d)(3) and 8 CCR § 10670, nor do they permit a finding to rest on unauthenticated, speculative, or non-substantial evidence under LeVesque v. WCAB (1970) 1 Cal.3d 627 and Skip Fordyce, Inc. v. WCAB (1983) 149 Cal.App.3d 915."</em>
                        </div>
                    </div>

                    <!-- SECTION 2: PRE-TRIAL & MSC VIGILANCE -->
                    <div class="trial-section-block" id="sec-2" data-manual-sec="sec-2">
                        <div class="trial-section-header">
                            <h2>Section 2: Pre-Trial & MSC Vigilance — Stopping Unlisted Defense Exhibits</h2>
                            <span class="badge-new">LC § 5502(d)(3) • 8 CCR § 10670</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.92rem;">Under <strong>Labor Code § 5502(d)(3)</strong>, discovery closes on the date of the Mandatory Settlement Conference (MSC). Evidence not disclosed on the Pre-Trial Conference Statement (PTCS) and served prior to the MSC is <strong>inadmissible</strong> unless the proponent proves that the evidence was unavailable and could not have been discovered in the exercise of <strong>due diligence</strong> prior to the MSC.</p>

                        <table class="trial-table">
                            <thead>
                                <tr>
                                    <th>Defense Exhibit Dirty Trick</th>
                                    <th>How It Happens at MSC / Trial</th>
                                    <th>Your Immediate Strike Protocol</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><strong>Trick 1: Slipping Unlisted Exhibits Into EAMS Before Trial</strong></td>
                                    <td>Defense uploads a new exhibit packet into EAMS 48 hours before trial containing documents that were <strong>never listed on the MSC PTCS</strong>, hoping the WCJ will batch-admit "Defendant's Exhibits A through M."</td>
                                    <td>Compare every single EAMS upload against the signed MSC PTCS line-by-line before walking into the courtroom. Object before the WCJ dictates exhibit numbers: <em>"Exhibit G was never listed on the MSC PTCS. Move to strike under LC § 5502(d)(3) and 8 CCR § 10670."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Trick 2: Page-Stuffing Inside a Listed Exhibit</strong></td>
                                    <td>Defense lists <em>"Exhibit B: Subpoenaed Records from Kaiser (42 pages)"</em> at the MSC, then uploads a 190-page PDF at trial containing new post-MSC records or unserved surveillance summaries buried on page 140.</td>
                                    <td>Audit the page count and date range of every defense exhibit PDF against the PTCS description. Move to strike all pages not specifically identified by author and date under <strong>8 CCR § 10670(b)(1)</strong>.</td>
                                </tr>
                                <tr>
                                    <td><strong>Trick 3: Omnibus "Catch-All" Reservations</strong></td>
                                    <td>Defense writes on the PTCS: <em>"Any and all medical records, subpoenaed records, UR determinations, EORs, and impeachment exhibits."</em></td>
                                    <td>Strike at the MSC AND at trial. Under <strong>8 CCR § 10670(b)(1)–(2)</strong>, every exhibit must be listed individually by author, date, and description. Omnibus catch-all listings are legally void.</td>
                                </tr>
                                <tr>
                                    <td><strong>Trick 4: The "Impeachment" Sub Rosa Ambush</strong></td>
                                    <td>Defense hides surveillance video from the PTCS claiming it is "privileged impeachment evidence" until after Applicant testifies on direct.</td>
                                    <td>Strike under <strong>8 CCR § 10635</strong> and <em>Hardesty v. McCord & Holdren</em> (1976) 41 Cal.Comp.Cases 111 (En Banc). Surveillance video is discoverable evidence subject to mandatory disclosure at the MSC under LC § 5502(d)(3).</td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="spoken-script-box">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                                <strong style="color: var(--accent-green); font-size: 0.8rem; text-transform: uppercase;">🔊 Verbatim Objection to Unlisted / Post-MSC Defense Exhibit:</strong>
                                <button class="copy-btn" data-cite="Your Honor, Applicant objects and moves to exclude Defendant's proffered Exhibit pursuant to Labor Code section 5502(d)(3), 8 CCR section 10670, San Bernardino Community Hospital v. WCAB (McClanahan) (1999) 74 Cal.App.4th 928, and County of Sacramento v. WCAB (Tuckerman) (1999) 69 Cal.App.4th 726. Discovery closed at the MSC. This document was not listed by author and date on the Pre-Trial Conference Statement, and Defendant cannot establish that this document was unavailable despite the exercise of due diligence prior to the MSC." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                            </div>
                            <em>"Your Honor, Applicant objects and moves to exclude Defendant's proffered Exhibit pursuant to Labor Code § 5502(d)(3), 8 CCR § 10670, San Bernardino Community Hospital v. WCAB (McClanahan) (1999) 74 Cal.App.4th 928, and County of Sacramento v. WCAB (Tuckerman) (1999) 69 Cal.App.4th 726. Discovery closed at the MSC. This document was not listed by author and date on the Pre-Trial Conference Statement, and Defendant cannot establish that this document was unavailable despite the exercise of due diligence prior to the MSC."</em>
                        </div>
                    </div>

                    <!-- SECTION 3: POLICING THE JUDGE & PROTECTING THE RECORD -->
                    <div class="trial-section-block" id="sec-3" data-manual-sec="sec-3">
                        <div class="trial-section-header">
                            <h2>Section 3: Policing the Judge & Protecting the Appellate Record</h2>
                            <span class="badge-new">Hamilton • 8 CCR §§ 10787, 10788 • Evid. Code § 354</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.92rem;">Under <em>Hamilton v. Lockheed Corp.</em> (2001) 66 Cal.Comp.Cases 473 (En Banc), the WCAB and the Court of Appeal can only review what is formally inside the <strong>Minutes of Hearing (MOH)</strong>, the <strong>Summary of Evidence (SOE)</strong>, and the admitted/marked exhibit record. If a Judge leaves an issue or objection off the record during pre-trial chamber discussions, <strong>it never happened on appeal</strong>.</p>

                        <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));">
                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-old">TRAP 1</span>
                                    <span class="badge-new">Hamilton v. Lockheed (2001)</span>
                                </div>
                                <div class="rule-title">Judge Omits a PTCS Issue When Dictating the MOH</div>
                                <div class="rule-hammer">Judges frequently streamline trials by leaving out penalty issues (LC § 5814), attorney's fees (LC § 5814.5), body parts, or evidentiary motions that were raised on the MSC PTCS. If an issue is omitted from the MOH "Issues" list at trial, it is deemed <strong>waived or deferred</strong>.</div>
                                <div class="spoken-script-box" style="font-size: 0.82rem;">
                                    <em>"Your Honor, before we conclude the reading of the Stipulations and Issues into the Minutes of Hearing, Applicant respectfully requests that the record reflect Issue No. [X] from page [Y] of the MSC Pre-Trial Conference Statement—specifically [state exact issue]. Under Hamilton v. Lockheed Corp. (2001) 66 Cal.Comp.Cases 473 (En Banc), Applicant does not waive or defer that issue."</em>
                                </div>
                                <div class="rule-footer">
                                    <span>LC § 5313; 8 CCR § 10787</span>
                                    <button class="copy-btn" data-cite="Your Honor, before we conclude the reading of the Stipulations and Issues into the Minutes of Hearing, Applicant respectfully requests that the record reflect all issues raised on the MSC Pre-Trial Conference Statement. Under Hamilton v. Lockheed Corp. (2001) 66 Cal.Comp.Cases 473 (En Banc), Applicant does not waive or defer that issue." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-old">TRAP 2</span>
                                    <span class="badge-new">8 CCR § 10787(c)</span>
                                </div>
                                <div class="rule-title">Off-the-Record Chamber Rulings & Pressuring Concessions</div>
                                <div class="rule-hammer">Before calling the court reporter, a WCJ may hold an informal conference and say: <em>"I'm not going to let you pursue that issue, and I'm letting Defense's late report in."</em> Never accept an off-the-record evidentiary ruling.</div>
                                <div class="spoken-script-box" style="font-size: 0.82rem;">
                                    <em>"Your Honor, I respect the Court's informal indication, but to preserve my client's appellate rights under Labor Code § 5904 and 8 CCR § 10787, I respectfully request that we go on the stenographic record with the court reporter so that I may formally state my objection, make a brief Offer of Proof under Evidence Code § 354, and obtain a formal ruling in the Minutes of Hearing."</em>
                                </div>
                                <div class="rule-footer">
                                    <span>8 CCR § 10787; LC § 5708</span>
                                    <button class="copy-btn" data-cite="Your Honor, to preserve my client's appellate rights under Labor Code section 5904 and 8 CCR section 10787, I respectfully request that we go on the stenographic record with the court reporter so that I may formally state my objection, make an Offer of Proof under Evidence Code section 354, and obtain a formal ruling in the Minutes of Hearing." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-old">TRAP 3</span>
                                    <span class="badge-new">Evid. Code § 354; 8 CCR § 10670</span>
                                </div>
                                <div class="rule-title">Excluded Evidence Disappearing from EAMS</div>
                                <div class="rule-hammer">If the WCJ excludes one of <em>your</em> exhibits or bars one of your witnesses, the WCAB Commissioners on Reconsideration cannot see the document unless it is marked <strong>"For Identification Only"</strong>, and cannot evaluate excluded testimony without a formal <strong>Offer of Proof</strong> under Evidence Code § 354(a).</div>
                                <div class="spoken-script-box" style="font-size: 0.82rem;">
                                    <em>"Your Honor, in light of the Court's ruling excluding Applicant's Exhibit [X], Applicant requests that Exhibit [X] remain marked FOR IDENTIFICATION ONLY in the EAMS record for appellate review. Further, pursuant to Evidence Code § 354(a), Applicant makes the following Offer of Proof as to what the excluded witness would have testified to: [state substance, purpose, and relevance]."</em>
                                </div>
                                <div class="rule-footer">
                                    <span>Evid. Code § 354(a); Hamilton</span>
                                    <button class="copy-btn" data-cite="Your Honor, in light of the Court's ruling excluding Applicant's Exhibit, Applicant requests that the exhibit remain marked FOR IDENTIFICATION ONLY in the EAMS adjudication file for appellate review, and pursuant to Evidence Code section 354(a), Applicant makes a formal Offer of Proof on the record." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-old">PRE-TRIAL SHIELD</span>
                                    <span class="badge-new">8 CCR § 10788 (formerly § 10453)</span>
                                </div>
                                <div class="rule-title">Automatic Reassignment of the Trial Judge</div>
                                <div class="rule-hammer">Each party is entitled to <strong>one automatic peremptory reassignment</strong> of a regular Trial Judge. If assigned at the MSC while appearing in person, you must challenge <strong>immediately orally on the record</strong> before leaving the MSC room. If assigned by mail notice of trial, you have <strong>5 days (+5 calendar days for mail under 8 CCR § 10605)</strong>.</div>
                                <div class="spoken-script-box" style="font-size: 0.82rem;">
                                    <em>"Your Honor, pursuant to 8 CCR § 10788, Applicant exercises their right to an automatic reassignment of the trial judge on the record at the conclusion of this Mandatory Settlement Conference."</em>
                                </div>
                                <div class="rule-footer">
                                    <span>8 CCR § 10788; LC § 5310</span>
                                    <button class="copy-btn" data-cite="Pursuant to 8 CCR section 10788, Applicant timely exercises the statutory right to an automatic reassignment of the Workers' Compensation Administrative Law Judge." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Script</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- SECTION 4: THE 12 GOLDEN DOCUMENTARY OBJECTIONS -->
                    <div class="trial-section-block" id="sec-4" data-manual-sec="sec-4">
                        <div class="trial-section-header">
                            <h2>Section 4: The 12 Golden Documentary Objections & Defeating "Weight vs. Admissibility"</h2>
                            <span class="badge-new">12 Evidentiary Shields • Verbatim Scripts</span>
                        </div>

                        <div class="trap-alert-box">
                            <strong>⚡ HOW TO DEFEAT THE JUDGE'S "IT GOES TO WEIGHT, NOT ADMISSIBILITY" BRUSH-OFF:</strong><br>
                            When a Judge says, <em>"I'm going to admit it and your objection will go to the weight,"</em> use the <strong>2-Tier Pivot</strong>:<br>
                            • <strong>Tier 1 (Jurisdictional / Statutory Bar):</strong> If the objection is based on LC § 5502(d)(3) (post-MSC cutoff), LC § 4062.2 / <em>Batten</em> (privately retained expert), <em>Dubon II</em> (untimely UR), or 8 CCR § 10635 / <em>Hardesty</em> (withheld surveillance), respectfully stand firm: <em>"Your Honor, this is an express statutory bar to admissibility, not a discretionary weight issue. Admitting a barred report violates statutory mandate."</em><br>
                            • <strong>Tier 2 (Substantial Evidence Defect):</strong> If the Judge admits a flawed medical report or bill review over your objection, lock in the record: <em>"Your Honor, please note Applicant's formal objection in the Minutes of Hearing that Exhibit [X] fails to constitute substantial evidence under Hegglin v. WCAB (1971) 4 Cal.3d 162, Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc), and Evidence Code § 801, and cannot legally support a finding of fact under Labor Code § 5952(d)."</em>
                        </div>

                        <div class="card-grid" id="goldenObjectionsGrid">
                            <!-- Populated via JS from GOLDEN_OBJECTIONS_DATA -->
                        </div>
                    </div>

`;
