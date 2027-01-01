<div align="center">

# 🧹 SlopGuard

**Zero-LLM Static Code Linter & PR Hygiene Gatekeeper That Catches "AI Slop" Before Merge**

[![CI](https://github.com/huachenxu76-cyber/slopguard/actions/workflows/ci.yml/badge.svg)](https://github.com/huachenxu76-cyber/slopguard/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)
[![Zero LLM Calls](https://img.shields.io/badge/LLM_calls-0_(100%25_deterministic)-orange.svg)](./src/detector.ts)
[![Agent Skill Included](https://img.shields.io/badge/SKILL.md-anti--slop-8A2BE2.svg)](./SKILL.md)

[English](./README.md) · [简体中文](./README.zh-CN.md)

</div>

---

## The Problem: AI Slop Is Flooding Pull Requests

AI coding agents write code 10x faster — and generate **10x more subtle maintenance debt ("AI Slop")** when left unchecked:
- Elided truncation comments (`// ... rest of code remains the same`) committed straight into source
- Silent exception swallowing (`catch (err) {}` / `except Exception: pass`) hiding production crashes
- Chatbot prompt bleed (`// Certainly! Here is the updated service`)
- Hallucinated `https://api.example.com` endpoints and `sk-xxxx` dummy credentials
- Compiler-silencing `: any` / `as any` / bare `@ts-ignore` floods
- Line-by-line Captain-Obvious narration (`// Step 1: Import necessary modules`)

**SlopGuard** catches all of these deterministically in **milliseconds** — **no LLM API calls, zero runtime dependencies, 100% offline** — and supports **`--diff` mode** so you can enforce hygiene strictly on newly changed lines in PRs.

---

## ⚡ Quick Start

```bash
git clone https://github.com/huachenxu76-cyber/slopguard.git
cd slopguard && npm install && npm run build

# 1. Run an instant showcase scan on a realistic AI-generated PR
npm run demo

# 2. Scan only your uncommitted / PR git diff lines!
node dist/src/cli.js /path/to/repo --diff

# 3. Scan an entire codebase and fail CI on high/medium slop
node dist/src/cli.js /path/to/repo --fail-on medium
```

### Example Terminal Output

```text
🧹 SlopGuard v1.0.0 — Zero-LLM Static AI Slop Linter & PR Hygiene Gatekeeper
──────────────────────────────────────────────────────────────────────────
  Scanned : 2 files (19 LOC)   Hygiene Score: 13/100 (F)
  Density : 473.68 findings / 1k LOC   Breakdown: 3 high · 3 medium · 3 low
──────────────────────────────────────────────────────────────────────────

   HIGH    SLOP003 Conversational Prompt Bleed in Source (src/billingService.ts:1:1)
    Chatbot conversational phrasing leaked directly into source comments.
    ↳ // Certainly! Here is the updated billing service implementation

   HIGH    SLOP001 Lazy LLM Truncation / Unfinished Placeholder (src/billingService.ts:9:1)
    Comment indicates elided or incomplete AI-generated logic pasted directly into source.
    ↳ // ... rest of code remains the same

   HIGH    SLOP002 Swallowed Exception / Silent Catch Block (src/billingService.ts:10:1)
    Exception is silently discarded without logging, rethrowing, or recovery handling.
    ↳ } catch (err) {}
```

---

## 📏 Built-In Detection Rules

| Rule | Severity | Pattern Caught | Languages |
| :--- | :--- | :--- | :--- |
| **`SLOP001`** | `HIGH` | Lazy LLM truncation comments (`// ... rest of code remains the same`, `TODO: implement actual logic`) | All |
| **`SLOP002`** | `HIGH` | Swallowed exceptions (`catch (e) {}`, multi-line empty catch, Python `except: pass`) | TS/JS/Python/Java/Kotlin |
| **`SLOP003`** | `HIGH` | Conversational prompt bleed (`Certainly!`, `As an AI`, `Here is the updated...`) | All |
| **`SLOP004`** | `MEDIUM` | Placeholder API keys (`sk-xxxx`, `your-api-key-here`) & `api.example.com` URLs in prod files | All (skips tests) |
| **`SLOP005`** | `MEDIUM` | Type-safety escapes (`: any`, `as any`, bare `@ts-ignore` without justification) | TS/TSX |
| **`SLOP006`** | `MEDIUM` | Unimplemented runtime traps (`throw new Error("Not implemented")`, `raise NotImplementedError()`) | TS/JS/Python |
| **`SLOP007`** | `LOW` | Redundant boolean return wrappers (`if (x) { return true; } else { return false; }`) | TS/JS/Java/Go/Rust |
| **`SLOP008`** | `LOW` | Narrative Captain-Obvious comments (`// Step 1: Initialize variables`, `// Return the result`) | All |
| **`SLOP009`** | `LOW` | Leftover debug prints (`console.log("DEBUG...")`, `print("HERE...")`) | TS/JS/Python |
| **`SLOP010`** | `LOW` | Default AI purple-pink gradient UI cliché (`from-purple-500 ... to-pink-500`, disable with `--no-ui`) | TSX/JSX/HTML/Vue/Svelte |

---

## 🤖 GitHub Action (PR Diff Gatekeeper)

```yaml
name: SlopGuard PR Check
on: [pull_request]

jobs:
  hygiene:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: huachenxu76-cyber/slopguard@main
        with:
          path: '.'
          diff-base: 'origin/${{ github.base_ref }}'
          fail-on: 'medium'
```

---

## 🧩 Prevent Slop Before It Is Written (`SKILL.md`)

Copy [`SKILL.md`](./SKILL.md) into `.claude/skills/slopguard/` or `.agents/skills/slopguard/`. Your coding agent will follow strict anti-slop invariants during generation and self-check its own `git diff` before handing work back to you.

---

## License

[MIT](./LICENSE) © [huachenxu76-cyber](https://github.com/huachenxu76-cyber)
