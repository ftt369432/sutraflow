// Med-Legal 2026 Master Suite - Trial Manual Template Part 2 (Sections 5-10) (<500 Lines)
window.TRIAL_MANUAL_PART2_HTML = `
                    <!-- SECTION 5: WITNESS CONTROL ON THE STAND & EVID. CODE § 766 -->
                    <div class="trial-section-block" id="sec-5" data-manual-sec="sec-5">
                        <div class="trial-section-header">
                            <h2>Section 5: Witness Control on the Stand — Direct, Cross & Evidence Code § 766</h2>
                            <span class="badge-new">Garza • Evid. Code §§ 765, 766, 773</span>
                        </div>

                        <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));">
                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-new">DIRECT EXAM</span>
                                    <span class="badge-old">Garza v. WCAB (1970) 3 Cal.3d 312</span>
                                </div>
                                <div class="rule-title">Building Bulletproof Applicant Credibility</div>
                                <div class="rule-hammer">Under <em>Garza v. WCAB</em>, the Trial Judge's credibility determination of a live witness is entitled to <strong>great weight</strong> on appeal and will only be disturbed if contradicted by unimpeached evidence of considerable substantiality.</div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.55;">
                                    <strong>4 Rules for Preparing Applicant:</strong><br>
                                    1. <strong>Never Exaggerate or Use Absolutes:</strong> Train the client never to say <em>"I can never lift 5 pounds"</em> or <em>"I never bend."</em> If sub rosa video exists showing them lifting groceries once, an absolute statement destroys credibility. Instead: <em>"On a bad day it flares up; if I have to lift something, I pay for it with severe pain afterward."</em><br>
                                    2. <strong>Disclose Prior Injuries First on Direct:</strong> Bring out prior accidents or non-industrial conditions on direct exam in 60 seconds so defense cannot stage a "gotcha" moment on cross.<br>
                                    3. <strong>Listen to the Question & Stop Talking:</strong> Answer only what is asked—never volunteer a story.<br>
                                    4. <strong>Pause When Counsel Stands:</strong> If Applicant's attorney stands or speaks, stop talking immediately so the objection can be ruled upon.
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row">
                                    <span class="badge-new">CROSS-EXAMINATION</span>
                                    <span class="badge-old">Evid. Code §§ 767(a)(2), 773</span>
                                </div>
                                <div class="rule-title">The 7 Iron Rules of Cross-Examination</div>
                                <div class="rule-hammer">On cross-examination, <strong>you</strong> testify through short, single-fact leading questions; the witness is only allowed to say <em>"Yes," "No,"</em> or <em>"I don't know."</em></div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.55;">
                                    1. <strong>Leading Questions Only (Evid. Code § 767):</strong> Every question ends with <em>"...correct?"</em> or <em>"...isn't that true?"</em><br>
                                    2. <strong>Never Ask "Why?" or "How Do You Explain...":</strong> Asking "Why" gives a hostile witness an open microphone to destroy your case.<br>
                                    3. <strong>One Fact Per Question:</strong> Avoid compound questions so the witness cannot wiggle out.<br>
                                    4. <strong>Pin Down the Document First (Evid. Code § 769 / § 1235):</strong> Commit the witness to the statement, then read the contrary line from Exhibit [X].<br>
                                    5. <strong>Never Quarrel With the Witness:</strong> If they lie or evade, use Evid. Code § 766 to strike their answer.<br>
                                    6. <strong>Save the Ultimate Conclusion for the Trial Brief:</strong> Stop one question early once the factual trap is locked in.
                                </div>
                            </div>
                        </div>

                        <div class="spoken-script-box">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                                <strong style="color: var(--accent-green); font-size: 0.85rem; text-transform: uppercase;">🛑 The 3-Step Evidence Code § 766 Escalation Protocol (Striking Evasive / Runaway Witnesses):</strong>
                                <button class="copy-btn" data-cite="Move to strike the witness's answer as non-responsive pursuant to Evidence Code section 766, Your Honor. My question called for a 'Yes' or 'No' answer, and I request that the Court admonish the witness to answer the question asked without volunteering a narrative." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy § 766 Strike</button>
                            </div>
                            <div style="font-size: 0.86rem; line-height: 1.65;">
                                Under <strong>California Evidence Code § 766</strong>: <em>"A witness must give responsive answers to questions, and answers that are not responsive shall be stricken on motion of any party."</em><br>
                                • <strong>Step 1 (First Evasion — Strike & Repeat):</strong> <em>"Your Honor, move to strike the witness's answer after the word 'Yes' [or the entire answer] as non-responsive under Evidence Code § 766. Madam Court Reporter, please read back my last question."</em><br>
                                • <strong>Step 2 (Second Evasion — Request Judicial Admonition):</strong> <em>"Your Honor, move to strike as non-responsive under Evidence Code § 766, and I respectfully request that the Court admonish the witness to answer my 'Yes' or 'No' question directly without volunteering a narrative speech. Defense counsel has redirect examination if they wish to elicit an explanation."</em><br>
                                • <strong>Step 3 (Third Evasion — Adverse Credibility Record):</strong> <em>"Your Honor, move to strike as non-responsive under Evidence Code § 766, and let the Minutes of Hearing and Summary of Evidence reflect that the witness has refused three times to answer a direct question under Evidence Code § 780(a)."</em>
                            </div>
                        </div>
                    </div>

                    <!-- SECTION 6: SHUTTING DOWN DEFENSE BILL REVIEWERS & SPECIFIC WITNESSES -->
                    <div class="trial-section-block" id="sec-6" data-manual-sec="sec-6">
                        <div class="trial-section-header">
                            <h2>Section 6: Shutting Down Defense Bill Reviewers (CPCs), Adjusters & Investigators</h2>
                            <span class="badge-new">Evid. Code §§ 720, 801 • LC §§ 4620–4622 • 8 CCR §§ 9795, 10786</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.92rem;">In medical-legal lien trials, treatment lien trials, and cost petitions, defendants routinely call a <strong>"Certified Professional Coder" (CPC)</strong> or <strong>"Bill Reviewer"</strong> to the stand and attempt to use them as a universal mouthpiece to testify on <strong>legal issues</strong> (whether a valid contested claim existed under LC § 4620, whether service was proper, whether the provider had MPN authority) and <strong>medical issues</strong> (whether diagnostic testing or record review was "medically necessary" or "reasonable"). <strong>A Bill Reviewer has ZERO competence to testify to legal conclusions or medical necessity.</strong></p>

                        <!-- Mandatory Voir Dire Box -->
                        <div class="spoken-script-box" style="border-left-color: var(--gold); background: rgba(212, 175, 55, 0.08);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                <strong style="color: var(--gold-light); font-size: 0.88rem; text-transform: uppercase;">🎯 STEP 1: Mandatory Voir Dire of Defense Bill Reviewer (Evid. Code § 720) — Put Them in the "Calculator Box" BEFORE Direct Exam Starts:</strong>
                                <button class="copy-btn" data-cite="Your Honor, before the witness offers any opinion testimony, Applicant/Lien Claimant requests brief voir dire pursuant to Evidence Code section 720(a) to establish the strict scope of this witness's qualifications. [After 6 yes/no questions]: Your Honor, based on voir dire under Evidence Code sections 720 and 801, Applicant moves to restrict this witness's testimony strictly to fee schedule coding and mathematical calculation under the Official Medical Fee Schedule. We object in advance to any testimony from this witness regarding medical necessity, causation, reasonableness of diagnostic testing, or legal conclusions under the Labor Code." onclick="copyFromBtn(this)"><span class="material-symbols-outlined" style="font-size: 0.85rem;">content_copy</span> Copy Voir Dire Script</button>
                            </div>
                            <div style="font-size: 0.86rem; line-height: 1.65;">
                                The moment Defense calls their Bill Reviewer and asks about their background, interrupt before they give any opinion:<br>
                                <strong>Say to the Judge:</strong> <em>"Your Honor, before the witness offers any opinion testimony, I request brief voir dire pursuant to <strong>Evidence Code § 720(a)</strong> to establish the strict scope of this witness's qualifications."</em><br>
                                <strong>Ask these 6 rapid-fire Yes/No questions on Voir Dire:</strong><br>
                                1. <em>"You are not a licensed physician or medical doctor (M.D. or D.O.) in the State of California, correct?"</em> (No.)<br>
                                2. <em>"You have never examined the injured worker or practiced clinical medicine, correct?"</em> (Correct.)<br>
                                3. <em>"You are not a licensed attorney admitted to the State Bar of California, correct?"</em> (Correct.)<br>
                                4. <em>"You were not the claims adjuster handling this file at the time the services were rendered or when the Explanations of Review (EORs) were issued, correct?"</em> (Correct.)<br>
                                5. <em>"So you have zero personal knowledge under Evidence Code § 702 of when any medical report, bill, or objection was actually received by the carrier, correct?"</em> (Correct.)<br>
                                6. <em>"Your sole training and certification is in medical billing codes and applying mathematical fee schedule formulas (OMFS / MLFS), correct?"</em> (Yes.)<br>
                                <strong>Lock the Box on the Record:</strong> <em>"Your Honor, based on the witness's admissions on voir dire under <strong>Evidence Code §§ 720 and 801</strong>, we move to restrict this witness's testimony strictly to <strong>fee schedule coding and mathematical calculation</strong>. We object to any testimony from this witness regarding medical necessity, clinical reasonableness, claims-handling timelines, or legal conclusions under the Labor Code."</em>
                            </div>
                        </div>

                        <h3 style="font-family: 'Cinzel', serif; color: var(--gold-light); font-size: 1.1rem; margin: 0.5rem 0 0 0;">7 Concrete Examples of What Bill Reviewers Try to Do on the Stand & How to Strike Them Down</h3>
                        <table class="trial-table">
                            <thead>
                                <tr>
                                    <th style="width: 22%;">What the Bill Reviewer Tries to Say</th>
                                    <th style="width: 28%;">Why It Is Legally Impermissible</th>
                                    <th style="width: 50%;">Your Immediate Spoken Objection & Motion to Strike</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><strong>Example 1: Testifying to Legal Entitlement / Contested Claim</strong><br><em>"This evaluation wasn't a valid med-legal expense under LC § 4620 because the claim wasn't contested yet."</em></td>
                                    <td>Improper Legal Conclusion (<strong>Evid. Code §§ 310, 801</strong>; <em>Downer v. Bramet</em> (1984) 152 Cal.App.3d 837). Only the WCJ decides statutory interpretation and legal entitlement under LC § 4620.</td>
                                    <td><em>"Objection, Your Honor, and move to strike under Evidence Code §§ 310, 720, and 801. The witness is a billing coder attempting to testify to a legal conclusion regarding statutory entitlement under Labor Code § 4620. This witness must answer only to billing math, not legal questions."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 2: Testifying to Medical Necessity or Clinical Reasonableness</strong><br><em>"The doctor didn't need to review 800 pages of records or perform diagnostic testing for this strain."</em></td>
                                    <td>Unqualified Medical Opinion (<strong>Evid. Code §§ 720, 801</strong>) & Illegal Bypass of Mandatory UR/IMR (<strong>LC § 4610</strong>; <em>State Comp. Ins. Fund v. WCAB (Sandhagen)</em> (2008) 44 Cal.4th 230).</td>
                                    <td><em>"Objection, move to strike! Lack of qualification under Evidence Code § 720 and improper opinion under § 801. By the witness's own admission on voir dire, they are not a physician and cannot opine on medical necessity or clinical scope. Further, under Sandhagen, medical necessity can only be disputed through timely UR, never through a retrospective bill coder."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 3: Trying to Raise Waived Defenses When Carrier Missed the 60-Day EOR / 8 CCR § 10786 Deadline</strong><br><em>"Even though no EOR was issued within 60 days, the fee should be $0 because..."</em></td>
                                    <td>Statutory Waiver & Irrelevance (<strong>LC § 4622(a); 8 CCR § 10786; <em>Colamonico v. Secure Transportation</em> (2019) 84 Cal.Comp.Cases 1059 (En Banc)</strong>). If the carrier failed to issue a compliant EOR within 60 days or file a Petition for Determination, all non-MPN/non-fee defences are waived.</td>
                                    <td><em>"Objection, irrelevant under Evidence Code § 350 and barred by statutory waiver under Labor Code § 4622 and Colamonico (En Banc). Because Defendant failed to issue a timely compliant EOR within 60 days and failed to file a Petition for Determination under 8 CCR § 10786, the witness's testimony is legally restricted to the mathematical OMFS/MLFS rate."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 4: Claiming a Bill or Report "Was Never Received" or "Untimely Served"</strong><br><em>"Our system shows the provider never served the bill timely."</em></td>
                                    <td>Lack of Personal Knowledge (<strong>Evid. Code § 702</strong>) and Hearsay (<strong>Evid. Code § 1200</strong>). Outside retrospective bill reviewers were hired for trial and have zero personal knowledge of the carrier's mailroom or claims file in real time.</td>
                                    <td><em>"Objection, lacks personal knowledge under Evidence Code § 702, lacks foundation under § 403, and hearsay under § 1200. This witness is an outside retrospective billing reviewer who was not present at the carrier's office when the billing was served. Move to strike."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 5: Downcoding ML-201 / ML-202 or Stripping Record Review Pages ($3.00/pg under 8 CCR § 9795)</strong><br><em>"I reduced the 600 pages of record review to 200 pages because some records were duplicates."</em></td>
                                    <td>Speculation & Contradicting the Physician's Signed Verification Under Penalty of Perjury (<strong>8 CCR § 9795(c); Evid. Code §§ 702, 801</strong>). Unless the coder personally audited the exact Bates-stamped packet sent to the physician, they are guessing.</td>
                                    <td><em>"Objection, speculation and lacks foundation under Evidence Code §§ 702 and 801. Under 8 CCR § 9795(c), the evaluating physician attested under penalty of perjury to the exact page count reviewed. This witness has no personal knowledge of the physical records transmitted to the doctor."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 6: Testifying About "Usual & Customary" Rates Using Secret/Proprietary Software (FAIR Health / Ingenix)</strong><br><em>"My software database says the usual and customary rate in this ZIP code is $45."</em></td>
                                    <td>Lack of Foundation & Hearsay Software Output (<strong>Evid. Code §§ 801(b), 1200; <em>Tapia v. Skill Master Staffing</em> (2008) 73 Cal.Comp.Cases 1338 (En Banc)</strong>). A witness cannot parrot a proprietary black-box database without laying foundation for the underlying raw market data.</td>
                                    <td><em>"Objection, lacks foundation under Evidence Code § 801(b), hearsay under § 1200, and violates Tapia v. Skill Master Staffing (2008) 73 Cal.Comp.Cases 1338 (En Banc). The witness is merely parroting an unverified proprietary software printout without producing the underlying market methodology."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Example 7: Volunteering a 5-Minute Speech When Asked a Simple Yes/No Cross-Examination Question</strong><br><em>Q: "Code ML-201 reimburses $2,015 base fee, correct?" A: "Well, normally yes, BUT in this case the doctor didn't qualify because..."</em></td>
                                    <td>Non-Responsive Narrative Advocacy (<strong>Evid. Code § 766</strong>). Paid defense bill reviewers are coached to pack legal arguments into every answer.</td>
                                    <td><em>"Objection! Move to strike everything after the word 'Yes' as non-responsive under Evidence Code § 766. Your Honor, this witness is a billing reviewer, not an advocate. I ask that the Court admonish the witness to answer only the billing math question asked."</em></td>
                                </tr>
                            </tbody>
                        </table>

                        <!-- Claims Adjusters, Employer Witnesses & Sub Rosa Investigators -->
                        <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); margin-top: 0.5rem;">
                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-old">CLAIMS ADJUSTER</span><span class="badge-new">Evid. Code §§ 702, 1271</span></div>
                                <div class="rule-title">Neutralizing the "File-Reader" Claims Adjuster</div>
                                <div class="rule-hammer">Carriers often send a "trial adjuster" who never handled the claim to read from computer diary notes. Object under <strong>Evid. Code § 702</strong> (no personal knowledge) and <strong>Evid. Code § 1271</strong> (self-serving litigation diary notes are not trustworthy business records under <em>Palmer v. Hoffman</em>). Pin them down on the 90-day denial deadline (<strong>LC § 5402(b)</strong>) and EOR service defects.</div>
                            </div>
                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-old">EMPLOYER WITNESS</span><span class="badge-new">LC § 3600(a)(10)</span></div>
                                <div class="rule-title">Neutralizing the Supervisor / Post-Termination Defense</div>
                                <div class="rule-hammer">Under <strong>LC § 3600(a)(10)</strong>, an employer witness trying to prove a post-termination defense loses if: (1) any supervisor had prior knowledge of pain/injury before layoff, (2) medical records existed before termination, or (3) the claim is a Cumulative Trauma where the date of injury under <strong>LC § 5412</strong> occurred after termination.</div>
                            </div>
                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-old">SUB ROSA INVESTIGATOR</span><span class="badge-new">Evid. Code § 1400 • Hardesty</span></div>
                                <div class="rule-title">Cross-Examining the Surveillance Investigator</div>
                                <div class="rule-hammer">Demand the total hours on site vs. minutes of video filmed: <em>"You surveilled Applicant for 24 hours over 3 days—1,440 minutes—and you brought this Court 11 minutes of edited clips, meaning for 99.2% of the time you saw zero physical activity, correct?"</em> Also verify whether the video was shown to the QME/AME before the MSC.</div>
                            </div>
                        </div>
                    </div>

                    <!-- SECTION 7: 20 SPOKEN COURTROOM OBJECTIONS MATRIX -->
                    <div class="trial-section-block" id="sec-7" data-manual-sec="sec-7">
                        <div class="trial-section-header">
                            <h2>Section 7: Live Spoken Trial Objections Quick-Reference Matrix</h2>
                            <span class="badge-new">Evid. Code §§ 350–1523 • Instant Courtroom Use</span>
                        </div>
                        <table class="trial-table">
                            <thead>
                                <tr>
                                    <th>Objection</th>
                                    <th>Cal. Evidence Code</th>
                                    <th>When to Stand & Object</th>
                                    <th>Exact Spoken Words on the Record</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><strong>Non-Responsive (Motion to Strike)</strong></td>
                                    <td>Evid. Code § 766</td>
                                    <td>Witness evades a Yes/No question or volunteers a self-serving narrative speech.</td>
                                    <td><em>"Objection, non-responsive. Move to strike the witness's answer after [word] pursuant to Evidence Code § 766, and ask the Court to admonish the witness to answer only the question asked."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Calls for a Legal Conclusion</strong></td>
                                    <td>Evid. Code §§ 310, 801</td>
                                    <td>Bill reviewer, adjuster, or lay witness tries to testify on legal rules, AOE/COE, or statutory compliance.</td>
                                    <td><em>"Objection, calls for an improper legal conclusion under Evidence Code §§ 310 and 801, and invades the exclusive province of the Trial Judge."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Unqualified Expert / Outside Scope</strong></td>
                                    <td>Evid. Code §§ 720, 801</td>
                                    <td>Bill reviewer or lay witness attempts to testify on medical necessity, causation, or clinical reasonableness.</td>
                                    <td><em>"Objection, lacks qualification under Evidence Code § 720 and improper opinion under § 801. The witness is a billing coder, not a physician, and must be restricted to fee schedule math."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Lacks Personal Knowledge / Speculation</strong></td>
                                    <td>Evid. Code § 702</td>
                                    <td>Witness guesses what someone else thought, or testifies to events they did not personally perceive.</td>
                                    <td><em>"Objection, calls for speculation and lacks personal knowledge under Evidence Code § 702."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Lacks Foundation</strong></td>
                                    <td>Evid. Code §§ 403, 1400</td>
                                    <td>Counsel asks about a document, photograph, video, or event without establishing authenticity, time, or source.</td>
                                    <td><em>"Objection, lacks foundation under Evidence Code § 403 and lacks authentication under § 1400."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Assumes Facts Not in Evidence</strong></td>
                                    <td>Evid. Code §§ 350, 765</td>
                                    <td>Defense smuggles an unproven or false premise into a cross-examination question.</td>
                                    <td><em>"Objection, assumes facts not in evidence and misstates the record under Evidence Code § 765."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Misstates Prior Testimony / Medical Record</strong></td>
                                    <td>Evid. Code § 765(a)</td>
                                    <td>Defense paraphrases the Applicant's prior testimony or a QME report inaccurately to trap the witness.</td>
                                    <td><em>"Objection, misstates the witness's prior testimony [or misstates Exhibit X] under Evidence Code § 765."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Compound Question</strong></td>
                                    <td>Evid. Code § 765(a)</td>
                                    <td>Defense asks two or more questions in a single sentence so a "Yes" or "No" answer is ambiguous.</td>
                                    <td><em>"Objection, compound question under Evidence Code § 765."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Asked and Answered</strong></td>
                                    <td>Evid. Code §§ 352, 765</td>
                                    <td>Defense badgering the Applicant by asking the exact same question a third or fourth time.</td>
                                    <td><em>"Objection, asked and answered under Evidence Code §§ 765 and 352."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Argumentative / Badgering</strong></td>
                                    <td>Evid. Code § 765(a)</td>
                                    <td>Counsel is lecturing, mocking, or arguing with the witness instead of eliciting facts.</td>
                                    <td><em>"Objection, argumentative under Evidence Code § 765. Counsel is arguing with the witness."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Leading on Direct Examination</strong></td>
                                    <td>Evid. Code § 767(a)(1)</td>
                                    <td>Defense counsel feeds answers to their own employer witness, adjuster, or bill reviewer on direct exam.</td>
                                    <td><em>"Objection, leading the witness on direct examination under Evidence Code § 767(a)(1)."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Beyond the Scope of Direct</strong></td>
                                    <td>Evid. Code §§ 773(a), 761</td>
                                    <td>On cross or redirect, counsel goes into entirely new subjects not covered in the preceding examination.</td>
                                    <td><em>"Objection, exceeds the scope of direct examination under Evidence Code § 773(a)."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Secondary Evidence Rule (Oral Content of Document)</strong></td>
                                    <td>Evid. Code §§ 1521, 1523</td>
                                    <td>Adjuster or witness tries to orally summarize what a non-produced letter, EOR, or contract says.</td>
                                    <td><em>"Objection, violates the Secondary Evidence Rule under Evidence Code § 1523. Oral testimony is inadmissible to prove the content of a writing not in evidence."</em></td>
                                </tr>
                                <tr>
                                    <td><strong>Untrustworthy Hearsay</strong></td>
                                    <td>Evid. Code § 1200; <em>Skip Fordyce</em></td>
                                    <td>Witness repeats out-of-court rumors, anonymous co-worker statements, or unverified double hearsay.</td>
                                    <td><em>"Objection, untrustworthy multi-level hearsay under Evidence Code § 1200 and incapable of constituting substantial evidence under Skip Fordyce (1983) 149 Cal.App.3d 915."</em></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- SECTION 8: CLOSING SUMMARIES, TRIAL BRIEFS & AUDITING THE JUDGE'S SOE -->
                    <div class="trial-section-block" id="sec-8" data-manual-sec="sec-8">
                        <div class="trial-section-header">
                            <h2>Section 8: Closing Summaries, Trial Briefs & Auditing the Judge's MOH/SOE</h2>
                            <span class="badge-new">LC § 5313 • 8 CCR § 10787 • Post-Trial Audit</span>
                        </div>
                        <p style="color: var(--text-secondary); font-size: 0.92rem;">Unlike civil jury trials, WCAB trials do <strong>not</strong> typically feature theatrical oral closing arguments at the podium. Instead, WCAB trials are won in three decisive places: <strong>(1) Dictating the Stipulations & Issues at the start of trial, (2) Filing a surgical Post-Trial Brief / Closing Summary, and (3) Auditing the Judge's Summary of Evidence (SOE) upon receipt.</strong></p>

                        <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));">
                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-new">1. THE 4-PART POST-TRIAL BRIEF</span><span class="badge-old">Request 10–15 Days to Submit</span></div>
                                <div class="rule-title">How to Write a Winning WCAB Closing Summary / Trial Brief</div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.55;">
                                    At the close of testimony, ask the Judge: <em>"Your Honor, Applicant requests 10 days to file a concise Post-Trial Closing Brief before the matter stands submitted."</em> Structure your brief in 4 parts:<br>
                                    • <strong>Part I: Exact Relief Requested per Issue Number:</strong> Map every paragraph directly to the numbered Issues in the MOH.<br>
                                    • <strong>Part II: Evidentiary Objections Renewed:</strong> Renew every objection to Defendant's exhibits so the WCJ must rule on them in the Opinion on Decision under LC § 5313.<br>
                                    • <strong>Part III: Synthesis of Substantial Medical Evidence & Live Testimony:</strong> Show why your QME/PTP + Applicant's credible testimony (*Garza*) satisfies *McAllister* and *Escobedo*, and why Defense's report fails *Hegglin*.<br>
                                    • <strong>Part IV: Proposed Findings & Award (F&A):</strong> Write the exact Findings of Fact and Award lines so the WCJ can copy-paste them directly into their Opinion on Decision!
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-new">2. AUDITING THE JUDGE'S MOH/SOE</span><span class="badge-old">8 CCR § 10787 • Hamilton</span></div>
                                <div class="rule-title">What to Do the Day the Judge's Summary of Evidence Arrives</div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.55;">
                                    In WCAB trials, the court reporter does <strong>not</strong> automatically type a verbatim transcript unless ordered; instead, the Judge dictates a <strong>Summary of Evidence (SOE)</strong> from their bench notes. <strong>Judges make mistakes in the SOE!</strong> The day you receive the MOH/SOE:<br>
                                    1. Check that <strong>every PTCS issue</strong> is listed under "Issues."<br>
                                    2. Check that <strong>every evidentiary objection</strong> you made is recorded.<br>
                                    3. Check whether the Judge accidentally reversed a "Yes" or "No" in summarizing witness testimony.<br>
                                    4. <strong>Immediate Action:</strong> If the MOH/SOE omits an issue, omits an objection, or misstates testimony, immediately file a <strong>Petition for Correction of Minutes of Hearing and Summary of Evidence (and Request for Verbatim Transcript)</strong> before or concurrently with Reconsideration.
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- SECTION 9: THE 25-DAY POST-TRIAL WAR -->
                    <div class="trial-section-block" id="sec-9" data-manual-sec="sec-9">
                        <div class="trial-section-header">
                            <h2>Section 9: The 25-Day Jurisdictional Post-Trial War — Reconsideration vs. Removal</h2>
                            <span class="badge-new">LC §§ 5900–5904 vs. LC § 5310 / 8 CCR § 10955</span>
                        </div>
                        <table class="trial-table">
                            <thead>
                                <tr>
                                    <th>Feature</th>
                                    <th>Petition for Reconsideration (LC § 5900)</th>
                                    <th>Petition for Removal (LC § 5310; 8 CCR § 10955)</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><strong>Target Order</strong></td>
                                    <td><strong>Final Orders, Decisions, or Awards</strong> (determines a substantive right or liability, e.g., Findings & Award, Findings & Order).</td>
                                    <td><strong>Non-Final / Interlocutory Orders</strong> (discovery rulings, Continuance/OTOC, pre-trial evidentiary rulings before a final F&A).</td>
                                </tr>
                                <tr>
                                    <td><strong>Deadline</strong></td>
                                    <td><strong>20 days</strong> (+5 calendar days for mail/electronic service in CA under 8 CCR § 10605 = <strong>25 days</strong>). Strictly jurisdictional.</td>
                                    <td><strong>20 days</strong> (+5 calendar days for mail/electronic service in CA under 8 CCR § 10605 = <strong>25 days</strong>).</td>
                                </tr>
                                <tr>
                                    <td><strong>Legal Standard</strong></td>
                                    <td>Acted in excess of powers, procured by fraud, evidence does not justify findings, findings do not support Award (<strong>LC § 5903</strong>).</td>
                                    <td>Must prove <strong>(1) Substantial Prejudice AND (2) Irreparable Harm</strong>, plus demonstrate that Reconsideration after trial will not be an adequate remedy.</td>
                                </tr>
                                <tr>
                                    <td><strong>The LC § 5904 Waiver Trap</strong></td>
                                    <td colspan="2">Under <strong>Labor Code § 5904</strong>, any objection, irregularity, or issue not specifically raised in the Petition for Reconsideration is <strong>permanently waived forever</strong>. Always plead every evidentiary objection and substantial evidence defect with specificity.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- SECTION 10: PULL-OUT COURTROOM CHEATSHEETS -->
                    <div class="trial-section-block" id="sec-10" data-manual-sec="sec-10">
                        <div class="trial-section-header">
                            <h2>Section 10: Pull-Out Courtroom Cheatsheets (Counsel Table Reference)</h2>
                            <span class="badge-new">Trial Day Master Checklist & 60-Second Emergency Scripts</span>
                        </div>

                        <div class="card-grid" style="grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));">
                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-new">CHECKLIST</span><span class="badge-old">Before & During Trial</span></div>
                                <div class="rule-title">The 10-Point Trial Morning Checklist</div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.65;">
                                    ☐ <strong>1. Audit EAMS vs. MSC PTCS:</strong> Compare every uploaded defense exhibit against the signed MSC PTCS.<br>
                                    ☐ <strong>2. Page-Count Check:</strong> Verify no extra pages were slipped into listed defense exhibits.<br>
                                    ☐ <strong>3. Strike Catch-Alls:</strong> Move to strike any "all medical/subpoenaed records" listings under 8 CCR § 10670.<br>
                                    ☐ <strong>4. Verify All PTCS Issues in MOH:</strong> Do not let the WCJ omit a single issue from the MOH (*Hamilton*).<br>
                                    ☐ <strong>5. Insist on the Reporter:</strong> Never leave an evidentiary objection off the stenographic record (8 CCR § 10787).<br>
                                    ☐ <strong>6. Mark Excluded Exhibits "For ID Only":</strong> Ensure any excluded exhibit stays in EAMS for appellate review.<br>
                                    ☐ <strong>7. Make Offers of Proof (Evid. Code § 354):</strong> State on the record what any excluded witness/exhibit would prove.<br>
                                    ☐ <strong>8. Voir Dire Any Bill Reviewer (Evid. Code § 720):</strong> Wall them into the "Calculator Box" before they testify.<br>
                                    ☐ <strong>9. Strike Evasive Speeches (Evid. Code § 766):</strong> Move to strike non-responsive narrative answers immediately.<br>
                                    ☐ <strong>10. Request Post-Trial Brief Window & Audit SOE:</strong> File a Proposed F&A and audit the Judge's SOE upon receipt.
                                </div>
                            </div>

                            <div class="rule-card">
                                <div class="rule-badge-row"><span class="badge-new">EMERGENCY SCRIPTS</span><span class="badge-old">60-Second Spoken Anchors</span></div>
                                <div class="rule-title">5 Emergency Courtroom Phrases to Memorize</div>
                                <div style="font-size: 0.83rem; color: var(--text-secondary); line-height: 1.65;">
                                    1. <strong>Unlisted Exhibit:</strong> <em>"Objection, not listed by author and date on the MSC PTCS. Inadmissible under LC § 5502(d)(3), 8 CCR § 10670, and McClanahan."</em><br>
                                    2. <strong>Bill Reviewer Giving Legal/Medical Opinion:</strong> <em>"Objection and move to strike under Evid. Code §§ 720, 801, and 310. This witness is a billing coder, not a physician or judge, and must answer only to fee schedule math."</em><br>
                                    3. <strong>Runaway / Evasive Witness:</strong> <em>"Objection, non-responsive. Move to strike everything after 'Yes' under Evidence Code § 766 and ask the Court to admonish the witness."</em><br>
                                    4. <strong>Judge Omitting an Issue:</strong> <em>"Your Honor, under Hamilton v. Lockheed, Applicant requests that Issue [X] from the PTCS be expressly included in the Minutes of Hearing."</em><br>
                                    5. <strong>Judge Excluding Your Evidence:</strong> <em>"Your Honor, please keep Applicant's Exhibit marked For Identification Only in EAMS and permit my Offer of Proof under Evidence Code § 354."</em>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
`;
