export type SlopSeverity = 'high' | 'medium' | 'low';
export interface SourceFileInput {
    filePath: string;
    relativePath: string;
    content: string;
    changedLines?: Set<number>;
}
export interface SlopIssue {
    ruleId: string;
    severity: SlopSeverity;
    title: string;
    message: string;
    file: string;
    line: number;
    column: number;
    snippet: string;
    suggestion: string;
}
export interface SlopReport {
    scannedPath: string;
    timestamp: string;
    filesScanned: number;
    linesScanned: number;
    hygieneScore: number;
    grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
    slopDensityPer1kLoc: number;
    counts: Record<SlopSeverity, number>;
    issues: SlopIssue[];
}
export interface ScanOptions {
    targetPath: string;
    diffBase?: string;
    diffOnly?: boolean;
    includeUiChecks?: boolean;
}
