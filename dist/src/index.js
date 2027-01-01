import { collectSourceFiles } from './collector.js';
import { detectFileSlop } from './detector.js';
export * from './types.js';
export { collectSourceFiles, parseGitDiffChangedLines } from './collector.js';
export { detectFileSlop } from './detector.js';
export { formatTerminalSlopReport, formatSarifSlopReport } from './formatter.js';
export function evaluateFiles(files, scannedPath, includeUiChecks = true) {
    const issues = [];
    let linesScanned = 0;
    for (const file of files) {
        const fileLines = file.content.split(/\r?\n/).length;
        linesScanned += file.changedLines ? file.changedLines.size : fileLines;
        issues.push(...detectFileSlop(file, { includeUiChecks }));
    }
    const counts = { high: 0, medium: 0, low: 0 };
    for (const issue of issues) {
        counts[issue.severity]++;
    }
    const penalty = counts.high * 18 + counts.medium * 8 + counts.low * 3;
    const hygieneScore = Math.max(0, 100 - penalty);
    const grade = hygieneScore >= 97
        ? 'A+'
        : hygieneScore >= 90
            ? 'A'
            : hygieneScore >= 80
                ? 'B'
                : hygieneScore >= 68
                    ? 'C'
                    : hygieneScore >= 50
                        ? 'D'
                        : 'F';
    const slopDensityPer1kLoc = linesScanned > 0 ? Number(((issues.length / linesScanned) * 1000).toFixed(2)) : 0;
    const order = { high: 0, medium: 1, low: 2 };
    issues.sort((a, b) => order[a.severity] - order[b.severity]);
    return {
        scannedPath,
        timestamp: new Date().toISOString(),
        filesScanned: files.length,
        linesScanned,
        hygieneScore,
        grade,
        slopDensityPer1kLoc,
        counts,
        issues,
    };
}
export function runSlopScan(options) {
    const files = collectSourceFiles(options.targetPath, {
        diffOnly: options.diffOnly,
        diffBase: options.diffBase,
    });
    return evaluateFiles(files, options.targetPath, options.includeUiChecks ?? true);
}
