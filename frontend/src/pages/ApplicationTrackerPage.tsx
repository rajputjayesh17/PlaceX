import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Briefcase, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { ApplicationStage, JobApplication } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from '../components/ui';

const STAGES: ApplicationStage[] = [
  'Saved',
  'Applied',
  'Online Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

const STAGE_TONE: Record<ApplicationStage, 'neutral' | 'blue' | 'amber' | 'emerald' | 'rose'> = {
  Saved: 'neutral',
  Applied: 'blue',
  'Online Assessment': 'amber',
  Interview: 'blue',
  Offer: 'emerald',
  Rejected: 'rose',
};

export const ApplicationTrackerPage: React.FC = () => {
  const {
    applications,
    addApplication,
    updateApplicationStage,
    updateApplicationNotes,
    deleteApplication,
    resumes,
  } = useApp();
  const chart = useChartTheme();

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [stageFilter, setStageFilter] = useState<'All' | ApplicationStage>('All');
  const [search, setSearch] = useState('');

  // Add application modal
  const [addOpen, setAddOpen] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('Bengaluru');
  const [ctcLabel, setCtcLabel] = useState('20 LPA');
  const [stage, setStage] = useState<ApplicationStage>('Applied');
  const [source, setSource] = useState<JobApplication['source']>('Company Career Site');
  const [resumeVersionId, setResumeVersionId] = useState(resumes[0]?.id ?? 'res-1');
  const [notes, setNotes] = useState('');

  // Edit notes modal
  const [editingApp, setEditingApp] = useState<JobApplication | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editMilestone, setEditMilestone] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const stageOk = stageFilter === 'All' || a.stage === stageFilter;
      const qOk =
        !q ||
        a.company.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q);
      return stageOk && qOk;
    });
  }, [applications, stageFilter, search]);

  const funnelData = useMemo(
    () =>
      STAGES.map((st) => ({
        stage: st === 'Online Assessment' ? 'OA' : st,
        count: applications.filter((a) => a.stage === st).length,
      })),
    [applications]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addApplication({
      company: company.trim(),
      role: role.trim(),
      location: location.trim() || 'Remote',
      stage,
      ctcLabel: ctcLabel.trim() || 'TBD',
      appliedDate: '2026-12-08',
      resumeVersionId,
      matchScore: 78,
      source,
      notes: notes.trim() || 'Added manually to demo tracker.',
    });
    setCompany('');
    setRole('');
    setNotes('');
    setAddOpen(false);
  };

  const openEditModal = (app: JobApplication) => {
    setEditingApp(app);
    setEditNotes(app.notes);
    setEditMilestone(app.nextMilestoneDate ?? '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    updateApplicationNotes(editingApp.id, editNotes, editMilestone || undefined);
    setEditingApp(null);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Job Application Tracker"
        description="Manage applications across stages, attach resume versions, and monitor funnel conversion."
        badge={<Badge tone="blue">{applications.length} Tracked</Badge>}
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            Add Application
          </Button>
        }
      />

      {/* Funnel Chart */}
      <Card>
        <CardHeader title="Pipeline Conversion Funnel" subtitle="Distribution across current application stages" />
        <div className="mt-4 h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
              <XAxis dataKey="stage" tick={{ fill: chart.textColor, fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: chart.textColor, fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chart.tooltipBg,
                  borderColor: chart.tooltipBorder,
                  color: chart.tooltipText,
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="Applications" fill={chart.primary} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Controls */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'board', label: 'Board View' },
                { value: 'table', label: 'Table View' },
              ]}
            />
            <select
              aria-label="Filter applications by stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'All' | ApplicationStage)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-200"
            >
              <option value="All">All Stages</option>
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="relative sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or role..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
            />
          </div>
        </div>
      </Card>

      {/* Board or Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No applications match"
          description="Add a new job opportunity or reset filters."
          action={<Button onClick={() => setAddOpen(true)}>Add Application</Button>}
        />
      ) : viewMode === 'board' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {STAGES.filter((st) => stageFilter === 'All' || stageFilter === st).map((stageCol) => {
            const items = filtered.filter((a) => a.stage === stageCol);
            return (
              <Card key={stageCol} padding="sm" className="flex flex-col gap-3 bg-slate-50/70 dark:bg-[#0b101b]">
                <div className="flex items-center justify-between px-1">
                  <Badge tone={STAGE_TONE[stageCol]}>{stageCol}</Badge>
                  <span className="tabular-nums text-xs font-medium text-slate-500">{items.length}</span>
                </div>

                <div className="space-y-2.5">
                  {items.length > 0 ? (
                    items.map((app) => (
                      <div
                        key={app.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-[#0f1623]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{app.company}</h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400">{app.role}</p>
                          </div>
                          <span className="tabular-nums text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {app.matchScore}% fit
                          </span>
                        </div>

                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {app.location} · {app.ctcLabel} · {app.source}
                        </p>
                        {app.nextMilestoneDate ? (
                          <p className="mt-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                            Next step: {app.nextMilestoneDate}
                          </p>
                        ) : null}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          <select
                            aria-label={`Change stage for ${app.company}`}
                            value={app.stage}
                            onChange={(e) => updateApplicationStage(app.id, e.target.value as ApplicationStage)}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            {STAGES.map((sOpt) => (
                              <option key={sOpt} value={sOpt}>
                                {sOpt}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <Button size="sm" variant="ghost" onClick={() => openEditModal(app)}>
                              Notes
                            </Button>
                            <button
                              type="button"
                              onClick={() => deleteApplication(app.id)}
                              aria-label={`Delete ${app.company} application`}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-xs text-slate-400 dark:border-slate-800">
                      No applications in {stageCol}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 dark:bg-[#0b101b] dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium">CTC</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Match</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{app.company}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{app.role}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Stage for ${app.company}`}
                        value={app.stage}
                        onChange={(e) => updateApplicationStage(app.id, e.target.value as ApplicationStage)}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        {STAGES.map((sOpt) => (
                          <option key={sOpt} value={sOpt}>
                            {sOpt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">{app.ctcLabel}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{app.source}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {app.matchScore}%
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEditModal(app)}>
                          Details
                        </Button>
                        <button
                          type="button"
                          onClick={() => deleteApplication(app.id)}
                          aria-label={`Remove ${app.company}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Application Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Track New Application"
        subtitle="Saved locally in demo workspace state"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Stripe" required />
            <Input label="Role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Software Engineer" required />
            <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
            <Input label="Expected CTC" value={ctcLabel} onChange={(e) => setCtcLabel(e.target.value)} />
            <Select label="Stage" value={stage} onChange={(e) => setStage(e.target.value as ApplicationStage)}>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              label="Source"
              value={source}
              onChange={(e) => setSource(e.target.value as JobApplication['source'])}
            >
              <option value="Company Career Site">Company Career Site</option>
              <option value="Campus Drive">Campus Drive</option>
              <option value="Referral">Referral</option>
              <option value="Chrome Extension">Chrome Extension</option>
            </Select>
          </div>
          <Select
            label="Resume Version Used"
            value={resumeVersionId}
            onChange={(e) => setResumeVersionId(e.target.value)}
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Select>
          <Textarea label="Notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Recruiter contact, OA date, or prep focus..." />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Application</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Application Notes Modal */}
      <Modal
        open={Boolean(editingApp)}
        onClose={() => setEditingApp(null)}
        title={editingApp ? `${editingApp.company} — ${editingApp.role}` : ''}
        subtitle={editingApp ? `Applied ${editingApp.appliedDate} · ${editingApp.location}` : ''}
      >
        {editingApp ? (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Next Milestone / Interview Date"
              type="date"
              value={editMilestone}
              onChange={(e) => setEditMilestone(e.target.value)}
            />
            <Textarea
              label="Interview Prep Notes"
              rows={4}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditingApp(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Notes</Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
};
