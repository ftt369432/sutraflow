import { getActiveUserScope } from '../../lib/userScopedStorage';

export interface WorkflowItem {
  id: string;
  name: string;
  title: string;
  description: string;
  category: 'petition' | 'qme' | 'trial' | 'lien' | 'audit' | 'custom' | 'strategy' | 'tax' | 'protocol' | 'regulatory' | string;
  domain?: 'legal' | 'medical' | 'accounting' | 'biotech' | 'architecture' | 'real_estate' | 'custom' | 'all' | string;
  icon: string;
  prompt: string;
  filename?: string;
  isCustom?: boolean;
}

export const BUILTIN_WORKFLOWS: WorkflowItem[] = [
  // ==========================================
  // LEGAL DOMAIN WORKFLOWS
  // ==========================================
  {
    id: 'case-fact-manifest',
    name: 'case-fact-manifest',
    title: 'Persistent Case Fact Manifest',
    description: 'Forensic extraction of party directory, 10-point ground truth, billing ledger, and UR/MPN audit into persistent Markdown.',
    category: 'audit',
    domain: 'legal',
    icon: 'brain',
    prompt: 'Conduct an exhaustive forensic case audit across all available client documents, exhibits, and billing records. Compile a dedicated, persistent Client Fact Manifest (CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md) directly in the client folder with complete 10-point ground-truth facts: party directory, industrial injury profile, PTP history, medical chronology, itemized billing ledger, daisyBill/Jopari audit trail, UR compliance, MPN audit, and settlement non-binding status under Beverly Hills Multispecialty Group.',
    filename: '.agents/workflows/case-fact-manifest.md'
  },
  {
    id: 'penalty-petition-drafting',
    name: 'penalty-petition-drafting',
    title: 'Penalty Petition (LC § 4622 / § 5814)',
    description: 'Analyzes payment delays to calculate 10% penalty + 7% interest and draft 28-line petition.',
    category: 'petition',
    domain: 'legal',
    icon: 'scale',
    prompt: 'Draft a formal California 28-line Petition for Penalties and Statutory Interest under California Labor Code § 4622(a)(1) (60-day payment mandate, 10% penalty + 7% interest) and Labor Code § 5814 (unreasonable delay penalty up to $10,000), citing Colamonico v. Secure Transportation (en banc) and 8 CCR § 10786.',
    filename: '.agents/workflows/penalty-petition-drafting.md'
  },
  {
    id: 'add_pqme_procedure',
    name: 'add_pqme_procedure',
    title: 'Petition for Additional Panel QME',
    description: 'Drafts a petition requesting an additional specialty QME panel based on specialist deferrals or denials.',
    category: 'qme',
    domain: 'legal',
    icon: 'stethoscope',
    prompt: 'Draft a California 28-line Petition for Additional Panel QME under Labor Code §§ 4060, 4061, 4062 and 8 CCR § 31.5. Document all QME specialty deferrals/consultations and employer denials to compel DWC Medical Unit panel issuance without delay.',
    filename: '.agents/workflows/add_pqme_procedure.md'
  },
  {
    id: 'prior-counsel-lien-defense',
    name: 'prior-counsel-lien-defense',
    title: 'Prior Counsel Fee Lien Defense',
    description: 'Defends attorney fees against prior counsel liens using forensic audit and Quantum Meruit analysis.',
    category: 'lien',
    domain: 'legal',
    icon: 'shield-check',
    prompt: 'Draft an Objection and Trial Brief defending Attorney Fees against Prior Counsel Fee Lien under Quantum Meruit principles (Fracasse v. Brent, Lab. Code § 4903(a)). Conduct a forensic timeline audit establishing our sole procuring cause of recovery.',
    filename: '.agents/workflows/prior-counsel-lien-defense.md'
  },
  {
    id: 'generate-trial-brief',
    name: 'generate-trial-brief',
    title: 'Lien Claimant Trial Brief',
    description: 'Generates a 28-line Lien Claimant Trial Brief with 11-point fact framework and Dubon II / McCoy arguments.',
    category: 'trial',
    domain: 'legal',
    icon: 'scale',
    prompt: 'Draft a 28-line California WCAB Lien Claimant Trial Brief under 8 CCR § 10786 and Labor Code § 4600. Deploy binding authorities on substantial evidence, loss of medical control (McCoy v. IAC), and employer waiver of billing defenses.',
    filename: '.agents/workflows/generate-trial-brief.md'
  },
  {
    id: 'depo-prep',
    name: 'depo-prep',
    title: 'Deposition Question Matrix & HUD',
    description: 'Builds a cross-examination question matrix and real-time deposition strategy outline from case records.',
    category: 'trial',
    domain: 'legal',
    icon: 'clipboard-list',
    prompt: 'Generate an exhaustive Cross-Examination Deposition Matrix and Examination Outline for the upcoming deposition, analyzing applicant statements, prior medical history, mechanism of injury, and apportionment vulnerabilities.',
    filename: '.agents/workflows/depo-prep.md'
  },
  {
    id: 'attorney-fee-petition-prep',
    name: 'attorney-fee-petition-prep',
    title: 'Attorney Fee Petition ($10k+ Target)',
    description: 'Compiles a high-value Attorney Fee Petition under LC § 5710, § 5813, or § 5814.5.',
    category: 'petition',
    domain: 'legal',
    icon: 'dollar-sign',
    prompt: 'Draft a California 28-line Petition for Attorney Fees and Costs under Labor Code § 5710 (deposition appearance) and Labor Code § 5813 (bad-faith tactics), incorporating itemized time declarations, hourly rate justification ($450-$550/hr), and lodestar enhancement.',
    filename: '.agents/workflows/attorney-fee-petition-prep.md'
  },
  {
    id: 'analyze-medical-pdf',
    name: 'analyze-medical-pdf',
    title: 'Medical Chronology & Exhibit Index',
    description: 'Extracts chronological medical history, PTP/QME ratings, and generates exhibit summary table.',
    category: 'audit',
    domain: 'legal',
    icon: 'search',
    prompt: 'Analyze the attached medical records and generate a comprehensive 7-column Chronological Medical Exhibit Sheet including Date of Service, Provider, Treatment Summary, Whole Person Impairment (WPI), Work Restrictions, and Apportionment Findings.',
    filename: '.agents/workflows/analyze-medical-pdf.md'
  },
  {
    id: 'forensic-document-review-audit',
    name: 'forensic-document-review-audit',
    title: 'Forensic Fee Petition Audit',
    description: 'Audits carrier bill review explanations and payments for statutory interest/penalty triggers.',
    category: 'audit',
    domain: 'legal',
    icon: 'microscope',
    prompt: 'Conduct a Forensic Document Review Audit on all attached billing records, EORs, and check stubs. Calculate exact delinquency dates, missing 10% statutory increases under LC § 4622 / § 4603.2, and 7% annual interest.',
    filename: '.agents/workflows/forensic-document-review-audit.md'
  },
  {
    id: 'respond-to-wcj-report',
    name: 'respond-to-wcj-report',
    title: 'Rebuttal to WCJ Report (8 CCR § 10964)',
    description: 'Line-by-line rebuttal to a WCJ Report & Recommendation for Appeals Board Reconsideration.',
    category: 'petition',
    domain: 'legal',
    icon: 'scroll',
    prompt: 'Draft an Applicant Response and Rebuttal Package to the WCJ Report and Recommendation under 8 CCR § 10964. Conduct a point-by-point factual and legal rebuttal demonstrating that the findings are not supported by substantial evidence.',
    filename: '.agents/workflows/respond-to-wcj-report.md'
  },
  {
    id: 'intake-audit-and-form-fill',
    name: 'intake-audit-and-form-fill',
    title: 'Intake Audit & WCAB Form Fill',
    description: 'Auto-extracts client wage, injury, and employer data to pre-fill DWC-1 and Application for Adjudication.',
    category: 'audit',
    domain: 'legal',
    icon: 'file-text',
    prompt: 'Perform an Intake Audit on the client records: extract claimant identifiers, average weekly wage (AWW), TTD/PPD rate, specific and cumulative trauma dates, and pre-fill the WCAB Application for Adjudication of Claim.',
    filename: '.agents/workflows/intake-audit-and-form-fill.md'
  },
  {
    id: 'compile-civil-pleading',
    name: 'compile-civil-pleading',
    title: '28-Line California Pleading Paper',
    description: 'Structures any legal argument into exact California 28-line format with legal captions.',
    category: 'petition',
    domain: 'legal',
    icon: 'landmark',
    prompt: 'Format and compile the provided brief into California 28-line legal pleading paper format with your firm caption, table of authorities, numbered line layout, and formal prayer for relief.',
    filename: '.agents/workflows/compile-civil-pleading.md'
  },
  {
    id: 'petition-for-penalties',
    name: 'petition-for-penalties',
    title: 'Comprehensive Petition for Penalties',
    description: 'All-inclusive multi-count penalty petition (LC § 5814, § 4622, § 4603.2, § 5813).',
    category: 'petition',
    domain: 'legal',
    icon: 'scale',
    prompt: 'Draft an exhaustive Multi-Count Petition for Penalties, Interest, Costs, and Sanctions under California Labor Code §§ 5814, 4622, 4603.2, and 5813, establishing unreasonable carrier delay and bad-faith litigation tactics.',
    filename: '.agents/workflows/petition-for-penalties.md'
  },

  // ==========================================
  // ACCOUNTING & TAX DOMAIN WORKFLOWS
  // ==========================================
  {
    id: 'corporate-tax-audit',
    name: 'corporate-tax-audit',
    title: 'Entity Tax & Pass-Through Audit',
    description: 'Analyzes entity structure (LLC, S-Corp, C-Corp) for optimal deduction and self-employment tax shields.',
    category: 'tax',
    domain: 'accounting',
    icon: 'bar-chart-3',
    prompt: 'Conduct an Entity Tax Optimization Audit. Analyze 1099 vs W2 distributions, pass-through entity tax (PTET) election benefits under California AB 150, Section 179 depreciation opportunities, and reasonable salary benchmarking.',
    filename: '.agents/workflows/corporate-tax-audit.md'
  },
  {
    id: 'pnl-forensic-review',
    name: 'pnl-forensic-review',
    title: 'P&L & Balance Sheet Forensics',
    description: 'Forensic reconciliation of income statements, recurring expense leakage, and cash burn projections.',
    category: 'audit',
    domain: 'accounting',
    icon: 'trending-up',
    prompt: 'Perform a Forensic P&L and Balance Sheet Review. Identify expense anomalies, EBITDA margins, working capital ratio health, and highlight recurring leakage with actionable cost-cutting recommendations.',
    filename: '.agents/workflows/pnl-forensic-review.md'
  },
  {
    id: 'vendor-contract-reconciliation',
    name: 'vendor-contract-reconciliation',
    title: 'Vendor Contract & Invoicing Reconciliation',
    description: 'Cross-checks invoice records against statement of work covenants and fee schedules.',
    category: 'audit',
    domain: 'accounting',
    icon: 'receipt',
    prompt: 'Reconcile all attached vendor invoices against the master services agreement. Audit hourly rates, milestone completion criteria, billed expenses, and calculate any uncredited discounts or overcharges.',
    filename: '.agents/workflows/vendor-contract-reconciliation.md'
  },

  // ==========================================
  // MEDICAL / CLINICAL DOMAIN WORKFLOWS
  // ==========================================
  {
    id: 'clinical-case-fact-manifest',
    name: 'clinical-case-fact-manifest',
    title: 'Clinical Case Fact Manifest',
    description: 'Forensic clinical chronology, diagnostic imaging, PR-2 reports, and MTUS necessity in persistent Markdown.',
    category: 'audit',
    domain: 'medical',
    icon: 'brain',
    prompt: 'Conduct a comprehensive clinical record audit and generate a persistent CASE_ANALYSIS_AND_LIST_OF_FACTS_<NAME>.md in the patient directory covering complete diagnostic imaging, PR-2 reports, treatment dates of service, and MTUS/ACOEM necessity compliance.',
    filename: '.agents/workflows/case-fact-manifest.md'
  },
  {
    id: 'clinical-chronology-synthesis',
    name: 'clinical-chronology-synthesis',
    title: 'Clinical Treatment Chronology',
    description: 'Chronological timeline of diagnostic imaging, operative notes, and treatment progress.',
    category: 'audit',
    domain: 'medical',
    icon: 'building',
    prompt: 'Synthesize a comprehensive clinical treatment chronology from the medical exhibits: extract dates of examination, objective findings (MRI, EMG, ROM), diagnosis codes, prescribed modalities, and functional progress notes.',
    filename: '.agents/workflows/clinical-chronology-synthesis.md'
  },
  {
    id: 'omfs-billing-audit',
    name: 'omfs-billing-audit',
    title: 'OMFS Medical-Legal Fee Audit',
    description: 'Calculates compliant California Official Medical Fee Schedule charges (ML201–ML204).',
    category: 'audit',
    domain: 'medical',
    icon: 'stethoscope',
    prompt: 'Audit the medical-legal billing packet under 8 CCR § 9795 (OMFS). Verify page count threshold for ML201 vs ML202, complexity modifiers under ML203, and generate a conforming billing reconciliation statement.',
    filename: '.agents/workflows/omfs-billing-audit.md'
  },
  {
    id: 'qme-record-review-summary',
    name: 'qme-record-review-summary',
    title: 'QME / PQME Record Review & WPI Matrix',
    description: 'Synthesizes massive medical packets into an itemized QME/PQME record review with AMA Guides WPI & apportionment.',
    category: 'qme',
    domain: 'medical',
    icon: 'clipboard-list',
    prompt: 'Synthesize the attached medical records into a structured QME/PQME Record Review Summary with chronological index, objective diagnostic findings, AMA Guides 5th Edition WPI anchors, and apportionment factors under Escobedo.',
    filename: '.agents/workflows/qme-record-review-summary.md'
  },
  {
    id: 'ur-rfa-denial-rebuttal',
    name: 'ur-rfa-denial-rebuttal',
    title: 'UR / IMR Treatment Denial Rebuttal',
    description: 'Drafts a clinical MTUS/ACOEM rebuttal package for denied Requests for Authorization (RFA).',
    category: 'clinical',
    domain: 'medical',
    icon: 'shield-check',
    prompt: 'Analyze the Utilization Review (UR) denial and clinical notes, then draft a structured MTUS/ACOEM medical necessity rebuttal and IMR appeal packet citing objective exam findings and failed conservative care.',
    filename: '.agents/workflows/ur-rfa-denial-rebuttal.md'
  },

  // ==========================================
  // LIEN COLLECTIONS & RECOVERY WORKFLOWS
  // ==========================================
  {
    id: 'lien-eor-underpayment-audit',
    name: 'lien-eor-underpayment-audit',
    title: 'EOR Underpayment & LC § 4622 Calculator',
    description: 'Audits carrier EORs for unlawful reductions, calculates 10% statutory penalty + 7% interest, and drafts demand.',
    category: 'lien',
    domain: 'lien',
    icon: 'dollar-sign',
    prompt: 'Audit the attached EORs, bills, and payment history for underpayments and late payments. Calculate exact 10% penalties and 7% annual interest under LC § 4622 / § 4603.2 and draft a formal settlement demand letter.',
    filename: '.agents/workflows/lien-eor-underpayment-audit.md'
  },
  {
    id: 'lien-conference-statement',
    name: 'lien-conference-statement',
    title: 'Lien Conference Statement & Exhibit Packet',
    description: 'Prepares a WCAB Lien Conference exhibit index, proof of service checklist, and settlement posture memo.',
    category: 'lien',
    domain: 'lien',
    icon: 'scale',
    prompt: 'Prepare a complete WCAB Lien Conference Statement and Exhibit Index from the attached billing ledger, EORs, and medical reports, highlighting statutory fee schedule compliance and carrier waiver of objections.',
    filename: '.agents/workflows/lien-conference-statement.md'
  },

  // ==========================================
  // BIOTECH & SCIENCE DOMAIN WORKFLOWS
  // ==========================================
  {
    id: 'clinical-trial-protocol',
    name: 'clinical-trial-protocol',
    title: 'Clinical Trial Protocol Audit',
    description: 'Evaluates trial design, inclusion/exclusion criteria, and primary endpoint metrics.',
    category: 'protocol',
    domain: 'biotech',
    icon: 'dna',
    prompt: 'Review the attached clinical trial protocol against FDA and ICH-GCP guidelines. Audit patient cohort size, randomized control methodology, primary/secondary endpoints, and safety monitoring checkpoints.',
    filename: '.agents/workflows/clinical-trial-protocol.md'
  },
  {
    id: 'fda-ind-checklist',
    name: 'fda-ind-checklist',
    title: 'FDA IND Regulatory Strategy',
    description: 'Assesses Investigational New Drug application requirements and preclinical documentation.',
    category: 'regulatory',
    domain: 'biotech',
    icon: 'flask-conical',
    prompt: 'Draft an FDA IND Pre-Submission Regulatory Strategy Brief. Detail pharmacology/toxicology requirements, CMC manufacturing readiness, proposed Phase 1 human trial safety protocol, and investigator brochure structure.',
    filename: '.agents/workflows/fda-ind-checklist.md'
  },

  // ==========================================
  // CODING & SOFTWARE ENGINEERING WORKFLOWS
  // ==========================================
  {
    id: 'system-architecture-rfc',
    name: 'system-architecture-rfc',
    title: 'System Architecture RFC & Blueprint',
    description: 'Generates production-grade RFC blueprint with component diagrams, data flow, API contracts, and trade-off matrices.',
    category: 'tech',
    domain: 'coding',
    icon: 'terminal',
    prompt: 'Formulate an exhaustive System Architecture Request for Comments (RFC) and Implementation Blueprint. Detail: 1) System overview & business problem, 2) High-level component architecture & data flow, 3) Strict API contracts and data schemas, 4) Failure modes & zero-downtime fallback strategies, and 5) Implementation roadmap with acceptance criteria.',
    filename: '.agents/workflows/system-architecture-rfc.md'
  },
  {
    id: 'api-contract-spec',
    name: 'api-contract-spec',
    title: 'Full-Stack API Contract Specification',
    description: 'Designs typed TypeScript / OpenAPI / RESTful contract specifications with request/response schemas and error models.',
    category: 'tech',
    domain: 'coding',
    icon: 'file-code',
    prompt: 'Generate a production-ready Full-Stack API Contract Specification. Include complete TypeScript interface definitions, HTTP verb/route mapping, request validation schemas (Zod/JSON Schema), response payloads, status codes, and deterministic error envelope formats.',
    filename: '.agents/workflows/api-contract-spec.md'
  },
  {
    id: 'owasp-security-audit',
    name: 'owasp-security-audit',
    title: 'OWASP Top 10 Security Architecture Audit',
    description: 'Audits codebase for injection, broken authentication, SSRF, permissive CORS, and secrets leakage.',
    category: 'audit',
    domain: 'coding',
    icon: 'shield-check',
    prompt: 'Conduct an in-depth OWASP Top 10 Security Architecture Audit. Inspect the provided code for SQL/command injection, authentication bypasses, broken object-level authorization (BOLA), sensitive data exposure, and unhardened dependencies. Provide line-numbered code patches for all identified vulnerabilities.',
    filename: '.agents/workflows/owasp-security-audit.md'
  },
  {
    id: 'cicd-pipeline-blueprint',
    name: 'cicd-pipeline-blueprint',
    title: 'CI/CD & DevOps Deployment Blueprint',
    description: 'Designs automated GitHub Actions pipelines, multi-stage Docker builds, and zero-downtime deployment pipelines.',
    category: 'tech',
    domain: 'coding',
    icon: 'rocket',
    prompt: 'Synthesize an enterprise CI/CD Pipeline and Deployment Blueprint. Design GitHub Actions workflows for automated linting, test execution, containerized multi-stage Docker builds, staging rollouts, and production blue/green deployment with rollback triggers.',
    filename: '.agents/workflows/cicd-pipeline-blueprint.md'
  },
  {
    id: 'unit-test-suite-generator',
    name: 'unit-test-suite-generator',
    title: 'Vitest / Jest Test Suite Generator',
    description: 'Generates exhaustive unit, edge-case, and mock integration test suites with 90%+ code coverage target.',
    category: 'tech',
    domain: 'coding',
    icon: 'check-circle-2',
    prompt: 'Generate an exhaustive Vitest / Jest test suite for the provided module. Cover happy paths, negative boundaries, network timeout scenarios, mock external dependencies, and asynchronous error handling with high assertion fidelity.',
    filename: '.agents/workflows/unit-test-suite-generator.md'
  },

  // ==========================================
  // REAL ESTATE & HOUSING WORKFLOWS
  // ==========================================
  {
    id: 'lease-tenant-audit',
    name: 'lease-tenant-audit',
    title: 'Lease Agreement & Tenant Screening Audit',
    description: 'Analyzes commercial and residential leases for rent escalation, indemnity clauses, maintenance obligations, and default remedies.',
    category: 'audit',
    domain: 'real_estate',
    icon: 'building',
    prompt: 'Conduct a forensic Lease Agreement & Tenant Screening Audit. Audit base rent escalations, CAM allocations, property tax pass-throughs, assignment/sublet covenants, tenant improvement allowances, and statutory notice compliance.',
    filename: '.agents/workflows/lease-tenant-audit.md'
  },
  {
    id: 'pro-forma-cash-model',
    name: 'pro-forma-cash-model',
    title: 'Pro Forma & Cash-on-Cash Return Model',
    description: 'Builds acquisition pro forma, NOI calculations, debt-service coverage ratio (DSCR), and internal rate of return (IRR).',
    category: 'strategy',
    domain: 'real_estate',
    icon: 'calculator',
    prompt: 'Build a comprehensive Real Estate Acquisition Pro Forma and Cash-on-Cash Return Model. Calculate Gross Scheduled Income, vacancy reserves, Effective Gross Income, itemized operating expenses, Net Operating Income (NOI), cap rate, DSCR, and 5-year IRR projections.',
    filename: '.agents/workflows/pro-forma-cash-model.md'
  },
  {
    id: 'zoning-due-diligence',
    name: 'zoning-due-diligence',
    title: 'Municipal Zoning & Land-Use Due Diligence',
    description: 'Audits property zoning classifications, floor area ratio (FAR), setbacks, parking minimums, and permitted use variances.',
    category: 'audit',
    domain: 'real_estate',
    icon: 'compass',
    prompt: 'Execute a Municipal Zoning & Land-Use Due Diligence Audit. Verify zoning designation, maximum allowable FAR, height limits, front/rear/side setbacks, ADU statutory development standards under California state law, and discretionary permit requirements.',
    filename: '.agents/workflows/zoning-due-diligence.md'
  },
  {
    id: 'inspection-repair-audit',
    name: 'inspection-repair-audit',
    title: 'Inspection Red-Flag & Repair Request',
    description: 'Distills physical inspection reports into prioritized buyer repair request packages with cost estimates.',
    category: 'custom',
    domain: 'real_estate',
    icon: 'shield-check',
    prompt: 'Audit the attached property inspection report and draft a formal Buyer Request for Repair (CAR Form RR). Categorize findings into structural/foundation, roof, electrical/safety, and plumbing. Formulate credit demands and escrow holdback specifications.',
    filename: '.agents/workflows/inspection-repair-audit.md'
  },

  // ==========================================
  // GENERAL & STRATEGY (AVAILABLE EVERYWHERE)
  // ==========================================
  {
    id: 'executive-strategic-brief',
    name: 'executive-strategic-brief',
    title: 'Executive Strategic Action Matrix',
    description: 'Distills complex documents into high-impact executive decision matrix with risks and next steps.',
    category: 'strategy',
    domain: 'all',
    icon: 'target',
    prompt: 'Review the attached materials and synthesize an Executive Strategic Action Matrix. Detail: 1) Core executive summary, 2) Critical opportunities & competitive advantages, 3) High-risk operational vulnerabilities, and 4) Prioritized action items with ownership and timelines.',
    filename: '.agents/workflows/executive-strategic-brief.md'
  },
  {
    id: 'forensic-document-audit',
    name: 'forensic-document-audit',
    title: 'Universal Forensic Discrepancy Audit',
    description: 'Line-by-line audit detecting mathematical errors, timeline contradictions, and missing exhibits.',
    category: 'audit',
    domain: 'all',
    icon: 'search',
    prompt: 'Conduct a thorough Forensic Discrepancy Audit across all provided documents. Cross-examine dates, dollar amounts, party statements, and identify any inconsistencies, altered figures, or missing corroborating exhibits.',
    filename: '.agents/workflows/forensic-document-audit.md'
  },
  {
    id: 'socratic-brain-genesis',
    name: 'socratic-brain-genesis',
    title: 'Interactive Workspace Builder',
    description: 'Interactive 3-step interview in chat to tailor workflows, deliverables, and rules for this workspace.',
    category: 'setup',
    domain: 'custom',
    icon: 'sparkles',
    prompt: 'Walk me through a quick 3-step interactive interview to customize this workspace: ask about my exact practice/business model, top 3 recurring deliverables, and compliance rules, then propose tailored workflows I can save.',
    filename: '.agents/workflows/socratic-brain-genesis.md'
  },
  {
    id: 'agentify-business-audit',
    name: 'agentify-business-audit',
    title: 'Workflow Bottleneck & Automation Audit',
    description: 'Maps repetitive manual click-paths and document bottlenecks into turnkey reusable workflows.',
    category: 'audit',
    domain: 'custom',
    icon: 'zap',
    prompt: 'Analyze our current operational bottlenecks and repetitive document workflows. Propose the top 3 high-ROI reusable workflows we should automate first, with exact inputs, review checkpoints, and outputs.',
    filename: '.agents/workflows/agentify_business_audit.md'
  },
  {
    id: 'sovereign-dashboard-builder',
    name: 'sovereign-dashboard-builder',
    title: 'Interactive HTML Dashboard Builder',
    description: 'Generates a zero-dependency interactive HTML dashboard or tracker for the active workspace.',
    category: 'custom',
    domain: 'all',
    icon: 'bar-chart-3',
    prompt: 'Generate an interactive, zero-dependency, single-file HTML command center dashboard tailored to this workspace with KPI cards, status filters, dark mode toggle, and localStorage persistence.',
  },

  // ==========================================
  // BUSINESS OPERATIONS (AGENT HQ) WORKFLOWS
  // ==========================================
  {
    id: 'executive-task-decomposition',
    name: 'executive-task-decomposition',
    title: 'Executive Task Decomposition & Action Memo',
    description: 'Chief of Staff decomposes high-level CEO goals into unblocked departmental task streams with ownership and deadlines.',
    category: 'strategy',
    domain: 'business_ops',
    icon: 'brain',
    prompt: 'Acting as Chief of Staff, conduct an Executive Task Decomposition on the provided strategic initiative. Decompose the high-level objective into concrete, unblocked work streams across Legal, Marketing, Finance, and Operations with explicit ownership, acceptance criteria, and binary QA checkpoints.'
  },
  {
    id: 'gatekeeper-qa-audit',
    name: 'gatekeeper-qa-audit',
    title: 'Gatekeeper QA Compliance Audit',
    description: 'Rigorous binary pass/fail verification enforcing zero placeholders, exact citations, and professional tone before human CEO sign-off.',
    category: 'audit',
    domain: 'business_ops',
    icon: 'shield-check',
    prompt: 'Execute a Gatekeeper QA Compliance Audit on the active deliverable. Perform a strict binary pass/fail check across: (1) Zero-Placeholder Standard (no brackets or TBDs), (2) Source Grounding & Verifiable Citations, (3) Mathematical & Logical Consistency, and (4) Tone & Executive Polish. Return a PASS or REJECT verdict with required remediation items.'
  },
  {
    id: 'growth-marketing-blueprint',
    name: 'growth-marketing-blueprint',
    title: 'Growth Funnel & Marketing Campaign Blueprint',
    description: 'Marketing Specialist designs conversion-focused positioning, audience segmentation, copy pillars, and distribution cadence.',
    category: 'strategy',
    domain: 'business_ops',
    icon: 'target',
    prompt: 'As the Marketing & Growth Specialist, draft a full-funnel Marketing Campaign Blueprint. Formulate target ICP personas, core value propositions, copy pillars for cold outreach / social / email, conversion offer mechanics, and a 30-day distribution timeline.'
  },
  {
    id: 'financial-runway-model',
    name: 'financial-runway-model',
    title: 'Financial Runway & Unit Economics Model',
    description: 'Finance Specialist calculates CAC, LTV, monthly burn rate, gross margins, and runway under conservative and growth scenarios.',
    category: 'custom',
    domain: 'business_ops',
    icon: 'calculator',
    prompt: 'As the Finance & Operations Specialist, build an itemized Financial Runway & Unit Economics Model. Audit monthly burn, calculate LTV:CAC ratios, determine payback period, and forecast 12-month runway across conservative, baseline, and expansion growth projections.'
  },
  {
    id: 'scribe-vault-manifest',
    name: 'scribe-vault-manifest',
    title: 'Institutional Scribe Vault Manifest',
    description: 'Scribe compiles key executive decisions, approved deliverables, and audit logs into persistent local Sovereign Fabric Vault Markdown.',
    category: 'audit',
    domain: 'business_ops',
    icon: 'scroll',
    prompt: 'As the Institutional Scribe, compile an immutable Sovereign Fabric Vault Decision Manifest. Document: (1) Strategic Decision / Approval, (2) Key Stakeholders, (3) Rationale & Tradeoffs, (4) Gatekeeper Audit Stamp, and (5) Next Action Triggers. Format in clean Markdown with YAML frontmatter ready for vault persistence.'
  }
];

