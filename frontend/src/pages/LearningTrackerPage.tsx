import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Clock, Flame, Plus, Target, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { SkillCategory, StudySession } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../components/ui';

const CATEGORIES: SkillCategory[] = [
  'DSA & Algorithms',
  'Backend & Systems',
  'Frontend',
  'Databases & Cloud',
  'CS Fundamentals',
];

type ReportHorizon = 'daily' | 'weekly' | 'monthly';
type SourceFilter = 'all' | 'extension' | 'manual';

export const LearningTrackerPage: React.FC = () => {
  const {
    sessions,
    addStudySession,
    deleteStudySession,
    clearExtensionSessions,
    importExtensionSessions,
    preferences,
    updatePreferences,
    pushToast,
  } = useApp();
  const chart = useChartTheme();

  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [horizon, setHorizon] = useState<ReportHorizon>('daily');

  const [modalOpen, setModalOpen] = useState(false);
  const [goalEditing, setGoalEditing] = useState(false);
  const [weeklyGoalDraft, setWeeklyGoalDraft] = useState(String(preferences.weeklyStudyGoalHours));
  const [dailyGoalDraft, setDailyGoalDraft] = useState(String(preferences.dailyStudyGoalMinutes ?? 90));
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Manual study session form
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState('2026-12-08');
  const [category, setCategory] = useState<SkillCategory>('DSA & Algorithms');
  const [minutes, setMinutes] = useState('60');
  const [resourceType, setResourceType] = useState<StudySession['resourceType']>('Problem Solving');
  const [notes, setNotes] = useState('');

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const catOk = categoryFilter === 'All' || s.category === categoryFilter;
      const src = s.source === 'extension' ? 'extension' : 'manual';
      const srcOk = sourceFilter === 'all' || src === sourceFilter;
      return catOk && srcOk;
    });
  }, [sessions, categoryFilter, sourceFilter]);

  const metrics = useMemo(() => {
    const todayStr = '2026-12-08';
    const latestDate = sessions.reduce((max, s) => (s.date > max ? s.date : max), todayStr);
    const totalMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0);
    const extensionMinutes = sessions.filter((s) => s.source === 'extension').reduce((acc, s) => acc + s.minutes, 0);
    const manualMinutes = totalMinutes - extensionMinutes;
    const dailyMinutes = sessions.filter((s) => s.date === latestDate).reduce((acc, s) => acc + s.minutes, 0);
    const weeklyMinutes = sessions.slice(0, 7).reduce((acc, s) => acc + s.minutes, 0);

    // Consecutive dates with sessions
    const uniqueDates = Array.from(new Set(sessions.map((s) => s.date))).sort((a, b) => b.localeCompare(a));
    let streak = 0;
    if (uniqueDates.length > 0) {
      let cursor = new Date(`${uniqueDates[0]}T00:00:00Z`);
      const dateSet = new Set(uniqueDates);
      while (dateSet.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor = new Date(cursor.getTime() - 86400000);
      }
    }

    return {
      totalMinutes,
      extensionMinutes,
      manualMinutes,
      dailyMinutes,
      weeklyHours: Number((weeklyMinutes / 60).toFixed(1)),
      streak,
    };
  }, [sessions]);

  const dailyGoalMins = preferences.dailyStudyGoalMinutes ?? 90;
  const dailyGoalPct = Math.min(100, Math.round((metrics.dailyMinutes / Math.max(1, dailyGoalMins)) * 100));

  const trendSeries = useMemo(() => {
    const dayMap = new Map<string, { extension: number; manual: number }>();
    for (const s of [...sessions].reverse()) {
      const prev = dayMap.get(s.date) ?? { extension: 0, manual: 0 };
      if (s.source === 'extension') prev.extension += s.minutes;
      else prev.manual += s.minutes;
      dayMap.set(s.date, prev);
    }

    const entries = Array.from(dayMap.entries()).sort(([a], [b]) => a.localeCompare(b));
    if (horizon === 'daily') {
      return entries.slice(-7).map(([d, v]) => ({
        label: d.slice(5),
        extensionHrs: Number((v.extension / 60).toFixed(2)),
        manualHrs: Number((v.manual / 60).toFixed(2)),
      }));
    }
    if (horizon === 'weekly') {
      // Group into up to 4 weekly buckets
      const buckets: { label: string; extensionHrs: number; manualHrs: number }[] = [];
      for (let i = 0; i < entries.length; i += 3) {
        const slice = entries.slice(i, i + 3);
        const ext = slice.reduce((a, [, v]) => a + v.extension, 0);
        const man = slice.reduce((a, [, v]) => a + v.manual, 0);
        buckets.push({
          label: `${slice[0][0].slice(5)}–${slice[slice.length - 1][0].slice(5)}`,
          extensionHrs: Number((ext / 60).toFixed(2)),
          manualHrs: Number((man / 60).toFixed(2)),
        });
      }
      return buckets;
    }
    return entries.slice(-30).map(([d, v]) => ({
      label: d.slice(5),
      extensionHrs: Number((v.extension / 60).toFixed(2)),
      manualHrs: Number((v.manual / 60).toFixed(2)),
    }));
  }, [sessions, horizon]);

  const platformBreakdown = useMemo(() => {
    const pMap = new Map<string, number>();
    for (const s of sessions) {
      const plat = s.platform || (s.source === 'extension' ? 'extension' : 'manual');
      pMap.set(plat, (pMap.get(plat) ?? 0) + s.minutes);
    }
    return Array.from(pMap.entries())
      .map(([platform, mins]) => ({
        platform: platform.charAt(0).toUpperCase() + platform.slice(1),
        hours: Number((mins / 60).toFixed(1)),
      }))
      .sort((a, b) => b.hours - a.hours);
  }, [sessions]);

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    addStudySession({
      date,
      topic: topic.trim(),
      category,
      minutes: Math.max(5, Number(minutes) || 45),
      resourceType,
      notes: notes.trim() || 'Manual study session entry.',
      source: 'manual',
      platform: 'manual',
    });
    setTopic('');
    setNotes('');
    setModalOpen(false);
  };

  const handleSaveGoals = () => {
    const weekly = Math.max(2, Math.min(60, Number(weeklyGoalDraft) || 14));
    const daily = Math.max(10, Math.min(720, Number(dailyGoalDraft) || 90));
    updatePreferences({ weeklyStudyGoalHours: weekly, dailyStudyGoalMinutes: daily });
    setWeeklyGoalDraft(String(weekly));
    setDailyGoalDraft(String(daily));
    setGoalEditing(false);
    pushToast({ title: `Goals saved (${daily}m/day · ${weekly}h/week)`, tone: 'success' });
  };

  const handleImportExtensionExport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result || '{}')) as {
          sessions?: {
            id?: string;
            sessionDate?: string;
            platform?: string;
            topic?: string;
            category?: string;
            durationSeconds?: number;
            source?: 'extension' | 'manual';
          }[];
        };
        if (!Array.isArray(json.sessions) || json.sessions.length === 0) {
          pushToast({ title: 'No sessions found in extension JSON', tone: 'warning' });
          return;
        }
        const mapped: StudySession[] = json.sessions.map((s, idx) => ({
          id: s.id || `imp-ext-${Date.now()}-${idx}`,
          date: s.sessionDate || '2026-12-08',
          topic: s.topic || 'Extension Tracked Study',
          category: CATEGORIES.includes(s.category as SkillCategory)
            ? (s.category as SkillCategory)
            : 'DSA & Algorithms',
          minutes: Math.max(1, Math.round((s.durationSeconds ?? 60) / 60)),
          resourceType: s.source === 'manual' ? 'Manual Study Entry' : 'Active Learning (Extension)',
          notes: `Imported from Chrome Extension (${s.platform || 'approved platform'})`,
          source: s.source === 'manual' ? 'manual' : 'extension',
          platform: s.platform || 'extension',
        }));
        importExtensionSessions(mapped);
      } catch {
        pushToast({ title: 'Invalid extension export JSON file', tone: 'warning' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Active Learning Tracker"
        description="Combine privacy-first Chrome Extension active study tracking with clearly labelled manual study logs."
        badge={<Badge tone="blue">Extension + Manual Sync</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              <span>Import Extension JSON</span>
              <input type="file" accept=".json" className="hidden" onChange={handleImportExtensionExport} />
            </label>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Log Manual Entry
            </Button>
          </div>
        }
      />

      {/* Honesty Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Active browsing time tracked by the PlaceX Chrome Extension measures tab focus on approved learning domains—it
          is <strong>not proof of attention or learning</strong>. Manual study sessions are labelled separately below.
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Tracked Time"
          value={`${(metrics.totalMinutes / 60).toFixed(1)} hrs`}
          delta={`Ext: ${(metrics.extensionMinutes / 60).toFixed(1)}h · Manual: ${(metrics.manualMinutes / 60).toFixed(1)}h`}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Latest Daily Progress"
          value={`${metrics.dailyMinutes} min`}
          delta={`${dailyGoalPct}% of ${dailyGoalMins}m goal`}
          deltaTone={dailyGoalPct >= 80 ? 'positive' : 'neutral'}
          icon={<Target className="h-4 w-4" />}
        />
        <StatCard
          label="Recent Weekly Volume"
          value={`${metrics.weeklyHours} hrs`}
          delta={`Target: ${preferences.weeklyStudyGoalHours} hrs`}
          deltaTone={metrics.weeklyHours >= preferences.weeklyStudyGoalHours * 0.7 ? 'positive' : 'neutral'}
        />
        <StatCard
          label="Learning Streak"
          value={`${metrics.streak} days`}
          delta="Consecutive active days"
          deltaTone="positive"
          icon={<Flame className="h-4 w-4" />}
        />
      </div>

      {/* Goals + Daily/Weekly/Monthly Trend Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <CardHeader
              title="Daily & Weekly Learning Goals"
              subtitle="Track progress against daily & weekly targets"
              action={
                !goalEditing ? (
                  <Button size="sm" variant="outline" onClick={() => setGoalEditing(true)}>
                    Edit Goals
                  </Button>
                ) : null
              }
            />

            {goalEditing ? (
              <div className="space-y-3">
                <Input
                  label="Daily Goal (minutes)"
                  type="number"
                  min={10}
                  max={720}
                  value={dailyGoalDraft}
                  onChange={(e) => setDailyGoalDraft(e.target.value)}
                />
                <Input
                  label="Weekly Goal (hours)"
                  type="number"
                  min={2}
                  max={60}
                  value={weeklyGoalDraft}
                  onChange={(e) => setWeeklyGoalDraft(e.target.value)}
                />
                <Button size="sm" onClick={handleSaveGoals}>
                  Save Goals
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0b101b]">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Daily Target</span>
                    <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {metrics.dailyMinutes} / {dailyGoalMins} min ({dailyGoalPct}%)
                    </span>
                  </div>
                  <ProgressBar value={metrics.dailyMinutes} max={dailyGoalMins} tone="emerald" />
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0b101b]">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Weekly Target</span>
                    <span className="tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      {metrics.weeklyHours} / {preferences.weeklyStudyGoalHours} hrs
                    </span>
                  </div>
                  <ProgressBar value={metrics.weeklyHours} max={preferences.weeklyStudyGoalHours} tone="blue" />
                </div>
              </div>
            )}
          </div>

          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirmClearOpen(true)}
          >
            Delete Extension Tracking History
          </Button>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader
            title="Daily, Weekly & Monthly Trends"
            subtitle="Extension Active Tracking vs. Manual Study Entries (hours)"
            action={
              <Tabs
                size="sm"
                value={horizon}
                onChange={setHorizon}
                options={[
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'monthly', label: 'Monthly' },
                ]}
              />
            }
          />
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: chart.textColor, fontSize: 11 }} />
                <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="h" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chart.tooltipBg,
                    borderColor: chart.tooltipBorder,
                    color: chart.tooltipText,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="extensionHrs" name="Extension Active (h)" stackId="a" fill={chart.primary} radius={[0, 0, 0, 0]} />
                <Bar dataKey="manualHrs" name="Manual Entry (h)" stackId="a" fill={chart.amber} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Platform-Wise Time Breakdown */}
      <Card>
        <CardHeader
          title="Platform-Wise Active Learning Time"
          subtitle="Hours accumulated per allowlisted learning platform vs. manual self-study"
        />
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={platformBreakdown} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
              <XAxis dataKey="platform" tick={{ fill: chart.textColor, fontSize: 11 }} />
              <YAxis tick={{ fill: chart.textColor, fontSize: 11 }} unit="h" />
              <Tooltip
                formatter={(v: number) => [`${v} hrs`, 'Tracked Time']}
                contentStyle={{
                  backgroundColor: chart.tooltipBg,
                  borderColor: chart.tooltipBorder,
                  color: chart.tooltipText,
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="hours" name="Hours" fill={chart.emerald} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Session History */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardHeader title="Study Session History" subtitle="Every entry clearly labels Extension Tracked vs. Manual Entry" />
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              size="sm"
              value={sourceFilter}
              onChange={setSourceFilter}
              options={[
                { value: 'all', label: 'All', count: sessions.length },
                { value: 'extension', label: 'Extension', count: sessions.filter((s) => s.source === 'extension').length },
                { value: 'manual', label: 'Manual', count: sessions.filter((s) => s.source !== 'extension').length },
              ]}
            />
            <select
              aria-label="Filter study sessions by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | SkillCategory)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
            >
              <option value="All">All Subjects</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {filteredSessions.length > 0 ? (
            filteredSessions.map((s) => {
              const isExt = s.source === 'extension';
              return (
                <div
                  key={s.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200/80 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{s.topic}</span>
                      <Badge tone={isExt ? 'blue' : 'amber'}>
                        {isExt ? `Extension · ${s.platform || 'Platform'}` : 'Manual Entry'}
                      </Badge>
                      <Badge tone="neutral">{s.category}</Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{s.notes}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="tabular-nums text-sm font-semibold text-slate-900 dark:text-white">{s.minutes} min</p>
                      <p className="tabular-nums text-[11px] text-slate-400">{s.date}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteStudySession(s.id)}
                      aria-label={`Delete study session ${s.topic}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No sessions match this filter"
              description="Log a manual study session, import an extension JSON export, or reset filters."
              action={<Button onClick={() => setModalOpen(true)}>Log Manual Entry</Button>}
            />
          )}
        </div>
      </Card>

      {/* Manual Study Entry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Manual Study Session"
        subtitle="Explicitly labelled as Manual Entry (separate from Chrome Extension tracking)"
      >
        <form onSubmit={handleAddSession} className="space-y-4">
          <Input
            label="Topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Dynamic Programming Textbook Notes"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            <Input
              label="Duration (minutes)"
              type="number"
              min={5}
              max={600}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Subject" value={category} onChange={(e) => setCategory(e.target.value as SkillCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              label="Activity Type"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as StudySession['resourceType'])}
            >
              <option value="Problem Solving">Problem Solving</option>
              <option value="Project Build">Project Build</option>
              <option value="Reading / Docs">Reading / Docs</option>
              <option value="Video / Course">Video / Course</option>
              <option value="Mock Interview">Mock Interview</option>
            </Select>
          </div>
          <Textarea
            label="Session Notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Capture concepts reviewed..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Manual Entry</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Extension Tracking History Confirm */}
      <Modal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Delete Extension Tracking History?"
        subtitle="Removes all extension-tracked sessions while keeping your manual study entries intact."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmClearOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              void clearExtensionSessions();
              setConfirmClearOpen(false);
            }}
          >
            Delete Tracked History
          </Button>
        </div>
      </Modal>
    </div>
  );
};
