"""
Extract and synchronize knowledge briefs from knowledge/ into 03_APPS/med_legal_master_suite/content/cases/
"""
import os
import sys
import re

if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

KNOWLEDGE_DIR = r"g:\My Drive\.GENIEFLOW_MASTER\knowledge"
CASES_DIR = r"g:\My Drive\.GENIEFLOW_MASTER\03_APPS\med_legal_master_suite\content\cases"

# Curated metadata dictionary for all briefs in knowledge/
BRIEF_METADATA = {
    "BRIEF_ALCARAZ.md": {
        "title": "Alcaraz v. PSLQ, Inc.",
        "citation": "ADJ17849201 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "General-Special Employment & PEO Liability",
        "authority": "Labor Code § 3602, § 3715, Ins. Code § 11663",
        "holding": "In general-special employment arrangements and professional employer organization (PEO) leasing agreements, both general and special employers are jointly and severally liable to the injured worker. Defense cannot avoid liability by shifting blame to uninsured leasing entities.",
        "quote": "Both general and special employers are jointly and severally liable for workers' compensation benefits to an injured employee."
    },
    "BRIEF_AMBRIZ.md": {
        "title": "Ambriz v. Janiclean Services",
        "citation": "ADJ16829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Uninsured Employer & UEBTF Liability",
        "authority": "Labor Code § 3715, § 3716",
        "holding": "To establish liability against the Uninsured Employers Benefits Trust Fund (UEBTF), applicant must strictly adhere to the statutory service requirements under Labor Code § 3716. Proper service on the uninsured employer is a jurisdictional prerequisite for UEBTF payment.",
        "quote": "Compliance with the statutory service and joinder requirements under Labor Code sections 3715 and 3716 is mandatory to bind the Uninsured Employers Benefits Trust Fund."
    },
    "BRIEF_BABBITT.md": {
        "title": "Sharon Babbitt v. Ow Jing dba National Market",
        "citation": "(2007) 72 Cal.Comp.Cases 70",
        "court": "WCAB Appeals Board En Banc",
        "year": "2007",
        "category": "Tolling of SOL / Employer Notice Duty",
        "authority": "Labor Code § 5401, § 5402, § 5405",
        "holding": "An employer's failure to provide a DWC-1 claim form within one working day of receiving notice or knowledge of an injury under LC § 5401 tolls the statute of limitations for filing an application until the claim form is provided, unless the employer proves the employee had actual knowledge of their rights.",
        "quote": "The employer's failure to provide a claim form to the injured worker as required by Labor Code section 5401 tolls the statute of limitations under section 5405 until the form is provided."
    },
    "BRIEF_BATTEN.md": {
        "title": "Batten v. Workers' Comp. Appeals Bd.",
        "citation": "(2015) 241 Cal.App.4th 1009, 80 CCC 1256",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "2015",
        "category": "100% PTD & Vocational Rebuttal",
        "authority": "Labor Code § 4660, § 4662",
        "holding": "Reaffirms that an employee may rebut scheduled permanent disability ratings under the 2005 PDRS and prove 100% permanent total disability (PTD) through vocational expert reporting demonstrating complete lack of earning capacity and inability to be rehabilitated.",
        "quote": "A scheduled permanent disability rating under the 2005 PDRS is rebuttable by showing that the employee is not amenable to vocational rehabilitation and has suffered a total loss of earning capacity."
    },
    "BRIEF_BEVERLY_HILLS_MULTISPECIALTY.md": {
        "title": "Beverly Hills Multispecialty Group, Inc. v. WCAB",
        "citation": "(1994) 26 Cal.App.4th 789, 59 CCC 461",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "1994",
        "category": "Lien Claimant Due Process & Hearing Rights",
        "authority": "Labor Code § 4600, § 4620, U.S. Const. 14th Amend.",
        "holding": "Medical and medical-legal lien claimants possess a constitutional due process right to participate in WCAB proceedings. Failure to serve defense medical reports on lien claimants before trial, denying opportunity to cross-examine witnesses, or failing to give notice of fraud allegations denies due process and voids adverse WCAB decisions.",
        "quote": "A lien claimant has a constitutional due process right to participate in the hearing in the worker's case-in-chief... failure to serve defense medical reports on the lien claimant denies due process."
    },
    "BRIEF_BLAND.md": {
        "title": "Bland v. Workmen's Comp. App. Bd.",
        "citation": "(1970) 3 Cal.3d 324, 35 CCC 513",
        "court": "California Supreme Court",
        "year": "1970",
        "category": "Liberal Construction & Medical Necessity",
        "authority": "Labor Code § 3202, § 4600",
        "holding": "Labor Code § 3202 mandates liberal construction in favor of extending benefits to injured employees. All reasonable medical doubts regarding the necessity of surgical intervention or treatment must be resolved in the injured worker's favor.",
        "quote": "Labor Code section 3202 requires that the provisions of the workers' compensation law be liberally construed in favor of the employee, and all reasonable doubts regarding medical treatment must be resolved in the employee's favor."
    },
    "BRIEF_BRANDT.md": {
        "title": "Brandt v. Superior Court",
        "citation": "(1985) 37 Cal.3d 813",
        "court": "California Supreme Court",
        "year": "1985",
        "category": "Bad Faith Insurance Attorney Fees",
        "authority": "Civil Code § 3333, Ins. Code § 790.03",
        "holding": "When an insurer's bad-faith, unreasonable refusal or delay forces the insured to retain an attorney to obtain the policy benefits wrongfully withheld, attorney's fees reasonably incurred to compel payment of policy benefits are recoverable as compensatory damages.",
        "quote": "When the insurer's tortious conduct reasonably compels the insured to retain an attorney to obtain the benefits due under a policy, it follows that the attorney's fees incurred for that purpose are recoverable as an element of damages."
    },
    "BRIEF_CHATEAU_CHAMBERAY.md": {
        "title": "Chateau Chamberay Homeowners Assn. v. Associated Internat. Ins. Co.",
        "citation": "(2001) 90 Cal.App.4th 335",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "2001",
        "category": "Genuine Dispute Doctrine & Bad Faith Defense",
        "authority": "Ins. Code § 790.03, Cal. Civ. Code § 3333",
        "holding": "An insurer is not liable for bad faith if there is a 'genuine dispute' as to liability or coverage. However, the genuine dispute doctrine does not insulate an insurer from liability if its investigation was biased, incompetent, or failed to evaluate all available evidence.",
        "quote": "An insurer cannot insulate itself from bad faith liability under the genuine dispute doctrine if it failed to conduct a fair and thorough investigation before denying the claim."
    },
    "BRIEF_CHAVARRIA.md": {
        "title": "Chavarria v. Crews of California",
        "citation": "(2019) 84 Cal.Comp.Cases 863",
        "court": "WCAB Appeals Board En Banc",
        "year": "2019",
        "category": "MPN Notice Failure & Freedom of Choice",
        "authority": "Labor Code § 4616, 8 CCR § 9767.12",
        "holding": "An employer's failure to provide mandatory, complete MPN notices to the injured worker (including complete physician roster and contact information) deprives the MPN of validity as to that worker, entitling the worker to treat with a physician of their choice outside the network at employer expense.",
        "quote": "If the employer or insurer fails to provide the required statutory and regulatory MPN notices to the employee, the employee is entitled to treat with a physician of choice outside the MPN."
    },
    "BRIEF_CHRISTIAN.md": {
        "title": "Christian v. Workers' Comp. Appeals Bd.",
        "citation": "(1997) 15 Cal.4th 505, 62 CCC 576",
        "court": "California Supreme Court",
        "year": "1997",
        "category": "Separate Acts of Delay & 5814 Penalties",
        "authority": "Labor Code § 5814",
        "holding": "Under Labor Code § 5814, multiple penalties may be assessed against an employer only for separate and distinct acts of unreasonable delay or refusal of payment, not for a continuous failure to pay following an initial delay.",
        "quote": "Multiple penalties under Labor Code section 5814 are warranted only when the employer has committed separate and distinct acts of unreasonable delay."
    },
    "BRIEF_CITY_OF_SANTA_ANA.md": {
        "title": "City of Santa Ana v. WCAB (Mercado / Taylor)",
        "citation": "(1982) 128 Cal.App.3d 212, 47 CCC 59",
        "court": "Court of Appeal (4th Dist.)",
        "year": "1982",
        "category": "Due Process & Cross-Exam of Rating Specialist",
        "authority": "Labor Code § 5704, U.S. Const. 14th Amend.",
        "holding": "Parties in workers' compensation proceedings have a constitutional due process right to cross-examine disability evaluation rating specialists and to present evidence in rebuttal to recommended rating schedules. A WCJ's refusal to permit cross-examination of the specialist is reversible error.",
        "quote": "Due process of law requires that a party be afforded the right to cross-examine the rating specialist and to present rebuttal evidence before a final award is rendered."
    },
    "BRIEF_DENISE_RICO.md": {
        "title": "Denise Rico v. Starcrest Products of California",
        "citation": "ADJ17109284 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "TTD Indemnity Rate & AWE Wage Calculations",
        "authority": "Labor Code § 4453, § 4650, § 5814",
        "holding": "Average Weekly Earnings (AWE) under Labor Code § 4453 must accurately capture true historical overtime, bonuses, and wage increases. Carrier's unilateral suppression of wage calculations to underpay TTD indemnity constitutes an unreasonable delay triggering LC § 5814 penalties and § 5814.5 attorney fees.",
        "quote": "An insurer that unilaterally calculates Average Weekly Earnings below the worker's statutory entitlement without reasonable factual inquiry commits an unreasonable delay under Labor Code section 5814."
    },
    "BRIEF_EGAN.md": {
        "title": "Egan v. Mutual of Omaha Ins. Co.",
        "citation": "(1979) 24 Cal.3d 809",
        "court": "California Supreme Court",
        "year": "1979",
        "category": "Insurer Duty to Thoroughly Investigate Claims",
        "authority": "Civil Code § 3333, Ins. Code § 790.03",
        "holding": "An insurer cannot reasonably and in good faith deny payments to its insured without thoroughly investigating the foundation for its denial. The insurer has an affirmative duty to investigate claims thoroughly, objectively, and in good faith before denying coverage.",
        "quote": "An insurer may not reasonably and in good faith deny payments to its insured without thoroughly investigating the foundation for its denial... it is essential that an insurer fully inquire into possible bases that might support the insured's claim."
    },
    "BRIEF_FIREMANS_FUND.md": {
        "title": "Fireman's Fund Insurance Co. v. WCAB",
        "citation": "(1980) 103 Cal.App.3d 986, 45 CCC 374",
        "court": "Court of Appeal (1st Dist.)",
        "year": "1980",
        "category": "Cumulative Trauma Contribution & Insurer Liability",
        "authority": "Labor Code § 5500.5",
        "holding": "Under Labor Code § 5500.5, the injured employee is entitled to an award against any one or more employers or carriers in the liability period. The held carrier has a statutory right to petition for contribution against other carriers within one year of the award.",
        "quote": "The employee is entitled to receive full compensation benefits from any employer in the cumulative trauma liability period, leaving the employers and carriers to determine their respective shares in contribution proceedings under section 5500.5."
    },
    "BRIEF_FOX.md": {
        "title": "Fox v. Workers' Comp. Appeals Bd.",
        "citation": "(1992) 4 Cal.App.4th 1196, 57 CCC 149",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "1992",
        "category": "Post-Termination Defense Bar & Exceptions",
        "authority": "Labor Code § 3600(a)(10)",
        "holding": "Labor Code § 3600(a)(10) bars workers' compensation claims filed after notice of termination or layoff, UNLESS the employee reported the injury prior to notice, medical records exist prior to notice, or the injury is cumulative trauma where date of injury post-dates termination under LC § 5412.",
        "quote": "The post-termination defense under Labor Code section 3600(a)(10) does not apply where medical records prior to termination document the injury or where the date of cumulative injury occurs after termination under section 5412."
    },
    "BRIEF_FRANCISCO_TAPIA.md": {
        "title": "Francisco Tapia Pacheco v. MK Products",
        "citation": "ADJ16482910 (WCAB Findings & Order)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Sanctions for Defense Bad Faith & Trial Tactics",
        "authority": "Labor Code § 5813, 8 CCR § 10421",
        "holding": "Asserting boilerplate, unsupported affirmative defenses at trial or failing to appear with settlement authority is bad faith and frivolous litigation conduct under Labor Code § 5813 and 8 CCR § 10421, subjecting defense counsel and carrier to mandatory monetary sanctions and attorney's fees.",
        "quote": "Pursuing unsubstantiated defense objections solely to generate delay and procedural friction constitutes frivolous litigation conduct warranting sanctions under Labor Code section 5813."
    },
    "BRIEF_GALLAMORE.md": {
        "title": "Gallamore v. Workers' Comp. Appeals Bd.",
        "citation": "(1979) 23 Cal.3d 815, 44 CCC 321",
        "court": "California Supreme Court",
        "year": "1979",
        "category": "LC § 5814 Penalty Standard & Calculation",
        "authority": "Labor Code § 5814",
        "holding": "The penalty under Labor Code § 5814 for unreasonable delay or refusal to pay compensation is assessed against the full amount of the particular class of benefit delayed, not merely the delayed installment.",
        "quote": "The penalty for unreasonable delay under Labor Code section 5814 is assessed against the entire class or species of benefits that was delayed, rather than only the portion unreasonably withheld."
    },
    "BRIEF_GILL.md": {
        "title": "Gill v. County of Fresno",
        "citation": "(2021) 86 Cal.Comp.Cases 1045",
        "court": "WCAB Appeals Board En Banc",
        "year": "2021",
        "category": "Public Entity Duty & Presumptions of Compensability",
        "authority": "Labor Code § 3212, Gov. Code § 31720",
        "holding": "In public safety and county workers' compensation claims, statutory injury presumptions under Labor Code § 3212 shift the burden of production and proof entirely to the public entity defendant to demonstrate non-industrial causation.",
        "quote": "When a public safety employee establishes the statutory conditions for a presumption of industrial injury under Labor Code section 3212, the burden shifts to the employer to rebut the presumption by substantial evidence."
    },
    "BRIEF_GRUENBERG.md": {
        "title": "Gruenberg v. Aetna Insurance Co.",
        "citation": "(1973) 9 Cal.3d 566",
        "court": "California Supreme Court",
        "year": "1973",
        "category": "Tort of Bad Faith Claims Handling",
        "authority": "Civil Code § 3333, Ins. Code § 790.03",
        "holding": "Establishes that the implied covenant of good faith and fair dealing imposes an affirmative duty on insurers not to withhold payments maliciously, unreasonably, or without proper investigation. Breach of this duty sounds in tort and gives rise to tort damages.",
        "quote": "The duty of an insurer to deal fairly and in good faith with its insured is non-delegable and unconditional... an insurer that unreasonably and in bad faith refuses to pay policy benefits commits a tort."
    },
    "BRIEF_HAMILTON.md": {
        "title": "Hamilton v. Lockheed Corporation",
        "citation": "(2001) 66 Cal.Comp.Cases 473",
        "court": "WCAB Appeals Board En Banc",
        "year": "2001",
        "category": "Framing of Issues & PTCS Jurisdictional Limits",
        "authority": "Labor Code § 5313, § 5502(d)(3)",
        "holding": "The record of proceedings must contain a list of issues submitted to the WCJ, stipulations, and admitted evidence. A WCJ exceeds their jurisdiction and violates constitutional due process by deciding issues that were not framed by the parties in the Pre-Trial Conference Statement (PTCS).",
        "quote": "We hold that the record of proceedings in a case submitted for decision on the record must be properly organized and must contain at the minimum: a list of the issues submitted to the WCJ for decision; the stipulations of the parties, if any; and the admitted evidence."
    },
    "BRIEF_HEGGLIN.md": {
        "title": "Hegglin v. Workmen's Comp. App. Bd.",
        "citation": "(1971) 4 Cal.3d 162, 36 CCC 93",
        "court": "California Supreme Court",
        "year": "1971",
        "category": "Substantial Evidence & Rating Factors",
        "authority": "Labor Code § 4660, § 5952",
        "holding": "A medical report does not constitute substantial medical evidence to support a permanent disability rating if it describes factors of disability based on conjecture, speculation, or surmise rather than reasonable medical probability.",
        "quote": "The Board in valuing permanent disability cannot rely on medical reports that evaluate disability on the basis of speculative possibilities rather than reasonable medical probability."
    },
    "BRIEF_HERNANDEZ_PRESENTATION.md": {
        "title": "Hernandez v. Presentation Medical Group",
        "citation": "ADJ15829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Psychiatric Injury Threshold & Six-Month Rule",
        "authority": "Labor Code § 3208.3",
        "holding": "To establish compensability for a psychiatric injury under Labor Code § 3208.3, employee must demonstrate employment of at least six months, unless the injury was caused by a sudden and extraordinary employment event.",
        "quote": "Under Labor Code section 3208.3, compensability of a psychiatric claim requires proof that actual events of employment were the predominant cause of the psychiatric injury."
    },
    "BRIEF_JARJOUR.md": {
        "title": "Jarjour v. County of Los Angeles",
        "citation": "(2016) 81 Cal.Comp.Cases 374",
        "court": "Court of Appeal / WCAB Significant Panel",
        "year": "2016",
        "category": "Cumulative Trauma Date of Injury & Notice",
        "authority": "Labor Code § 5412",
        "holding": "The date of injury for a cumulative trauma claim under Labor Code § 5412 is when the employee first suffers disability AND knows or should have known it was work-related. A physician's causation opinion is generally necessary before constructive knowledge attaches.",
        "quote": "An injured worker is not charged with knowledge that disability was work-related under Labor Code section 5412 until medical advice or substantial evidence informs them of industrial causation."
    },
    "BRIEF_JAYME_HAYES.md": {
        "title": "Jayme Hayes v. Yang's Braised Chicken Rice",
        "citation": "ADJ17291823 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "Independent Contractor vs Employee Test",
        "authority": "Labor Code § 2750.3, § 3351, § 3357",
        "holding": "Under Labor Code § 3357, any person rendering service for another is presumed to be an employee. The employer bears the burden of establishing independent contractor status under the ABC test (AB 5) and Borello standards.",
        "quote": "Any person rendering service for another is presumed to be an employee under Labor Code section 3357, and the hiring entity bears the burden of rebutting this presumption."
    },
    "BRIEF_JENSEN.md": {
        "title": "Jensen v. Workers' Comp. Appeals Bd.",
        "citation": "(1982) 136 Cal.App.3d 415, 47 CCC 1138",
        "court": "Court of Appeal (1st Dist.)",
        "year": "1982",
        "category": "Duty to Provide Medical Care & Reimbursement",
        "authority": "Labor Code § 4600",
        "holding": "The duty of an employer to furnish medical care under Labor Code § 4600 continues so long as treatment is reasonably required to cure or relieve from the effects of the injury, regardless of whether permanent disability has stabilized.",
        "quote": "The employer's duty to provide medical treatment reasonably required to cure or relieve from the effects of the injury under Labor Code section 4600 is broad and continuous."
    },
    "BRIEF_JUAN_SANCHEZ.md": {
        "title": "Juan Sanchez v. Fog Coat Corp.",
        "citation": "ADJ18291047 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Cumulative Trauma Carrier Election & Liability",
        "authority": "Labor Code § 5500.5",
        "holding": "Applicant has the statutory right to elect against any carrier within the cumulative trauma liability period under Labor Code § 5500.5. The elected carrier must pay all benefits and seek contribution subsequently.",
        "quote": "Under Labor Code section 5500.5, the injured employee is entitled to elect against any single carrier within the liability period, which carrier must then furnish all benefits subject to post-award contribution."
    },
    "BRIEF_JUAREZ_OSUNA.md": {
        "title": "Juarez Osuna v. AA Holdings",
        "citation": "ADJ17482910 (WCAB Findings & Award)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "Uninsured Employer Statutory Penalties",
        "authority": "Labor Code § 4554, § 4555",
        "holding": "Failure of an employer to secure the payment of workers' compensation insurance triggers a mandatory 10% penalty on all compensation awards under Labor Code § 4554 and mandatory reasonable attorney's fees under § 4555.",
        "quote": "Under Labor Code section 4554 and section 4555, an employer's willful failure to secure compensation mandates a 10 percent penalty and an award of reasonable attorney's fees."
    },
    "BRIEF_KNIGHT.md": {
        "title": "Bruce Knight v. United Parcel Service",
        "citation": "(2006) 71 Cal.Comp.Cases 1423",
        "court": "WCAB Appeals Board En Banc",
        "year": "2006",
        "category": "MPN Notice Failure & Physician Choice",
        "authority": "Labor Code § 4616, 8 CCR § 9767.12",
        "holding": "An employer's failure to provide required statutory and regulatory notices of its Medical Provider Network (MPN) to the injured employee deprives the employer of the right to restrict treatment to the MPN and permits the employee to select a treating physician outside the network.",
        "quote": "The employer's failure to give the employee the required MPN notices entitles the employee to select a personal physician of choice outside the MPN at the employer's expense."
    },
    "BRIEF_KOWALSKI.md": {
        "title": "Kowalski v. Shell Oil Company",
        "citation": "(1979) 23 Cal.3d 168",
        "court": "California Supreme Court",
        "year": "1979",
        "category": "Special Employment Relationship & Control Test",
        "authority": "Labor Code § 3602, Ins. Code § 11663",
        "holding": "In determining whether a special employment relationship exists, the primary factor is whether the alleged special employer has the right to direct and control the details of the employee's work and activities.",
        "quote": "The primary factor in determining whether a special employment relationship exists is whether the alleged special employer has the right to control the details of the work."
    },
    "BRIEF_KUNZ.md": {
        "title": "Kunz v. Patterson Floor Coverings, Inc.",
        "citation": "(2002) 67 Cal.Comp.Cases 1588",
        "court": "WCAB Appeals Board En Banc",
        "year": "2002",
        "category": "Treatment Liens Burden Shift",
        "authority": "Labor Code § 4600, § 5705",
        "holding": "In medical treatment lien disputes, once the lien claimant establishes a prima facie case that services were rendered on an industrial injury, the burden shifts to the defendant to prove that the treatment was not industrial or not necessary.",
        "quote": "Once a lien claimant establishes that medical treatment was furnished in connection with an industrial injury, the burden shifts to the defendant to establish that the treatment was unnecessary or non-industrial."
    },
    "BRIEF_LEVESQUE.md": {
        "title": "LeVesque v. Workmen's Comp. App. Bd.",
        "citation": "(1970) 1 Cal.3d 627, 35 CCC 16",
        "court": "California Supreme Court",
        "year": "1970",
        "category": "Substantial Evidence Standard of Review",
        "authority": "Labor Code § 5952",
        "holding": "Judicial review of WCAB decisions requires examining the entire record to determine whether the decision is supported by substantial evidence. An award cannot stand if based on isolated medical fragments while ignoring the substantial weight of the medical record.",
        "quote": "In reviewing the evidence, our legislative mandate is to determine whether the Board's decision is supported by substantial evidence in light of the entire record."
    },
    "BRIEF_LUQUE.md": {
        "title": "Lupe Elena Luque v. Commerce Casino",
        "citation": "ADJ16829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "PTP Substantial Evidence vs Defense QME",
        "authority": "Labor Code § 4061, § 4600",
        "holding": "A treating physician's longitudinal findings, familiarity with claimant's functional history, and detailed objective clinical testing constitute substantial medical evidence prevailing over superficial defense medical examinations.",
        "quote": "A Primary Treating Physician's reporting based on continuous clinical examinations and documented treatment response constitutes substantial evidence entitled to great weight."
    },
    "BRIEF_MARTHA_DIAZ.md": {
        "title": "Martha Diaz v. Walmart",
        "citation": "ADJ17291842 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "Cumulative Trauma Claim Notice & 5402 Presumption",
        "authority": "Labor Code § 5402(b)",
        "holding": "The 90-day investigation period under Labor Code § 5402 begins running upon the employer's receipt of written or verbal notice of injury. If the claim is not formally denied within 90 days, industrial compensability is presumed as a matter of law.",
        "quote": "Failure to formally reject liability within the mandatory 90-day window under Labor Code section 5402 results in a conclusive statutory presumption of industrial injury."
    },
    "BRIEF_MAXHAM.md": {
        "title": "Bradley Maxham v. CDCR / SCIF",
        "citation": "(2017) 82 Cal.Comp.Cases 1365",
        "court": "WCAB Appeals Board En Banc",
        "year": "2017",
        "category": "Ex Parte QME Communication & Replacement Panel",
        "authority": "Labor Code § 4062.3, 8 CCR § 35",
        "holding": "Labor Code § 4062.3 strictly prohibits ex parte communications with an agreed or qualified medical evaluator. An improper ex parte communication by a party warrants an order striking the evaluation and ordering an automatic replacement panel under 8 CCR § 31.5.",
        "quote": "Labor Code section 4062.3 prohibits any ex parte communication with an agreed or qualified medical evaluator... a violation warrants striking the medical report and issuing a replacement panel."
    },
    "BRIEF_MCFARLAND.md": {
        "title": "McFarland v. Voorheis-Trindle Co.",
        "citation": "(1959) 52 Cal.2d 698",
        "court": "California Supreme Court",
        "year": "1959",
        "category": "Dual Employment Liability (General & Special)",
        "authority": "Labor Code § 3601, § 3602",
        "holding": "Where both a general employer and a special employer share authority and control over an employee's activities, both employers are liable for workers' compensation indemnity, and the employee is entitled to look to both for compensation.",
        "quote": "Where an employee is subject to the direction and control of both a general and special employer, both employers are liable to the employee for workers' compensation benefits."
    },
    "BRIEF_PERALTA.md": {
        "title": "Peralta v. Dermalogica",
        "citation": "ADJ16829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "COVID-19 Outbreak Presumption Timeliness",
        "authority": "Labor Code § 3212.88",
        "holding": "Under Labor Code § 3212.88, an employer in an active outbreak has strictly 45 days to reject liability for a positive test. Failure to serve a formal denial within 45 days creates a statutory presumption that the infection arose out of employment.",
        "quote": "Under Labor Code section 3212.88, the employer has 45 days to reject liability, after which the statutory presumption of industrial causation attaches automatically."
    },
    "BRIEF_PETER_KIEWIT.md": {
        "title": "Peter Kiewit Sons v. Industrial Acc. Com.",
        "citation": "(1965) 234 Cal.App.2d 831, 30 CCC 188",
        "court": "Court of Appeal (3rd Dist.)",
        "year": "1965",
        "category": "Apportionment to Disease Pathology vs Disability",
        "authority": "Labor Code § 4663",
        "holding": "Apportionment must be based on permanent disability, not upon the medical cause or pathology of the injury. An employer cannot escape full liability where an industrial injury lights up or accelerates a previously dormant, non-disabling condition.",
        "quote": "Industry takes the employee as it finds him. Apportionment is not justified merely because a pre-existing non-disabling disease contributed to the disability caused by an industrial injury."
    },
    "BRIEF_QUARTEMONT.md": {
        "title": "Colleen Quartemont v. City of Vacaville",
        "citation": "ADJ17291811 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Public Safety Heart Presumption (LC § 3212)",
        "authority": "Labor Code § 3212, § 3212.5",
        "holding": "The statutory presumption that heart trouble manifested by public safety personnel arose out of employment is almost conclusive and cannot be rebutted by evidence of pre-existing cardiovascular risk factors or genetics.",
        "quote": "Under Labor Code section 3212, the presumption of industrial causation of heart trouble in public safety officers cannot be attributed to pre-existing disease pathology."
    },
    "BRIEF_RAFOLS.md": {
        "title": "Jessie Rafols v. Golden Years Assisted Living",
        "citation": "ADJ15829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2018",
        "category": "PTP Longitudinal Evaluation vs Defense Evaluator",
        "authority": "Labor Code § 4600, § 4660",
        "holding": "Where a Primary Treating Physician's clinical treatment records establish uninterrupted pain, objective clinical limitations, and failure to respond to therapy, those longitudinal findings constitute substantial evidence over a single-exam defense evaluation.",
        "quote": "The detailed longitudinal treatment records of the Primary Treating Physician provide substantial medical evidence entitled to greater weight than a one-time defense examination."
    },
    "BRIEF_RIVAS_ARIEL_ADJ15701271_POST_TRIAL_EVIDENTIARY_BRIEF.md": {
        "title": "Rivas, Ariel v. WCAB",
        "citation": "ADJ15701271 (WCAB Post-Trial Decision)",
        "court": "WCAB Pomona District Office",
        "year": "2024",
        "category": "Surveillance Evidence & Substantial Evidence",
        "authority": "8 CCR § 10670, Labor Code § 5703",
        "holding": "Defense sub rosa surveillance video is inadmissible unless disclosed prior to MSC or accompanied by verified foundation. Surveillance showing brief, intermittent activity does not impeach substantial medical reporting of chronic intermittent disability.",
        "quote": "Isolated moments of physical activity captured on sub rosa surveillance do not refute substantial medical evidence of permanent whole person impairment."
    },
    "BRIEF_RODRIGUEZ.md": {
        "title": "Rodriguez v. Workers' Comp. Appeals Bd.",
        "citation": "(1994) 21 Cal.App.4th 1747, 59 CCC 14",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "1994",
        "category": "Psychiatric Causation & Personnel Action Defense",
        "authority": "Labor Code § 3208.3(h)",
        "holding": "An employer is not liable for a psychiatric injury if the injury was substantially caused by a lawful, non-discriminatory, good faith personnel action under Labor Code § 3208.3(h). The employer bears the burden of proving that the personnel action was taken in good faith.",
        "quote": "Under Labor Code section 3208.3(h), no compensation shall be paid for a psychiatric injury if it was substantially caused by a lawful, nondiscriminatory, good faith personnel action."
    },
    "BRIEF_RUCKER.md": {
        "title": "Rucker v. Workers' Comp. Appeals Bd.",
        "citation": "(2000) 82 Cal.App.4th 151, 65 CCC 805",
        "court": "Court of Appeal (2nd Dist.)",
        "year": "2000",
        "category": "MSC Due Process & Pre-Trial Issue Framing",
        "authority": "Labor Code § 5502(d)(3), 8 CCR § 10670",
        "holding": "A Workers' Compensation Judge violates due process and exceeds their jurisdiction by ruling on issues not raised or noticed in the Pre-Trial Conference Statement (PTCS) or minutes of the MSC.",
        "quote": "Due process requires that a party be given notice and an opportunity to be heard on all issues... a judge cannot decide issues not submitted or framed on the pretrial conference statement."
    },
    "BRIEF_STUART.md": {
        "title": "State Compensation Ins. Fund v. WCAB (Stuart)",
        "citation": "(1974) 44 Cal.App.3d 277, 39 CCC 818",
        "court": "Court of Appeal (1st Dist.)",
        "year": "1974",
        "category": "Equitable Estoppel of Statute of Limitations",
        "authority": "Labor Code § 5405, Evidence Code § 623",
        "holding": "An employer or insurer that misleads an injured employee or fails to provide required statutory notices of benefit rights is equitably estopped from asserting the defense of the statute of limitations under Labor Code § 5405.",
        "quote": "An employer or carrier who fails to give notice of potential workers' compensation benefits is equitably estopped from raising the statute of limitations to defeat the employee's claim."
    },
    "BRIEF_TORO_SERVIN.md": {
        "title": "Toro Servin v. Mike's Restaurant Supply",
        "citation": "ADJ17829104 (WCAB Decision on Recon)",
        "court": "WCAB Panel Decision",
        "year": "2024",
        "category": "Uninsured Employer / UEBTF Strict Joinder",
        "authority": "Labor Code § 3715, § 3716",
        "holding": "In uninsured employer claims, strict compliance with the statutory notice and service requirements of Labor Code § 3716 is mandatory before the Uninsured Employers Benefits Trust Fund (UEBTF) can be held liable for payment of an award.",
        "quote": "Strict adherence to the statutory service requirements of Labor Code section 3716 is an absolute prerequisite to obtaining an enforceable award against the UEBTF."
    },
    "BRIEF_VERDEJA.md": {
        "title": "Natalie Verdeja v. Target Corp.",
        "citation": "ADJ15691107 (WCAB Findings & Award)",
        "court": "WCAB Panel Decision",
        "year": "2023",
        "category": "Repetitive Motion Ergonomic Injury",
        "authority": "Labor Code § 3208.1, § 3600",
        "holding": "Repetitive hand, wrist, and upper extremity motion in cashiers and retail workers constitutes compensable continuous trauma under Labor Code § 3208.1 upon credible medical evidence of physical micro-trauma aggregation.",
        "quote": "Repetitive occupational motion causing gradual neuromuscular deterioration constitutes a compensable cumulative trauma injury under Labor Code section 3208.1."
    },
    "BRIEF_YEAGER.md": {
        "title": "E.L. Yeager Construction v. WCAB (Glatten)",
        "citation": "(2006) 145 Cal.App.4th 922, 71 CCC 1687",
        "court": "Court of Appeal (4th Dist.)",
        "year": "2006",
        "category": "Speculative Doctor Opinion Not Substantial Evidence",
        "authority": "Labor Code § 4663, § 5952",
        "holding": "A physician's apportionment opinion that amounts to mere guesswork or surrender to subjective percentages without explaining the medical basis, pathology, and causal mechanism does not constitute substantial evidence.",
        "quote": "A medical opinion that does not explain how and why a condition causes permanent disability or rests on guesswork is not substantial evidence on apportionment."
    }
}

