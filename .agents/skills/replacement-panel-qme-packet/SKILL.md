---
name: replacement-panel-qme-packet
description: Protocol and automated workflow for preparing California Workers' Compensation Replacement Panel QME packets (8 CCR § 31.5, 8 CCR § 46.3), including the Letterhead Request Letter to the DWC Medical Unit, pre-filling DWC QME Form 31.5, and generating the 1-page Gold Standard 28-line pleading paper Proof of Service.
---

# ⚖️ SKILL: REPLACEMENT PANEL QME REQUEST & PROOF OF SERVICE WORKFLOW

This skill governs the complete preparation, form-filling, pleading compilation, and service compliance for **Replacement Panel QME Requests** before the California Division of Workers' Compensation (DWC) Medical Unit pursuant to **8 CCR § 31.5**, **8 CCR § 46.3**, and **Labor Code § 4062.2**.

---

## 🏛️ STATUTORY & REGULATORY FOUNDATION

1. **8 CCR § 46.3 (Telehealth Evaluations & Mandatory Consent):**
   * A medical-legal evaluation via telehealth legally requires the **written agreement of both the employee and claims administrator/employer**, AND a clinical determination that no physical examination is medically required.
   * If an evaluator elect only conducts telehealth evaluations, and the injured worker does not consent to telehealth (e.g., in-person physical examination required for surgical scarring, orthopedic maneuvers, or cardiovascular conditions), the doctor's unavailability for an in-person exam constitutes legal grounds for a **Replacement Panel QME** under **8 CCR § 31.5**.

2. **8 CCR § 31.5 (Replacement Panel Grounds & Geographical Location):**
   * Evaluator unavailable to perform in-person examination.
   * Applicant change of address to a new residential zip code (8 CCR § 31.5(a)(3)).
   * Conflict of interest or doctor retired/resigned/out of specialty.

3. **8 CCR § 10625 & CCP § 1013 (Proof of Service Standards):**
   * The Proof of Service must strictly reflect true copies served, exact service date, conforming addresses of all parties (DWC, claims adjuster, defense attorney, applicant), and the official signature block.

---

## 📦 THE 3-PART PACKET ARCHITECTURE

When preparing a Replacement Panel QME packet, the output MUST be assembled in the following exact order:

```mermaid
graph TD
    A["Part 1: Letterhead Request Letter to DWC Medical Unit<br/>(Goes on Top — Word & PDF)"] --> B["Part 2: Pre-Filled DWC QME Form 31.5<br/>(Official AcroForm Interactive PDF)"]
    B --> C["Part 3: Gold Standard Proof of Service<br/>(Exact 1-Page 28-Line Pleading Paper — Word & PDF)"]
    
    style A fill:#1E293B,stroke:#38BDF8,stroke-width:2px,color:#fff
    style B fill:#0F172A,stroke:#10B981,stroke-width:2px,color:#fff
    style C fill:#1E1E38,stroke:#A855F7,stroke-width:2px,color:#fff
```

---

## 📐 COMPONENT SPECIFICATIONS

### 1. Part 1: Letterhead Request Letter (On Top)
* **Header:** Centered official firm branding in Deep Navy Blue (`#102C57`), 16pt bold, with subtitle *Attorney At Law, A Professional Corporation*, address, telephone, fax, and email (`gutierrezlaw@live.com`), followed by a horizontal navy dividing rule.
* **RE: Callout Table:** Shaded light grey box (`#F5F7FA`) with a solid navy left border (`#102C57`, sz=24) containing:
  * Injured Worker / Applicant name
  * Employer entity
  * Claims Administrator / Carrier name and Claim Number
  * WCAB / ADJ Case Numbers and Dates of Injury
  * Prior Panel Number and specialty (e.g. Internal Medicine - Panel #7924922)
  * Selected Evaluator Elect
* **Body Rules:**
  * Clean, formal typography (11pt Times New Roman, 1.15 line spacing).
  * **ZERO raw markdown characters** (`###`, `---`, `*` bullets, or `>` blockquotes).
  * Clear statutory recitation under 8 CCR § 46.3 & § 31.5 detailing why telehealth is objected to and why in-person examination is required.

### 2. Part 2: Pre-Filled DWC QME Form 31.5 (PDF)
* **Template Location:** `00_TEMPLATES/forms/QMEForm31_5.pdf`
* **Automated Field Mappings:**
  * `TextField7[0]` = Original Panel Number (e.g., `7924922`)
  * `ClaimNumber[0]` = Insurance Claim Number
  * `EAMSNumber[0]` = Master ADJ / EAMS Case Number
  * `DOIFieldDEU[0]` = Date of Injury (`MM/DD/YYYY`)
  * `FirstName[0]` & `LastName[0]` = Applicant's Name
  * `QMEName[0]` = Doctor elect (e.g., `Parvez P. Jessani, M.D.`)
  * `ExplanationSpace[0]` = Complete statutory explanation under 8 CCR § 46.3 and 8 CCR § 31.5 (using "Section" rather than non-standard glyphs).
  * `DateOfReQSigDate[0]` = Service Date (`MM/DD/YYYY`)
  * `ReqName[0]` = `Arnulfo F. Gutierrez, Esq.`
  * `ReqPhoneNum[0]` = `(909) 469-9977`
  * `LawFirmInsurer[0]` = `Law Offices of Arnulfo Gutierrez, A P.L.C.`
  * `TextField1[0]`, `TextField2[0]`, `Dep1State[0]`, `Dep1Zip[0]` = `1137 W. Mission Blvd.`, `Pomona`, `CA`, `91766`
  * Page 2 Proof of Service = Completed on Defense Counsel and Claims Adjuster.

### 3. Part 3: Gold Standard Proof of Service (Exact 1 Page)
* **Template Location:** `00_TEMPLATES/pleadings/GOLD_STANDARD_PROOF_OF_SERVICE_28LINE.docx`
* **Strict Formatting Rules:**
  * **28 Numbered Pleading Lines:** Must display lines 1 through 28 down the left margin with double vertical rules.
  * **Top Right Header:**
    ```text
    UAN:		ARNULFO GUTIERREZ POMONA
    Administrator:	ARNULFO GUTIERREZ
    TEL:		(909) 469-9977
    EMAIL:		gutierrezlaw@live.com
    LAW FIRM NO.    4975502
    ```
  * **Bottom Footer:**
    ```text
    RE: <APPLICANT NAME> VS <EMPLOYER ENTITY>, ET AL.
    ```
  * **Date on Top:** Must match current date of service (e.g., `September 3, 2026`).
  * **Document Description in BOLD, ALL CAPS:**
    `LETTER TO DWC RE: REPLACEMENT PANEL QME; QME FORM 31.5 REPLACEMENT PANEL REQUEST;`
  * **Recipients Table (2 Columns):**
    * *Left Column:* DWC Medical Unit, Claims Adjuster / Insurance Carrier, Applicant.
    * *Right Column:* Lead Defense Counsel, Co-Defense Counsel.
  * **Zero Markdown Characters:** Absolutely NO `*`, NO `-` bullets, NO `>` blockquotes.
  * **Page Count:** Must fit on **EXACTLY 1 PAGE**.

---

## 🛠️ AUTOMATION ENGINE & SCRIPTS

* **Packet Builder Script:** `src/build_capetillo_packet.py` (model template for batch compiling letter + POS).
* **Reference Master Manifest:** `MASTER_MANIFEST.md`.
