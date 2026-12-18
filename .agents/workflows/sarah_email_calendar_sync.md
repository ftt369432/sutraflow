# ROUTINE: sarah_email_sync.md
Trigger: Daily at 9:00 AM

1. Connect to the designated email service and search for all emails from 'sarah@example.com'.
2. For each retrieved email, parse the body or metadata to identify a specific due date.
3. Create a calendar event using the email subject as the title and the extracted due date as the event time.
4. Verify that the calendar event was successfully created and linked back to the source email ID.
5. Output a receipt confirming the number of events created in the format: 'SUCCESS: [Count] events scheduled from Sarah's emails.'