import type { SlopIssue, SourceFileInput } from './types.js';
export declare function detectFileSlop(file: SourceFileInput, options?: {
    includeUiChecks?: boolean;
}): SlopIssue[];
