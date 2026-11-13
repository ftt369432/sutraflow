# ROUTINE: CARRIER_TTD_MONITOR.md
Trigger: Hourly Heartbeat
Directives:
1. Scan for carrier "Notice of Delay" or "Notice of Termination of Indemnity".
2. Cross-reference against PTP off-work orders and PQME reports in active client folders.
3. If carrier stopped TTD without medical doubt under LC § 4063 and Braewood, stage a 10-day demand using MASTER_SIMPLE_PENALTY_PETITION_TEMPLATE.
4. Never send externally without attorney approval.