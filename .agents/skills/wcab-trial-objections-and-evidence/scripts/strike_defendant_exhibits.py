import os
import sys
import re
import argparse
import subprocess
from datetime import datetime

# =============================================================================
# DEFENSE EXHIBIT STRIKING ENGINE FOR CALIFORNIA WCAB LITIGATION
# Law Offices of Arnulfo F. Gutierrez, a p.l.c.
# =============================================================================

STRIKE_PATTERNS = [
    {
        "id": "NON_MEDICAL_SETTLEMENT",
        "category": "Inadmissible Settlement / Prior C&R",
        "regex": r"(compromise\s*(and|&)\s*release|c\s*&\s*r|settlement\s*agreement|release\s*of\s*claims|settlement\s*contract|dollar\s*amount|\$\s*\d+[\d,]*\b|buyout)",
        "objection_name": "Inadmissible Settlement Agreement & Non-Medical Records",
        "statutes": ["California Evidence Code § 1152", "California Labor Code § 4664(b)", "8 CCR § 35(b)"],
        "cases": [
            "State Comp. Ins. Fund v. WCAB (Welcher) (1995) 60 CCC 717",
            "Suon v. California Dairies (2013) 78 CCC 805 (En Banc)",
            "Escobedo v. Marshalls (2005) 70 CCC 604"
        ],
        "basis": "Settlement negotiations and Compromise & Release agreements are inadmissible to prove liability, disability, or apportionment under Evidence Code § 1152. Under Welcher, a C&R is not an award and cannot create a conclusive presumption of prior disability under Labor Code § 4664(b). Furthermore, providing non-medical settlement records to an evaluator without mutual agreement violates 8 CCR § 35(b) and taints the reporting under Suon.",
        "spoken_script": "Objection, Your Honor, under Evidence Code § 1152 and Labor Code § 4664(b). Compromise and Release agreements are inadmissible to prove liability or permanent disability. Under State Comp. Ins. Fund v. WCAB (Welcher), a C&R is not an award. It cannot support legal apportionment. We move to strike and exclude this exhibit."
    },
    {
        "id": "PHYSICIAN_ASSISTANT_SCOPE",
        "category": "Incompetent Medical Evidence (PA-C / Non-Physician)",
        "regex": r"(physician\s*assistant|pa-c\b|pa\b|\bnurse\s*practitioner|np\b|physical\s*therapist|chiropractic\s*assistant)",
        "objection_name": "Incompetent Medical Opinion / Physician Assistant Scope Exceeded",
        "statutes": ["California Labor Code § 3209.3", "California Labor Code § 5703", "California Business & Professions Code § 3502"],
        "cases": ["Knight v. United Parcel Service (2006) 71 CCC 1423"],
        "basis": "Only a licensed physician under Labor Code § 3209.3 is legally competent to render medical opinions on industrial causation (AOE/COE), MMI status, or permanent disability. Under Knight v. UPS, a Physician Assistant or Nurse Practitioner cannot make independent medical determinations without personal examination and counter-signature of a supervising physician.",
        "spoken_script": "Objection, incompetent medical evidence under Labor Code § 3209.3 and Business & Professions Code § 3502. This report is authored solely by a Physician Assistant. Under Knight v. UPS, a physician assistant is not a physician under California law and has no legal authority to determine industrial causation or permanent disability."
    },
    {
        "id": "HEARSAY_SURVEILLANCE",
        "category": "Inadmissible Hearsay / Sub Rosa Surveillance Log",
        "regex": r"(surveillance|sub\s*rosa|investigat(or|ion|ive)\s*report|video\s*log|activity\s*check|investigator\s*summary)",
        "objection_name": "Inadmissible Hearsay & Failure to Produce Testifying Investigator",
        "statutes": ["California Evidence Code § 1200", "8 CCR § 10670"],
        "cases": ["Hardesty v. McCord & Holdren (1976) 41 CCC 111 (En Banc)"],
        "basis": "Unsworn investigator summaries, surveillance logs, and video descriptions constitute inadmissible hearsay under Evidence Code § 1200. Under Hardesty (En Banc), surveillance evidence cannot be introduced without listing the actual investigator as a witness and producing the investigator for live cross-examination.",
        "spoken_script": "Objection, hearsay under Evidence Code § 1200 and trial by ambush under Hardesty (En Banc). Defense has listed an unsworn investigator summary and failed to present the investigator for cross-examination. We move to exclude the surveillance report and video in their entirety."
    },
    {
        "id": "LACK_OF_FOUNDATION_BUSINESS_RECORDS",
        "category": "Lack of Foundation / Missing Custodian Affidavit",
        "regex": r"(personnel\s*file|payroll\s*printout|wage\s*statement|claims\s*notes|internal\s*email|attendance\s*sheet|job\s*description|disciplinary\s*memo)",
        "objection_name": "Lack of Foundation & Inadequate Authentication",
        "statutes": ["California Evidence Code §§ 1400, 1401", "California Evidence Code §§ 1560, 1561"],
        "cases": ["Mize v. Atchison, T. & S.F. Ry. Co. (1975) 46 Cal.App.3d 436"],
        "basis": "Writings must be authenticated before admission. Business, personnel, and employer records require a signed Custodian of Records Affidavit under Evidence Code § 1561 certifying ordinary course of preparation, contemporaneous entry, and trustworthiness.",
        "spoken_script": "Objection, lack of foundation and authentication under Evidence Code §§ 1400 and 1401. This document is unaccompanied by a Custodian of Records Affidavit pursuant to Evidence Code §§ 1560 and 1561. It is incompetent hearsay."
    },
    {
        "id": "SPECULATIVE_APPORTIONMENT",
        "category": "Defective Medical Evidence (Not Substantial Evidence)",
        "regex": r"(pre-existing\s*arthritis|degenerative\s*disc\s*disease|age-related|status\s*apportionment|cancer|nonindustrial\s*reasons|non-industrial\s*reasons|unrated\s*concession)",
        "objection_name": "Not Substantial Medical Evidence / Speculative Apportionment",
        "statutes": ["California Labor Code § 4663", "California Labor Code § 4664"],
        "cases": [
            "Escobedo v. Marshalls (2005) 70 CCC 604 (En Banc)",
            "Hegglin v. WCAB (1971) 4 Cal.3d 162",
            "E.L. Yeager Construction v. WCAB (Gavin) (2006) 145 Cal.App.4th 922"
        ],
        "basis": "Under Escobedo and Gavin, apportionment cannot be based on mere pathology, imaging, or age-related degeneration. The doctor must explain what percentage of permanent disability was caused by other factors and how it caused that disability. Slicing off arbitrary percentages or penalizing an injured worker for non-industrial illness is invalid status apportionment.",
        "spoken_script": "Objection, this report does not constitute substantial medical evidence under Escobedo v. Marshalls (2005) 70 CCC 604 and Hegglin v. WCAB (1971) 4 Cal.3d 162. The evaluator based apportionment on pure speculation and age-related pathology. It cannot support an award."
    },
    {
        "id": "DUE_PROCESS_CROSS_EXAM",
        "category": "Denial of Right to Cross-Examine Medical Evaluator",
        "regex": r"(deposition\s*pending|cross-exam(ination)?\s*noticed|uncompleted\s*deposition|cross-examination\s*pending)",
        "objection_name": "Deprivation of Constitutional Due Process / Right to Cross-Examine",
        "statutes": ["California Labor Code § 5700", "8 CCR § 10727"],
        "cases": [
            "Beverly Hills Multispecialty Group v. WCAB (1994) 26 Cal.App.4th 789",
            "Katzin v. WCAB (1992) 5 Cal.App.4th 703"
        ],
        "basis": "Submitting a matter to trial or closing the record prior to Applicant exercising the statutory right to cross-examine an evaluating physician whose report is tendered into evidence constitutes a structural violation of constitutional due process.",
        "spoken_script": "Objection. Applicant timely noticed the cross-examination deposition of this physician pursuant to Labor Code § 5700 and 8 CCR § 10727. Under Beverly Hills Multispecialty Group v. WCAB, submitting this case or admitting this report prior to Applicant completing cross-examination is a denial of constitutional due process."
    },
    {
        "id": "CONSTITUTIONAL_PRIVACY",
        "category": "Overbroad Discovery / Constitutional Right of Privacy",
        "regex": r"(psychiatric\s*records|mental\s*health|gynecolog(y|ical)|obstetric|reproductive|counseling\s*records|family\s*medical\s*history)",
        "objection_name": "Violation of Constitutional Right of Privacy (Overbroad Discovery)",
        "statutes": ["California Constitution, Article I, Section 1", "California Evidence Code § 994"],
        "cases": ["Martin v. WCAB (1997) 59 Cal.App.4th 333", "Britt v. Superior Court (1978) 20 Cal.3d 844"],
        "basis": "An injured worker does not surrender their constitutional right of privacy by filing an industrial claim. Subpoenaing or introducing sensitive, unrelated medical or mental health records where no psychiatric injury is claimed is unconstitutional.",
        "spoken_script": "Objection, violation of Applicant's constitutional right of privacy under Article I, Section 1 of the California Constitution. Under Martin v. WCAB, discovery is strictly limited to claimed industrial body parts. These records are irrelevant and constitutionally protected."
    }
]

