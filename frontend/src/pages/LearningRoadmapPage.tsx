import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdaptiveRoadmapTask } from '../intelligence/aiCareerEngine';
import { TargetRole } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
} from '../components/ui';

type ViewTab = 'daily' | 'weekly' | 'revision' | 'courses';
type TaskStatusFilter = 'all' | 'pending' | 'completed';

const TASK_TYPE_TONE: Record<AdaptiveRoadmapTask['taskType'], 'blue' | 'emerald' | 'amber' | 'rose' | 'neutral'> = {
  dsa: 'blue',
  development: 'emerald',
  course: 'neutral',
  revision: 'amber',
  assessment: 'rose',
  mock_interview: 'emerald',
  project: 'blue',
};

export const LearningRoadmapPage: React.FC = () => {
  const {
    companies,
    adaptivePlanConfig,
    adaptiveRoadmap,
    regenerateAdaptivePlan,
    toggleAdaptiveTask,
    rebalanceAdaptivePlan,
    addStudySession,
    skillIntelligence,
  } = useApp();

  const navigate = useNavigate();

  const [viewTab, setViewTab] = useState<ViewTab>('daily');
  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');

  const [planCompany, setPlanCompany] = useState<string>(adaptivePlanConfig.targetCompany);
  const [planRole, setPlanRole] = useState<TargetRole>(adaptivePlanConfig.targetRole as TargetRole);
  const [weeklyHours, setWeeklyHours] = useState<number>(adaptivePlanConfig.weeklyHoursAvailable);
  const [deadline, setDeadline] = useState<string>(adaptivePlanConfig.placementDeadline);

  const completionPct = useMemo(() => {
    if (adaptiveRoadmap.totalTasksCount === 0) return 0;
    return Math.round((adaptiveRoadmap.completedTasksCount / adaptiveRoadmap.totalTasksCount) * 100);
  }, [adaptiveRoadmap]);

  const handleApplyPlanInputs = (e: React.FormEvent) => {
    e.preventDefault();
    regenerateAdaptivePlan({
      targetCompany: planCompany,
      targetRole: planRole,
      weeklyHoursAvailable: weeklyHours,
      placementDeadline: deadline,
      weakTopics: skillIntelligence.weaknesses.map((w) => w.subject),
    });
  };

  const renderTaskRow = (task: AdaptiveRoadmapTask) => (
    <div
      key={task.id}
      className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
        task.missed && !task.completed
          ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900/60 dark:bg-rose-950/20'
          : task.completed
          ? 'border-slate-200/70 bg-slate-50/70 dark:border-slate-800/70 dark:bg-[#0b101b]'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f1623]'
      }`}
    >
      <button
        type="button"
        onClick={() => toggleAdaptiveTask(task.id)}
        className="flex items-start gap-3 text-left cursor-pointer flex-1"
      >
        {task.completed ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        )}
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p
              className={`text-sm font-medium ${
                task.completed ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </p>
            <Badge tone={TASK_TYPE_TONE[task.taskType]}>{task.taskType.replace('_', ' ')}</Badge>
            {task.isRevision && <Badge tone="amber">Spaced Revision</Badge>}
            {task.missed && !task.completed && <Badge tone="rose">Overdue / Missed</Badge>}
            {task.rescheduledCount > 0 && <Badge tone="blue">Rescheduled ×{task.rescheduledCount}</Badge>}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Scheduled: <strong>{task.scheduledDate}</strong> · {task.estimatedHours}h · {task.reason}
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        {task.resourceUrl && (
          <a
            href={task.resourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 inline-flex items-center gap-1"
          >
            Resource <ExternalLink className="h-3 w-3" />
          </a>
        )}
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            addStudySession({
              date: '2026-12-08',
              topic: task.title,
              category: 'DSA & Algorithms',
              minutes: Math.max(30, Math.round(task.estimatedHours * 60)),
              resourceType: 'Problem Solving',
              notes: `Logged from Adaptive Roadmap (${adaptiveRoadmap.targetCompany}).`,
            })
          }
        >
          Log Study
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Adaptive Learning Roadmap"
        description="Dynamic daily and weekly placement roadmap that adapts around your weak topics, missed tasks, study hours & assessment performance."
        badge={<Badge tone="blue">{adaptiveRoadmap.targetCompany} · {completionPct}% Done</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/assistant')}>
              Open AI Career Assistant
            </Button>
            <Button size="sm" onClick={rebalanceAdaptivePlan}>
              <RefreshCw className="h-3.5 w-3.5" /> Rebalance Schedule
            </Button>
          </div>
        }
      />

      {/* Plan Configuration Inputs */}
      <Card>
        <CardHeader
          title="Adaptive Learning Plan Inputs"
          subtitle="Configure target company, role, weekly study availability & deadline to regenerate milestones"
        />
        <form onSubmit={handleApplyPlanInputs} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <Select label="Target Company" value={planCompany} onChange={(e) => setPlanCompany(e.target.value)}>
            {companies.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </Select>

          <Select label="Target Role" value={planRole} onChange={(e) => setPlanRole(e.target.value as TargetRole)}>
            <option value="Full-Stack Engineer">Full-Stack Engineer</option>
            <option value="Backend Engineer">Backend Engineer</option>
            <option value="SDE-1 (Product)">SDE-1 (Product)</option>
            <option value="Data & ML Engineer">Data & ML Engineer</option>
          </Select>

          <Input
            label="Weekly Study Hours"
            type="number"
            min={4}
            max={60}
            value={String(weeklyHours)}
            onChange={(e) => setWeeklyHours(Number(e.target.value) || 14)}
          />

          <Input
            label="Placement Deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            required
          />

          <Button type="submit" className="w-full">
            <RotateCcw className="h-3.5 w-3.5" /> Rebuild Roadmap
          </Button>
        </form>
      </Card>

      {/* Missed Tasks & Adaptive Shift Alert */}
      <Card
        padding="sm"
        className={
          adaptiveRoadmap.missedTasksCount > 0
            ? 'border-rose-300 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20'
            : 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
          <div className="flex items-start gap-2.5">
            {adaptiveRoadmap.missedTasksCount > 0 ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            )}
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">
                {adaptiveRoadmap.missedTasksCount > 0
                  ? `${adaptiveRoadmap.missedTasksCount} Overdue / Missed Task(s) Detected`
                  : 'Schedule Synchronized & On Track'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{adaptiveRoadmap.adjustmentSummary}</p>
            </div>
          </div>
          <Button size="sm" variant={adaptiveRoadmap.missedTasksCount > 0 ? 'primary' : 'outline'} onClick={rebalanceAdaptivePlan}>
            Adjust Schedule Now
          </Button>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Roadmap Progress"
          value={`${adaptiveRoadmap.completedTasksCount} / ${adaptiveRoadmap.totalTasksCount}`}
          delta={`${completionPct}% completed`}
          deltaTone="positive"
          icon={<MapIcon className="h-4 w-4" />}
        />
        <StatCard
          label="Overdue / Missed Tasks"
          value={adaptiveRoadmap.missedTasksCount}
          delta={adaptiveRoadmap.missedTasksCount > 0 ? 'Rebalance recommended' : 'All caught up'}
          deltaTone={adaptiveRoadmap.missedTasksCount > 0 ? 'negative' : 'positive'}
          icon={<AlertTriangle className="h-4 w-4 text-rose-500" />}
        />
        <StatCard
          label="Scheduled Revisions"
          value={adaptiveRoadmap.revisionSchedule.length}
          helper="Spaced repetition blocks active"
          icon={<Calendar className="h-4 w-4 text-amber-500" />}
        />
        <StatCard
          label="Weekly Study Budget"
          value={`${adaptiveRoadmap.weeklyHoursAvailable} hrs/wk`}
          helper={`${adaptiveRoadmap.weeksRemaining} weeks to ${adaptiveRoadmap.placementDeadline}`}
          icon={<Clock className="h-4 w-4 text-blue-500" />}
        />
      </div>

      {/* View Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={viewTab}
          onChange={setViewTab}
          options={[
            { value: 'daily', label: 'Daily Planner (7-Day)' },
            { value: 'weekly', label: 'Weekly Roadmap', count: adaptiveRoadmap.weeklyRoadmap.length },
            { value: 'revision', label: 'Revision & Assessments', count: adaptiveRoadmap.revisionSchedule.length },
            { value: 'courses', label: 'Course Recommendations', count: adaptiveRoadmap.courseRecommendations.length },
          ]}
        />

        {(viewTab === 'daily' || viewTab === 'weekly') && (
          <Tabs
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'pending', label: 'Pending' },
              { value: 'completed', label: 'Done' },
            ]}
          />
        )}
      </div>

      {viewTab === 'daily' && (
        <div className="space-y-4">
          {adaptiveRoadmap.missedTasks.length > 0 && statusFilter !== 'completed' && (
            <Card className="border-rose-200 dark:border-rose-900/50 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                  Missed / Overdue Queue ({adaptiveRoadmap.missedTasks.length})
                </h3>
                <Button size="sm" onClick={rebalanceAdaptivePlan}>Reallocate to Upcoming Days</Button>
              </div>
              {adaptiveRoadmap.missedTasks.map(renderTaskRow)}
            </Card>
          )}

          {adaptiveRoadmap.dailyPlanner.map((day) => {
            const visible = day.tasks.filter((t) =>
              statusFilter === 'all' ? true : statusFilter === 'completed' ? t.completed : !t.completed
            );
            return (
              <Card key={day.date} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge tone={day.date === adaptiveRoadmap.referenceDate ? 'blue' : 'neutral'}>
                      {day.dayLabel}
                    </Badge>
                    <span className="text-xs text-slate-500">{day.date}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {day.totalHours}h planned
                  </span>
                </div>
                {visible.length > 0 ? (
                  <div className="space-y-2">{visible.map(renderTaskRow)}</div>
                ) : (
                  <p className="text-xs text-slate-400 py-1">Rest / Light review buffer day.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {viewTab === 'weekly' && (
        <div className="space-y-4">
          {adaptiveRoadmap.weeklyRoadmap.map((week) => {
            const visible = week.tasks.filter((t) =>
              statusFilter === 'all' ? true : statusFilter === 'completed' ? t.completed : !t.completed
            );
            if (visible.length === 0) return null;
            const doneCount = week.tasks.filter((t) => t.completed).length;
            const pct = Math.round((doneCount / Math.max(1, week.tasks.length)) * 100);
            return (
              <Card key={week.weekNumber} className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{week.weekLabel}</Badge>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{week.focusTheme}</h3>
                      <Badge tone="blue">{week.totalHours} hrs</Badge>
                    </div>
                  </div>
                  <div className="w-full sm:w-44">
                    <ProgressBar label={`${doneCount}/${week.tasks.length}`} value={pct} showValue tone="emerald" size="sm" />
                  </div>
                </div>
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {visible.map(renderTaskRow)}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {viewTab === 'revision' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <CardHeader
              title="Spaced Revision Schedule"
              subtitle="Auto-scheduled review cycles on weak and recently practiced topics"
            />
            {adaptiveRoadmap.revisionSchedule.length > 0 ? (
              <div className="space-y-2">{adaptiveRoadmap.revisionSchedule.map(renderTaskRow)}</div>
            ) : (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title="No revision blocks queued"
                description="Rebuild or rebalance roadmap to schedule spaced repetition."
              />
            )}
          </Card>

          <Card className="space-y-3">
            <CardHeader
              title="Recommended Verification Assessments"
              subtitle="Updated automatically based on Skill Intelligence & recent test scores"
            />
            {adaptiveRoadmap.recommendedAssessments.map((rec) => (
              <div key={rec.category} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-blue-500" />
                    <span className="font-semibold text-slate-900 dark:text-white">{rec.category}</span>
                    <Badge tone={rec.urgency === 'Critical' ? 'rose' : 'amber'}>{rec.urgency}</Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{rec.reason}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => navigate('/assessments')}>
                  Take Test
                </Button>
              </div>
            ))}
          </Card>
        </div>
      )}

      {viewTab === 'courses' && (
        <div className="grid gap-4 md:grid-cols-2">
          {adaptiveRoadmap.courseRecommendations.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{c.resourceName}</h3>
                  </div>
                  <Badge tone={c.pricingStatus === 'Free' ? 'emerald' : 'amber'}>{c.pricingStatus}</Badge>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Skill: {c.skill} · {c.difficulty} · {c.estimatedDuration}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{c.whyRecommended}</p>
              </div>
              <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
                <a
                  href={c.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Open Resource <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
