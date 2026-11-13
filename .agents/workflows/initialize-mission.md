---
description: Initialize an Autonomous Mission to achieve a complex goal
---

1. **Analyze User Intent**: Determine the high-level objective and break it down into atomic sub-tasks.
2. **Register Tasks**: Use the `OrchestrationManifest` to register all tasks with correct dependencies.
3. **Internalize Soul**: Inject the Mission Context into the current session to ensure focus.
// turbo
4. **Trigger Initial Pulse**: Call `heartbeat.forcePulse()` to start immediate execution.
5. **Monitor HQ**: The agent should periodically update the Task Status and progress in the HQ Store.
6. **Self-Audit**: Before completing the mission, use the `reflect` phase to verify all requirements are met.

**Usage:** `/initialize-mission [Describe your complex goal here]`
