// Med-Legal 2026 Master Suite - Trial Manual & Live Defense Exhibit Striker Engine (<500 Lines)

const GOLDEN_OBJECTIONS_DATA = [
    {
        num: "OBJECTION 01",
        code: "LC § 5502(d)(3); 8 CCR § 10670",
        title: "Post-MSC Discovery Cutoff & Unlisted PTCS Exhibit",
        case: "San Bernardino Comm. Hosp. v. WCAB (McClanahan) (1999) 74 Cal.App.4th 928; Tuckerman (1999) 69 Cal.App.4th 726",
        trigger: "Defense attempts to offer a document not listed on the MSC PTCS or obtained/served after the MSC without proving it was impossible to obtain earlier with due diligence.",
        script: "Your Honor, Applicant objects and moves to exclude this exhibit under Labor Code § 5502(d)(3), 8 CCR § 10670, McClanahan, and Tuckerman. Discovery closed at the MSC, and Defendant cannot show why this document could not have been obtained with due diligence prior to the MSC."
    },
    {
        num: "OBJECTION 02",
        code: "8 CCR § 10670(b)(1)–(2)",
        title: "Omnibus 'Catch-All' Exhibit Listing",
        case: "8 CCR § 10670; LC § 5502(d)(3)",
        trigger: "Defense lists 'Any and all medical records, subpoenaed records, UR determinations, or EORs' on the PTCS without specifying author and date.",
        script: "Your Honor, object and move to strike under 8 CCR § 10670(b)(1). Omnibus catch-all exhibit listings are legally void. Every documentary exhibit must be individually identified by author, date, and description on the Pre-Trial Conference Statement."
    },
    {
        num: "OBJECTION 03",
        code: "8 CCR § 10635; LC § 5502(d)(3)",
        title: "Withheld / Ambush Sub Rosa Surveillance Video",
        case: "Hardesty v. McCord & Holdren (1976) 41 Cal.Comp.Cases 111 (En Banc)",
        trigger: "Defense withholds sub rosa surveillance video or investigative reports until trial claiming 'impeachment privilege' or fails to show the video to the QME/AME prior to MSC.",
        script: "Your Honor, Applicant moves to exclude the surveillance video and investigator report under 8 CCR § 10635, LC § 5502(d)(3), and Hardesty v. McCord & Holdren (1976) 41 Cal.Comp.Cases 111 (En Banc). Surveillance is subject to mandatory disclosure at the MSC and cannot be used for trial by ambush."
    },
    {
        num: "OBJECTION 04",
        code: "LC §§ 4061(i), 4062.2, 4605",
        title: "Privately Retained Defense Medical Report / 'Record Review' Doctor",
        case: "Batten v. WCAB (2015) 241 Cal.App.4th 1009",
        trigger: "Defense offers a medical report or 'record review' from an outside physician who is neither the PTP, an MPN physician, an AME, nor a properly selected Panel QME.",
        script: "Your Honor, object and move to exclude this report as statutorily inadmissible under Labor Code §§ 4061(i) and 4062.2 and Batten v. WCAB (2015) 241 Cal.App.4th 1009. Privately retained medical reports obtained outside the QME/AME statute are strictly barred from evidence."
    },
    {
        num: "OBJECTION 05",
        code: "LC § 5952(d); Evid. Code § 801",
        title: "Non-Substantial Medical Report (Inaccurate History / Speculation)",
        case: "Hegglin v. WCAB (1971) 4 Cal.3d 162; Place v. WCAB (1970) 3 Cal.3d 372; Zemke v. WCAB (1968) 68 Cal.2d 794",
        trigger: "QME or PTP report relies on a false/incomplete factual history, fails to review diagnostic imaging or medical records, or states conclusions without 'how and why' reasoning.",
        script: "Your Honor, Applicant objects that this report fails to constitute substantial medical evidence under Hegglin v. WCAB (1971) 4 Cal.3d 162, Place v. WCAB (1970) 3 Cal.3d 372, and Evidence Code § 801(b) because it relies on an inadequate medical history and speculative conclusions."
    },
    {
        num: "OBJECTION 06",
        code: "LC § 4663(c); Evid. Code § 801",
        title: "Speculative Apportionment ('How and Why' Defect)",
        case: "Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc); Brodie v. WCAB (2007) 40 Cal.4th 1313",
        trigger: "Medical report apportions permanent disability to pathology, age, genetics, or prior injuries without explaining 'how and why' the non-industrial factor is causing present disability.",
        script: "Your Honor, Applicant objects to the apportionment opinion in this report under Labor Code § 4663 and Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc). The physician apportions to bare pathology without explaining how and why non-industrial factors cause present permanent disability."
    },
    {
        num: "OBJECTION 07",
        code: "LC § 4062.3(b), (e), (f)–(g); 8 CCR § 10625",
        title: "Ex Parte QME Communication / Bypass of 20-Day Record Service Rule",
        case: "Suon v. California Dairies (2018) 83 Cal.Comp.Cases 1803 (En Banc); Maxham v. CDCR (2017) 82 Cal.Comp.Cases 136 (En Banc); Alvarez v. WCAB (2010) 187 Cal.App.4th 575",
        trigger: "Defense sent medical or nonmedical records to the QME without serving Applicant 20 days in advance (LC § 4062.3(b)), or sent correspondence without a compliant Proof of Service (8 CCR § 10625; Craig v. Brown & Root), tainting the QME.",
        script: "Your Honor, Applicant moves to strike the QME report and requests a replacement QME panel under Labor Code § 4062.3(b), (e), and (g), Suon v. California Dairies (2018) 83 Cal.Comp.Cases 1803 (En Banc), and Maxham (2017) 82 Cal.Comp.Cases 136 (En Banc) due to Defendant's bypass of the mandatory 20-day prior service rule and/or impermissible ex parte communication."
    },
    {
        num: "OBJECTION 08",
        code: "LC § 4610; Evid. Code § 350",
        title: "Untimely or Defective Utilization Review (UR) Determination",
        case: "Dubon v. World Restoration, Inc. (Dubon II) (2014) 79 Cal.Comp.Cases 1298 (En Banc); Sandhagen (2008) 44 Cal.4th 230",
        trigger: "Defense offers an untimely UR denial (beyond 5 business days / 14 calendar days) or attempts to dispute medical necessity using a QME or bill reviewer instead of timely UR.",
        script: "Your Honor, object and move to exclude this UR determination as legally invalid under Labor Code § 4610 and Dubon II (2014) 79 Cal.Comp.Cases 1298 (En Banc), vesting the WCAB with jurisdiction to award the treatment based on substantial medical evidence."
    },
    {
        num: "OBJECTION 09",
        code: "Evid. Code §§ 720, 801, 1400; LC § 4622",
        title: "Unauthenticated / Incompetent Bill Review Audit & EOR Printouts",
        case: "Colamonico v. Secure Transportation (2019) 84 Cal.Comp.Cases 1059 (En Banc); Tapia v. Skill Master Staffing (2008) 73 Cal.Comp.Cases 1338 (En Banc)",
        trigger: "Defense offers a retrospective 'Bill Review Audit' by a coding vendor opining on legal defenses or medical necessity, or offers EORs without proof of timely 60-day service.",
        script: "Your Honor, object and move to strike this bill review audit under Evidence Code §§ 720, 801, 1200, and 1400, and Labor Code § 4622 / Colamonico (En Banc). A bill reviewer is incompetent to offer legal conclusions or medical necessity opinions, and unserved EORs waive all non-fee objections."
    },
    {
        num: "OBJECTION 10",
        code: "Evid. Code §§ 702, 1200, 1271",
        title: "Unsworn Employer Witness Statements & Adjuster Claim Notes",
        case: "Skip Fordyce, Inc. v. WCAB (1983) 149 Cal.App.3d 915; Palmer v. Hoffman (1943) 318 U.S. 109",
        trigger: "Defense offers unsworn written statements from supervisors/co-workers or internal adjuster diary notes prepared in anticipation of litigation without producing the declarant.",
        script: "Your Honor, object and move to exclude under Evidence Code §§ 702, 1200, and 1271, and Skip Fordyce (1983) 149 Cal.App.3d 915. Self-serving litigation witness statements and adjuster notes are not trustworthy business records and deny Applicant's due process right of cross-examination."
    },
    {
        num: "OBJECTION 11",
        code: "Evid. Code § 910(a); LC § 4055.2",
        title: "Overbroad Subpoenaed Records Violating Medical/Psych Privacy",
        case: "Allison v. WCAB (1999) 72 Cal.App.4th 654; Britt v. Superior Court (1978) 20 Cal.3d 844",
        trigger: "Defense dumps hundreds of pages of unrelated lifetime medical, gynecological, or psychiatric records into evidence that have no nexus to the claimed industrial body parts.",
        script: "Your Honor, object and move to strike under Evidence Code §§ 350, 352, 910(a), 994, and 1014, and Allison v. WCAB (1999) 72 Cal.App.4th 654. Unrelated medical records not tied to the body parts at issue violate constitutional privacy and statutory privilege."
    },
    {
        num: "OBJECTION 12",
        code: "Evid. Code §§ 350, 403; LC § 4663",
        title: "Prior Unrelated Claims / ISO ClaimSearch Printouts Without Medical Nexus",
        case: "Brodie v. WCAB (2007) 40 Cal.4th 1313; Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc)",
        trigger: "Defense offers ISO ClaimSearch printouts, prior EDEX printouts, or prior accident records that were never reviewed by a QME to establish valid apportionment.",
        script: "Your Honor, object under Evidence Code §§ 350 and 403 and Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc). Raw ISO printouts and prior claim records without a substantial medical opinion connecting them to current permanent disability are irrelevant and inadmissible."
    }
];

