---
name: Clerk SDK compatibility
description: Avoid incompatible legacy Clerk packages when following managed auth guidance
---

When canonical managed-auth imports are unavailable, check and update Clerk packages before inventing replacement wiring.

**Why:** Older installed Clerk packages lacked exports required by the current canonical setup; aligning packages resolved the mismatch without weakening host-based key or proxy handling.

**How to apply:** Follow the current Clerk setup and troubleshooting guidance, update to compatible current packages under the workspace release policy, then typecheck. Do not replace canonical host-based key resolution with a raw environment-variable workaround.
