import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

export type SupportedCodingLanguage = 'python' | 'c' | 'cpp' | 'javascript';

export interface CodingTestCase {
  stdin: string;
  expectedOutput: string;
  isHidden?: boolean;
}

export interface TestCaseExecutionOutcome {
  caseIndex: number;
  isHidden: boolean;
  passed: boolean;
  statusId: number;
  statusLabel: string;
  stdin?: string;
  expectedOutput?: string;
  actualOutput?: string;
  stderr?: string;
  compileOutput?: string;
  runtimeMs: number | null;
  memoryKb: number | null;
}

export interface CodingExecutionSummary {
  executionMode: 'judge0_isolated' | 'demo_mode';
  language: SupportedCodingLanguage;
  passedCount: number;
  totalCount: number;
  scorePercentage: number;
  verdict: 'Accepted' | 'Wrong Answer' | 'Compilation Error' | 'Runtime Error' | 'Time Limit Exceeded' | 'Demo Verified' | 'Demo Incomplete';
  maxRuntimeMs: number | null;
  maxMemoryKb: number | null;
  cases: TestCaseExecutionOutcome[];
  demoNotice?: string;
}

const JUDGE0_LANGUAGE_IDS: Record<SupportedCodingLanguage, number> = {
  c: 50,
  cpp: 54,
  javascript: 63,
  python: 71,
};

const MAX_SOURCE_BYTES = 50_000;

function toBase64(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64');
}

function fromBase64(b64?: string | null): string {
  if (!b64) return '';
  try {
    return Buffer.from(b64, 'base64').toString('utf8');
  } catch {
    return '';
  }
}

export function validateCodingSubmissionInput(language: SupportedCodingLanguage, sourceCode: string): void {
  if (!JUDGE0_LANGUAGE_IDS[language]) {
    throw AppError.badRequest(`Unsupported coding language: ${language}`, undefined, 'UNSUPPORTED_LANGUAGE');
  }
  const trimmed = sourceCode.trim();
  if (!trimmed) {
    throw AppError.badRequest('Source code cannot be empty.', undefined, 'EMPTY_SOURCE_CODE');
  }
  if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_BYTES) {
    throw AppError.badRequest('Source code exceeds maximum 50 KB limit.', undefined, 'SOURCE_TOO_LARGE');
  }
}

function hasBalancedDelimiters(code: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    if (inSingle || inDouble) continue;

    if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
    else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0 && !inSingle && !inDouble;
}

/**
 * Safe deterministic Demo Mode evaluator used strictly when JUDGE0_API_URL is
 * unavailable/unconfigured. NEVER executes untrusted user code on the server.
 */