def audit_exhibits(raw_text, msc_date=None):
    lines = [l.strip() for l in raw_text.splitlines() if l.strip()]
    audited = []
    
    current_exhibit = None
    for line in lines:
        # Match Exhibit indicators: "Exhibit A:", "Exhibit 1:", "Def Ex 1", "1.", etc.
        m_start = re.match(r'^(exhibit\s*[0-9a-z]+|def\s*ex\s*[0-9a-z]+|[0-9]+\.|\([0-9a-z]\))\s*[:\-\.]?\s*(.*)', line, re.I)
        if m_start:
            if current_exhibit:
                audited.append(current_exhibit)
            current_exhibit = {
                "id": m_start.group(1),
                "title": m_start.group(2) if m_start.group(2) else line,
                "full_text": line,
                "objections": []
            }
        else:
            if current_exhibit:
                current_exhibit["full_text"] += " " + line
            else:
                current_exhibit = {
                    "id": f"Ex {len(audited)+1}",
                    "title": line,
                    "full_text": line,
                    "objections": []
                }

    if current_exhibit:
        audited.append(current_exhibit)

    # Now run pattern matching
    for item in audited:
        text_lower = item["full_text"].lower()
        for p in STRIKE_PATTERNS:
            if re.search(p["regex"], text_lower):
                item["objections"].append(p)
                
        # Check date vs MSC date if provided
        if msc_date:
            dates = re.findall(r'(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4})', item["full_text"])
            for d in dates:
                for fmt in ("%m/%d/%Y", "%m-%d-%Y", "%m.%d.%Y", "%m/%d/%y"):
                    try:
                        dt = datetime.strptime(d, fmt)
                        if dt > msc_date:
                            item["objections"].append({
                                "id": "LATE_EVIDENCE_5502",
                                "category": "Labor Code § 5502(d)(3) Discovery Bar",
                                "objection_name": "Discovery Closed at MSC / Late Obtained Evidence",
                                "statutes": ["California Labor Code § 5502(d)(3)", "8 CCR § 10670(b)(3)"],
                                "cases": [
                                    "San Bernardino Community Hospital v. WCAB (Tuckerman) (1999) 74 Cal.App.4th 928",
                                    "DPR Construction v. WCAB (McClanahan) (2025) 111 Cal.App.5th 1136"
                                ],
                                "basis": f"Document is dated {d}, which post-dates the Mandatory Settlement Conference. Discovery closed at the MSC under Labor Code § 5502(d)(3).",
                                "spoken_script": "Objection, Your Honor, barred by Labor Code § 5502(d)(3) and Tuckerman. This exhibit post-dates the MSC and is strictly inadmissible."
                            })
                            break
                    except ValueError:
                        pass

    return audited

