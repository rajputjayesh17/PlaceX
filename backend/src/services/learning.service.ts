import { getSupabaseUserClient } from '../config/supabase.js';
import { unwrapData } from '../db/supabaseHelpers.js';
import { AppError } from '../errors/AppError.js';
import {
  AdaptiveRoadmapTask,
  askCareerAssistant,
  generateAdaptiveRoadmap,
  rebalanceAdaptiveSchedule,
  recommendCoursesForStudent,
} from '../intelligence/aiCareerEngine.js';
import { getOwnSkillIntelligence } from './skills.service.js';
import { AuthenticatedUser } from '../types/index.js';

export interface ExtensionSyncSessionInput {
  clientSessionId: string;
  sessionDate: string;
  platform: string;
  topic: string;
  category: string;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
}

export async function listActivitySessions(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('activity_sessions')
    .select('*')
    .eq('user_id', auth.id)
    .order('session_date', { ascending: false })
    .order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function createActivitySession(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const source = input.source === 'extension' ? 'extension' : 'manual';
  const res = await sb
    .from('activity_sessions')
    .insert({
      user_id: auth.id,
      session_date: input.sessionDate ?? new Date().toISOString().slice(0, 10),
      topic: input.topic,
      category: input.category,
      duration_minutes: input.durationMinutes,
      duration_seconds: Number(input.durationMinutes) * 60,
      resource_type: input.resourceType,
      notes: input.notes ?? '',
      source,
      platform: (input.platform as string) ?? 'manual',
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function syncExtensionSessions(
  auth: AuthenticatedUser,
  sessions: ExtensionSyncSessionInput[],
  dailyGoalMinutes?: number
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const nowMs = Date.now();
  const maxSkewMs = 5 * 60 * 1000;

  const rows = sessions.map((s) => {
    const startMs = Date.parse(s.startedAt);
    const endMs = Date.parse(s.endedAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
      throw AppError.badRequest(`Invalid session timestamps for ${s.clientSessionId}`, undefined, 'INVALID_TIMESTAMPS');
    }
    if (endMs > nowMs + maxSkewMs) {
      throw AppError.badRequest(
        `Session ${s.clientSessionId} cannot have a future endedAt timestamp`,
        undefined,
        'FUTURE_TIMESTAMP_REJECTED'
      );
    }
    return {
      user_id: auth.id,
      session_date: s.sessionDate,
      topic: s.topic,
      category: s.category,
      duration_minutes: Math.max(1, Math.round(s.durationSeconds / 60)),
      duration_seconds: s.durationSeconds,
      resource_type: 'Active Learning (Extension)',
      notes: `Tracked on ${s.platform} (tab active & window focused)`,
      source: 'extension',
      platform: s.platform.toLowerCase(),
      client_session_id: s.clientSessionId,
      started_at: s.startedAt,
      ended_at: s.endedAt,
    };
  });

  const res = await sb
    .from('activity_sessions')
    .upsert(rows, { onConflict: 'user_id,client_session_id' })
    .select('*');
  const synced = unwrapData(res) as unknown[];

  if (typeof dailyGoalMinutes === 'number') {
    await sb
      .from('profiles')
      .update({ daily_learning_goal_minutes: dailyGoalMinutes })
      .eq('id', auth.id);
  }

  return {
    syncedCount: synced.length,
    sessions: synced,
    disclaimer:
      'Active browsing time indicates tab focus on an approved platform and is not proof of attention or learning.',
  };
}

export async function deleteActivitySession(auth: AuthenticatedUser, id: string) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('activity_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.id)
    .select('id')
    .single();
  return unwrapData(res, 'Study session not found');
}

export async function clearActivitySessions(auth: AuthenticatedUser, source?: 'manual' | 'extension') {
  const sb = getSupabaseUserClient(auth.accessToken);
  let query = sb.from('activity_sessions').delete().eq('user_id', auth.id);
  if (source) query = query.eq('source', source);
  const res = await query.select('id');
  const deleted = unwrapData(res) as { id: string }[];
  return { deletedCount: deleted.length, source: source ?? 'all' };
}

export async function getLearningAnalytics(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [sessionsRes, profileRes] = await Promise.all([
    sb
      .from('activity_sessions')
      .select('session_date, category, duration_minutes, duration_seconds, source, platform')
      .eq('user_id', auth.id)
      .order('session_date', { ascending: false }),
    sb.from('profiles').select('daily_learning_goal_minutes').eq('id', auth.id).maybeSingle(),
  ]);

  const rows = (unwrapData(sessionsRes) ?? []) as {
    session_date: string;
    category: string;
    duration_minutes: number;
    duration_seconds: number | null;
    source: string | null;
    platform: string | null;
  }[];

  const dailyGoalMinutes =
    (profileRes.data?.daily_learning_goal_minutes as number | undefined) ?? 90;

  const todayStr = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);

  let dailyMinutes = 0;
  let weeklyMinutes = 0;
  let monthlyMinutes = 0;
  let totalMinutes = 0;
  let extensionMinutes = 0;
  let manualMinutes = 0;

  const byPlatformMap = new Map<string, number>();
  const byCategoryMap = new Map<string, number>();
  const byDayMap = new Map<string, { extensionMinutes: number; manualMinutes: number }>();

  for (const r of rows) {
    const mins = r.duration_seconds ? Math.max(1, Math.round(r.duration_seconds / 60)) : r.duration_minutes;
    totalMinutes += mins;
    if (r.session_date === todayStr) dailyMinutes += mins;
    if (r.session_date >= sevenDaysAgo) weeklyMinutes += mins;
    if (r.session_date >= thirtyDaysAgo) monthlyMinutes += mins;

    const src = r.source === 'extension' ? 'extension' : 'manual';
    if (src === 'extension') extensionMinutes += mins;
    else manualMinutes += mins;

    const plat = r.platform || (src === 'manual' ? 'manual' : 'unknown');
    byPlatformMap.set(plat, (byPlatformMap.get(plat) ?? 0) + mins);
    byCategoryMap.set(r.category, (byCategoryMap.get(r.category) ?? 0) + mins);

    const prevDay = byDayMap.get(r.session_date) ?? { extensionMinutes: 0, manualMinutes: 0 };
    if (src === 'extension') prevDay.extensionMinutes += mins;
    else prevDay.manualMinutes += mins;
    byDayMap.set(r.session_date, prevDay);
  }

  // Consecutive streak ending today or yesterday
  let streakDays = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    const entry = byDayMap.get(key);
    const dayMins = entry ? entry.extensionMinutes + entry.manualMinutes : 0;
    if (dayMins > 0) {
      streakDays += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return {
    dailyMinutes,
    weeklyMinutes,
    monthlyMinutes,
    totalMinutes,
    extensionMinutes,
    manualMinutes,
    dailyGoalMinutes,
    dailyGoalProgressPct: Math.min(100, Math.round((dailyMinutes / Math.max(1, dailyGoalMinutes)) * 100)),
    streakDays,
    byPlatform: Array.from(byPlatformMap.entries()).map(([platform, minutes]) => ({ platform, minutes })),
    byCategory: Array.from(byCategoryMap.entries()).map(([category, minutes]) => ({ category, minutes })),
    dailySeries: Array.from(byDayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, v]) => ({ date, ...v, totalMinutes: v.extensionMinutes + v.manualMinutes })),
    disclaimer:
      'Active browsing time indicates tab focus on an approved platform and is not proof of attention or learning.',
  };
}

export async function listLearningResources(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb.from('learning_resources').select('*').order('category').order('title');
  return unwrapData(res);
}

export async function createLearningResource(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('learning_resources')
    .insert({
      title: input.title,
      category: input.category,
      resource_type: input.resourceType,
      url: input.url,
      difficulty: input.difficulty ?? 'Intermediate',
      estimated_hours: input.estimatedHours ?? 2,
      created_by: auth.id,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function listLearningPlans(auth: AuthenticatedUser) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('learning_plans')
    .select('*, learning_tasks(*)')
    .eq('user_id', auth.id)
    .order('created_at', { ascending: false });
  return unwrapData(res);
}

export async function createLearningPlan(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('learning_plans')
    .insert({
      user_id: auth.id,
      title: input.title,
      target_role: input.targetRole,
      target_weeks: input.targetWeeks ?? 12,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function createLearningTask(auth: AuthenticatedUser, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const res = await sb
    .from('learning_tasks')
    .insert({
      plan_id: input.planId,
      user_id: auth.id,
      resource_id: input.resourceId ?? null,
      phase_number: input.phaseNumber ?? 1,
      title: input.title,
      estimated_hours: input.estimatedHours ?? 2,
      due_date: input.dueDate ?? null,
    })
    .select('*')
    .single();
  return unwrapData(res);
}

export async function updateLearningTask(auth: AuthenticatedUser, taskId: string, input: Record<string, unknown>) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.dueDate !== undefined) patch.due_date = input.dueDate;
  if (input.completed !== undefined) {
    patch.completed = input.completed;
    patch.completed_at = input.completed ? new Date().toISOString() : null;
  }
  const res = await sb
    .from('learning_tasks')
    .update(patch)
    .eq('id', taskId)
    .eq('user_id', auth.id)
    .select('*')
    .single();
  return unwrapData(res, 'Learning task not found');
}

export async function getPersonalizedCourseRecommendations(
  auth: AuthenticatedUser,
  targetCompany?: string
) {
  const skillReport = await getOwnSkillIntelligence(auth);
  return recommendCoursesForStudent({
    skillReport,
    targetCompany,
    limit: 10,
  });
}

export async function createOrGenerateAdaptivePlan(
  auth: AuthenticatedUser,
  input: {
    targetCompany?: string;
    targetRole?: string;
    weakTopics?: string[];
    weeklyHoursAvailable: number;
    placementDeadline: string;
    referenceDate?: string;
    persist?: boolean;
  }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [skillReport, profileRes] = await Promise.all([
    getOwnSkillIntelligence(auth, { role: input.targetRole }),
    sb.from('profiles').select('target_role, target_companies').eq('id', auth.id).maybeSingle(),
  ]);
  if (profileRes.error) throw profileRes.error;
  const profileRow = profileRes.data as { target_role?: string; target_companies?: string[] } | null;

  const targetRole = input.targetRole || profileRow?.target_role || skillReport.targetRole;
  const targetCompany = input.targetCompany || profileRow?.target_companies?.[0] || 'Razorpay';

  const report = generateAdaptiveRoadmap({
    skillReport,
    targetCompany,
    targetRole,
    weakTopics: input.weakTopics,
    weeklyHoursAvailable: input.weeklyHoursAvailable,
    placementDeadline: input.placementDeadline,
    referenceDate: input.referenceDate,
  });

  if (input.persist) {
    const planInsert = await sb
      .from('learning_plans')
      .insert({
        user_id: auth.id,
        title: `${targetCompany} — ${targetRole} Adaptive Plan`,
        target_role: targetRole,
        target_company: targetCompany,
        weekly_hours_available: input.weeklyHoursAvailable,
        placement_deadline: input.placementDeadline,
        target_weeks: report.weeksRemaining,
      })
      .select('id')
      .single();

    if (!planInsert.error && planInsert.data) {
      const planId = (planInsert.data as { id: string }).id;
      const flatTasks = report.weeklyRoadmap.flatMap((w) => w.tasks).slice(0, 30);
      if (flatTasks.length > 0) {
        await sb.from('learning_tasks').insert(
          flatTasks.map((t) => ({
            plan_id: planId,
            user_id: auth.id,
            phase_number: t.weekNumber,
            title: t.title,
            task_type: t.taskType,
            week_number: t.weekNumber,
            scheduled_date: t.scheduledDate,
            estimated_hours: t.estimatedHours,
            due_date: t.scheduledDate,
            priority: t.priority,
            resource_url: t.resourceUrl ?? null,
          }))
        );
      }
    }
  }

  return report;
}

export async function rebalanceStudentSchedule(
  auth: AuthenticatedUser,
  input: {
    targetCompany: string;
    targetRole: string;
    weeklyHoursAvailable: number;
    placementDeadline: string;
    referenceDate?: string;
    existingTasks: AdaptiveRoadmapTask[];
  }
) {
  const skillReport = await getOwnSkillIntelligence(auth, { role: input.targetRole });
  return rebalanceAdaptiveSchedule({
    existingTasks: input.existingTasks,
    skillReport,
    targetCompany: input.targetCompany,
    targetRole: input.targetRole,
    weeklyHoursAvailable: input.weeklyHoursAvailable,
    placementDeadline: input.placementDeadline,
    referenceDate: input.referenceDate,
  });
}

export async function queryAiCareerAssistant(
  auth: AuthenticatedUser,
  input: { question: string; targetCompany?: string; targetRole?: string; untrustedContextText?: string }
) {
  const sb = getSupabaseUserClient(auth.accessToken);
  const [skillReport, profileRes, projectsRes, internRes, certRes] = await Promise.all([
    getOwnSkillIntelligence(auth, { role: input.targetRole }),
    sb.from('profiles').select('target_role, target_companies').eq('id', auth.id).maybeSingle(),
    sb.from('projects').select('id, title, summary, tech_stack, repo_url').eq('user_id', auth.id),
    sb.from('internships').select('id, company_name, role_title, highlights, start_date, end_date, verified_by_officer').eq('user_id', auth.id),
    sb.from('certificates').select('id').eq('user_id', auth.id),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (projectsRes.error) throw projectsRes.error;
  if (internRes.error) throw internRes.error;
  if (certRes.error) throw certRes.error;

  const profileRow = profileRes.data as { target_role?: string; target_companies?: string[] } | null;
  const projects = ((projectsRes.data ?? []) as Array<Record<string, unknown>>).map((p) => ({
    id: String(p.id),
    title: String(p.title),
    summary: p.summary ? String(p.summary) : undefined,
    techStack: Array.isArray(p.tech_stack) ? (p.tech_stack as string[]) : [],
    repoUrl: p.repo_url ? String(p.repo_url) : undefined,
  }));
  const internships = ((internRes.data ?? []) as Array<Record<string, unknown>>).map((i) => ({
    id: String(i.id),
    companyName: String(i.company_name),
    roleTitle: String(i.role_title),
    highlights: i.highlights ? String(i.highlights) : undefined,
    startDate: String(i.start_date ?? ''),
    endDate: i.end_date ? String(i.end_date) : null,
    verifiedByOfficer: Boolean(i.verified_by_officer),
  }));

  const reply = await askCareerAssistant({
    question: input.question,
    targetCompany: input.targetCompany,
    targetRole: input.targetRole || profileRow?.target_role || skillReport.targetRole,
    targetCompanies: profileRow?.target_companies ?? [],
    studyHoursTotal: skillReport.consistency.totalStudyHours,
    skillReport,
    projects,
    internships,
    certificatesCount: (certRes.data ?? []).length,
    untrustedResumeOrJdText: input.untrustedContextText,
  });

  // Record anonymized audit interaction log if schema applied (ignore safely if DB mock omits table)
  await sb
    .from('ai_interaction_logs')
    .insert({
      user_id: auth.id,
      interaction_type: 'career_assistant',
      provider_mode: reply.providerMode,
      injection_warnings_detected: reply.securityAudit.promptInjectionWarnings,
    })
    .then(() => null, () => null);

  return reply;
}