function runDemoModeStaticEvaluation(
  language: SupportedCodingLanguage,
  sourceCode: string,
  testCases: CodingTestCase[]
): CodingExecutionSummary {
  const trimmed = sourceCode.trim();
  const hasPlaceholder = /TODO|Write your solution here|pass\s*$|throw new Error\(['"]Not implemented/im.test(trimmed);
  const balanced = hasBalancedDelimiters(trimmed);
  const hasSubstantiveCode = trimmed.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//') && !l.trim().startsWith('#')).length >= 3;

  const isSyntaxClean = balanced;
  const demoPassed = isSyntaxClean && !hasPlaceholder && hasSubstantiveCode;

  const cases: TestCaseExecutionOutcome[] = testCases.map((tc, idx) => {
    const hidden = Boolean(tc.isHidden);
    const statusLabel = !isSyntaxClean
      ? 'Syntax Check Failed (Unbalanced delimiters in Demo Mode)'
      : !demoPassed
      ? 'Demo Verification Failed (Replace starter placeholder with solution logic)'
      : 'Demo Check Passed (Static syntax & structure verified)';

    const base: TestCaseExecutionOutcome = {
      caseIndex: idx + 1,
      isHidden: hidden,
      passed: demoPassed,
      statusId: demoPassed ? 3 : 6,
      statusLabel,
      runtimeMs: null,
      memoryKb: null,
    };

    if (!hidden) {
      base.stdin = tc.stdin;
      base.expectedOutput = tc.expectedOutput;
      base.actualOutput = demoPassed ? '[Demo Mode: Live execution requires Judge0 provider]' : '';
      if (!isSyntaxClean) {
        base.compileOutput = 'Unbalanced parentheses, brackets, braces, or quotes detected during static demo check.';
      }
    }
    return base;
  });

  const passedCount = cases.filter((c) => c.passed).length;
  const totalCount = cases.length;

  return {
    executionMode: 'demo_mode',
    language,
    passedCount,
    totalCount,
    scorePercentage: totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0,
    verdict: !isSyntaxClean ? 'Compilation Error' : demoPassed ? 'Demo Verified' : 'Demo Incomplete',
    maxRuntimeMs: null,
    maxMemoryKb: null,
    cases,
    demoNotice:
      'Isolated Judge0 execution provider is not configured (set JUDGE0_API_URL in backend/.env). Running in clearly labelled Demo Mode—no untrusted code was executed on the backend server.',
  };
}

function mapJudge0Verdict(statusId: number): CodingExecutionSummary['verdict'] {
  if (statusId === 3) return 'Accepted';
  if (statusId === 4) return 'Wrong Answer';
  if (statusId === 5) return 'Time Limit Exceeded';
  if (statusId === 6) return 'Compilation Error';
  return 'Runtime Error';
}

export async function executeAgainstIsolatedSandbox(params: {
  language: SupportedCodingLanguage;
  sourceCode: string;
  testCases: CodingTestCase[];
  timeLimitSeconds?: number;
  memoryLimitKb?: number;
}): Promise<CodingExecutionSummary> {
  const { language, sourceCode, testCases } = params;
  validateCodingSubmissionInput(language, sourceCode);

  if (testCases.length === 0) {
    throw AppError.badRequest('No test cases found for this coding question.', undefined, 'NO_TEST_CASES');
  }

  const judgeUrl = env.JUDGE0_API_URL?.trim();
  if (!judgeUrl) {
    return runDemoModeStaticEvaluation(language, sourceCode, testCases);
  }

  const cpuLimit = Math.min(5, Math.max(0.5, params.timeLimitSeconds ?? env.EXECUTION_TIME_LIMIT_SECONDS));
  const memLimit = Math.min(512000, Math.max(16000, params.memoryLimitKb ?? env.EXECUTION_MEMORY_LIMIT_KB));

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
    headers['X-Auth-Token'] = env.JUDGE0_API_KEY;
  }
  if (env.JUDGE0_API_HOST) {
    headers['X-RapidAPI-Host'] = env.JUDGE0_API_HOST;
  }

  const endpoint = `${judgeUrl.replace(/\/+$/, '')}/submissions?base64_encoded=true&wait=true`;
  const cases: TestCaseExecutionOutcome[] = [];

  try {
    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const hidden = Boolean(tc.isHidden);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          language_id: JUDGE0_LANGUAGE_IDS[language],
          source_code: toBase64(sourceCode),
          stdin: toBase64(tc.stdin),
          expected_output: toBase64(tc.expectedOutput),
          cpu_time_limit: cpuLimit,
          wall_time_limit: cpuLimit * 2,
          memory_limit: memLimit,
        }),
      });

      if (!response.ok) {
        throw new Error(`Judge0 provider HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        stdout?: string | null;
        stderr?: string | null;
        compile_output?: string | null;
        time?: string | null;
        memory?: number | null;
        status?: { id: number; description: string };
      };

      const statusId = data.status?.id ?? 13;
      const passed = statusId === 3;
      const runtimeMs = data.time ? Math.round(Number(data.time) * 1000) : null;
      const memoryKb = typeof data.memory === 'number' ? data.memory : null;

      const outcome: TestCaseExecutionOutcome = {
        caseIndex: i + 1,
        isHidden: hidden,
        passed,
        statusId,
        statusLabel: data.status?.description ?? 'Unknown',
        runtimeMs,
        memoryKb,
      };

      if (!hidden) {
        outcome.stdin = tc.stdin;
        outcome.expectedOutput = tc.expectedOutput;
        outcome.actualOutput = fromBase64(data.stdout).trimEnd();
        const errText = fromBase64(data.stderr);
        const compText = fromBase64(data.compile_output);
        if (errText) outcome.stderr = errText;
        if (compText) outcome.compileOutput = compText;
      }

      cases.push(outcome);
    }
  } catch (err) {
    // Graceful transparent fallback to Demo Mode if remote sandbox is unreachable
    const fallback = runDemoModeStaticEvaluation(language, sourceCode, testCases);
    fallback.demoNotice = `Judge0 sandbox was unreachable (${err instanceof Error ? err.message : 'network error'}). Showing Demo Mode static check—no untrusted code ran on the server.`;
    return fallback;
  }

  const passedCount = cases.filter((c) => c.passed).length;
  const totalCount = cases.length;
  const failing = cases.find((c) => !c.passed);
  const verdict = failing ? mapJudge0Verdict(failing.statusId) : 'Accepted';

  const runtimes = cases.map((c) => c.runtimeMs).filter((r): r is number => r !== null);
  const memories = cases.map((c) => c.memoryKb).filter((m): m is number => m !== null);

  return {
    executionMode: 'judge0_isolated',
    language,
    passedCount,
    totalCount,
    scorePercentage: totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0,
    verdict,
    maxRuntimeMs: runtimes.length ? Math.max(...runtimes) : null,
    maxMemoryKb: memories.length ? Math.max(...memories) : null,
    cases,
  };
}
