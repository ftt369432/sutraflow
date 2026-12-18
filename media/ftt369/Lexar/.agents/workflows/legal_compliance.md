# LEGAL & COMPLIANCE FRAMEWORK

## Entity Formation

### Recommended Structure: Delaware C-Corp
- **Why:** Standard for VC-backed tech, QSBS eligibility (Section 1202), familiar to investors
- **Incorporation:** Stripe Atlas or Clerky ($500 + state fees)
- **Authorized Shares:** 10M common, par value $0.00001
- **Founder Allocation:** 8M shares (80%) with 4-year vesting, 1-year cliff
- **Option Pool:** 1.5M shares (15%) for employees/advisors
- **Reserved:** 500K for future co-founders/key hires

### Required Filings
| Filing | Deadline | Cost | Tool |
|--------|----------|------|------|
| Delaware Certificate of Incorporation | Day 1 | $89 + $50 expedite | Clerky |
| IRS Form SS-4 (EIN) | Day 1 | Free | IRS.gov |
| CA Statement of Information (SI-550) | Within 90 days | $25 | CA SOS |
| CA Franchise Tax Board registration | Before first tax year | $800 min/yr | FTB.ca.gov |
| DBA filing (if operating under different name) | Before marketing launch | ~$40 | County clerk |

## Securities Compliance

### Founder Stock Purchase Agreements
- Restricted Stock Purchase Agreement (RSPA) with vesting
- 83(b) election filed within 30 days of grant — CRITICAL for tax savings
- IP Assignment Agreement: all pre-incorporation IP assigned to company

### Equity Grants to Employees/Advisors
- ISO options for employees (qualify for favorable tax treatment)
- NSO options for advisors/consultants
- Board consent required for each grant (strike price = 409A FMV)
- Annual 409A valuation required after first priced round or $1M+ ARR

### Fundraising Compliance
- **SAFE Notes** (YC post-money standard): cap + discount, no maturity date
- **Reg D Rule 506(c)**: general solicitation allowed if accredited-only verification
- **Form D filing**: within 15 days of first sale in each state
- **Blue Sky filings**: per state where investors reside

## Financial Services Regulations

### Investment Adviser Registration
**Critical Question:** Does "Trade Assistant" constitute investment advice?

**Analysis:**
- Pure data/analytics platform → likely NOT investment adviser
- If providing personalized recommendations → MAY trigger registration
- **Safe Harbor:** Disclaimer + "educational purposes only" + no discretionary authority

**Action Items:**
1. Legal memo from fintech counsel on adviser status ($3-5k)
2. If adviser: register with SEC (Form ADV) or state(s) if <$100M AUM
3. Implement compliance program: Code of Ethics, CCO designation, books & records

### Broker-Dealer Considerations
- Do not execute trades → not a broker-dealer
- Do not custody assets → not a custodian
- Affiliate marketing with brokers: disclose compensation clearly (Reg BI)

## Data & Privacy Compliance

### CCPA/CPRA (California)
**Applies if:** $25M+ revenue OR 100K+ CA consumers' data OR 50%+ revenue from selling data
**Current Status:** Likely NOT applicable at launch, but build compliance in from Day 1

**Requirements When Triggered:**
- Privacy policy with specific disclosures categories/sources/purposes/third parties
- "Do Not Sell My Personal Information" link on homepage
- Consumer request portal (access/delete/opt-out) — respond within 45 days
- Data processing agreements with all vendors (Stripe, AWS, SendGrid, etc.)

### GDPR (if EU users)
**Applies if:** Targeting EU users or monitoring behavior in EU
**Action:** Add GDPR addendum to privacy policy, appoint EU representative if needed

### Financial Data Specifics
- Market data licenses: exchange agreements for real-time feeds (CME, NYSE, NASDAQ)
- Redistribution rights: verify your license permits SaaS redistribution vs internal use only
- Attribution requirements: display exchange logos/copyright per contract terms

## Terms of Service & Legal Documents

### Required Documents (Priority Order)
1. **Terms of Service** — governs platform use, disclaimers, liability caps, arbitration clause ($2k legal review)
2. **Privacy Policy** — CCPA/GDPR compliant, data retention schedules ($1.5k legal review)
3. **Master Services Agreement** — for enterprise/custom strategy clients ($2k legal review)
4. **Data Processing Addendum** — for enterprise clients requiring DPA ($1k legal review)
5. **Referral/Affiliate Agreement** — if running partner program ($1k legal review)

### Key Clauses for ToS
```
DISCLAIMER: "Trade Assistant provides analytical tools and educational content.
It does not provide personalized investment advice. Past performance ≠ future results.
Trading involves substantial risk of loss."

LIABILITY CAP: "Company's aggregate liability shall not exceed fees paid by Customer in the 12 months preceding the claim."

ARBITRATION: "Binding arbitration in San Francisco County, CA per JAMS rules. Class action waiver."

IP OWNERSHIP: "Customer owns their trading data. Company owns all algorithms, signals, platform IP."
```

## Employment Law (California)

### Worker Classification — CRITICAL RISK AREA
**ABC Test (AB5/Prop 22):** Workers are employees unless:
(A) Free from control/direction; AND   =$9.7k=$12.5k=$4.9k=$4.4k=$31.6k=$40.5k=$50.4k=$61.8k=$74.9k=$89.8k=$106.6k=$125.4k=$146.2k=$888k ARR by month 12.