def generate_motion_in_limine(client_name, defendants, case_nos, audited_exhibits):
    doc_lines = []
    doc_lines.append("---")
    doc_lines.append(f'client_name: "{client_name.upper()}"')
    doc_lines.append(f'defendants: "{defendants}"')
    doc_lines.append(f'case_nos: "{case_nos}"')
    doc_lines.append('pleading_title: "APPLICANT’S MOTION IN LIMINE TO STRIKE AND EXCLUDE DEFENDANT’S DEFECTIVE TRIAL EXHIBITS (LABOR CODE §§ 5502(d)(3), 4062.3, 4664(b); EVID. CODE §§ 1152, 1200, 1400)"')
    doc_lines.append('footer_text: "APPLICANT\'S MOTION IN LIMINE TO EXCLUDE EXHIBITS"')
    doc_lines.append('attorney_contact: "ARNULFO F. GUTIERREZ, ESQ., SBN: 212260\\nLAW OFFICES OF ARNULFO F. GUTIERREZ, a p.l.c.\\n1137 W. MISSION BOULEVARD\\nPOMONA, CA 91766\\nTEL: (909) 469-9977; FAX: (909) 469-9978"')
    doc_lines.append(f'attorney_for: "ATTORNEY FOR APPLICANT\\n{client_name.upper()}"')
    doc_lines.append("---\n")
    
    doc_lines.append(f"COMES NOW Applicant, {client_name.upper()}, by and through her attorney of record, ARNULFO GUTIERREZ, ESQ., and respectfully moves this Honorable Workers' Compensation Appeals Board for an Order in Limine striking and excluding Defendant's proposed trial exhibits from the evidentiary record on the following verified grounds:\n")
    
    doc_lines.append("FACTS & PROCEDURAL POSTURE:\n")
    doc_lines.append(f"1. This matter is currently pending before the Workers' Compensation Appeals Board across Case Nos. {case_nos}.\n")
    doc_lines.append("2. Defendant has tendered a proposed exhibit list seeking to introduce documents that violate statutory rules of evidence, lack foundation, constitute inadmissible settlement contracts, or are barred by the discovery closure mandate of California Labor Code § 5502(d)(3).\n")
    
    doc_lines.append("ITEMIZED EVIDENTIARY OBJECTIONS & GROUNDS TO STRIKE:\n")
    
    strike_count = 0
    for idx, item in enumerate(audited_exhibits):
        if not item["objections"]:
            continue
        strike_count += 1
        doc_lines.append(f"OBJECTION TO DEFENDANT'S EXHIBIT: {item['id'].upper()} ({item['title']}):\n")
        doc_lines.append(f"Applicant objects to the admission of Defendant's proposed exhibit \"{item['full_text']}\" on the following grounds:\n")
        
        for ob in item["objections"]:
            doc_lines.append(f"* **{ob['objection_name']}:** {ob['basis']}")
            doc_lines.append(f"  *Authorities:* {', '.join(ob['statutes'] + ob['cases'])}.\n")
            
    doc_lines.append("CONCLUSION & PRAYER FOR RELIEF:\n")
    doc_lines.append("WHEREFORE, Applicant respectfully prays that this Honorable Appeals Board issue an Order:")
    doc_lines.append("1. Sustaining Applicant's evidentiary objections to Defendant's defective proposed exhibits;")
    doc_lines.append("2. Striking and excluding said exhibits from the evidentiary record at trial; and")
    doc_lines.append("3. Granting such other and further relief as the Board deems just and proper.\n")
    
    doc_lines.append(f"DATE: {datetime.now().strftime('%B %d, %Y')}\n")
    doc_lines.append("LAW OFFICES OF ARNULFO F. GUTIERREZ, a p.l.c.\n")
    doc_lines.append("______________________________________")
    doc_lines.append("ARNULFO F. GUTIERREZ, ESQ. (SBN: 212260)")
    doc_lines.append(f"Attorney for Applicant {client_name.upper()}\n")
    
    doc_lines.append("VERIFICATION:\n")
    doc_lines.append("STATE OF CALIFORNIA, COUNTY OF LOS ANGELES\n")
    doc_lines.append("I, the undersigned, declare:\n")
    doc_lines.append(f"I am an attorney at law licensed to practice before all courts of the State of California and the Workers' Compensation Appeals Board, and am the attorney of record for Applicant, {client_name.upper()}, in the above-entitled action.\n")
    doc_lines.append("I have read the foregoing APPLICANT’S MOTION IN LIMINE TO STRIKE AND EXCLUDE DEFENDANT’S DEFECTIVE TRIAL EXHIBITS and know the contents thereof. The facts stated therein are true of my own personal knowledge, except as to matters stated upon information and belief, and as to those matters, I believe them to be true.\n")
    doc_lines.append("I declare under penalty of perjury under the laws of the State of California that the foregoing is true and correct.\n")
    doc_lines.append(f"Executed on {datetime.now().strftime('%B %d, %Y')}, at Pomona, California.\n")
    doc_lines.append("______________________________________")
    doc_lines.append("ARNULFO F. GUTIERREZ, ESQ. (SBN: 212260)")
    doc_lines.append("Declarant / Attorney for Applicant\n")
    
    return "\n".join(doc_lines), strike_count

