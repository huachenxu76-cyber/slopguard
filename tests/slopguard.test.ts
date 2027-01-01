import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateFiles, formatSarifSlopReport } from '../src/index.js';
import type { SourceFileInput } from '../src/types.js';

test('catches high-severity LLM truncation, swallowed exceptions, and conversational bleed', () => {
  const file: SourceFileInput = {
    filePath: '/repo/src/order.ts',
    relativePath: 'src/order.ts',
    content: [
      '// Sure! Here is the updated order handler',
      'export function handleOrder() {',
      '  try {',
      '    // ... rest of code remains the same',
      '  } catch (e) {}',
      '}',
    ].join('\n'),
  };

  const report = evaluateFiles([file], '/repo');
  const rules = new Set(report.issues.map((i) => i.ruleId));
  assert.equal(rules.has('SLOP001'), true);
  assert.equal(rules.has('SLOP002'), true);
  assert.equal(rules.has('SLOP003'), true);
  assert.ok(report.hygieneScore < 60);
});

test('catches Python silent except: pass and NotImplementedError stubs', () => {
  const pyFile: SourceFileInput = {
    filePath: '/repo/app/worker.py',
    relativePath: 'app/worker.py',
    content: [
      'def sync_records():',
      '    try:',
      '        raise NotImplementedError()',
      '    except Exception:',
      '        pass',
    ].join('\n'),
  };

  const report = evaluateFiles([pyFile], '/repo');
  const rules = new Set(report.issues.map((i) => i.ruleId));
  assert.equal(rules.has('SLOP002'), true);
  assert.equal(rules.has('SLOP006'), true);
});

test('catches dummy secrets, any casts, redundant boolean return, and UI purple gradients', () => {
  const tsxFile: SourceFileInput = {
    filePath: '/repo/src/Landing.tsx',
    relativePath: 'src/Landing.tsx',
    content: [
      '// Step 1: Initialize variables',
      'const key = "sk-xxxxxxxxxxxxxxxx";',
      'export function checkFlag(input: any) {',
      '  if (input) { return true; } else { return false; }',
      '}',
      'export const Hero = () => <div className="bg-gradient-to-r from-purple-500 to-pink-500" />;',
    ].join('\n'),
  };

  const report = evaluateFiles([tsxFile], '/repo');
  const rules = new Set(report.issues.map((i) => i.ruleId));
  assert.equal(rules.has('SLOP004'), true);
  assert.equal(rules.has('SLOP005'), true);
  assert.equal(rules.has('SLOP007'), true);
  assert.equal(rules.has('SLOP008'), true);
  assert.equal(rules.has('SLOP010'), true);
});

test('respects changedLines filter in git diff mode and exports valid SARIF', () => {
  const file: SourceFileInput = {
    filePath: '/repo/src/service.ts',
    relativePath: 'src/service.ts',
    content: [
      'export function legacy(x: any) { return x; }',
      'export function clean(x: number): number { return x * 2; }',
    ].join('\n'),
    changedLines: new Set([2]),
  };

  const report = evaluateFiles([file], '/repo');
  assert.equal(report.issues.length, 0);
  assert.equal(report.hygieneScore, 100);
  assert.equal(report.grade, 'A+');

  const sarif = JSON.parse(formatSarifSlopReport(report)) as { version: string };
  assert.equal(sarif.version, '2.1.0');
});