function initTrialManual() {
    const pane = document.getElementById('tab-trialmanual');
    if (pane && window.TRIAL_MANUAL_PART1_HTML && window.TRIAL_MANUAL_PART2_HTML) {
        pane.innerHTML = window.TRIAL_MANUAL_PART1_HTML + window.TRIAL_MANUAL_PART2_HTML + '\n</div>';
    }
    renderGoldenObjections();
}

function renderGoldenObjections() {
    const grid = document.getElementById('goldenObjectionsGrid');
    if (!grid) return;
    grid.innerHTML = GOLDEN_OBJECTIONS_DATA.map(o => `
        <div class="rule-card">
            <div class="rule-badge-row">
                <span class="badge-old" style="background: rgba(212, 175, 55, 0.2); color: var(--gold-light); border-color: var(--gold);">${o.num}</span>
                <span class="badge-new">${o.code}</span>
            </div>
            <div class="rule-title">${o.title}</div>
            <div style="font-size: 0.82rem; color: var(--text-secondary);"><strong>When Triggered:</strong> ${o.trigger}</div>
            <div class="spoken-script-box" style="font-size: 0.82rem;">
                <strong>🔊 Say on Record:</strong> <em>"${o.script}"</em>
            </div>
            <div class="rule-footer">
                <span style="max-width: 65%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtmlAttr(o.case)}">${o.case}</span>
                <button class="copy-btn" data-cite="${escapeHtmlAttr(o.script)}" onclick="copyFromBtn(this)">
                    <span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Objection
                </button>
            </div>
        </div>
    `).join('');
}

