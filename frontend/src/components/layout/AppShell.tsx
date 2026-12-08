import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  FileSearch,
  LayoutDashboard,
  Link2,
  LogOut,
  Map,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Button, Modal } from '../ui';
import { BrandMark } from './BrandMark';

interface NavGroup {
  label: string;
  items: {
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'Skill Analysis', to: '/skills', icon: BarChart3 },
      { label: 'Learning Tracker', to: '/learning', icon: Clock },
      { label: 'Assessments', to: '/assessments', icon: Award },
      { label: 'Learning Roadmap', to: '/roadmap', icon: Map },
      { label: 'AI Career Assistant', to: '/assistant', icon: Sparkles },
    ],
  },
  {
    label: 'Career Prep',
    items: [
      { label: 'Company Explorer', to: '/companies', icon: Building2 },
      { label: 'Salary Intelligence', to: '/salary', icon: DollarSign },
      { label: 'Resume Analyzer', to: '/resume', icon: FileSearch },
      { label: 'Applications', to: '/applications', icon: Briefcase },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'Profile', to: '/profile', icon: User },
      { label: 'Platforms & Wallet', to: '/integrations', icon: Link2 },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export const AppShell: React.FC = () => {
  const {
    isAuthenticated,
    signInDemo,
    signOutDemo,
    resolvedTheme,
    toggleTheme,
    profile,
    readiness,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    companies,
    skills,
    assessments,
    preferences,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pageHits = NAV_GROUPS.flatMap((g) => g.items)
      .filter((item) => !q || item.label.toLowerCase().includes(q))
      .map((item) => ({ type: 'Page', title: item.label, subtitle: item.to, route: item.to }));

    if (!q) return pageHits.slice(0, 7);

    const companyHits = companies
      .filter((c) => c.name.toLowerCase().includes(q) || c.tier.toLowerCase().includes(q))
      .map((c) => ({ type: 'Company', title: c.name, subtitle: `${c.tier} · ${c.ctcRangeLpa}`, route: '/companies' }));

    const skillHits = skills
      .filter((s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
      .map((s) => ({ type: 'Skill', title: s.name, subtitle: `${s.currentLevel}% / ${s.targetLevel}% target`, route: '/skills' }));

    const assessmentHits = assessments
      .filter((a) => a.title.toLowerCase().includes(q) || a.topic.toLowerCase().includes(q))
      .map((a) => ({ type: 'Assessment', title: a.title, subtitle: `${a.category} · ${a.difficulty}`, route: '/assessments' }));

    return [...pageHits, ...companyHits, ...skillHits, ...assessmentHits].slice(0, 10);
  }, [searchQuery, companies, skills, assessments]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 dark:bg-[#090d16]">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-slate-800 dark:bg-[#0f1623]">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandMark showTagline />
          </div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Demo session signed out</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Resume the demo workspace as {profile.name} or sign in from the login screen.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              onClick={() => {
                signInDemo();
              }}
            >
              Resume Demo Workspace
            </Button>
            <Button variant="outline" onClick={() => navigate('/login')}>
              Go to Sign In
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNavLinks = (collapsed: boolean) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          {!collapsed ? (
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.label}
            </p>
          ) : null}
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-blue-600/20 dark:text-blue-300 dark:ring-1 dark:ring-blue-500/30'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  } ${collapsed ? 'justify-center' : ''}`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200/90 bg-white transition-all duration-200 dark:border-slate-800 dark:bg-[#0b101b] lg:flex ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200/80 px-4 dark:border-slate-800">
          <Link to="/" className="min-w-0">
            <BrandMark compact={sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderNavLinks(sidebarCollapsed)}

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/90 p-3 text-left transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#0f1623] dark:hover:border-slate-700 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Readiness Score</span>
                <span className="tabular-nums text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {readiness.overallScore}/100
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                  style={{ width: `${readiness.overallScore}%` }}
                />
              </div>
              <p className="mt-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">{profile.targetRole}</p>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              title={`Readiness: ${readiness.overallScore}/100`}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-emerald-600 dark:border-slate-800 dark:bg-[#0f1623] dark:text-emerald-400 cursor-pointer"
            >
              {readiness.overallScore}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b101b]">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <Link to="/">
                <BrandMark showTagline />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b101b]/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-700 dark:border-slate-800 dark:bg-[#0f1623] dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200 sm:w-64 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Jump to module, company, skill...</span>
              <kbd className="ml-auto hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 dark:border-slate-700 dark:bg-slate-900 sm:inline-block">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70 sm:inline-flex cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Demo Data
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div className="animate-fade-up absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-[#0f1623]">
                  <div className="flex items-center justify-between px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">Alerts & Updates</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                    >
                      <CheckCheck className="h-3 w-3" />
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-1 space-y-1">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(n.route);
                        }}
                        className={`w-full rounded-lg p-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer ${
                          !n.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-900 dark:text-slate-100">{n.title}</span>
                          <span className="shrink-0 text-[10px] text-slate-400">{n.timestamp}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{n.description}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 py-1 pl-1.5 pr-2.5 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white dark:bg-blue-600">
                  {initials}
                </span>
                <span className="hidden text-xs font-medium text-slate-700 dark:text-slate-200 md:inline">
                  {profile.name}
                </span>
              </button>

              {userMenuOpen ? (
                <div className="animate-fade-up absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-[#0f1623]">
                  <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{profile.name}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{profile.email}</p>
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => navigate('/profile')}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <User className="h-3.5 w-3.5" />
                      Student Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/settings')}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Settings & Demo Data
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/')}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Public Landing Page
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-1 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        signOutDemo();
                        navigate('/login');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`mx-auto w-full max-w-[1440px] flex-1 ${
            preferences.compactMode ? 'p-4 sm:p-5' : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          <Outlet />
        </main>
      </div>

      {/* Quick Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Quick Navigation"
        subtitle="Jump to any PlacementIQ page, skill, company, or assessment"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type e.g. Dynamic Programming, Razorpay, Salary..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b101b] dark:text-white"
            />
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {searchResults.length > 0 ? (
              searchResults.map((res, idx) => (
                <button
                  key={`${res.route}-${res.title}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                    navigate(res.route);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{res.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{res.subtitle}</p>
                  </div>
                  <Badge tone="neutral">{res.type}</Badge>
                </button>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No matching modules or items found.
              </p>
            )}
          </div>
        </div>
      </Modal>

      {/* Demo Transparency Modal */}
      <Modal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Demo Workspace Mode"
        subtitle="Frontend foundation preview using simulated local state"
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            PlacementIQ is currently running in <strong>mock-data frontend mode</strong>. No backend API or Supabase
            database calls are connected yet.
          </p>
          <p>
            All changes you make—logging study sessions, completing mini-assessments, updating skill proficiencies,
            managing resume drafts, or tracking applications—persist locally in your browser via{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
              localStorage
            </code>{' '}
            so every workflow works end to end.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setDemoModalOpen(false);
                navigate('/settings');
              }}
            >
              Manage Demo Data
            </Button>
            <Button onClick={() => setDemoModalOpen(false)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
