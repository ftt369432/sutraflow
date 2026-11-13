#!/usr/bin/env python3
"""
calculate_spousal_lien.py - Deterministic Spousal Care & Home Health Lien Calculator
Compliant with California Labor Code § 4600 & Henson v. WCAB (1972) 37 CCC 564.
"""

import sys
import argparse
from datetime import datetime, timedelta

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

def calculate_phase(start_date_str, end_date_str, hours_per_day, hourly_rate):
    start = datetime.strptime(start_date_str, "%Y-%m-%d")
    end = datetime.strptime(end_date_str, "%Y-%m-%d")
    days = (end - start).days + 1
    total_hours = days * hours_per_day
    total_amount = total_hours * hourly_rate
    return {
        "start": start_date_str,
        "end": end_date_str,
        "days": days,
        "hours_per_day": hours_per_day,
        "hourly_rate": hourly_rate,
        "total_hours": total_hours,
        "total_amount": total_amount
    }

def generate_markdown_statement(applicant, spouse, defendant, adj_no, phases, rate_default=35.0):
    total_days = sum(p["days"] for p in phases)
    total_hours = sum(p["total_hours"] for p in phases)
    total_value = sum(p["total_amount"] for p in phases)

    lines = []
    lines.append("# ITEMIZED STATEMENT OF SERVICES & LIEN DEMAND")
    lines.append("## ATTACHMENT TO DWC FORM 6 (LIEN) / PETITION UNDER LABOR CODE § 4600")
    lines.append("")
    lines.append(f"**Applicant:** {applicant}  ")
    lines.append(f"**Lien Claimant / Caregiver:** {spouse} (Spouse)  ")
    lines.append(f"**Defendant / Carrier:** {defendant}  ")
    lines.append(f"**WCAB Case No.:** {adj_no}  ")
    lines.append(f"**Statutory Authority:** Cal. Labor Code § 4600; *Henson v. WCAB* (1972) 37 CCC 564  ")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("### 📊 STEP-DOWN RECOVERY CARE AUDIT")
    lines.append("")
    lines.append("| Phase | Date Range | Days | Hrs/Day | Rate/Hr | Total Hours | Phase Total |")
    lines.append("| :--- | :--- | :---: | :---: | :---: | :---: | :--- |")

    for i, p in enumerate(phases, 1):
        lines.append(f"| **Phase {i}** | `{p['start']}` to `{p['end']}` | {p['days']} | {p['hours_per_day']} hrs | ${p['hourly_rate']:.2f} | {p['total_hours']:,} hrs | **${p['total_amount']:,.2f}** |")

    lines.append("")
    lines.append(f"### **GRAND TOTAL LIEN DEMAND:** `${total_value:,.2f}`")
    lines.append(f"**Total Care Days:** `{total_days:,} days` | **Total Attendant Hours:** `{total_hours:,} hours`")
    lines.append("")
    lines.append("---")
    lines.append("")
    lines.append("### 🏛️ LEGAL & MEDICAL FOUNDATION")
    lines.append("1. **Labor Code § 4600(a):** Mandates employer provision of all nursing and attendant care reasonably required to cure or relieve from the effects of the industrial injury.")
    lines.append("2. ***Henson v. WCAB* Standard:** The services rendered (bathing, hygiene, mobility, medication oversight, respiratory monitoring) went far beyond ordinary marital obligations, preventing costlier institutionalization.")
    lines.append("3. **Market Replacement Value:** The hourly rate reflects prevailing agency and CNA/LVN market rates incurred due to Defendant's failure to furnish attendant care upon notice.")
    lines.append("")
    lines.append("______________________________________  ")
    lines.append(f"{spouse}, Lien Claimant / Caregiver  ")
    lines.append("Executed under penalty of perjury under the laws of the State of California.")
    
    return "\n".join(lines)

def main():
    parser = argparse.ArgumentParser(description="Calculate California Spousal Attendant Care Lien")
    parser.add_argument("--applicant", default="Anthony Reyes", help="Applicant Name")
    parser.add_argument("--spouse", default="Paola Reyes", help="Caregiver/Spouse Name")
    parser.add_argument("--defendant", default="XPO Logistics Supply Chain Inc. / Sedgwick CMS", help="Defendant Name")
    parser.add_argument("--adj", default="ADJ16334598", help="ADJ Number")
    parser.add_argument("--rate", type=float, default=35.0, help="Default Hourly Rate (Default: $35.00)")
    
    args = parser.parse_args()

    # Default 4-phase step-down model matching standard catastrophic recovery
    p1 = calculate_phase("2022-02-06", "2022-08-21", 24, args.rate) # Acute 24/7
    p2 = calculate_phase("2022-08-22", "2022-12-31", 8, args.rate)  # Sub-acute 8 hrs
    p3 = calculate_phase("2023-01-01", "2023-12-31", 4, args.rate)  # Intermediate 4 hrs
    p4 = calculate_phase("2024-01-01", "2024-12-31", 2, args.rate)  # Maintenance 2 hrs

    output = generate_markdown_statement(args.applicant, args.spouse, args.defendant, args.adj, [p1, p2, p3, p4], args.rate)
    print(output)

if __name__ == "__main__":
    main()
