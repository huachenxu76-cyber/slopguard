import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const SUPPORTED_EXTENSIONS = new Set([
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
    '.py',
    '.go',
    '.rs',
    '.java',
    '.kt',
    '.html',
    '.vue',
    '.svelte',
]);
const IGNORED_DIRS = new Set([
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    'out',
    'target',
    '__pycache__',
    '.venv',
    'venv',
]);
export function parseGitDiffChangedLines(cwd, diffBase) {
    const args = ['diff', '--unified=0', '--no-color'];
    if (diffBase) {
        args.push(diffBase);
    }
    const raw = execFileSync('git', args, { cwd, encoding: 'utf8' });
    const fileMap = new Map();
    let currentFile = null;
    for (const line of raw.split(/\r?\n/)) {
        if (line.startsWith('+++ b/')) {
            currentFile = line.slice(6).trim();
            if (!fileMap.has(currentFile)) {
                fileMap.set(currentFile, new Set());
            }
        }
        else if (line.startsWith('@@ ') && currentFile) {
            const match = /\+(\d+)(?:,(\d+))?/.exec(line);
            if (match) {
                const start = Number(match[1]);
                const count = match[2] !== undefined ? Number(match[2]) : 1;
                const set = fileMap.get(currentFile);
                for (let n = start; n < start + count; n++) {
                    set.add(n);
                }
            }
        }
    }
    return fileMap;
}
export function collectSourceFiles(targetPath, options = {}) {
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) {
        throw new Error(`Path does not exist: ${resolved}`);
    }
    const stat = fs.statSync(resolved);
    if (stat.isFile()) {
        return [
            {
                filePath: resolved,
                relativePath: path.basename(resolved),
                content: fs.readFileSync(resolved, 'utf8'),
            },
        ];
    }
    let diffMap = null;
    if (options.diffOnly) {
        diffMap = parseGitDiffChangedLines(resolved, options.diffBase);
    }
    const files = [];
    function walk(dir, depth) {
        if (depth > 10)
            return;
        let entries;
        try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            if (entry.isDirectory()) {
                if (IGNORED_DIRS.has(entry.name))
                    continue;
                walk(path.join(dir, entry.name), depth + 1);
            }
            else if (entry.isFile()) {
                const ext = path.extname(entry.name).toLowerCase();
                if (!SUPPORTED_EXTENSIONS.has(ext))
                    continue;
                const fullPath = path.join(dir, entry.name);
                const rel = path.relative(resolved, fullPath).replace(/\\/g, '/');
                if (diffMap) {
                    const changed = diffMap.get(rel);
                    if (!changed || changed.size === 0)
                        continue;
                    files.push({
                        filePath: fullPath,
                        relativePath: rel,
                        content: fs.readFileSync(fullPath, 'utf8'),
                        changedLines: changed,
                    });
                }
                else {
                    files.push({
                        filePath: fullPath,
                        relativePath: rel,
                        content: fs.readFileSync(fullPath, 'utf8'),
                    });
                }
            }
        }
    }
    walk(resolved, 0);
    return files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}
