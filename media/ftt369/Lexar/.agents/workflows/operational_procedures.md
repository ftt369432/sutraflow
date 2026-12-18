# OPERATIONAL PROCEDURES & SOPs

## Daily Operations

### Morning Routine (8:00 AM PST)
- [ ] System health check: API latency, database performance, error rates
- [ ] Review overnight market data quality and completeness
- [ ] Check Stripe dashboard for failed payments/churn alerts
- [ ] Review support ticket queue (target: <2hr first response)
- [ ] Post daily market brief to Slack #general and Discord

### Mid-Day (12:00 PM PST)
- [ ] Deploy any hotfixes from morning issues
- [ ] Run automated backtest validation on new signals
- [ ] Check usage analytics: DAU/MAU, feature adoption, churn signals
- [ ] Team standup (15 min): blockers, priorities, metrics

### End of Day (5:00 PM PST)
- [ ] Verify all scheduled jobs completed (backtests, reports, billing)
- [ ] Update sprint board: move done items, prep tomorrow's priorities
- [ ] Document any incidents in incident log with root cause
- [ ] Backup verification: confirm offsite backups completed

## Weekly Operations

### Monday - Planning & Review
- Sprint planning (1 hr): prioritize features, bugs, tech debt
- KPI review: MRR growth, CAC, LTV, churn rate, NPS
- Competitive intelligence: feature gaps, pricing changes

### Wednesday - Deep Work Blocks
- No meetings day for engineering/product
- Customer discovery calls (2-3): understand pain points

### Friday - Retrospective & Prep
- Sprint retrospective (30 min): what worked, what didn't
- Release notes drafting for weekend deploy
- Weekly metrics snapshot to investors/advisors

## Monthly Operations

### 1st of Month - Financial Close
- Reconcile Stripe → QuickBooks → bank statements
- Generate P&L, cash flow forecast update
- Invoice service clients (net 15 terms)
- Pay contractors/vendors

### 15th of Month - Board/Advisor Update
- One-page memo: metrics, wins, risks, asks
- Cap table updates if any equity grants

## Customer Onboarding SOP

### Tier 1: Self-Serve SaaS ($97/mo)
1. Stripe checkout → webhook creates account + sends welcome email
2. Welcome email sequence (5 emails over 7 days):
   - Day 0: Account credentials + quick start video (3 min)
   - Day 1: Platform tour + first signal setup guide
   - Day 3: Risk management settings walkthrough
   - Day 5: Community invite (Discord) + office hours calendar
   - Day 7: Check-in survey + upgrade prompt if engaged >3 days

### Tier 2: Enterprise ($297/mo + setup)
1. Discovery call → requirements doc → SOW signed via DocuSign
2. Dedicated Slack channel + shared Notion workspace created
3. Implementation sprint (2 weeks):
   - Week 1: SSO config, custom data feeds, user provisioning
   - Week 2: Training sessions (admin + end users), go-live checklist
4. Monthly business review (MBR) scheduled recurring

## Incident Response Procedure

| Severity | Response Time | Escalation | Communication |
|----------|--------------|------------|---------------|
| SEV-1 (Platform down) | 15 min | Page CTO + CEO | Status page + email all customers |
| SEV-2 (Major feature broken) | 1 hr | Page on-call eng | Status page + in-app banner |
| SEV-3 (Minor bug/degradation) | 4 hr | Assign to sprint | In-app notification if user-facing |

## Security & Compliance Checklist

### Weekly
- [ ] Rotate API keys for third-party integrations (quarterly rotation minimum)
- [ ] Review failed login attempts / brute force patterns
- [ ] Verify SSL certificates not expiring <30 days

### Monthly   =$9.7k=$12.5k=$4.9k=$4.4k=$31.6k=$40.5k=$50.4k=$61.8k=$74.9k=$89.8k=$106.6k=$125.4k=$146.2k=$888k ARR by month 12.