---
name: interactive-deposition-hud
description: Automated generator and framework for compiling interactive, dual-screen HTML Deposition Command Centers and cross-examination question scripts (with Light/Dark Mode, real-time question check-off, keyword search, 1-click clipboard copy for Zoom chat, and auto-saving live notes scratchpad) for witnesses to injury, employer representatives, and QMEs.
---

# 🎙️ SKILL: INTERACTIVE DEPOSITION & CROSS-EXAMINATION COMMAND CENTER (HUD)

This skill governs the autonomous design, generation, and deployment of interactive, dual-screen **Deposition Command Centers** and meticulous cross-examination question scripts for depositions, trial testimony, and QME cross-examinations.

---

## 🏛️ CORE LITIGATION PURPOSE
In modern remote or in-person workers' compensation depositions (CCP § 2025, LC §§ 5710, 5401, 5402), examining representatives and attorneys need an immediate, high-leverage tool to:
1. **Track Question Progress in Real Time:** Visually mark questions as "Asked" without losing their place during high-stakes testimony.
2. **Execute Meticulous Micro-Questioning:** Walk through the physical realities of the job (e.g. 600–1,500 lb manual pallet jacks, 50 lb produce crates, repetitive bending/stooping, cold rooms, quotas) to demolish generic defense job descriptions.
3. **Lock In Employer Dereliction & Notice (LC §§ 5401 & 5402):** Pin down when the worker reported pain, establish that the employer failed to issue a DWC-1 within 24 hours, failed to offer an MPN clinic, and strung the worker along with disciplinary warnings.
4. **Interrogate the Defense Denial & Edmond Polatschek / Claims Adjusters:** Expose whether the claim was denied blindly without pre-denial witness interviews or factual investigation, and demand all investigator recorded statements on the record.
5. **Capture Live Notes Without Losing Focus:** Persist live witness answers, timestamps, and impeachment admissions directly into an auto-saving `localStorage` scratchpad.

---

## 🖥️ DUAL-SCREEN HUD ARCHITECTURE

The Interactive Deposition HUD is designed to run locally in any browser on a secondary monitor alongside Zoom/Teams:

```mermaid
graph TD
    A["Case Metadata & Witnesses"] --> B["Deposition Generator Engine (generate_depo_hud.py)"]
    B --> C1["Interactive HTML Dashboard (Screen 2 HUD)"]
    B --> C2["Plain Text Script (.txt) (Notepad / Teleprompter)"]
    B --> C3["Master Legal Outline (.md)"]
    B --> C4["Pleading DOCX & PDF (.docx / .pdf)"]
    
    C1 --> D1["☀️ / 🌙 Light & Dark Mode Toggle"]
    C1 --> D2["Interactive Question Checkboxes (% Asked HUD)"]
    C1 --> D3["Instant Keyword Search Filter"]
    C1 --> D4["1-Click Copy to Clipboard (Zoom Chat)"]
    C1 --> D5["Auto-Saving LocalStorage Scratchpad"]
```

---

## 📋 METICULOUS DEPOSITION WORKFLOW

### Phase 1: Admonitions & Criminal Misrepresentation Warning
* Ground rules: verbal answers, no guessing, objections do not excuse answering.
* **The Criminal Oath:** California Insurance Code § 1871.4 and Labor Code § 5401 perjury warning (fines and state prison).

### Phase 2: Authority & "Usurper" Lock-In
* Establish current and past job titles, chain of command, and supervisory scope.
* Lock down authority to accept injury reports (binds employer under LC § 5402).

### Phase 3: Relationship & Supervision of Worker
* Establish direct observation on the floor, shift hours, and proximity to worker.

### Phase 4: Demolishing the Job Analysis & Floor Reality
* Confront the employer's paper job description: Who wrote it? Did they measure weights?
* Detailed itemized box weights (e.g. 50 lb sacks of potatoes/onions, 40–50 lb fruit cartons, 45–55 lb wet-pack celery with melting ice).
* **Manual Pallet Jack Operating Mechanics:** Empty pallet weight (35–50 lbs), loaded pallet weight (600–1,500 lbs), starting inertia, **absence of brakes**, turning torque, and jammed wheels yanking shoulders/neck.
* **Pallet Building Biomechanics:** Deep bottom squats for 50 lb sacks vs. overhead lifting 40 lb boxes 5–6 feet high (for shorter workers), plus manual shrink-wrapping.
* **Cumulative Tonnage Math:** 350 cases/day × 40 lbs = **14,000 lbs (7 tons) per day = 35 tons per week!**

### Phase 5: Injury Reporting & LC § 5401 Dereliction
* Lock down verbal pain reports 2–3 months prior to stopping work.
* Pin down employer failure to provide DWC-1 within 1 working day.
* Pin down failure to offer clinic/doctor, failure to examine, and stringing along.

### Phase 6: Defense Counsel Denial & Investigators
* Probe factual basis of TriStar / carrier denial ("lack of medical evidence to support CT").
* Determine when defense counsel first contacted witness.
* Uncover private investigators, recorded statements, and demand production on the record.

---

## 🛠️ STANDALONE GENERATOR CLI
To generate a complete Deposition HUD packet for any client:
```bash
python e:\.genieflowai.brain\src\generate_depo_hud.py --client "PERDOMO, NICOLL" --case "ADJ22473506" --witnesses "Martin Manzano, Jennifer Romero"
```
