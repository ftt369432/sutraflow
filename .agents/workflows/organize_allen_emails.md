# ROUTINE: organize_allen_emails.md
Trigger: Daily at 9:00 AM

1. Search the primary inbox for all emails where the sender is 'Allen'.
2. Create a new folder named 'Allen Correspondence' if it does not already exist.
3. Move all identified emails from Allen into the 'Allen Correspondence' folder.
4. Verify that the count of moved emails matches the initial search count.
5. Output a receipt confirming the folder creation and the total number of emails moved in the format: 'SUCCESS: {count} emails moved to Allen Correspondence.'
