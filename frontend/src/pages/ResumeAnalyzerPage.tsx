import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FolderGit2,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  analyzeResumeAgainstJdClient,
  ResumeJdAnalysisResult,
} from '../intelligence/aiCareerEngine';
import { analyzeResumeJdOnBackend } from '../services/apiClient';
import { TargetRole } from '../types';
import { analyzeResumeText } from '../utils/readiness';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from '../components/ui';

const SAMPLE_JDS: Record<string, { company: string; role: TargetRole; text: string }> = {
  razorpay: {
    company: 'Razorpay',
    role: 'Backend Engineer',
    text: 'Razorpay Backend Software Engineer (Fresher): Build high-throughput payment APIs using TypeScript/Node.js, PostgreSQL indexing, Redis caching, Docker containers, REST API idempotency, Unit Testing, and strong Data Structures & Algorithms.',
  },
  postman: {
    company: 'Postman',
    role: 'Full-Stack Engineer',
    text: 'Postman Software Engineer (Full-Stack): Architect developer workspace UIs with React and TypeScript, debug HTTP/CORS workflows, build Node.js APIs, PostgreSQL queries, and ship automated Vitest/Unit Testing suites.',
  },
  microsoft: {
    company: 'Microsoft India',
    role: 'SDE-1 (Product)',
    text: 'Microsoft SDE-1 University Grad: Solve complex Data Structures, Trees/Graphs, and Dynamic Programming problems, apply Object-Oriented Design & Operating Systems concurrency, SQL/DBMS modeling, and scalable REST services.',
  },
};

