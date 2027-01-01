#!/usr/bin/env node
import { evaluateFiles, runSlopScan } from './index.js';
import { formatSarifSlopReport, formatTerminalSlopReport } from './formatter.js';
import { getDemoFiles } from './demoFixtures.js';
const RANK = { high: 3, medium: 2, low: 1 };
function printHelp() {
    console.log(`
SlopGuard — Zero-LLM Static AI Slop Code Linter & PR Hygiene Gatekeeper

Usage:
  npx slopguard [path] [options]

Options:
  --demo                 Run an instant showcase scan on a realistic AI-slop PR fixture
  --diff [base-ref]      Scan only git-modified lines (ideal for pull requests & pre-commit)
  --no-ui                Disable UI cliché checks (SLOP010)
  --json                 Output structured JSON report
  --sarif                Output GitHub Code Scanning SARIF 2.1.0 report
  --fail-on <severity>   Exit 1 on high | medium | low | none (default: high)
  -h, --help             Show this help message
`);
}
function main() {
    const args = process.argv.slice(2);
    if (args.includes('-h') || args.includes('--help')) {
        printHelp();
        process.exit(0);
    }
    let targetPath = '.';
    let diffOnly = false;
    let diffBase;
    let includeUiChecks = true;
    let format = 'terminal';
    let failOn = 'high';
    let demo = false;
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--demo')
            demo = true;
        else if (arg === '--json')
            format = 'json';
        else if (arg === '--sarif')
            format = 'sarif';
        else if (arg === '--no-ui')
            includeUiChecks = false;
        else if (arg === '--diff') {
            diffOnly = true;
            if (args[i + 1] && !args[i + 1].startsWith('-')) {
                diffBase = args[++i];
            }
        }
        else if (arg === '--fail-on' && args[i + 1]) {
            failOn = args[++i];
        }
        else if (!arg.startsWith('-')) {
            targetPath = arg;
        }
    }
    try {
        const report = demo
            ? evaluateFiles(getDemoFiles(), 'demo://ai-generated-pull-request', includeUiChecks)
            : runSlopScan({ targetPath, diffOnly, diffBase, includeUiChecks });
        if (format === 'json') {
            console.log(JSON.stringify(report, null, 2));
        }
        else if (format === 'sarif') {
            console.log(formatSarifSlopReport(report));
        }
        else {
            console.log(formatTerminalSlopReport(report));
        }
        if (!demo && failOn !== 'none') {
            const minRank = RANK[failOn] ?? 3;
            if (report.issues.some((issue) => RANK[issue.severity] >= minRank)) {
                process.exit(1);
            }
        }
    }
    catch (err) {
        console.error(`SlopGuard error: ${err.message}`);
        process.exit(2);
    }
}
main();
