const C = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    bgRed: '\x1b[41m\x1b[37m',
};
function sevTag(sev) {
    switch (sev) {
        case 'high':
            return `${C.bgRed}${C.bold} HIGH   ${C.reset}`;
        case 'medium':
            return `${C.yellow}${C.bold}[MEDIUM]${C.reset}`;
        case 'low':
            return `${C.cyan}[LOW]   ${C.reset}`;
    }
}
export function formatTerminalSlopReport(report) {
    const lines = [];
    const scoreColor = report.hygieneScore >= 90 ? C.green : report.hygieneScore >= 75 ? C.yellow : C.red;
    lines.push('');
    lines.push(`${C.bold}${C.cyan}🧹 SlopGuard v1.0.0${C.reset} ${C.dim}— Zero-LLM Static AI Slop Linter & PR Hygiene Gatekeeper${C.reset}`);
    lines.push(`${C.dim}──────────────────────────────────────────────────────────────────────────${C.reset}`);
    lines.push(`  Scanned : ${C.bold}${report.filesScanned} files${C.reset} (${report.linesScanned.toLocaleString()} LOC)   Hygiene Score: ${scoreColor}${C.bold}${report.hygieneScore}/100 (${report.grade})${C.reset}`);
    lines.push(`  Density : ${C.bold}${report.slopDensityPer1kLoc} findings / 1k LOC${C.reset}   Breakdown: ${C.red}${C.bold}${report.counts.high} high${C.reset} · ${C.yellow}${report.counts.medium} medium${C.reset} · ${C.cyan}${report.counts.low} low${C.reset}`);
    lines.push(`${C.dim}──────────────────────────────────────────────────────────────────────────${C.reset}`);
    if (report.issues.length === 0) {
        lines.push(`  ${C.green}${C.bold}✨ Crisp codebase! Zero AI slop patterns found.${C.reset}\n`);
        return lines.join('\n');
    }
    for (const issue of report.issues) {
        lines.push(`\n  ${sevTag(issue.severity)} ${C.bold}${issue.ruleId}${C.reset} ${issue.title} ${C.dim}(${issue.file}:${issue.line}:${issue.column})${C.reset}`);
        lines.push(`    ${issue.message}`);
        lines.push(`    ${C.dim}↳ ${issue.snippet}${C.reset}`);
        lines.push(`    ${C.green}Refactor:${C.reset} ${issue.suggestion}`);
    }
    lines.push('');
    return lines.join('\n');
}
export function formatSarifSlopReport(report) {
    return JSON.stringify({
        $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
        version: '2.1.0',
        runs: [
            {
                tool: {
                    driver: {
                        name: 'SlopGuard',
                        version: '1.0.0',
                        informationUri: 'https://github.com/huachenxu76-cyber/slopguard',
                    },
                },
                results: report.issues.map((i) => ({
                    ruleId: i.ruleId,
                    level: i.severity === 'high' ? 'error' : i.severity === 'medium' ? 'warning' : 'note',
                    message: { text: `${i.title}: ${i.message} (${i.suggestion})` },
                    locations: [
                        {
                            physicalLocation: {
                                artifactLocation: { uri: i.file },
                                region: { startLine: i.line, startColumn: i.column },
                            },
                        },
                    ],
                })),
            },
        ],
    }, null, 2);
}
