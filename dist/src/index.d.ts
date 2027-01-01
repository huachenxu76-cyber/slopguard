import type { ScanOptions, SlopReport, SourceFileInput } from './types.js';
export * from './types.js';
export { collectSourceFiles, parseGitDiffChangedLines } from './collector.js';
export { detectFileSlop } from './detector.js';
export { formatTerminalSlopReport, formatSarifSlopReport } from './formatter.js';
export declare function evaluateFiles(files: SourceFileInput[], scannedPath: string, includeUiChecks?: boolean): SlopReport;
export declare function runSlopScan(options: ScanOptions): SlopReport;
