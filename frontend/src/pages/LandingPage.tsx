import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  DollarSign,
  FileSearch,
  Layers,
  Map,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge, Button, Card } from '../components/ui';
import { BrandMark } from '../components/layout/BrandMark';

type PreviewTab = 'readiness' | 'skills' | 'salary';

export const LandingPage: React.FC = () => {
  const { resolvedTheme, toggleTheme, signInDemo, readiness, applications, companies } = useApp();
  const [activePreview, setActivePreview] = useState<PreviewTab>('readiness');
  const navigate = useNavigate();

  const enterDemo = () => {
    signInDemo();
    navigate('/dashboard');
  };

  const modules = [
    {
      icon: BarChart3,
      title: 'Skill Gap Analysis',
      desc: 'Compare your current DSA, Backend, Frontend, and CS Core scores against target SDE benchmarks.',
      to: '/skills',
    },
    {
      icon: Award,
      title: 'Topic Assessments',
      desc: 'Run timed technical checks that recalculate weak topics and placement readiness dynamically.',
      to: '/assessments',
    },
    {
      icon: Building2,
      title: 'Company Explorer',
      desc: 'Inspect interview rounds, required skills, and live readiness fit across top hiring companies.',
      to: '/companies',
    },
    {
      icon: DollarSign,
      title: 'Salary Intelligence',
      desc: 'Compare P25–P90 CTC distributions across roles, cities, and early-career tiers.',
      to: '/salary',
    },
    {
      icon: FileSearch,
      title: 'Resume Analyzer',
      desc: 'Audit resume drafts against target JDs for quantified impact, action verbs, and ATS keywords.',
      to: '/resume',
    },
    {
      icon: Briefcase,
      title: 'Application Pipeline',
      desc: 'Track OA windows, technical rounds, and offers from saved opportunity to final decision.',
      to: '/applications',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-[#090d16]/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandMark showTagline />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#platform" className="hover:text-slate-900 dark:hover:text-white">
              Platform
            </a>
            <a href="#workflow" className="hover:text-slate-900 dark:hover:text-white">
              Workflow
            </a>
            <Link to="/companies" onClick={() => signInDemo()} className="hover:text-slate-900 dark:hover:text-white">
              Companies
            </Link>
            <Link to="/salary" onClick={() => signInDemo()} className="hover:text-slate-900 dark:hover:text-white">
              Salary Data
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0f1623] dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login">
              <Button variant="ghost" size="md">
                Sign In
              </Button>
            </Link>
            <Button onClick={enterDemo} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Open Demo
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-[#0f1623] dark:text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Interactive Demo Workspace · Simulated Sample Data</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.1]">
                Turn daily prep into measurable{' '}
                <span className="text-blue-600 dark:text-blue-400">placement readiness.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
                PlacementIQ — <em>From Learning to Earning</em> — connects skill gap telemetry, timed technical checks,
                ATS resume diagnostics, and company-level hiring benchmarks inside one focused student workspace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={enterDemo} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Launch Demo Dashboard
              </Button>
              <Link to="/register">
                <Button variant="outline" size="lg">
                  Create Student Account
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div>
                <p className="tabular-nums text-xl font-semibold text-slate-900 dark:text-white">15</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Interactive Views</p>
              </div>
              <div>
                <p className="tabular-nums text-xl font-semibold text-slate-900 dark:text-white">
                  {companies.length}+
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Sample Target Companies</p>
              </div>
              <div>
                <p className="tabular-nums text-xl font-semibold text-emerald-600 dark:text-emerald-400">Local</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Mock State Preview</p>
              </div>
            </div>
          </div>

          {/* Interactive Workspace Preview Panel */}
          <div className="lg:col-span-6">
            <Card padding="md" className="shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Live Workspace Snapshot (Demo)
                  </span>
                </div>
                <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800/80">
                  {(['readiness', 'skills', 'salary'] as PreviewTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActivePreview(tab)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                        activePreview === tab
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {activePreview === 'readiness' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b101b]">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Overall Placement Readiness</p>
                      <p className="mt-1 tabular-nums text-3xl font-semibold text-slate-900 dark:text-white">
                        {readiness.overallScore}
                        <span className="text-base font-normal text-slate-400"> / 100</span>
                      </p>
                      <Badge tone="emerald" className="mt-2">
                        {readiness.label}
                      </Badge>
                    </div>
                    <div className="space-y-1.5 text-right text-xs">
                      <p className="text-slate-500 dark:text-slate-400">
                        Active Applications: <strong className="text-slate-900 dark:text-white">{applications.length}</strong>
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Skills Index: <strong className="text-slate-900 dark:text-white">{readiness.skillsScore}%</strong>
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Assessments: <strong className="text-slate-900 dark:text-white">{readiness.assessmentsScore}%</strong>
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Priority Remediation Queue</p>
                    {[
                      { topic: 'Dynamic Programming', current: 54, target: 80 },
                      { topic: 'Distributed Caching & Queues', current: 58, target: 78 },
                      { topic: 'OS, Concurrency & Locking', current: 61, target: 78 },
                    ].map((row) => (
                      <div
                        key={row.topic}
                        className="flex items-center justify-between rounded-lg border border-slate-200/70 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">{row.topic}</span>
                        <span className="tabular-nums text-amber-600 dark:text-amber-400">
                          {row.current}% / {row.target}% target
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activePreview === 'skills' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Role-weighted competency distribution for Full-Stack Engineer (Demo Profile)
                  </p>
                  {[
                    { label: 'React & TypeScript Architecture', pct: 86 },
                    { label: 'REST APIs, Auth & Express', pct: 84 },
                    { label: 'PostgreSQL & Query Indexing', pct: 79 },
                    { label: 'Trees, Graphs & BFS/DFS', pct: 76 },
                    { label: 'Dynamic Programming', pct: 54 },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                        <span className="tabular-nums font-medium text-slate-900 dark:text-white">{item.pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${item.pct >= 75 ? 'bg-blue-600 dark:bg-blue-500' : 'bg-amber-500'}`}
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {activePreview === 'salary' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Campus & Early-Career Total CTC Benchmarks (Bengaluru · Sample Data)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { role: 'SDE-1 (Product)', median: '19.5 LPA', p90: '38 LPA' },
                      { role: 'Backend Engineer', median: '18.0 LPA', p90: '33 LPA' },
                      { role: 'Full-Stack Engineer', median: '16.5 LPA', p90: '31 LPA' },
                      { role: 'Data & ML Engineer', median: '17.0 LPA', p90: '32 LPA' },
                    ].map((s) => (
                      <div
                        key={s.role}
                        className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0b101b]"
                      >
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{s.role}</p>
                        <p className="mt-1 tabular-nums text-base font-semibold text-slate-900 dark:text-white">
                          {s.median}
                        </p>
                        <p className="tabular-nums text-[11px] text-emerald-600 dark:text-emerald-400">P90: {s.p90}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Interactive preview · All charts & filters work inside
                </span>
                <Button size="sm" variant="secondary" onClick={enterDemo}>
                  Explore Full App
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Platform Modules */}
      <section id="platform" className="border-t border-slate-200/80 bg-white py-14 dark:border-slate-800 dark:bg-[#0b101b]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl space-y-2">
            <Badge tone="blue">Platform Architecture</Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Everything required for structured placement execution
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Every module shares a unified readiness model so updating a skill, logging study hours, or passing an
              assessment reflects across your dashboard immediately.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.title}
                  type="button"
                  onClick={() => {
                    signInDemo();
                    navigate(mod.to);
                  }}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-5 text-left transition-all hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-[#0f1623] dark:hover:border-slate-700 cursor-pointer"
                >
                  <div>
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{mod.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{mod.desc}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600 group-hover:translate-x-0.5 transition-transform dark:text-blue-400">
                    Open module <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0f1623] md:grid-cols-3 md:p-8">
          <div className="space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <Layers className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">1. Benchmark Your Baseline</h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Select your target engineering role, calibrate topic proficiency, and surface high-priority skill gaps.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Map className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">2. Execute Focused Sprints</h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Follow phased roadmap milestones, log daily deep-work hours, and validate retention via timed checks.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">3. Convert Offers Confidently</h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Align resumes to job descriptions, track target company readiness, and benchmark compensation packages.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p>PlacementIQ · From Learning to Earning (Frontend Foundation · Demo Mode Only)</p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Login
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">
              Register
            </Link>
            <Link to="/forgot-password" className="hover:text-slate-900 dark:hover:text-white">
              Reset Password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