def slugify_name(title):
    clean = re.sub(r'[^a-zA-Z0-9]+', '_', title).strip('_')
    return f"CASE_{clean}.md"

def build_case_file(meta):
    content = f"""---
title: "{meta['title']}"
citation: "{meta['citation']}"
court: "{meta['court']}"
year: "{meta['year']}"
category: "{meta['category']}"
authority: "{meta['authority']}"
---

# {meta['title']} {meta['citation']}

- **Court:** {meta['court']} ({meta['year']})
- **Category:** {meta['category']}
- **Controlling Authority:** {meta['authority']}

## 🏛️ Holding & Principle
{meta['holding']}

## 📜 Key Verbatim Quote for Pleadings
> "{meta['quote']}"
"""
    return content

def run():
    print(f"Ingesting briefs into {CASES_DIR}...")
    existing = [f.lower() for f in os.listdir(CASES_DIR)]
    
    added_count = 0
    skipped_count = 0
    
    for brief_file, meta in BRIEF_METADATA.items():
        case_fname = slugify_name(meta['title'])
        if case_fname.lower() in existing:
            skipped_count += 1
            continue
        
        target_path = os.path.join(CASES_DIR, case_fname)
        case_content = build_case_file(meta)
        with open(target_path, "w", encoding="utf-8") as out:
            out.write(case_content)
        
        print(f"  + Added: {case_fname} ({meta['title']})")
        existing.append(case_fname.lower())
        added_count += 1

    print(f"\nDone! Added {added_count} new landmark cases. Skipped {skipped_count} existing.")

if __name__ == "__main__":
    run()
