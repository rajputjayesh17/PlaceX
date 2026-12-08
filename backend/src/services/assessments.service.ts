import {
  CodingTestCase,
  executeAgainstIsolatedSandbox,
  SupportedCodingLanguage,
} from '../assessments/judge0Executor.js';
import { ASSESSMENT_CATEGORIES, ORIGINAL_ASSESSMENT_BANK } from '../assessments/questionBank.js';
import { getSupabaseAdminClient, getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import { AppError } from '../errors/AppError.js';
import { AuthenticatedUser } from '../types/index.js';

export function listOriginalAssessmentTemplates() {
  // Returns safe blueprints omitting hidden test cases and answer keys
  return ORIGINAL_ASSESSMENT_BANK.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    topic: a.topic,
    difficulty: a.difficulty,
    durationMinutes: a.durationMinutes,
    assessmentType: a.assessmentType,
    isPracticeSimulation: a.isPracticeSimulation,
    simulationLabel: a.simulationLabel,
    questions: a.questions.map((q) => ({
      id: q.id,
      questionType: q.questionType,
      topic: q.topic,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options,
      inputFormat: q.inputFormat,
      outputFormat: q.outputFormat,
      constraintsText: q.constraintsText,
      examples: q.examples,
      starterCode: q.starterCode,
      sampleTestCases: q.sampleTestCases,
      timeLimitSeconds: q.timeLimitSeconds,
      memoryLimitKb: q.memoryLimitKb,
      points: q.points,
    })),
  }));
}

export async function listAssessments(
  auth: AuthenticatedUser,
  filters?: { category?: string; difficulty?: string }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('assessments').select('*').order('created_at', { ascending: false });
  if (filters?.category) query = query.eq('category', filters.category);
  if (filters?.difficulty) query = query.eq('difficulty', filters.difficulty);
  const res = await query;
  return unwrapData(res);
}

export async function getAssessmentWithQuestions(auth: AuthenticatedUser, assessmentId: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const assessmentRes = await sb.from('assessments').select('*').eq('id', assessmentId).single();
  const assessment = unwrapData(assessmentRes, 'Assessment not found');

  // Query public view so students never receive `correct_option_index` or `hidden_test_cases_json` before submission
  const questionsRes = await sb
    .from('questions_public')
    .select('*')
    .eq('assessment_id', assessmentId)
    .order('order_index');
  const questions = unwrapData(questionsRes);

  return { assessment, questions };
}

