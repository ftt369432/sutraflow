---
description: Automatically synchronize master prompts and tools to the GenieFlow distribution.
---

Whenever you modify a "Master" file in `h:\My Drive\00 ALLEN\` that is intended for the `GenieFlow` distribution, you MUST run this sync command to preserve the "Clean Room" integrity.

// turbo
1. Run the GenieSync engine:
`python "python src/sync-genieflow.md"`

2. Verify that the `SYNC_LOG.txt` in `.GENIEFLOW_AI` was updated.
