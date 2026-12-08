import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildGroundedCareerReply,
  CareerAssistantReply,
  recommendCoursesForStudent,
} from '../intelligence/aiCareerEngine';
import { askCareerAssistantOnBackend } from '../services/apiClient';
import { TargetRole } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../components/ui';

type AssistantTab = 'mentor' | 'courses' | 'prep-tracks';

const QUICK_PROMPTS = [
  'Create my 4-week placement strategy for my target company and role.',
  'Which weak topics and missing skills are holding back my readiness most?',
  'What DSA topics and coding assessments should I prioritize next?',
  'Which GitHub projects and internship angles should I build before interviews?',
  'Prepare a mock interview checklist tailored to my target company loop.',
];

export const CareerAssistantPage: React.FC = () => {
  const {
    profile,
    skillIntelligence,
    companies,
    internships,
    certificates,
    assessmentSubmissions,
    backendToken,
  } = useApp();

  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AssistantTab>('mentor');
  const [targetCompany, setTargetCompany] = useState<string>(profile.targetCompanies[0] || 'Razorpay');
  const [targetRole, setTargetRole] = useState<TargetRole>(profile.targetRole);
  const [question, setQuestion] = useState<string>(QUICK_PROMPTS[0]);
  const [optionalJdNote, setOptionalJdNote] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<CareerAssistantReply | null>(null);

  const localBaselineReply = useMemo(
    () =>
      buildGroundedCareerReply({
        question,
        targetCompany,
        targetRole,
        targetCompanies: profile.targetCompanies,
        companies,
        skillReport: skillIntelligence,
        projects: profile.projects,
        internships,
        certificatesCount: certificates.length,
        untrustedContextText: optionalJdNote,
      }),
    [question, targetCompany, targetRole, profile.targetCompanies, profile.projects, companies, skillIntelligence, internships, certificates.length, optionalJdNote]
  );

  useEffect(() => {
    setTargetRole(profile.targetRole);
  }, [profile.targetRole]);

  const activeReply = reply ?? localBaselineReply;

  const curatedCourses = useMemo(
    () =>
      recommendCoursesForStudent({
        skillReport: skillIntelligence,
        companies,
        targetCompany,
        limit: 10,
      }),
    [skillIntelligence, companies, targetCompany]
  );

  const handleAskAssistant = async (customPrompt?: string) => {
    const q = (customPrompt ?? question).trim();
    if (!q) return;
    if (customPrompt) setQuestion(customPrompt);

    if (!backendToken) {
      setReply(
        buildGroundedCareerReply({
          question: q,
          targetCompany,
          targetRole,
          targetCompanies: profile.targetCompanies,
          companies,
          skillReport: skillIntelligence,
          projects: profile.projects,
          internships,
          certificatesCount: certificates.length,
          untrustedContextText: optionalJdNote,
        })
      );
      return;
    }

    setLoading(true);
    try {
      const res = await askCareerAssistantOnBackend(backendToken, {
        question: q,
        targetCompany,
        targetRole,
        untrustedContextText: optionalJdNote || undefined,
      });
      setReply(res);
    } catch {
      setReply(
        buildGroundedCareerReply({
          question: q,
          targetCompany,
          targetRole,
          targetCompanies: profile.targetCompanies,
          companies,
          skillReport: skillIntelligence,
          projects: profile.projects,
          internships,
          certificatesCount: certificates.length,
          untrustedContextText: optionalJdNote,
        })
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="AI Career Assistant"
        description="Personalized career mentorship anchored strictly in your PlaceX skills, weak topics, assessment history, projects, certificates, internships, study hours, and target employers."
        badge={
          <Badge tone={activeReply.providerMode === 'grounded_deterministic' ? 'blue' : 'emerald'}>
            {activeReply.providerMode === 'grounded_deterministic'
              ? 'Grounded Deterministic Mode'
              : `Secure Backend AI (${activeReply.providerMode})`}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/roadmap')}>
              Adaptive Roadmap
            </Button>
            <Button size="sm" onClick={() => navigate('/resume')}>
              Resume vs JD Analyzer
            </Button>
          </div>
        }
      />

      {/* AI Security & No-Hallucination Notice */}
      <Card padding="sm" className="border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
          <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <div>
              <strong>AI Security & Data Integrity Active:</strong> Provider API keys never leave the backend. Personal
              identifiers (email, phone, profile handles) are redacted before external prompts, untrusted notes/JDs are
              filtered against prompt injection ({activeReply.securityAudit.promptInjectionWarnings} warnings blocked), and zero
              fake achievements or jobs are ever generated.
            </div>
          </div>
          <Badge tone="emerald">PII Redacted · Validated JSON</Badge>
        </div>
      </Card>

      {/* Connected 10-Signal Student Context */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Verified / Insufficient"
          value={`${skillIntelligence.summary.verifiedSkillsCount} / ${skillIntelligence.summary.insufficientEvidenceCount}`}
          helper={`${skillIntelligence.weaknesses.length} weak/stagnant alerts`}
          icon={<Target className="h-4 w-4 text-blue-500" />}
        />
        <StatCard
          label="Assessments Logged"
          value={assessmentSubmissions.length}
          helper={`${skillIntelligence.topicAccuracy.filter((t) => t.isLowAccuracy).length} low-accuracy topics`}
          icon={<Award className="h-4 w-4 text-emerald-500" />}
        />
        <StatCard
          label="Projects & Certs"
          value={`${profile.projects.length} proj · ${certificates.length} cert`}
          helper="Connected GitHub & Wallet proof"
          icon={<FolderGit2 className="h-4 w-4 text-indigo-500" />}
        />
        <StatCard
          label="Internships"
          value={internships.length}
          helper="Work experience signals"
          icon={<Briefcase className="h-4 w-4 text-amber-500" />}
        />
        <StatCard
          label="Learning Activity"
          value={`${skillIntelligence.consistency.totalStudyHours}h`}
          helper={`${skillIntelligence.consistency.rating} cadence`}
          icon={<Code2 className="h-4 w-4 text-cyan-500" />}
        />
      </div>

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'mentor', label: 'AI Career Mentor Q&A' },
          { value: 'courses', label: 'Curated Course Recommendations', count: curatedCourses.length },
          { value: 'prep-tracks', label: 'DSA, Projects, Internships & Mock Prep' },
        ]}
      />

      {activeTab === 'mentor' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Query Composer */}
          <Card className="lg:col-span-5 space-y-4">
            <CardHeader
              title="Ask Your Career Assistant"
              subtitle="Grounded directly in your PlaceX profile, gaps & company requirements"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Focus Company" value={targetCompany} onChange={(e) => setTargetCompany(e.target.value)}>
                {companies.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </Select>
              <Select
                label="Target Role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as TargetRole)}
              >
                <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="SDE-1 (Product)">SDE-1 (Product)</option>
                <option value="Data & ML Engineer">Data & ML Engineer</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Quick Questions</span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => handleAskAssistant(qp)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-700 hover:border-blue-400 hover:bg-blue-50/60 dark:border-slate-800 dark:bg-[#0b101b] dark:text-slate-300 cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Your Career Question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about readiness gaps, study plan, mock prep, projects..."
            />

            <Textarea
              label="Optional Untrusted JD / Notes Context (Auto-Sanitized)"
              rows={3}
              value={optionalJdNote}
              onChange={(e) => setOptionalJdNote(e.target.value)}
              placeholder="Paste target job notes (PII & prompt-injection directives filtered automatically)"
            />

            <Button className="w-full" onClick={() => handleAskAssistant()} disabled={loading}>
              <Send className="h-3.5 w-3.5" />
              {loading ? 'Analyzing Grounded Data...' : 'Generate Personalized Guidance'}
            </Button>
          </Card>

          {/* Structured Assistant Output */}
          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <CardHeader
                title="Personalized Career Brief"
                subtitle={activeReply.securityAudit.groundedNoHallucinationNotice}
              />
              <Badge tone="blue">
                <MessageSquare className="h-3 w-3" /> Structured Output
              </Badge>
            </div>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 text-xs leading-relaxed text-slate-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-slate-200">
              <Sparkles className="mr-1.5 inline h-4 w-4 text-blue-600 dark:text-blue-400" />
              {activeReply.answerSummary}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Immediate Priority Action Plan
              </h4>
              {activeReply.actionableSteps.map((step, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 rounded-lg border border-slate-200/80 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span className="text-slate-800 dark:text-slate-200">{step}</span>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-200/80 p-3 dark:border-slate-800 space-y-1.5">
                <h5 className="font-semibold text-slate-900 dark:text-white">DSA & Coding Guidance</h5>
                {activeReply.dsaRecommendations.map((d, i) => (
                  <p key={i} className="text-slate-600 dark:text-slate-400">• {d}</p>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200/80 p-3 dark:border-slate-800 space-y-1.5">
                <h5 className="font-semibold text-slate-900 dark:text-white">Recommended Assessments</h5>
                {activeReply.suggestedAssessments.length > 0 ? (
                  activeReply.suggestedAssessments.slice(0, 3).map((s, i) => (
                    <p key={i} className="text-slate-600 dark:text-slate-400">• {s}</p>
                  ))
                ) : (
                  <p className="text-slate-500">All current baselines verified.</p>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/assessments')}
                  className="text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  Launch Internal Assessments →
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="grid gap-4 md:grid-cols-2">
          {curatedCourses.map((course) => (
            <Card key={course.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {course.resourceName}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                      Skill: {course.skill}
                    </p>
                  </div>
                  {course.matchesWeakTopic && <Badge tone="rose">Targets Weak Skill</Badge>}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="neutral">Difficulty: {course.difficulty}</Badge>
                  <Badge tone="blue">Est. {course.estimatedDuration}</Badge>
                  <Badge tone={course.pricingStatus === 'Free' ? 'emerald' : 'amber'}>
                    {course.pricingStatus}
                  </Badge>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <strong>Why recommended:</strong> {course.whyRecommended}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <a
                  href={course.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Open Official Resource <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button size="sm" variant="outline" onClick={() => navigate('/roadmap')}>
                  Add to Study Plan
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'prep-tracks' && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-2">
            <CardHeader title="DSA Recommendations" subtitle="Tied directly to accuracy & weakness findings" />
            {activeReply.dsaRecommendations.map((item, idx) => (
              <p key={idx} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
                {item}
              </p>
            ))}
          </Card>

          <Card className="space-y-2">
            <CardHeader title="Project Recommendations" subtitle={`Based on your ${profile.projects.length} existing PlaceX project(s)`} />
            {activeReply.projectRecommendations.map((item, idx) => (
              <p key={idx} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
                {item}
              </p>
            ))}
          </Card>

          <Card className="space-y-2">
            <CardHeader title="Internship Recommendations" subtitle={`Based on your ${internships.length} logged internship record(s)`} />
            {activeReply.internshipRecommendations.map((item, idx) => (
              <p key={idx} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
                {item}
              </p>
            ))}
          </Card>

          <Card className="space-y-2">
            <CardHeader title={`Mock Interview & Placement Guidance (${targetCompany})`} subtitle="Specific round preparation" />
            {[...activeReply.mockInterviewPrep, ...activeReply.placementGuidance].map((item, idx) => (
              <p key={idx} className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-[#0b101b] dark:text-slate-300">
                {item}
              </p>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
};