function getCustomWorkflowsKey(): string {
  return `genieflow_custom_workflows::${getActiveUserScope()}`;
}

export function getCustomWorkflows(): WorkflowItem[] {
  try {
    const raw = localStorage.getItem(getCustomWorkflowsKey());
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (_e) {
    return [];
  }
}

export function getAllWorkflows(): WorkflowItem[] {
  const custom = getCustomWorkflows();
  return [...BUILTIN_WORKFLOWS, ...custom];
}

/**
 * Infers the effective vertical from an explicit domain + workspace profile metadata
 * so custom saved workspaces (e.g. "Apex Lien Recovery", "Dr. Smith QME") automatically
 * surface relevant presets instead of static generic ones.
 */
export function resolveEffectiveWorkflowDomain(domain?: string, workspaceContextText?: string): string {
  if (domain && domain !== 'custom' && domain !== 'all') return domain;
  const text = (workspaceContextText || '').toLowerCase();
  if (/(lien|collection|eor|4622|4603|billing recovery)/.test(text)) return 'lien';
  if (/(qme|pqme|ime|doctor|physician|clinic|medical|mtus|omfs|patient|ptp)/.test(text)) return 'medical';
  if (/(law|legal|wcab|attorney|litigation|pleading|counsel|firm)/.test(text)) return 'legal';
  if (/(tax|cpa|accounting|p&l|bookkeep|finance)/.test(text)) return 'accounting';
  if (/(real estate|lease|zoning|property|escrow)/.test(text)) return 'real_estate';
  if (/(software|engineering|code|devops|api|architecture)/.test(text)) return 'coding';
  if (/(biotech|fda|clinical trial|pharma)/.test(text)) return 'biotech';
  if (/(operations|agency|executive|revenue|ops|business)/.test(text)) return 'business_ops';
  return domain || 'custom';
}

/**
 * Returns workflows filtered by active domain.
 * Includes domain-specific workflows, universal ('all') workflows, and user custom workflows.
 */
export function getWorkflowsForDomain(domain?: string, workspaceContextText?: string): WorkflowItem[] {
  const all = getAllWorkflows();
  const effective = resolveEffectiveWorkflowDomain(domain, workspaceContextText);
  if (!effective || effective === 'all') return all;

  return all.filter(w => {
    if (w.isCustom) return !w.domain || w.domain === 'all' || w.domain === effective || w.domain === domain;
    if (w.domain === 'all') return true;
    if (w.domain === effective) return true;
    // Lien workspaces also benefit from legal lien/petition tools and OMFS billing audit
    if (effective === 'lien' && (w.category === 'lien' || w.id === 'omfs-billing-audit' || w.id === 'penalty-petition-drafting' || w.id === 'forensic-document-review-audit')) {
      return true;
    }
    return false;
  });
}

/**
 * Context-aware workflow ranker: adapts to both the active workspace vertical AND
 * recent chat context so suggested actions evolve interactively mid-conversation.
 */
export function getContextualWorkflows(params: {
  domain?: string;
  workspaceContextText?: string;
  chatContextText?: string;
}): { items: WorkflowItem[]; effectiveDomain: string; contextMatchedIds: Set<string> } {
  const effectiveDomain = resolveEffectiveWorkflowDomain(params.domain, params.workspaceContextText);
  const base = getWorkflowsForDomain(params.domain, params.workspaceContextText);
  const chatLower = (params.chatContextText || '').toLowerCase().trim();

  if (!chatLower) {
    return { items: base, effectiveDomain, contextMatchedIds: new Set<string>() };
  }

  const tokens = Array.from(new Set(chatLower.split(/[^a-z0-9§]+/).filter(t => t.length >= 3)));
  const scored = base.map(wf => {
    const haystack = `${wf.title} ${wf.description} ${wf.category} ${wf.prompt}`.toLowerCase();
    let score = wf.isCustom ? 2 : 0;
    let hits = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += 3;
        hits += 1;
      }
    }
    return { wf, score, hits };
  });

  scored.sort((a, b) => b.score - a.score);
  const contextMatchedIds = new Set(scored.filter(s => s.hits >= 2).slice(0, 4).map(s => s.wf.id));
  return {
    items: scored.map(s => s.wf),
    effectiveDomain,
    contextMatchedIds
  };
}