function filterTrialManual(secId, btn) {
    if (btn) {
        btn.parentElement.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
    }
    const blocks = document.querySelectorAll('#tab-trialmanual .trial-section-block, #tab-trialmanual .striker-panel');
    blocks.forEach(b => {
        if (secId === 'all') {
            b.style.display = 'flex';
        } else {
            b.style.display = (b.id === secId) ? 'flex' : 'none';
        }
    });
}

function jumpToTrialSection(secId) {
    switchTab('trialmanual');
    const allPill = document.querySelector('#tab-trialmanual .omni-filter-bar .filter-pill');
    filterTrialManual('all', allPill);
    setTimeout(() => {
        const el = document.getElementById(secId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            el.classList.remove('card-highlight-pulse');
            void el.offsetWidth;
            el.classList.add('card-highlight-pulse');
        }
    }, 60);
}

function printTrialManualOnly() {
    if (typeof checkFeatureAccess === 'function' && !checkFeatureAccess('trial_assistant', 'Printable WCAB Trial Attorney Master Manual')) {
        return;
    }
    switchTab('trialmanual');
    const allPill = document.querySelector('#tab-trialmanual .omni-filter-bar .filter-pill');
    filterTrialManual('all', allPill);
    document.body.classList.add('print-trial-manual-only');
    setTimeout(() => {
        window.print();
        setTimeout(() => {
            document.body.classList.remove('print-trial-manual-only');
        }, 500);
    }, 150);
}