export const ResumeAnalyzerPage: React.FC = () => {
  const {
    resumes,
    addResumeVersion,
    updateResumeText,
    profile,
    companies,
    internships,
    skillIntelligence,
    backendToken,
    pushToast,
  } = useApp();

  const [selectedId, setSelectedId] = useState<string>(resumes[0]?.id ?? 'res-1');
  const activeResume = resumes.find((r) => r.id === selectedId) ?? resumes[0];
  const [targetRole, setTargetRole] = useState<TargetRole>(activeResume?.targetRole ?? 'Full-Stack Engineer');
  const [targetCompany, setTargetCompany] = useState<string>('Razorpay');
  const [jdText, setJdText] = useState<string>(SAMPLE_JDS.razorpay.text);
  const [remoteJdAnalysis, setRemoteJdAnalysis] = useState<ResumeJdAnalysisResult | null>(null);
  const [analyzingBackend, setAnalyzingBackend] = useState(false);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftFileName, setDraftFileName] = useState('Resume_Draft.pdf');
  const [draftRole, setDraftRole] = useState<TargetRole>('Full-Stack Engineer');
  const [draftText, setDraftText] = useState('');

  const localHeuristic = useMemo(
    () => analyzeResumeText(activeResume?.rawText ?? '', targetRole),
    [activeResume?.rawText, targetRole]
  );

  const localJdAnalysis = useMemo(
    () =>
      analyzeResumeAgainstJdClient({
        rawResumeText: activeResume?.rawText ?? '',
        rawJobDescription: jdText,
        targetRole,
        targetCompany,
        companies,
        studentProjects: profile.projects,
        studentInternships: internships,
        skillReport: skillIntelligence,
      }),
    [activeResume?.rawText, jdText, targetRole, targetCompany, companies, profile.projects, internships, skillIntelligence]
  );

  const jdAnalysis = remoteJdAnalysis ?? localJdAnalysis;

  const handleRunBackendCompare = async () => {
    setRemoteJdAnalysis(null);
    if (!backendToken) {
      pushToast({
        title: 'Resume vs JD analyzed locally',
        description: `Match Score ${localJdAnalysis.matchScore}% · ${localJdAnalysis.keywordGaps.missingKeywords.length} keyword gap(s).`,
        tone: 'info',
      });
      return;
    }

    setAnalyzingBackend(true);
    try {
      const res = await analyzeResumeJdOnBackend(backendToken, {
        resumeText: activeResume?.rawText ?? '',
        jobDescriptionText: jdText,
        targetRole,
        targetCompany,
      });
      setRemoteJdAnalysis(res);
      pushToast({ title: 'Analyzed securely via backend JD engine', tone: 'success' });
    } catch {
      setRemoteJdAnalysis(null);
    } finally {
      setAnalyzingBackend(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeResume) return;
    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          updateResumeText(activeResume.id, reader.result);
          setRemoteJdAnalysis(null);
          pushToast({ title: `Loaded text from ${file.name}`, tone: 'success' });
        }
      };
      reader.readAsText(file);
    } else {
      pushToast({
        title: `Selected ${file.name}`,
        description: 'For PDF files, upload via Platforms/Wallet or paste extracted resume text below for JD comparison.',
        tone: 'info',
      });
    }
  };

  const handleApplySuggestion = (sugId: string, afterText: string) => {
    if (!activeResume) return;
    if (activeResume.appliedSuggestions.includes(sugId)) return;
    const updated = `${activeResume.rawText.trim()}\n- ${afterText}`;
    updateResumeText(activeResume.id, updated, sugId);
    setRemoteJdAnalysis(null);
    pushToast({ title: 'Improvement applied to draft', tone: 'success' });
  };

  const handleCreateDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftLabel.trim() || !draftText.trim()) return;
    const newId = addResumeVersion({
      label: draftLabel.trim(),
      fileName: draftFileName.trim() || 'Resume_v3.pdf',
      targetRole: draftRole,
      rawText: draftText.trim(),
    });
    setSelectedId(newId);
    setTargetRole(draftRole);
    setDraftLabel('');
    setDraftText('');
    setNewModalOpen(false);
    setRemoteJdAnalysis(null);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Resume & Job Description Analyzer"
        description="Compare resumes against live job descriptions and your actual PlaceX portfolio—identifying missing skills, project relevance, keyword gaps & prompt injection attempts."
        badge={
          <Badge tone={jdAnalysis.securityReport.resumeInjectionWarnings + jdAnalysis.securityReport.jdInjectionWarnings > 0 ? 'rose' : 'emerald'}>
            <ShieldCheck className="h-3 w-3" /> Security Guard Active
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Draft
            </Button>
            <Button size="sm" onClick={handleRunBackendCompare} disabled={analyzingBackend}>
              <Sparkles className="h-3.5 w-3.5" /> {analyzingBackend ? 'Analyzing...' : 'Compare vs JD'}
            </Button>
          </div>
        }
      />

      {/* Security & Anti-Fabrication Banner */}
      <Card padding="sm" className="border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#0b101b]">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-xs">
          <p className="text-slate-600 dark:text-slate-300">
            <strong>AI Security & Integrity:</strong> PII redacted before backend LLM calls · Prompt-injection scanner blocked{' '}
            <strong>
              {jdAnalysis.securityReport.resumeInjectionWarnings + jdAnalysis.securityReport.jdInjectionWarnings}
            </strong>{' '}
            untrusted instruction(s). {jdAnalysis.disclaimer}
          </p>
          {jdAnalysis.securityReport.flaggedPatterns.length > 0 && (
            <Badge tone="rose">
              Filtered: {jdAnalysis.securityReport.flaggedPatterns.join(', ')}
            </Badge>
          )}
        </div>
      </Card>

      {/* Draft & JD Presets Bar */}
      <Card padding="sm">
        <div className="grid gap-3 md:grid-cols-4 md:items-end">
          <Select
            label="Active Resume Version"
            value={activeResume?.id ?? ''}
            onChange={(e) => {
              const found = resumes.find((r) => r.id === e.target.value);
              setSelectedId(e.target.value);
              if (found) setTargetRole(found.targetRole);
              setRemoteJdAnalysis(null);
            }}
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.fileName})
              </option>
            ))}
          </Select>

          <Select
            label="Target Role"
            value={targetRole}
            onChange={(e) => {
              setTargetRole(e.target.value as TargetRole);
              setRemoteJdAnalysis(null);
            }}
          >
            <option value="Full-Stack Engineer">Full-Stack Engineer</option>
            <option value="Backend Engineer">Backend Engineer</option>
            <option value="SDE-1 (Product)">SDE-1 (Product)</option>
            <option value="Data & ML Engineer">Data & ML Engineer</option>
          </Select>

          <Select
            label="Load Sample Company JD"
            value={targetCompany}
            onChange={(e) => {
              const val = e.target.value;
              setTargetCompany(val);
              const preset = Object.values(SAMPLE_JDS).find((p) => p.company === val);
              if (preset) {
                setJdText(preset.text);
                setTargetRole(preset.role);
              }
              setRemoteJdAnalysis(null);
            }}
          >
            <option value="Razorpay">Razorpay — Backend</option>
            <option value="Postman">Postman — Full-Stack</option>
            <option value="Microsoft India">Microsoft India — SDE-1</option>
            {companies.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </Select>

          <label className="flex h-9.5 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
            <Upload className="h-3.5 w-3.5" />
            <span>Import .txt / .md</span>
            <input type="file" accept=".txt,.md,.pdf" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </Card>

      {/* Dual Editors: Resume Text & Job Description */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-3">
          <CardHeader
            title="Resume Text Inspector"
            subtitle={activeResume ? `${activeResume.fileName} · Updated ${activeResume.updatedAt}` : ''}
            action={<Badge tone="neutral"><FileText className="h-3 w-3" /> Editable Draft</Badge>}
          />
          <Textarea
            rows={12}
            value={activeResume?.rawText ?? ''}
            onChange={(e) => {
              if (activeResume) {
                updateResumeText(activeResume.id, e.target.value);
                setRemoteJdAnalysis(null);
              }
            }}
            className="font-mono text-xs leading-relaxed"
            aria-label="Editable resume content"
          />

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Target Job Description Text (Sanitized on Input)
            </h4>
            <Textarea
              rows={6}
              value={jdText}
              onChange={(e) => {
                setJdText(e.target.value);
                setRemoteJdAnalysis(null);
              }}
              className="text-xs leading-relaxed"
              placeholder="Paste full job description requirements..."
              aria-label="Job description text"
            />
          </div>
        </Card>

        {/* JD Match, Keywords, Project & Experience Diagnostics */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">JD Alignment Score ({targetCompany})</p>
                <p className="tabular-nums text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {jdAnalysis.matchScore}%
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Structural ATS Quality</p>
                <Badge tone={localHeuristic.score >= 80 ? 'emerald' : 'blue'}>{localHeuristic.score}/100 ATS</Badge>
              </div>
            </div>
            <ProgressBar
              value={jdAnalysis.matchScore}
              tone={jdAnalysis.matchScore >= 75 ? 'emerald' : jdAnalysis.matchScore >= 55 ? 'blue' : 'amber'}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Present JD Keywords ({jdAnalysis.keywordGaps.presentKeywords.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {jdAnalysis.keywordGaps.presentKeywords.map((kw) => (
                    <Badge key={kw} tone="emerald">{kw}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Missing Skills / Keyword Gaps ({jdAnalysis.keywordGaps.missingKeywords.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {jdAnalysis.keywordGaps.missingKeywords.length > 0 ? (
                    jdAnalysis.keywordGaps.missingKeywords.map((kw) => (
                      <Badge key={kw} tone="rose">{kw}</Badge>
                    ))
                  ) : (
                    <Badge tone="emerald">No keyword gaps!</Badge>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Real PlaceX Project Relevance */}
          <Card className="space-y-3">
            <CardHeader
              title="PlaceX Portfolio Project Relevance"
              subtitle="Evaluates your real PlaceX projects against this JD"
            />
            {jdAnalysis.projectRelevance.map((pr) => (
              <div key={pr.projectTitle} className="rounded-lg border border-slate-200/80 p-3 text-xs dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                    <FolderGit2 className="h-3.5 w-3.5 text-blue-500" />
                    {pr.projectTitle}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge tone={pr.mentionedInResume ? 'emerald' : 'amber'}>
                      {pr.mentionedInResume ? 'In Resume' : 'Missing in Resume'}
                    </Badge>
                    <Badge tone="blue">{pr.relevanceScore}% JD Match</Badge>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400">{pr.recommendation}</p>
              </div>
            ))}
          </Card>

          {/* Relevant Internships & Improvement Suggestions */}
          <Card className="space-y-3">
            <CardHeader
              title="Relevant Experience & Improvement Actions"
              subtitle="Verified experience checks + bullet suggestions without inventing unbuilt claims"
            />
            {jdAnalysis.relevantExperience.map((exp) => (
              <div key={exp.source} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-[#0b101b]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">{exp.source}</span>
                  <Badge tone={exp.verified ? 'emerald' : 'amber'}>{exp.verified ? 'Verified' : 'Self-Submitted'}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{exp.relevanceNote}</p>
              </div>
            ))}

            {jdAnalysis.improvementSuggestions.map((imp) => (
              <div key={imp.id} className="flex items-start gap-2 rounded-lg border border-slate-200/80 p-2.5 text-xs dark:border-slate-800">
                <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${imp.section === 'Integrity' ? 'text-rose-500' : 'text-amber-500'}`} />
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">[{imp.section}]</span>{' '}
                  <span className="text-slate-600 dark:text-slate-300">{imp.suggestion}</span>
                </div>
              </div>
            ))}

            {/* Quick Local Heuristic Structural Checks */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {localHeuristic.checks.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-xs">
                  {c.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                  )}
                  <span className="font-medium text-slate-700 dark:text-slate-300">{c.label}:</span>
                  <span className="text-slate-500 truncate">{c.detail}</span>
                </div>
              ))}

              {localHeuristic.suggestions.slice(0, 2).map((s) => {
                const applied = activeResume?.appliedSuggestions.includes(s.id);
                return (
                  <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-[#0b101b]">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{s.after}</span>
                    <Button
                      size="sm"
                      variant={applied ? 'ghost' : 'secondary'}
                      disabled={applied}
                      onClick={() => handleApplySuggestion(s.id, s.after)}
                    >
                      {applied ? 'Applied' : 'Apply Bullet'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Create New Draft Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Create New Resume Version"
        subtitle="Add a tailored resume draft to test against Job Descriptions"
        size="lg"
      >
        <form onSubmit={handleCreateDraft} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Version Label"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              placeholder="e.g., Razorpay Backend v3"
              required
            />
            <Input
              label="File Reference Name"
              value={draftFileName}
              onChange={(e) => setDraftFileName(e.target.value)}
              placeholder="Aarav_Backend_v3.pdf"
            />
          </div>
          <Select
            label="Target Role"
            value={draftRole}
            onChange={(e) => setDraftRole(e.target.value as TargetRole)}
          >
            <option value="Full-Stack Engineer">Full-Stack Engineer</option>
            <option value="Backend Engineer">Backend Engineer</option>
            <option value="SDE-1 (Product)">SDE-1 (Product)</option>
            <option value="Data & ML Engineer">Data & ML Engineer</option>
          </Select>
          <Textarea
            label="Resume Plain Text"
            rows={8}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Paste bullet points, projects, tech stack, and achievements..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNewModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save & Analyze</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