/**
 * Extracts genuine, live next-step actions directly from the AI's latest response
 * (numbered steps, unchecked checklist items, created/referenced files, and open questions)
 * so Suggested Actions reflect the actual conversation instead of static hardcoded templates.
 */
export function extractLiveFollowUpActions(
  lastAssistantText: string,
  lastUserText = '',
  workspaceTitle = ''
): Array<{ id: string; label: string; title: string; prompt: string; icon: string; description: string }> {
  const text = (lastAssistantText || '').trim();
  if (!text) return [];

  const actions: Array<{ id: string; label: string; title: string; prompt: string; icon: string; description: string }> = [];
  const seen = new Set<string>();

  const pushUnique = (item: { id: string; label: string; title: string; prompt: string; icon: string; description: string }) => {
    const key = item.title.toLowerCase().slice(0, 32);
    if (seen.has(key) || actions.length >= 4) return;
    seen.add(key);
    actions.push(item);
  };

  // 1. Parse real numbered steps / unchecked checkboxes / "Step N:" headings from the reply
  const stepLines: string[] = [];
  const lines = text.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const m =
      line.match(/^(?:[-*]\s*\[\s*\]\s*|(?:#{1,4}\s*)?Step\s+\d+[:.\-]\s*|\d+[.)]\s+)(.+)$/i);
    if (m && m[1]) {
      const cleaned = m[1]
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim();
      const shortTitle = cleaned.split(/[:.—–-]\s+/)[0].trim();
      if (shortTitle.length >= 4 && shortTitle.length <= 70 && !/^(note|warning|summary|overview)$/i.test(shortTitle)) {
        stepLines.push(shortTitle);
      }
    }
  }

  for (let i = 0; i < Math.min(2, stepLines.length); i++) {
    const stepTitle = stepLines[i];
    pushUnique({
      id: `live-step-${i}`,
      label: `▶ ${stepTitle}`,
      title: `Execute: ${stepTitle}`,
      prompt: `Proceed with "${stepTitle}" based on our discussion above and produce the concrete deliverable or implementation now.`,
      icon: i === 0 ? 'zap' : 'target',
      description: `Run next step from the assistant's reply: ${stepTitle}`
    });
  }

  // 2. Parse real created/referenced filenames (e.g. PLAN.md, index.html, report.docx)
  const fileMatches = Array.from(text.matchAll(/\b([A-Za-z0-9_\-]+\.(?:md|html|docx|pdf|py|ts|tsx|json|csv))\b/gi))
    .map((m) => m[1])
    .filter((f, idx, arr) => arr.findIndex((x) => x.toLowerCase() === f.toLowerCase()) === idx);

  if (fileMatches.length > 0) {
    const topFile = fileMatches[0];
    pushUnique({
      id: 'live-file-refine',
      label: `📄 Refine ${topFile}`,
      title: `Refine ${topFile}`,
      prompt: `Review and refine ${topFile}: tighten any rough sections, fill in missing specifics, and save the updated version.`,
      icon: 'file',
      description: `Edit and improve ${topFile}`
    });
  }

  // 3. If the assistant asked clarifying questions, offer a 1-click "Proceed with recommended defaults"
  if (/\?\s*$/.test(text) || (text.match(/\?/g) || []).length >= 2) {
    pushUnique({
      id: 'live-defaults',
      label: '⚡ Use Recommended Defaults & Build',
      title: 'Use Recommended Defaults',
      prompt: 'Use your recommended best-practice defaults for the questions you raised and build the complete deliverable now.',
      icon: 'sparkles',
      description: 'Skip back-and-forth and execute using recommended defaults'
    });
  }

  // 4. Contextual wrap-up / turn into reusable workflow
  const topicSnippet = (lastUserText || workspaceTitle || 'this task').replace(/\s+/g, ' ').trim().slice(0, 48);
  if (actions.length < 4) {
    pushUnique({
      id: 'live-audit',
      label: '🛡️ Verify & Polish Output',
      title: 'Verify & Polish Output',
      prompt: `Audit the output above for gaps, placeholders, or compliance issues, and give me a clean final version ready to use.`,
      icon: 'shield',
      description: 'Run a quality & accuracy check on the current response'
    });
  }
  if (actions.length < 4) {
    pushUnique({
      id: 'live-reusable',
      label: '✨ Save as Reusable Workflow',
      title: 'Save as Reusable Workflow',
      prompt: `Distill what we just did for "${topicSnippet}" into a clean reusable workflow prompt I can run in one click next time.`,
      icon: 'brain',
      description: 'Package this exact process into a repeatable workflow'
    });
  }

  return actions;
}

export function saveCustomWorkflow(wf: WorkflowItem): WorkflowItem[] {
  const custom = getCustomWorkflows();
  const existingIndex = custom.findIndex(c => c.id === wf.id);
  let updated: WorkflowItem[];
  if (existingIndex >= 0) {
    updated = [...custom];
    updated[existingIndex] = { ...wf, isCustom: true };
  } else {
    updated = [{ ...wf, isCustom: true }, ...custom];
  }
  try {
    localStorage.setItem(getCustomWorkflowsKey(), JSON.stringify(updated));
  } catch (_e) {}
  return [...BUILTIN_WORKFLOWS, ...updated];
}

export function deleteCustomWorkflow(id: string): WorkflowItem[] {
  const custom = getCustomWorkflows().filter(c => c.id !== id);
  try {
    localStorage.setItem(getCustomWorkflowsKey(), JSON.stringify(custom));
  } catch (_e) {}
  return [...BUILTIN_WORKFLOWS, ...custom];
}
