# ROUTINE: EAMS_COURT_SWEEP.md
Trigger: Autonomic Heartbeat (Every 30 minutes)
Directives:
1. Scan connected inbox and EAMS folder for Form DWC Notice of Hearing / Status Conference.
2. Extract: Case Name, ADJ Number, Hearing Date, Time, Venue, and WCJ.
3. Verify against local client directory before action.
4. Place verified calendar hold with 30-day preparation milestone.
5. Format output receipt as: "✓ EAMS Notice → [Case] set for [Date] · Calendar hold placed"