export async function createAssessment(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('assessments')
    .insert({
      title: input.title,
      category: input.category,
      topic: input.topic,
      difficulty: input.difficulty,
      duration_minutes: input.durationMinutes,
      max_score: input.maxScore ?? 100,
      assessment_type: input.assessmentType ?? 'mixed',
      is_practice_simulation: Boolean(input.isPracticeSimulation),
      simulation_label: input.simulationLabel ?? null,
      is_published: input.isPublished ?? true,
      created_by: auth.id,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function addQuestionToAssessment(
  auth: AuthenticatedUser,
  assessmentId: string,
  input: {
    questionType: 'mcq' | 'coding' | 'debugging';
    topic: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    prompt: string;
    options?: string[];
    correctOptionIndex?: number;
    explanation: string;
    inputFormat: string;
    outputFormat: string;
    constraintsText: string;
    examples: unknown[];
    starterCode: Record<string, string>;
    sampleTestCases: CodingTestCase[];
    hiddenTestCases: CodingTestCase[];
    timeLimitSeconds: number;
    memoryLimitKb: number;
    points: number;
    orderIndex: number;
  }
) {
  if (input.questionType === 'mcq') {
    if (!input.options || input.options.length < 2 || input.correctOptionIndex === undefined) {
      throw AppError.badRequest('MCQ questions require options and correctOptionIndex.');
    }
    if (input.correctOptionIndex >= input.options.length) {
      throw AppError.badRequest('correctOptionIndex must be within the options array bounds.');
    }
  }

  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('questions')
    .insert({
      assessment_id: assessmentId,
      question_type: input.questionType,
      topic: input.topic,
      difficulty: input.difficulty,
      prompt: input.prompt,
      options: input.options ?? null,
      correct_option_index: input.correctOptionIndex ?? null,
      explanation: input.explanation,
      input_format: input.inputFormat,
      output_format: input.outputFormat,
      constraints_text: input.constraintsText,
      examples_json: input.examples,
      starter_code_json: input.starterCode,
      sample_test_cases_json: input.sampleTestCases,
      hidden_test_cases_json: input.hiddenTestCases,
      time_limit_seconds: input.timeLimitSeconds,
      memory_limit_kb: input.memoryLimitKb,
      points: input.points,
      order_index: input.orderIndex,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function runSampleCodingQuestion(
  auth: AuthenticatedUser,
  assessmentId: string,
  questionId: string,
  input: { language: SupportedCodingLanguage; sourceCode: string }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const qRes = await sb
    .from('questions_public')
    .select('id, assessment_id, question_type, sample_test_cases_json, time_limit_seconds, memory_limit_kb')
    .eq('id', questionId)
    .eq('assessment_id', assessmentId)
    .single();
  const question = unwrapData(qRes, 'Coding question not found') as {
    question_type: string;
    sample_test_cases_json: CodingTestCase[];
    time_limit_seconds: number;
    memory_limit_kb: number;
  };

  if (question.question_type === 'mcq') {
    throw AppError.badRequest('Code execution applies only to coding or debugging questions.');
  }

  const sampleCases = (question.sample_test_cases_json ?? []).map((tc) => ({
    stdin: tc.stdin,
    expectedOutput: tc.expectedOutput,
    isHidden: false,
  }));

  return executeAgainstIsolatedSandbox({
    language: input.language,
    sourceCode: input.sourceCode,
    testCases: sampleCases,
    timeLimitSeconds: Number(question.time_limit_seconds) || 2,
    memoryLimitKb: question.memory_limit_kb || 128000,
  });
}

export async function submitAndGradeCodingQuestion(
  auth: AuthenticatedUser,
  assessmentId: string,
  questionId: string,
  input: { language: SupportedCodingLanguage; sourceCode: string }
) {
  const userClient = getSupabaseUserClient(auth.accessToken);
  const admin = getSupabaseAdminClient();

  const assessmentRes = await userClient.from('assessments').select('id, max_score').eq('id', assessmentId).single();
  const assessment = unwrapData(assessmentRes, 'Assessment not found') as { id: string; max_score: number };

  // Fetch sample + hidden test cases strictly on server using admin client
  const { data: qData, error: qErr } = await admin
    .from('questions')
    .select('id, question_type, sample_test_cases_json, hidden_test_cases_json, time_limit_seconds, memory_limit_kb, points')
    .eq('id', questionId)
    .eq('assessment_id', assessmentId)
    .single();

  if (qErr || !qData) {
    throw AppError.notFound('Coding question not found');
  }

  const sampleCases = ((qData.sample_test_cases_json as CodingTestCase[] | null) ?? []).map((tc) => ({
    stdin: tc.stdin,
    expectedOutput: tc.expectedOutput,
    isHidden: false,
  }));
  const hiddenCases = ((qData.hidden_test_cases_json as CodingTestCase[] | null) ?? []).map((tc) => ({
    stdin: tc.stdin,
    expectedOutput: tc.expectedOutput,
    isHidden: true,
  }));

  const execution = await executeAgainstIsolatedSandbox({
    language: input.language,
    sourceCode: input.sourceCode,
    testCases: [...sampleCases, ...hiddenCases],
    timeLimitSeconds: Number(qData.time_limit_seconds) || 2,
    memoryLimitKb: Number(qData.memory_limit_kb) || 128000,
  });

  const subRes = await userClient
    .from('submissions')
    .insert({
      assessment_id: assessmentId,
      user_id: auth.id,
      answers_json: { questionId },
      language: execution.language,
      source_code: input.sourceCode,
      execution_mode: execution.executionMode,
      execution_results_json: execution.cases,
      runtime_ms: execution.maxRuntimeMs,
      memory_kb: execution.maxMemoryKb,
      passed_cases: execution.passedCount,
      total_cases: execution.totalCount,
      status: 'graded',
    })
    .select('*')
    .single();
  const submission = unwrapData(subRes) as { id: string };

  const normalizedScore = Math.round((execution.scorePercentage / 100) * assessment.max_score);
  const resultRes = await admin
    .from('assessment_results')
    .insert({
      submission_id: submission.id,
      assessment_id: assessmentId,
      user_id: auth.id,
      score: normalizedScore,
      max_score: assessment.max_score,
      percentage: execution.scorePercentage,
      correct_count: execution.passedCount,
      total_questions: execution.totalCount,
      feedback_json: execution.cases,
    })
    .select('*')
    .single();

  return {
    execution,
    submission,
    result: unwrapData(resultRes),
  };
}

export async function submitAndGradeAssessment(
  auth: AuthenticatedUser,
  assessmentId: string,
  answers: Record<string, number>
) {
  const userClient = getSupabaseUserClient(auth.accessToken);
  const admin = getSupabaseAdminClient();

  const assessmentRes = await userClient.from('assessments').select('*').eq('id', assessmentId).single();
  const assessment = unwrapData(assessmentRes, 'Assessment not found') as {
    id: string;
    max_score: number;
  };

  // Load answer keys strictly on server using admin client
  const { data: questions, error: qErr } = await admin
    .from('questions')
    .select('id, prompt, question_type, correct_option_index, explanation, points')
    .eq('assessment_id', assessmentId);

  if (qErr) throw qErr;
  if (!questions || questions.length === 0) {
    throw AppError.badRequest('This assessment has no questions available to grade.');
  }

  const mcqQuestions = questions.filter((q) => (q.question_type ?? 'mcq') === 'mcq' && q.correct_option_index !== null);
  if (mcqQuestions.length === 0) {
    throw AppError.badRequest('No MCQ questions found; use the coding submission endpoint for code challenges.');
  }

  const submissionRes = await userClient
    .from('submissions')
    .insert({
      assessment_id: assessmentId,
      user_id: auth.id,
      answers_json: answers,
      execution_mode: 'mcq',
      status: 'graded',
    })
    .select('*')
    .single();
  const submission = unwrapData(submissionRes) as { id: string };

  let earnedPoints = 0;
  let totalPoints = 0;
  let correctCount = 0;

  const feedback = mcqQuestions.map((q) => {
    const selected = answers[q.id];
    const isCorrect = selected === q.correct_option_index;
    totalPoints += q.points;
    if (isCorrect) {
      earnedPoints += q.points;
      correctCount += 1;
    }
    return {
      questionId: q.id,
      selectedOptionIndex: selected ?? null,
      correctOptionIndex: q.correct_option_index,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const normalizedScore = Math.round((percentage / 100) * assessment.max_score);

  const resultRes = await admin
    .from('assessment_results')
    .insert({
      submission_id: submission.id,
      assessment_id: assessmentId,
      user_id: auth.id,
      score: normalizedScore,
      max_score: assessment.max_score,
      percentage,
      correct_count: correctCount,
      total_questions: mcqQuestions.length,
      feedback_json: feedback,
    })
    .select('*')
    .single();

  return unwrapData(resultRes);
}

export async function listOwnAssessmentResults(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('assessment_results')
    .select('*, assessments(id, title, category, topic, difficulty)')
    .eq('user_id', auth.id)
    .order('graded_at', { ascending: false });
  return unwrapData(res);
}

export async function listOwnSubmissions(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('submissions')
    .select('id, assessment_id, language, execution_mode, runtime_ms, memory_kb, passed_cases, total_cases, status, submitted_at, assessments(id, title, category, difficulty)')
    .eq('user_id', auth.id)
    .order('submitted_at', { ascending: false });
  return unwrapData(res);
}

export async function getOwnAssessmentAnalytics(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [resultsRes, assessmentsRes] = await Promise.all([
    sb
      .from('assessment_results')
      .select('percentage, correct_count, total_questions, graded_at, assessments(id, title, category, topic, difficulty)')
      .eq('user_id', auth.id)
      .order('graded_at', { ascending: true }),
    sb.from('assessments').select('id, title, category, topic, difficulty').eq('is_published', true),
  ]);

  type RelMeta = { id: string; title: string; category: string; topic: string; difficulty: string };
  const results = (unwrapData(resultsRes) ?? []) as unknown as {
    percentage: number;
    correct_count: number;
    total_questions: number;
    graded_at: string;
    assessments: RelMeta | RelMeta[] | null;
  }[];

  const resolveMeta = (rel: RelMeta | RelMeta[] | null): RelMeta | null =>
    Array.isArray(rel) ? (rel[0] ?? null) : rel;

  const allAssessments = (unwrapData(assessmentsRes) ?? []) as RelMeta[];

  const byTopicMap = new Map<string, { sum: number; count: number }>();
  const byDifficultyMap = new Map<string, { sum: number; count: number }>();

  let totalPct = 0;
  let totalCorrect = 0;
  let totalItems = 0;

  for (const r of results) {
    totalPct += r.percentage;
    totalCorrect += r.correct_count;
    totalItems += r.total_questions;
    const meta = resolveMeta(r.assessments);
    const cat = meta?.category ?? 'General';
    const diff = meta?.difficulty ?? 'Intermediate';

    const tPrev = byTopicMap.get(cat) ?? { sum: 0, count: 0 };
    tPrev.sum += r.percentage;
    tPrev.count += 1;
    byTopicMap.set(cat, tPrev);

    const dPrev = byDifficultyMap.get(diff) ?? { sum: 0, count: 0 };
    dPrev.sum += r.percentage;
    dPrev.count += 1;
    byDifficultyMap.set(diff, dPrev);
  }

  const topicPerformance = Array.from(byTopicMap.entries()).map(([category, v]) => ({
    category,
    averageScore: Math.round(v.sum / v.count),
    attempts: v.count,
  }));

  const difficultyPerformance = ['Beginner', 'Intermediate', 'Advanced'].map((diff) => {
    const v = byDifficultyMap.get(diff);
    return {
      difficulty: diff,
      averageScore: v ? Math.round(v.sum / v.count) : 0,
      attempts: v?.count ?? 0,
    };
  });

  const attemptedIds = new Set(results.map((r) => resolveMeta(r.assessments)?.id).filter(Boolean));
  const weakCategories = new Set(
    topicPerformance.filter((t) => t.averageScore < 75).map((t) => t.category)
  );

  const recommendations = allAssessments
    .map((a) => {
      const isWeak = weakCategories.has(a.category);
      const unattempted = !attemptedIds.has(a.id);
      const priority = isWeak ? 3 : unattempted ? 2 : 1;
      const reason = isWeak
        ? `Strengthen weak category (${a.category})`
        : unattempted
        ? `Unattempted ${a.difficulty} benchmark`
        : 'Retake to improve mastery score';
      return { ...a, priority, reason };
    })
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 5);

  return {
    attemptsCount: results.length,
    averageScore: results.length ? Math.round(totalPct / results.length) : 0,
    accuracyPct: totalItems > 0 ? Math.round((totalCorrect / totalItems) * 100) : 0,
    categoriesSupported: ASSESSMENT_CATEGORIES,
    topicPerformance,
    difficultyPerformance,
    improvementSeries: results.map((r, idx) => ({
      attempt: `#${idx + 1}`,
      date: r.graded_at.slice(0, 10),
      title: resolveMeta(r.assessments)?.title ?? 'Assessment',
      score: r.percentage,
    })),
    recommendations,
  };
}
