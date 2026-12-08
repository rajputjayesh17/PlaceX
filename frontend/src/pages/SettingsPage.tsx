import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, LogOut, Monitor, Moon, RotateCcw, ServerOff, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ThemeMode } from '../types';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  Tabs,
} from '../components/ui';

type SettingsTab = 'preferences' | 'notifications' | 'demo' | 'account';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    setTheme,
    preferences,
    updatePreferences,
    profile,
    skills,
    sessions,
    applications,
    resetDemoData,
    signOutDemo,
    pushToast,
  } = useApp();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SettingsTab>('preferences');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleExportDemoJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      note: 'PlacementIQ Frontend Demo Export',
      profile,
      skills,
      sessions,
      applications,
      preferences,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'placementiq-demo-workspace.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Demo JSON exported', tone: 'success' });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Settings"
        description="Configure appearance, study reminders, and local demo workspace state."
        badge={<Badge tone="amber">Demo Mode Only</Badge>}
      />

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'preferences', label: 'Preferences' },
          { value: 'notifications', label: 'Notifications' },
          { value: 'demo', label: 'Demo Data & Export' },
          { value: 'account', label: 'Account' },
        ]}
      />

      {activeTab === 'preferences' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <CardHeader title="Appearance & Theme" subtitle="Applies across all pages and Recharts visualizations" />
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id as ThemeMode)}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Compact Workspace Padding</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Tighter density for desktop analytics</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.compactMode}
                  onChange={(e) => updatePreferences({ compactMode: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>

              <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Reduced Motion</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Minimize page and dialog transitions</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.reducedMotion}
                  onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            </div>
          </Card>

          <Card className="space-y-4">
            <CardHeader title="Study Cadence Target" subtitle="Syncs with Dashboard & Learning Tracker progress bars" />
            <Input
              label="Weekly Study Goal (hours)"
              type="number"
              min={2}
              max={60}
              value={preferences.weeklyStudyGoalHours}
              onChange={(e) =>
                updatePreferences({ weeklyStudyGoalHours: Math.max(2, Math.min(60, Number(e.target.value) || 14)) })
              }
            />
          </Card>
        </div>
      ) : null}

      {activeTab === 'notifications' ? (
        <Card className="max-w-2xl space-y-4">
          <CardHeader
            title="Notification Preferences (Local Demo)"
            subtitle="Saved in browser preferences; email delivery requires backend integration"
          />
          <div className="space-y-3.5">
            {[
              {
                key: 'emailDigest' as const,
                title: 'Weekly Readiness Digest',
                desc: 'Summary of learning hours, score deltas, and weak topic priorities.',
              },
              {
                key: 'assessmentReminders' as const,
                title: 'Assessment Cadence Nudges',
                desc: 'Remind me when a core skill hasn’t been verified in 14+ days.',
              },
              {
                key: 'driveAlerts' as const,
                title: 'Target Company Drive Alerts',
                desc: 'Notify when shortlisted companies open campus or off-campus hiring.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences[item.key]}
                  onChange={(e) => {
                    updatePreferences({ [item.key]: e.target.checked });
                    pushToast({ title: 'Notification preference updated', tone: 'info' });
                  }}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            ))}
          </div>
        </Card>
      ) : null}

      {activeTab === 'demo' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <CardHeader
              title="Backend Integration Status"
              subtitle="Transparency on current frontend foundation scope"
            />
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b101b]">
              <ServerOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Disconnected · Mock Data Mode Active
                </p>
                <p>
                  Express API, Supabase Auth, PostgreSQL RLS, and Chrome Extension sync are planned in subsequent
                  phases. All changes currently persist in browser <code className="font-mono">localStorage</code>.
                </p>
              </div>
            </div>
          </Card>

          <Card className="space-y-4">
            <CardHeader
              title="Demo Workspace Controls"
              subtitle="Export your current session snapshot or restore initial sample data"
            />
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" leftIcon={<Download className="h-4 w-4" />} onClick={handleExportDemoJson}>
                Export Demo JSON
              </Button>
              <Button
                variant="danger"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => setConfirmResetOpen(true)}
              >
                Reset Demo Data
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {activeTab === 'account' ? (
        <Card className="max-w-xl space-y-4">
          <CardHeader title="Demo Account Session" subtitle={`${profile.name} · ${profile.email}`} />
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Edit academic credentials on your Profile page, or sign out of the local demo session.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => navigate('/profile')}>
              Edit Profile
            </Button>
            <Button
              variant="danger"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => {
                signOutDemo();
                navigate('/login');
              }}
            >
              Sign Out of Demo
            </Button>
          </div>
        </Card>
      ) : null}

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Demo Workspace?"
        subtitle="This restores all skills, study logs, assessments, resumes, and applications to initial sample defaults."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetDemoData();
              setConfirmResetOpen(false);
            }}
          >
            Confirm Reset
          </Button>
        </div>
      </Modal>
    </div>
  );
};
