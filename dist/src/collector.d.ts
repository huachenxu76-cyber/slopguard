import type { SourceFileInput } from './types.js';
export declare function parseGitDiffChangedLines(cwd: string, diffBase?: string): Map<string, Set<number>>;
export declare function collectSourceFiles(targetPath: string, options?: {
    diffOnly?: boolean;
    diffBase?: string;
}): SourceFileInput[];