def generate_bench_cheatsheet(client_name, case_nos, audited_exhibits):
    out = []
    out.append(f"# ⚖️ TRIAL BENCH CHEATSHEET: DEFENSE EXHIBIT OBJECTIONS")
    out.append(f"**APPLICANT:** {client_name.upper()} | **CASE NOS:** {case_nos}")
    out.append(f"**DATE AUDITED:** {datetime.now().strftime('%B %d, %Y')}\n")
    out.append("---\n")
    
    for item in audited_exhibits:
        if not item["objections"]:
            out.append(f"### ✅ {item['id']}: {item['title']}")
            out.append("*No immediate statutory strike flags detected. Standard relevance/completeness apply.*\n")
            continue
            
        out.append(f"### 🛑 {item['id']}: {item['title']}")
        for ob in item["objections"]:
            out.append(f"**OBJECTION:** {ob['objection_name']}")
            out.append(f"**KEY STATUTES & CASES:** {', '.join(ob['statutes'] + ob['cases'])}")
            out.append(f"**SAY TO JUDGE (VERBATIM SCRIPT):**")
            out.append(f"> *\"{ob['spoken_script']}\"*\n")
            
    return "\n".join(out)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Audit and Strike Defendant Trial Exhibits in WCAB Litigation")
    parser.add_argument("--input", required=True, help="Path to text file containing defendant's proposed exhibits, or raw string")
    parser.add_argument("--client", default="ISABEL SOLIS", help="Applicant client name")
    parser.add_argument("--defendants", default="DEPENDABLE EMPLOYER SOLUTIONS; NEXT LEVEL ADMINISTRATORS LLC", help="Defendants")
    parser.add_argument("--docket", default="ADJ21892150", help="WCAB Case numbers")
    parser.add_argument("--msc-date", default=None, help="Date of MSC in MM/DD/YYYY format for discovery closure audit")
    parser.add_argument("--output-dir", default=None, help="Directory to save generated motion and bench cheatsheet")
    
    args = parser.parse_args()
    
    if os.path.exists(args.input):
        with open(args.input, "r", encoding="utf-8", errors="ignore") as f:
            raw_text = f.read()
    else:
        raw_text = args.input
        
    msc_dt = None
    if args.msc_date:
        for fmt in ("%m/%d/%Y", "%m-%d-%Y", "%Y-%m-%d"):
            try:
                msc_dt = datetime.strptime(args.msc_date, fmt)
                break
            except ValueError:
                pass

    audited = audit_exhibits(raw_text, msc_dt)
    
    motion_md, count = generate_motion_in_limine(args.client, args.defendants, args.docket, audited)
    bench_md = generate_bench_cheatsheet(args.client, args.docket, audited)
    
    out_dir = args.output_dir if args.output_dir else os.getcwd()
    os.makedirs(out_dir, exist_ok=True)
    
    motion_file = os.path.join(out_dir, "MOTION_IN_LIMINE_TO_STRIKE_DEFENSE_EXHIBITS.md")
    bench_file = os.path.join(out_dir, "TRIAL_BENCH_OBJECTIONS_CHEATSHEET.md")
    
    with open(motion_file, "w", encoding="utf-8") as f:
        f.write(motion_md)
        
    with open(bench_file, "w", encoding="utf-8") as f:
        f.write(bench_md)
        
    print(f"Audited {len(audited)} defense exhibits. Found {count} exhibits subject to mandatory strikes!")
    print(f"Saved Motion in Limine: {motion_file}")
    print(f"Saved Trial Bench Cheatsheet: {bench_file}")

    # Compile to conformed 28-line DOCX if compiler exists
    compiler_path = r"I:\.genieflowai.brain\src\compile_markdown_to_pleading.py"
    if os.path.exists(compiler_path):
        docx_output = os.path.join(out_dir, "MOTION_IN_LIMINE_TO_STRIKE_DEFENSE_EXHIBITS.docx")
        try:
            print("Compiling conformed 28-line legal pleading DOCX...")
            res = subprocess.run([sys.executable, compiler_path, motion_file, docx_output], capture_output=True, text=True)
            if res.returncode == 0:
                print(f"Conformed 28-Line Pleading DOCX compiled: {docx_output}")
            else:
                print(f"Compiler warning: {res.stderr}")
        except Exception as e:
            print(f"Compiler error: {e}")
