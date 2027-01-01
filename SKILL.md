---
name: slopguard
description: Enforce zero-AI-slop engineering standards and scan modified files with SlopGuard before opening pull requests or finishing coding tasks.
---

# SlopGuard Anti-Slop Engineering Skill

Drop this skill into `.claude/skills/slopguard/`, `.cursor/skills/slopguard/`, or `.agents/skills/slopguard/` to prevent AI-generated code slop at generation time and verify diffs statically.

## Mandatory Anti-Slop Rules for Coding Agents

1. **Never truncate implementations**: Never emit `// ... rest of code remains the same` or `throw new Error("Not implemented")` in production files.
2. **Never swallow errors**: Never write empty `catch {}` or `except: pass` blocks. Handle specific expected failures or rethrow with context.
3. **Zero Captain-Obvious comments**: Never narrate syntax (`// Step 1: Initialize variables`, `// Return the result`). Comment only on *why*, invariants, or non-obvious edge cases.
4. **Strict boundary typing**: Do not silence compiler errors with `: any`, `as any`, or bare `@ts-ignore`.
5. **No placeholder secrets or URLs**: Never hardcode `sk-xxxx` or `https://api.example.com` outside test fixtures.

## Pre-Commit Verification

Run SlopGuard against your git diff before completing any task:

```bash
npx slopguard . --diff --fail-on medium
```
