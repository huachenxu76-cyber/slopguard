import path from 'node:path';
function isTestOrFixtureFile(relPath) {
    return /(?:^|\/)(?:tests?|__tests__|fixtures|examples|demo)|demoFixtures|\.(?:test|spec)\.[a-z]+$/i.test(relPath);
}
function stripStringAndRegexLiterals(line) {
    return line
        .replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, '""')
        .replace(/\/(?![/*])(?:\\.|[^/\\])+\/[gimsuy]*/g, '//');
}
function isUiFile(relPath) {
    const ext = path.extname(relPath).toLowerCase();
    return ext === '.tsx' || ext === '.jsx' || ext === '.html' || ext === '.vue' || ext === '.svelte';
}
function extractCommentText(trimmedLine) {
    if (trimmedLine.startsWith('//'))
        return trimmedLine.slice(2).trim();
    if (trimmedLine.startsWith('#') && !trimmedLine.startsWith('#!'))
        return trimmedLine.slice(1).trim();
    if (trimmedLine.startsWith('/*') && trimmedLine.endsWith('*/')) {
        return trimmedLine.slice(2, -2).trim();
    }
    return null;
}
function isLineInScope(file, lineNumber) {
    if (!file.changedLines)
        return true;
    return file.changedLines.has(lineNumber);
}
export function detectFileSlop(file, options = {}) {
    const issues = [];
    const lines = file.content.split(/\r?\n/);
    const isTest = isTestOrFixtureFile(file.relativePath);
    const checkUi = options.includeUiChecks ?? true;
    for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        if (!isLineInScope(file, lineNum))
            continue;
        const rawLine = lines[i];
        const trimmed = rawLine.trim();
        if (!trimmed)
            continue;
        const commentText = extractCommentText(trimmed);
        // SLOP001: Lazy LLM truncation & unfinished placeholder comments
        if (commentText &&
            /(?:\.\.\.\s*(?:rest of|existing|remaining|keep)\s+(?:the\s+)?(?:code|implementation|logic|methods?|imports?)|your\s+(?:implementation|logic|code)\s+goes\s+here|TODO:\s*implement\s+(?:actual|real)\s+logic)/i.test(commentText)) {
            issues.push({
                ruleId: 'SLOP001',
                severity: 'high',
                title: 'Lazy LLM Truncation / Unfinished Placeholder',
                message: 'Comment indicates elided or incomplete AI-generated logic pasted directly into source.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Restore or implement the complete logic instead of leaving truncation comments.',
            });
        }
        // SLOP003: Conversational LLM bleed inside comments/docstrings
        if (commentText &&
            /^(?:as an ai\b|certainly!|sure[,!]\s+here(?:'s| is)|here is the updated\b|i have updated the\b|let's break this down)/i.test(commentText)) {
            issues.push({
                ruleId: 'SLOP003',
                severity: 'high',
                title: 'Conversational Prompt Bleed in Source',
                message: 'Chatbot conversational phrasing leaked directly into source comments.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Delete conversational assistant filler from code and comments.',
            });
        }
        // SLOP008: Captain-Obvious narrative comments restating trivial syntax
        if (commentText &&
            /^(?:step\s+\d+\s*:\s*(?:initialize|define|create|set|return|import)|import\s+(?:necessary|required)\s+(?:modules|packages|dependencies)|return\s+the\s+(?:final\s+)?result\s*\.?$|initialize\s+(?:the\s+)?variables?\s*\.?$)/i.test(commentText)) {
            issues.push({
                ruleId: 'SLOP008',
                severity: 'low',
                title: 'Narrative "Captain-Obvious" Comment Noise',
                message: 'Comment restates obvious syntax without adding architectural or "why" context.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Remove line-by-line narration; reserve comments for non-obvious invariants and rationale.',
            });
        }
        if (!isTest && commentText && /^@ts-ignore(?!\s+\S{8,})/.test(commentText)) {
            issues.push({
                ruleId: 'SLOP005',
                severity: 'medium',
                title: 'Type-Safety Escape Hatch (`any` / `@ts-ignore`)',
                message: 'Bare `@ts-ignore` silences TypeScript errors without an explanation.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Prefer `@ts-expect-error` with an explicit reason or fix the underlying type.',
            });
        }
        if (commentText !== null)
            continue;
        const codeOnlyLine = stripStringAndRegexLiterals(rawLine);
        const codeOnlyTrimmed = codeOnlyLine.trim();
        const isRegexDefinitionLine = /^\s*(?:pattern\s*:|\/.*\/[gimsuy]*\.(?:test|exec)\()/.test(rawLine);
        // SLOP002: Swallowed exceptions (single-line or multi-line empty catch / Python except: pass)
        const singleLineEmptyCatch = !isTest &&
            /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[\s\S]*?\*\/|\/\/.*)?\s*\}/.test(codeOnlyTrimmed);
        const nextTrimmed = (lines[i + 1] ?? '').trim();
        const afterNextTrimmed = (lines[i + 2] ?? '').trim();
        const multiLineEmptyCatch = !isTest &&
            /\bcatch\s*(?:\([^)]*\))?\s*\{\s*$/.test(codeOnlyTrimmed) &&
            (nextTrimmed === '}' ||
                ((nextTrimmed.startsWith('//') || nextTrimmed.startsWith('/*')) && afterNextTrimmed === '}'));
        const pythonSilentExcept = !isTest &&
            (/^except(?:\s+[A-Za-z0-9_., ()]+)?\s*:\s*(?:pass|\.\.\.)\s*(?:#.*)?$/.test(codeOnlyTrimmed) ||
                (/^except(?:\s+[A-Za-z0-9_., ()]+)?\s*:\s*$/.test(codeOnlyTrimmed) && /^pass\b/.test(nextTrimmed)));
        if (singleLineEmptyCatch || multiLineEmptyCatch || pythonSilentExcept) {
            issues.push({
                ruleId: 'SLOP002',
                severity: 'high',
                title: 'Swallowed Exception / Silent Catch Block',
                message: 'Exception is silently discarded without logging, rethrowing, or recovery handling.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Handle specific expected errors explicitly or propagate unexpected failures with context.',
            });
        }
        // SLOP004: Dummy secrets or hallucinated example.com API URLs in production code
        if (!isTest && !isRegexDefinitionLine) {
            const dummyMatch = /['"`](?:sk-(?:xxxx+|your-[a-z0-9-]+|12345[a-z0-9]*)|your[-_]api[-_]key[-_]here|REPLACE_WITH_YOUR_[A-Z0-9_]+|https?:\/\/api\.example\.com\/[^'"`]*)['"`]/i.exec(rawLine);
            if (dummyMatch) {
                issues.push({
                    ruleId: 'SLOP004',
                    severity: 'medium',
                    title: 'Hallucinated Endpoint or Placeholder Credential',
                    message: 'Placeholder API key or `api.example.com` URL left in non-test source file.',
                    file: file.relativePath,
                    line: lineNum,
                    column: (dummyMatch.index ?? 0) + 1,
                    snippet: trimmed.slice(0, 100),
                    suggestion: 'Read configuration from validated environment variables and fail fast when unset.',
                });
            }
        }
        // SLOP005: Unjustified TypeScript type-safety escapes (`as any`, `: any`)
        if (!isTest) {
            const tsEscape = /(?:\bas\s+any\b|:\s*any\b)/.exec(codeOnlyLine);
            if (tsEscape) {
                issues.push({
                    ruleId: 'SLOP005',
                    severity: 'medium',
                    title: 'Type-Safety Escape Hatch (`any` / `@ts-ignore`)',
                    message: 'AI agents frequently silence compiler errors with `any` or bare `@ts-ignore` instead of modeling types.',
                    file: file.relativePath,
                    line: lineNum,
                    column: (tsEscape.index ?? 0) + 1,
                    snippet: trimmed.slice(0, 100),
                    suggestion: 'Use `unknown` with type narrowing, generics, or `@ts-expect-error` with an explicit reason.',
                });
            }
        }
        // SLOP006: Unimplemented runtime stub traps
        if (!isTest && !isRegexDefinitionLine) {
            if (/throw\s+new\s+Error\(\s*['"`](?:TODO|Not implemented|Implement me)['"`]\s*\)/i.test(rawLine) ||
                /\braise\s+NotImplementedError\(\s*\)/.test(rawLine)) {
                issues.push({
                    ruleId: 'SLOP006',
                    severity: 'medium',
                    title: 'Unimplemented Runtime Trap Stub',
                    message: 'Stub throws "Not implemented" at runtime instead of providing a complete implementation.',
                    file: file.relativePath,
                    line: lineNum,
                    column: 1,
                    snippet: trimmed.slice(0, 100),
                    suggestion: 'Complete the function implementation or mark the base class/interface abstract.',
                });
            }
        }
        // SLOP007: Redundant if/else boolean return antipattern
        if (/^if\s*\(.+\)\s*\{\s*return\s+(true|false)\s*;?\s*\}\s*else\s*\{\s*return\s+(true|false)\s*;?\s*\}$/.test(trimmed) ||
            (/^if\s*\(.+\)\s*\{\s*$/.test(trimmed) &&
                /^return\s+(?:true|false)\s*;?$/.test(nextTrimmed) &&
                /^\}\s*else\s*\{$/.test(afterNextTrimmed))) {
            issues.push({
                ruleId: 'SLOP007',
                severity: 'low',
                title: 'Redundant Boolean `if / else` Return',
                message: 'Verbose `if (x) return true; else return false;` wrapper reduces readability.',
                file: file.relativePath,
                line: lineNum,
                column: 1,
                snippet: trimmed.slice(0, 100),
                suggestion: 'Return the boolean expression directly (e.g. `return Boolean(condition);`).',
            });
        }
        // SLOP009: Debug print leftovers
        if (!isTest && !isRegexDefinitionLine) {
            if (/\bconsole\.log\(\s*['"`](?:DEBUG|HERE|TEST\d*|TODO)\b/i.test(rawLine) ||
                /\bprint\(\s*['"`](?:DEBUG|HERE)\b/i.test(rawLine)) {
                issues.push({
                    ruleId: 'SLOP009',
                    severity: 'low',
                    title: 'Leftover Debug Print Statement',
                    message: 'Temporary debug console output left in production source.',
                    file: file.relativePath,
                    line: lineNum,
                    column: 1,
                    snippet: trimmed.slice(0, 100),
                    suggestion: 'Remove temporary debug statements or route through a structured logger.',
                });
            }
        }
        // SLOP010: Generic AI Purple-Pink SaaS Gradient UI Cliché
        if (checkUi && isUiFile(file.relativePath)) {
            if (/from-(?:purple|indigo|violet)-[456]00\s+(?:via-(?:purple|pink|fuchsia)-[456]00\s+)?to-(?:pink|fuchsia|purple)-[456]00/.test(rawLine)) {
                issues.push({
                    ruleId: 'SLOP010',
                    severity: 'low',
                    title: 'Generic AI Purple-Pink Gradient UI Signature',
                    message: 'Detected default LLM purple-to-pink gradient utility cliché in UI markup.',
                    file: file.relativePath,
                    line: lineNum,
                    column: 1,
                    snippet: trimmed.slice(0, 100),
                    suggestion: 'Use intentional brand design tokens and neutral surface hierarchy instead of stock AI gradients.',
                });
            }
        }
    }
    return issues;
}
