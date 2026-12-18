# ROUTINE: summary_routine.md
Trigger: every 30 days

## Description

This routine checks and updates the business plan and marketing plan documents to ensure they are current and accurate.

## Steps

1. **Check Business Plan** – Verify the business plan for any updates or changes.
2. **Check Marketing Plan** – Verify the marketing plan for any updates or changes.
3. **Update Documents** – If any changes are needed, update the documents accordingly.
4. **Log Changes** – Record any changes made in the `summary_log.txt` file in the assistant’s working directory.

## Configuration

- `business_plan_path`: Path to the business plan document (default: /media/ftt369/Lexar/.agents/workflows/business_plan.md)
- `marketing_plan_path`: Path to the marketing plan document (default: /media/ftt369/Lexar/.agents/workflows/marketing_plan.md)

## Termination

The routine runs indefinitely until manually stopped via the UI or by sending a kill command to the background task ID returned on start-up.