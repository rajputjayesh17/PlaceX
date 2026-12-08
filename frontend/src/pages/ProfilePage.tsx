import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Link2, Plus, Save, Trash2, UserCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { updateProfileOnBackend } from '../services/apiClient';
import { TargetRole } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    addProject,
    deleteProject,
    readiness,
    backendToken,
    pushToast,
    platformConnections,
    certificates,
  } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: profile.name,
    email: profile.email,
    college: profile.college,
    degree: profile.degree,
    branch: profile.branch,
    graduationYear: String(profile.graduationYear),
    cgpa: String(profile.cgpa),
    targetRole: profile.targetRole,
    targetCompanies: profile.targetCompanies ?? [],
    technicalSkills: profile.technicalSkills ?? [],
    preferredLocations: (profile.preferredLocations ?? []).join(', '),
    headline: profile.headline,
    bio: profile.bio,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    portfolioUrl: profile.portfolioUrl,
  });

  const [newSkillInput, setNewSkillInput] = useState('');
  const [newCompanyInput, setNewCompanyInput] = useState('');
  const [savingBackend, setSavingBackend] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projImpact, setProjImpact] = useState('');
  const [projUrl, setProjUrl] = useState('');

  const addSkillTag = () => {
    const clean = newSkillInput.trim();
    if (!clean || form.technicalSkills.includes(clean)) return;
    setForm((prev) => ({ ...prev, technicalSkills: [...prev.technicalSkills, clean] }));
    setNewSkillInput('');
  };

  const addCompanyTag = () => {
    const clean = newCompanyInput.trim();
    if (!clean || form.targetCompanies.includes(clean)) return;
    setForm((prev) => ({ ...prev, targetCompanies: [...prev.targetCompanies, clean] }));
    setNewCompanyInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const preferredLocations = form.preferredLocations
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const patch = {
      name: form.name.trim(),
      email: form.email.trim(),
      college: form.college.trim(),
      degree: form.degree.trim(),
      branch: form.branch.trim(),
      graduationYear: Number(form.graduationYear) || 2027,
      cgpa: Number(form.cgpa) || 8.0,
      targetRole: form.targetRole as TargetRole,
      targetCompanies: form.targetCompanies,
      technicalSkills: form.technicalSkills,
      preferredLocations,
      headline: form.headline.trim(),
      bio: form.bio.trim(),
      githubUrl: form.githubUrl.trim(),
      linkedinUrl: form.linkedinUrl.trim(),
      portfolioUrl: form.portfolioUrl.trim(),
    };

    updateProfile(patch);

    if (backendToken) {
      setSavingBackend(true);
      try {
        await updateProfileOnBackend(backendToken, {
          fullName: patch.name,
          college: patch.college,
          degree: patch.degree,
          branch: patch.branch,
          graduationYear: patch.graduationYear,
          cgpa: patch.cgpa,
          targetRole: patch.targetRole,
          targetCompanies: patch.targetCompanies,
          technicalSkills: patch.technicalSkills,
          preferredLocations: patch.preferredLocations,
          headline: patch.headline,
          bio: patch.bio,
          githubUrl: patch.githubUrl || null,
          linkedinUrl: patch.linkedinUrl || null,
          portfolioUrl: patch.portfolioUrl || null,
        });
        pushToast({ title: 'Synced profile to PlaceX backend', tone: 'success' });
      } catch (err) {
        pushToast({
          title: 'Saved locally (backend sync failed)',
          description: err instanceof Error ? err.message : 'Unable to reach API',
          tone: 'warning',
        });
      } finally {
        setSavingBackend(false);
      }
    }
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    addProject({
      title: projTitle.trim(),
      stack: projStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      summary: projSummary.trim(),
      impactMetric: projImpact.trim() || 'Demonstrated end-to-end engineering delivery',
      repoUrl: projUrl.trim() || 'https://github.com/demo-student/project',
    });
    setProjTitle('');
    setProjStack('');
    setProjSummary('');
    setProjImpact('');
    setProjUrl('');
    setProjectModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Student Profile"
        description="Manage academic credentials, technical skills, target roles/companies, and unified platform links."
        badge={
          <div className="flex flex-wrap gap-2">
            <Badge tone="emerald">Profile Strength: {readiness.resumeProfileScore}%</Badge>
            <Badge tone={backendToken ? 'blue' : 'amber'}>
              {backendToken ? 'Backend Sync Active' : 'Local Demo Mode'}
            </Badge>
          </div>
        }
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<Link2 className="h-4 w-4" />}
              onClick={() => navigate('/integrations')}
            >
              Platforms & Wallet ({platformConnections.length} linked · {certificates.length} certs)
            </Button>
            <Button variant="outline" leftIcon={<UserCheck className="h-4 w-4" />} onClick={() => setPreviewOpen(true)}>
              Preview Recruiter Card
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Academic & Career Details"
            subtitle={backendToken ? 'Updates persist to Supabase PostgreSQL via Express API' : 'Persists locally in browser demo mode'}
          />
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <Input
                label="College / University"
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
              />
              <Input
                label="Degree"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
              />
              <Input
                label="Branch / Major"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Graduation Year"
                  type="number"
                  value={form.graduationYear}
                  onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                />
                <Input
                  label="CGPA"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                />
              </div>
              <Select
                label="Target Job Role"
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value as TargetRole })}
              >
                <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="SDE-1 (Product)">SDE-1 (Product)</option>
                <option value="Data & ML Engineer">Data & ML Engineer</option>
              </Select>
              <Input
                label="Preferred Locations (comma-separated)"
                value={form.preferredLocations}
                onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })}
              />
            </div>

            {/* Technical Skills Tag Builder */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Technical Skills
              </label>
              <div className="flex flex-wrap gap-1.5">
                {form.technicalSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {sk}
                    <button
                      type="button"
                      aria-label={`Remove skill ${sk}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          technicalSkills: prev.technicalSkills.filter((item) => item !== sk),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkillTag();
                    }
                  }}
                  placeholder="Add skill (e.g. Kubernetes, GraphQL)"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
                />
                <Button type="button" size="sm" variant="secondary" onClick={addSkillTag}>
                  Add Skill
                </Button>
              </div>
            </div>

            {/* Target Companies Tag Builder */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target Companies
              </label>
              <div className="flex flex-wrap gap-1.5">
                {form.targetCompanies.map((cmp) => (
                  <span
                    key={cmp}
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    {cmp}
                    <button
                      type="button"
                      aria-label={`Remove target company ${cmp}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          targetCompanies: prev.targetCompanies.filter((item) => item !== cmp),
                        }))
                      }
                      className="text-blue-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCompanyInput}
                  onChange={(e) => setNewCompanyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCompanyTag();
                    }
                  }}
                  placeholder="Add target company (e.g. Stripe, Google)"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
                />
                <Button type="button" size="sm" variant="secondary" onClick={addCompanyTag}>
                  Add Company
                </Button>
              </div>
            </div>

            <Input
              label="Headline"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
            />
            <Textarea
              label="Career Summary"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="GitHub URL"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
              />
              <Input
                label="LinkedIn URL"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
              />
              <Input
                label="Portfolio URL"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={savingBackend} leftIcon={<Save className="h-4 w-4" />}>
                {savingBackend ? 'Syncing...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader
            title="Verified Project Showcase"
            subtitle="Projects strengthen recruiter credibility and readiness score"
            action={
              <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setProjectModalOpen(true)}>
                Add Project
              </Button>
            }
          />
          <div className="mt-4 space-y-3">
            {profile.projects.map((proj) => (
              <div key={proj.id} className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{proj.title}</h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {proj.stack.map((tech) => (
                        <Badge key={tech} tone="neutral">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteProject(proj.id)}
                    aria-label={`Delete project ${proj.title}`}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{proj.summary}</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {proj.impactMetric}
                  </span>
                  <a
                    href={proj.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Repo <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Add Project Modal */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="Add Engineering Project"
        subtitle="Include measurable engineering metrics when possible"
      >
        <form onSubmit={handleAddProject} className="space-y-4">
          <Input
            label="Project Title"
            value={projTitle}
            onChange={(e) => setProjTitle(e.target.value)}
            placeholder="e.g. Distributed Task Queue"
            required
          />
          <Input
            label="Tech Stack (comma-separated)"
            value={projStack}
            onChange={(e) => setProjStack(e.target.value)}
            placeholder="TypeScript, Redis, PostgreSQL"
            required
          />
          <Textarea
            label="Architecture Summary"
            rows={3}
            value={projSummary}
            onChange={(e) => setProjSummary(e.target.value)}
            placeholder="What problem does it solve and how is it built?"
            required
          />
          <Input
            label="Quantified Impact Metric"
            value={projImpact}
            onChange={(e) => setProjImpact(e.target.value)}
            placeholder="e.g. Processed 500 jobs/sec with zero lost retries"
          />
          <Input
            label="Repository URL"
            value={projUrl}
            onChange={(e) => setProjUrl(e.target.value)}
            placeholder="https://github.com/..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setProjectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Project</Button>
          </div>
        </form>
      </Modal>

      {/* Recruiter Snapshot Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Recruiter Snapshot Preview"
        subtitle="How your PlacementIQ profile appears when shared"
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b101b]">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{profile.name}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {profile.degree} in {profile.branch} · Class of {profile.graduationYear} · CGPA {profile.cgpa}
              </p>
              <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">{profile.headline}</p>
            </div>
            <Badge tone="emerald">Readiness {readiness.overallScore}/100</Badge>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {form.technicalSkills.map((sk) => (
              <Badge key={sk} tone="blue">
                {sk}
              </Badge>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Featured Projects ({profile.projects.length})
            </p>
            {profile.projects.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{p.title}</span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">{p.impactMetric}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{p.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};