function loadSampleDefenseExhibits() {
    const sample = [
        "Exhibit A: PQME Report of Dr. Richard Roe dated 10/28/2026 (obtained after MSC cutoff of 09/15/2026; records sent ex parte without 20-day service)",
        "Exhibit B: Sub Rosa Surveillance Video and Investigator Report of Allied Investigations dated 07/19/2026 (withheld from MSC PTCS)",
        "Exhibit C: Retrospective Bill Review Audit & Fee Schedule Analysis by Jane Doe, CPC dated 10/01/2026",
        "Exhibit D: Any and all medical and subpoenaed records from Kaiser Permanente and prior employers",
        "Exhibit E: Employer Supervisor Written Statement of Mark Smith dated 05/12/2026 (witness not produced at trial)",
        "Exhibit F: Utilization Review Denial Letter dated 06/20/2026 (issued 19 days after RFA receipt)",
        "Exhibit G: ISO ClaimSearch Index Printout regarding 2018 auto accident"
    ].join("\n");
    const input = document.getElementById('strikerInput');
    if (input) input.value = sample;
    runLiveExhibitStriker();
}

function runLiveExhibitStriker() {
    if (typeof checkFeatureAccess === 'function' && !checkFeatureAccess('trial_assistant', 'Live Defense Exhibit Striker & Motion in Limine Generator')) {
        return;
    }
    const raw = (document.getElementById('strikerInput')?.value || '').trim();
    if (!raw) {
        showToast('Please paste Defendant exhibits or click Load Sample Defense Exhibits.');
        return;
    }
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const results = [];

    lines.forEach((line, idx) => {
        const lower = line.toLowerCase();
        const reasons = [];

        if (lower.includes('after msc') || lower.includes('post-msc') || lower.includes('not listed') || lower.includes('unlisted') || lower.includes('withheld')) {
            reasons.push({
                rule: "LC § 5502(d)(3) & 8 CCR § 10670 (Post-MSC Discovery Cutoff / Unlisted Exhibit)",
                case: "DPR Construction v. WCAB (McClanahan) (2025); San Bernardino Comm. Hosp. v. WCAB (1999) 74 Cal.App.4th 928",
                script: "Objection and move to exclude under Labor Code § 5502(d)(3), 8 CCR § 10670, and McClanahan. Discovery closed at the MSC and Defendant cannot establish why this exhibit was not listed and served prior to the MSC."
            });
        }

        if (lower.includes('ex parte') || lower.includes('20-day') || lower.includes('20 day') || lower.includes('4062.3') || lower.includes('unserved record')) {
            reasons.push({
                rule: "LC § 4062.3(b), (e), (g) & 8 CCR § 10625 (Suon / Maxham QME Record Ambush & Ex Parte Bar)",
                case: "Suon v. California Dairies (2018) 83 Cal.Comp.Cases 1803 (En Banc); Maxham v. CDCR (2017) 82 Cal.Comp.Cases 136 (En Banc)",
                script: "Objection and move to strike the QME report and order a replacement QME panel under Labor Code § 4062.3(b), (e), and (g), Suon v. California Dairies (2018) 83 Cal.Comp.Cases 1803 (En Banc), and Maxham (En Banc) due to Defendant's violation of the mandatory 20-day advance record service rule and/or ex parte rule."
            });
        }

        if (lower.includes('any and all') || lower.includes('all medical') || lower.includes('all records') || lower.includes('all subpoenaed') || lower.includes('catch-all')) {
            reasons.push({
                rule: "8 CCR § 10670(b)(1)–(2) (Impermissible Omnibus 'Catch-All' Listing)",
                case: "8 CCR § 10670; LC § 5502(d)(3)",
                script: "Objection and move to strike under 8 CCR § 10670(b)(1). Omnibus 'any and all records' listings are legally void; every exhibit must be individually listed by author and date on the PTCS."
            });
        }

        if (lower.includes('sub rosa') || lower.includes('surveillance') || lower.includes('investigat') || lower.includes('video')) {
            reasons.push({
                rule: "8 CCR § 10635 & Evid. Code §§ 352, 1400 (Surveillance Ambush / Lack of Authentication)",
                case: "Hardesty v. McCord & Holdren (1976) 41 Cal.Comp.Cases 111 (En Banc)",
                script: "Objection and move to exclude under 8 CCR § 10635, LC § 5502(d)(3), Hardesty (En Banc), and Evidence Code §§ 352 and 1400. Surveillance video withheld from the MSC or not provided to the evaluating physician is inadmissible ambush evidence."
            });
        }

        if (lower.includes('bill review') || lower.includes('cpc') || lower.includes('coder') || lower.includes('fee schedule') || lower.includes('eor') || lower.includes('explanation of review') || lower.includes('retrospective')) {
            reasons.push({
                rule: "Evid. Code §§ 720, 801, 1200, 1400 & LC § 4622 (Incompetent Bill Review / 60-Day Waiver)",
                case: "Colamonico v. Secure Transportation (2019) 84 Cal.Comp.Cases 1059 (En Banc); Tapia v. Skill Master Staffing (2008) 73 Cal.Comp.Cases 1338 (En Banc)",
                script: "Objection and move to strike under Evidence Code §§ 720, 801, 1200, and 1400, and Colamonico (En Banc). A bill reviewer is strictly restricted to fee schedule math and cannot opine on legal entitlement or medical necessity."
            });
        }

        if (lower.includes('qme') || lower.includes('pqme') || lower.includes('ame') || lower.includes('dr.') || lower.includes('medical report') || lower.includes('evaluation')) {
            reasons.push({
                rule: "LC §§ 4062.2, 4663, 5952(d) & Evid. Code § 801 (Substantial Medical Evidence / Batten / Escobedo Audit)",
                case: "Hegglin v. WCAB (1971) 4 Cal.3d 162; Escobedo v. Marshalls (2005) 70 Cal.Comp.Cases 604 (En Banc); Batten v. WCAB (2015) 241 Cal.App.4th 1009",
                script: "Objection under Hegglin v. WCAB (1971) 4 Cal.3d 162, Escobedo (En Banc), and Evidence Code § 801(b) to the extent the report relies on an incomplete history, speculative apportionment, or was privately obtained outside LC § 4062.2 (Batten)."
            });
        }

        if (lower.includes('statement') || lower.includes('supervisor') || lower.includes('adjuster') || lower.includes('diary') || lower.includes('claim note') || lower.includes('declar')) {
            reasons.push({
                rule: "Evid. Code §§ 702, 1200, 1271 & Due Process (Unsworn Hearsay / Denial of Cross-Examination)",
                case: "Skip Fordyce, Inc. v. WCAB (1983) 149 Cal.App.3d 915; Pence v. IAC (1965) 63 Cal.2d 48",
                script: "Objection and move to exclude under Evidence Code §§ 702, 1200, and 1271, and Skip Fordyce (1983) 149 Cal.App.3d 915. Written witness statements and litigation diary notes without producing the live declarant for cross-examination violate procedural due process."
            });
        }

        if (lower.includes('utilization review') || lower.includes('ur denial') || lower.includes('ur determination') || lower.includes('imr')) {
            reasons.push({
                rule: "LC § 4610 & 8 CCR § 9792.9.1 (Untimely / Defective Utilization Review)",
                case: "Dubon v. World Restoration, Inc. (Dubon II) (2014) 79 Cal.Comp.Cases 1298 (En Banc)",
                script: "Objection and move to exclude under Labor Code § 4610 and Dubon II (2014) 79 Cal.Comp.Cases 1298 (En Banc). An untimely or unserved Utilization Review determination is legally invalid and confers jurisdiction on the WCAB to award treatment."
            });
        }

        if (lower.includes('iso') || lower.includes('claimsearch') || lower.includes('edex') || lower.includes('prior') || lower.includes('kaiser') || lower.includes('subpoena')) {
            reasons.push({
                rule: "Evid. Code §§ 350, 403, 910(a) & LC § 4663 (Relevance, Privacy & Unapportioned Prior Records)",
                case: "Allison v. WCAB (1999) 72 Cal.App.4th 654; Brodie v. WCAB (2007) 40 Cal.4th 1313",
                script: "Objection under Evidence Code §§ 350, 403, and 910(a), Allison v. WCAB (1999) 72 Cal.App.4th 654, and Escobedo (En Banc). Raw prior claim indexes and unrelated medical records lacking a substantial medical nexus to current disability are irrelevant and violate privacy."
            });
        }

        if (reasons.length === 0) {
            reasons.push({
                rule: "Evid. Code §§ 350, 403, 1400 & 8 CCR § 10670 (Foundation, Authentication & PTCS Compliance)",
                case: "LeVesque v. WCAB (1970) 1 Cal.3d 627; 8 CCR § 10670",
                script: "Objection under Evidence Code §§ 350, 403, and 1400 and 8 CCR § 10670 for lack of foundation, lack of authentication, and failure to establish compliance with the MSC discovery cutoff under LC § 5502(d)(3)."
            });
        }

        results.push({ idx: idx + 1, line, reasons });
    });

    const outContainer = document.getElementById('strikerOutputContainer');
    const grid = document.getElementById('strikerCardsGrid');
    const motionBox = document.getElementById('strikerMotionBox');
    const heading = document.getElementById('strikerSummaryHeading');

    if (outContainer) outContainer.style.display = 'flex';
    if (heading) heading.innerText = `Forensic Strike Audit Complete: ${results.length} Defense Exhibit(s) Flagged`;

    if (grid) {
        grid.innerHTML = results.map(r => `
            <div class="rule-card">
                <div class="rule-badge-row">
                    <span class="badge-old" style="background: rgba(239, 68, 68, 0.2); color: #f87171;">STRIKE TARGET #${r.idx}</span>
                    <span class="badge-new">${r.reasons.length} Evidentiary Ground(s)</span>
                </div>
                <div class="rule-title" style="font-size: 0.95rem;">${escapeHtmlAttr(r.line)}</div>
                ${r.reasons.map(rs => `
                    <div style="border-top: 1px solid var(--border); padding-top: 0.6rem; display: flex; flex-direction: column; gap: 0.35rem;">
                        <div style="font-size: 0.78rem; color: var(--gold-light); font-weight: 700;">${rs.rule}</div>
                        <div style="font-size: 0.75rem; color: var(--text-muted);"><strong>Authority:</strong> ${rs.case}</div>
                        <div class="spoken-script-box" style="font-size: 0.8rem; padding: 0.6rem 0.8rem;">
                            <em>"${rs.script}"</em>
                        </div>
                        <div style="display: flex; justify-content: flex-end;">
                            <button class="copy-btn" data-cite="${escapeHtmlAttr(rs.script)}" onclick="copyFromBtn(this)">
                                <span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Spoken Objection
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `).join('');
    }

    if (motionBox) {
        let motionText = `APPLICANT'S FORMAL EVIDENTIARY OBJECTIONS AND MOTION IN LIMINE TO STRIKE DEFENDANT'S EXHIBITS\n`;
        motionText += `=============================================================================================\n\n`;
        motionText += `COMES NOW Applicant/Petitioner and formally objects to and moves to strike Defendant's proffered trial exhibits pursuant to Labor Code §§ 4062.3, 5502(d)(3), 5708, 5709, and 5952(d), Title 8, California Code of Regulations §§ 10625, 10635, and 10670, and the California Evidence Code:\n\n`;
        results.forEach(r => {
            motionText += `${r.idx}. OBJECTION TO "${r.line.toUpperCase()}":\n`;
            r.reasons.forEach(rs => {
                motionText += `   • Ground: ${rs.rule}\n`;
                motionText += `   • Controlling Authority: ${rs.case}\n`;
                motionText += `   • Formal Objection: ${rs.script}\n`;
            });
            motionText += `\n`;
        });
        motionText += `PRAYER: Wherefore, Applicant respectfully requests that the Workers' Compensation Administrative Law Judge sustain the foregoing objections on the record in the Minutes of Hearing pursuant to Labor Code § 5313, exclude the above-referenced exhibits from evidence (or mark them For Identification Only), and accord zero evidentiary weight to any unauthenticated or non-substantial defense proffer.\n`;
        motionBox.innerText = motionText;
    }
}

function exportStrikeSheetMarkdown() {
    const motionText = document.getElementById('strikerMotionBox')?.innerText || '';
    if (!motionText.trim()) {
        showToast('Run the Defense Exhibit Striker first to generate a Motion in Limine.');
        return;
    }
    const mscDate = document.getElementById('strikerMscDate')?.value || '2026-09-15';
    const md = `# MOTION IN LIMINE AND FORMAL EVIDENTIARY OBJECTIONS TO DEFENDANT'S EXHIBITS\n\n` +
               `**MSC Cutoff Reference Date:** ${mscDate}  \n` +
               `**Statutory Authorities:** Labor Code §§ 4062.3, 5313, 5502(d)(3), 5708, 5709, 5952(d); 8 CCR §§ 10625, 10635, 10670; Cal. Evidence Code  \n\n---\n\n` +
               motionText;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MOTION_IN_LIMINE_STRIKE_DEFENSE_EXHIBITS_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded Motion in Limine (.md) ready for 28-line pleading compiler!');
}

document.addEventListener('DOMContentLoaded', initTrialManual);
