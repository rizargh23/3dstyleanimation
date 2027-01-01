/**
 * Engine3D V6 — Static & Runtime Determinism Audit Helpers.
 * Guarantees Remotion parallel headless Chromium frame independence:
 * zero `useFrame(`, zero `Math.random(`, zero `Date.now(`, zero `performance.now(`.
 */

export interface DeterminismViolation {
  file: string;
  line: number;
  token: string;
  snippet: string;
}

const FORBIDDEN_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'use' + 'Frame(', regex: new RegExp(`\\buse${'Frame'}\\s*\\(`) },
  { label: 'Math.' + 'random(', regex: new RegExp(`\\bMath\\.${'random'}\\s*\\(`) },
  { label: 'Date.' + 'now(', regex: new RegExp(`\\bDate\\.${'now'}\\s*\\(`) },
  { label: 'performance.' + 'now(', regex: new RegExp(`\\bperformance\\.${'now'}\\s*\\(`) },
];

/**
 * Strips block comments, line comments, and quoted string literals while preserving line numbers.
 */
function stripCommentsAndStrings(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (match) => ' '.repeat(match.length))
    .replace(/`(?:\\[\s\S]|[^`\\])*`/g, (match) => match.replace(/[^\n]/g, ' '))
    .replace(/"(?:\\.|[^"\\\n])*"/g, (match) => ' '.repeat(match.length))
    .replace(/'(?:\\.|[^'\\\n])*'/g, (match) => ' '.repeat(match.length));
}

export function auditSourceDeterminism(sourceText: string, filePath: string): DeterminismViolation[] {
  const sanitized = stripCommentsAndStrings(sourceText);
  const rawLines = sourceText.split(/\r?\n/);
  const cleanLines = sanitized.split(/\r?\n/);
  const violations: DeterminismViolation[] = [];

  for (let i = 0; i < cleanLines.length; i++) {
    const line = cleanLines[i];
    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.regex.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          token: pat.label,
          snippet: (rawLines[i] ?? '').trim().slice(0, 120),
        });
      }
    }
  }
  return violations;
}

/**
 * Evaluates a frame-pure function twice (forward and reversed order) and asserts exact match.
 */
export function assertFrameDeterminism<T>(
  evalFrame: (frame: number) => T,
  frames: readonly number[],
  equals: (a: T, b: T) => boolean = (a, b) => JSON.stringify(a) === JSON.stringify(b)
): { deterministic: boolean; failedFrames: number[] } {
  const forward = frames.map((f) => evalFrame(f));
  const failedFrames: number[] = [];
  for (let i = frames.length - 1; i >= 0; i--) {
    const reversedVal = evalFrame(frames[i]);
    if (!equals(forward[i], reversedVal)) {
      failedFrames.push(frames[i]);
    }
  }
  return { deterministic: failedFrames.length === 0, failedFrames };
}
