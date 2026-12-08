import { getBadgeStatus } from '../shared/trackerEngine.js';
import {
  LearningTimeReport,
  SubjectCategory,
  TrackedSession,
  TrackerRuntimeState,
} from '../shared/types.js';

interface PopupPayload {
  ok: boolean;
  state: TrackerRuntimeState;
  sessions: TrackedSession[];
  report: LearningTimeReport;
  authEmail: string | null;
  error?: string;
}

type TabId = 'overview' | 'manual' | 'sync';
type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const SUBJECTS: SubjectCategory[] = [
  'DSA & Algorithms',
  'Backend & Systems',
  'Frontend',
  'Databases & Cloud',
  'CS Fundamentals',
  'Project Build',
  'Coursework (General)',
];

let activeTab: TabId = 'overview';
let reportPeriod: ReportPeriod = 'daily';
let toastMsg = '';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sendMsg<T = { ok: boolean; error?: string }>(msg: Record<string, unknown>): Promise<T> {
  return chrome.runtime.sendMessage(msg) as Promise<T>;
}

function formatMins(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function renderOptIn(root: HTMLElement): void {
  root.innerHTML = `
    <div class="header">
      <div class="brand">
        <div class="brand-mark">PX</div>
        <div>
          <div class="brand-title">PlaceX Active Learning Tracker</div>
          <div class="brand-sub">Privacy-First Chrome Extension</div>
        </div>
      </div>
      <span class="badge badge-off">Opt-In Required</span>
    </div>

    <div class="card">
      <h2 style="font-size:14px;font-weight:600;">Explicit Opt-In & Privacy Commitment</h2>
      <p style="font-size:12px;color:var(--muted);">
        This extension counts active time <strong>only</strong> when you are on an approved learning domain (LeetCode, GeeksforGeeks, Codeforces, Coursera, Udemy, NPTEL, ExusSkills, GitHub, or domains you add), the window is focused, and you are not idle.
      </p>
      <ul style="font-size:11px;color:var(--muted);padding-left:16px;display:flex;flex-direction:column;gap:4px;">
        <li>Never records keystrokes, passwords, messages, or page inputs.</li>
        <li>Non-approved websites are ignored and never logged.</li>
        <li>Pause, disable, or delete your tracking history anytime.</li>
      </ul>
      <button id="btn-optin" class="btn btn-primary">Enable Active Learning Tracker</button>
    </div>

    <div class="disclaimer">
      Active browsing time indicates tab focus on an approved platform—it is not proof of attention or learning.
    </div>
  `;

  root.querySelector('#btn-optin')?.addEventListener('click', async () => {
    await sendMsg({ type: 'OPT_IN_AND_ENABLE' });
    await refreshAndRender();
  });
}

function renderMain(root: HTMLElement, data: PopupPayload): void {
  const { state, sessions, report, authEmail } = data;
  const badge = getBadgeStatus(state);
  const badgeClass =
    badge === 'TRACKING' ? 'badge-on' : badge === 'PAUSED' ? 'badge-paused' : 'badge-off';
  const badgeLabel =
    badge === 'TRACKING'
      ? `Tracking · ${state.activePlatformName}`
      : badge === 'IDLE'
      ? 'Paused (Idle)'
      : badge === 'OFF'
      ? 'Disabled'
      : state.paused
      ? 'Paused by You'
      : !state.windowFocused
      ? 'Paused (Unfocused)'
      : 'Paused (Non-Allowlisted Site)';

  const periodMinutes =
    reportPeriod === 'daily'
      ? report.dailyMinutes
      : reportPeriod === 'weekly'
      ? report.weeklyMinutes
      : report.monthlyMinutes;

  const unsyncedCount = sessions.filter((s) => !s.synced).length;

  root.innerHTML = `
    <div class="header">
      <div class="brand">
        <div class="brand-mark">PX</div>
        <div>
          <div class="brand-title">PlaceX Learning Tracker</div>
          <div class="brand-sub">${authEmail ? `Synced: ${escapeHtml(authEmail)}` : 'Local Extension Storage'}</div>
        </div>
      </div>
      <span class="badge ${badgeClass}">${escapeHtml(badgeLabel)}</span>
    </div>

    ${toastMsg ? `<div class="toast">${escapeHtml(toastMsg)}</div>` : ''}

    <div class="card">
      <div class="row">
        <div>
          <div style="font-size:11px;color:var(--muted);">Current Tab Status</div>
          <div style="font-weight:600;font-size:12px;">
            ${state.activePlatformName ? `${escapeHtml(state.activePlatformName)} · ${escapeHtml(state.activeCategory || 'Coursework (General)')}` : 'No approved learning tab active'}
          </div>
        </div>
        <div class="badge">${report.streakDays}d Streak</div>
      </div>

      ${
        state.activePlatformName
          ? `<div class="field">
               <label for="subject-override">Subject Categorization</label>
               <select id="subject-override">
                 ${SUBJECTS.map(
                   (sub) =>
                     `<option value="${escapeHtml(sub)}" ${state.activeCategory === sub ? 'selected' : ''}>${escapeHtml(sub)}</option>`
                 ).join('')}
               </select>
             </div>`
          : ''
      }

      <div class="btn-row">
        ${
          state.trackingEnabled
            ? `<button id="btn-pause" class="btn">${state.paused ? 'Resume' : 'Pause'}</button>
               <button id="btn-disable" class="btn btn-danger">Disable</button>`
            : `<button id="btn-enable" class="btn btn-primary">Re-enable Tracking</button>`
        }
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview">Reports</button>
      <button class="tab-btn ${activeTab === 'manual' ? 'active' : ''}" data-tab="manual">Manual Entry</button>
      <button class="tab-btn ${activeTab === 'sync' ? 'active' : ''}" data-tab="sync">History & Sync</button>
    </div>

    ${
      activeTab === 'overview'
        ? `
        <div class="card">
          <div class="row">
            <span style="font-weight:600;font-size:12px;">Daily Goal: ${report.dailyMinutes} / ${report.dailyGoalMinutes}m</span>
            <span style="font-size:11px;color:var(--emerald);font-weight:600;">${report.dailyGoalPct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${report.dailyGoalPct}%"></div></div>

          <div class="btn-row" style="margin-top:4px;">
            <button class="btn period-btn ${reportPeriod === 'daily' ? 'btn-primary' : ''}" data-period="daily">Daily</button>
            <button class="btn period-btn ${reportPeriod === 'weekly' ? 'btn-primary' : ''}" data-period="weekly">Weekly</button>
            <button class="btn period-btn ${reportPeriod === 'monthly' ? 'btn-primary' : ''}" data-period="monthly">Monthly</button>
          </div>

          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-label">${reportPeriod.toUpperCase()}</div><div class="kpi-val">${formatMins(periodMinutes)}</div></div>
            <div class="kpi"><div class="kpi-label">EXTENSION</div><div class="kpi-val">${formatMins(report.extensionMinutes)}</div></div>
            <div class="kpi"><div class="kpi-label">MANUAL</div><div class="kpi-val">${formatMins(report.manualMinutes)}</div></div>
          </div>

          <div>
            <div style="font-size:11px;font-weight:600;margin-bottom:6px;color:var(--muted);">Platform Breakdown</div>
            <div class="list" style="max-height:110px;">
              ${
                report.byPlatform.length > 0
                  ? report.byPlatform
                      .map(
                        (p) =>
                          `<div class="list-item" style="padding:5px 8px;"><span>${escapeHtml(p.displayName)}</span><strong>${formatMins(p.minutes)}</strong></div>`
                      )
                      .join('')
                  : '<div style="font-size:11px;color:var(--muted);">No sessions recorded yet.</div>'
              }
            </div>
          </div>
        </div>
      `
        : ''
    }

    ${
      activeTab === 'manual'
        ? `
        <form id="manual-form" class="card">
          <div class="row">
            <span style="font-weight:600;font-size:12px;">Log Manual Study Session</span>
            <span class="tag tag-man">Labelled Manual Entry</span>
          </div>
          <div class="field">
            <label for="m-topic">Topic</label>
            <input id="m-topic" required placeholder="e.g. Textbook DP Exercises" />
          </div>
          <div class="btn-row">
            <div class="field" style="flex:1;">
              <label for="m-cat">Subject</label>
              <select id="m-cat">
                ${SUBJECTS.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
              </select>
            </div>
            <div class="field" style="width:95px;">
              <label for="m-mins">Minutes</label>
              <input id="m-mins" type="number" min="1" max="720" value="45" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">Add Manual Entry</button>
        </form>
      `
        : ''
    }

    ${
      activeTab === 'sync'
        ? `
        <div class="card">
          <div class="row">
            <span style="font-weight:600;font-size:12px;">Study History (${sessions.length})</span>
            <button id="btn-export-json" class="btn" style="flex:0 0 auto;padding:4px 8px;font-size:11px;">Export JSON</button>
          </div>
          <div class="list">
            ${
              sessions.length > 0
                ? sessions
                    .slice(0, 15)
                    .map(
                      (s) => `
                <div class="list-item">
                  <div>
                    <div style="font-weight:600;font-size:12px;">${escapeHtml(s.topic)}</div>
                    <div style="font-size:11px;color:var(--muted);margin-top:2px;">
                      <span class="tag ${s.source === 'extension' ? 'tag-ext' : 'tag-man'}">${
                        s.source === 'extension' ? 'Extension' : 'Manual'
                      }</span>
                      ${escapeHtml(s.platformDisplayName)} · ${formatMins(Math.max(1, Math.round(s.durationSeconds / 60)))} · ${s.sessionDate}
                    </div>
                  </div>
                  <button class="icon-btn del-session" data-id="${escapeHtml(s.id)}" title="Delete session">Del</button>
                </div>`
                    )
                    .join('')
                : '<div style="font-size:11px;color:var(--muted);">No tracked or manual sessions yet.</div>'
            }
          </div>

          <div class="btn-row">
            <button id="btn-sync-now" class="btn btn-primary">Sync Dashboard (${unsyncedCount})</button>
            <button id="btn-clear-ext" class="btn btn-danger">Delete Tracked History</button>
          </div>

          <div class="field" style="border-top:1px solid var(--border);padding-top:8px;">
            <label for="goal-input">Daily Goal (minutes) & Backend URL</label>
            <div class="btn-row">
              <input id="goal-input" type="number" min="10" max="720" value="${state.dailyGoalMinutes}" style="width:90px;" />
              <input id="api-url-input" value="${escapeHtml(state.apiBaseUrl)}" />
              <button id="btn-save-settings" type="button" class="btn" style="flex:0 0 auto;">Save</button>
            </div>
          </div>

          <div class="field">
            <label for="custom-domain-input">Add Approved Learning Domain</label>
            <div class="btn-row">
              <input id="custom-domain-input" placeholder="e.g. cp-algorithms.com" />
              <button id="btn-add-domain" type="button" class="btn" style="flex:0 0 auto;">Add</button>
            </div>
            ${
              state.customDomains.length > 0
                ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">
                     ${state.customDomains
                       .map(
                         (d) =>
                           `<span class="tag">${escapeHtml(d)} <button type="button" class="icon-btn rm-domain" data-domain="${escapeHtml(d)}">×</button></span>`
                       )
                       .join('')}
                   </div>`
                : ''
            }
          </div>

          ${
            !authEmail
              ? `<form id="login-form" style="display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--border);padding-top:8px;">
                   <div style="font-size:11px;font-weight:600;">Connect PlaceX Backend Account</div>
                   <input id="l-email" type="email" placeholder="student@college.edu" required />
                   <input id="l-pass" type="password" placeholder="Password" required />
                   <button type="submit" class="btn">Sign In to Sync</button>
                 </form>`
              : `<button id="btn-logout" class="btn">Disconnect Backend Account</button>`
          }
        </div>
      `
        : ''
    }

    <div class="disclaimer">
      Active browsing time indicates tab focus on an approved platform—it is not proof of attention or learning.
    </div>
  `;

  // Wire all interactive listeners
  root.querySelectorAll('.tab-btn').forEach((el) => {
    el.addEventListener('click', () => {
      activeTab = (el as HTMLElement).dataset.tab as TabId;
      renderMain(root, data);
    });
  });

  root.querySelectorAll('.period-btn').forEach((el) => {
    el.addEventListener('click', () => {
      reportPeriod = (el as HTMLElement).dataset.period as ReportPeriod;
      renderMain(root, data);
    });
  });

  root.querySelector('#subject-override')?.addEventListener('change', async (e) => {
    await sendMsg({ type: 'OVERRIDE_SUBJECT', category: (e.target as HTMLSelectElement).value });
    toastMsg = 'Subject category updated';
    await refreshAndRender();
  });

  root.querySelector('#btn-pause')?.addEventListener('click', async () => {
    await sendMsg({ type: 'TOGGLE_PAUSE' });
    await refreshAndRender();
  });

  root.querySelector('#btn-disable')?.addEventListener('click', async () => {
    await sendMsg({ type: 'DISABLE_TRACKING' });
    await refreshAndRender();
  });

  root.querySelector('#btn-enable')?.addEventListener('click', async () => {
    await sendMsg({ type: 'ENABLE_TRACKING' });
    await refreshAndRender();
  });

  root.querySelector('#manual-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const topic = (root.querySelector('#m-topic') as HTMLInputElement).value;
    const category = (root.querySelector('#m-cat') as HTMLSelectElement).value;
    const minutes = Number((root.querySelector('#m-mins') as HTMLInputElement).value);
    await sendMsg({ type: 'ADD_MANUAL_SESSION', topic, category, minutes });
    toastMsg = 'Manual study session saved (labelled Manual Entry)';
    activeTab = 'overview';
    await refreshAndRender();
  });

  root.querySelectorAll('.del-session').forEach((el) => {
    el.addEventListener('click', async () => {
      await sendMsg({ type: 'DELETE_SESSION', id: (el as HTMLElement).dataset.id });
      toastMsg = 'Session deleted';
      await refreshAndRender();
    });
  });

  root.querySelector('#btn-clear-ext')?.addEventListener('click', async () => {
    await sendMsg({ type: 'CLEAR_HISTORY', scope: 'extension' });
    toastMsg = 'Tracked extension history cleared';
    await refreshAndRender();
  });

  root.querySelector('#btn-export-json')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), sessions }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'placex-learning-sessions.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  root.querySelector('#btn-save-settings')?.addEventListener('click', async () => {
    const dailyGoalMinutes = Number((root.querySelector('#goal-input') as HTMLInputElement).value);
    const apiBaseUrl = (root.querySelector('#api-url-input') as HTMLInputElement).value;
    await sendMsg({ type: 'UPDATE_SETTINGS', dailyGoalMinutes, apiBaseUrl });
    toastMsg = 'Goal & API settings saved';
    await refreshAndRender();
  });

  root.querySelector('#btn-add-domain')?.addEventListener('click', async () => {
    const domain = (root.querySelector('#custom-domain-input') as HTMLInputElement).value;
    const res = await sendMsg({ type: 'ADD_CUSTOM_DOMAIN', domain });
    toastMsg = res.ok ? `Approved ${domain}` : res.error || 'Invalid domain';
    await refreshAndRender();
  });

  root.querySelectorAll('.rm-domain').forEach((el) => {
    el.addEventListener('click', async () => {
      await sendMsg({ type: 'REMOVE_CUSTOM_DOMAIN', domain: (el as HTMLElement).dataset.domain });
      await refreshAndRender();
    });
  });

  root.querySelector('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (root.querySelector('#l-email') as HTMLInputElement).value;
    const password = (root.querySelector('#l-pass') as HTMLInputElement).value;
    const res = await sendMsg({ type: 'LOGIN_BACKEND', email, password });
    toastMsg = res.ok ? 'Signed into PlaceX backend' : res.error || 'Login failed';
    await refreshAndRender();
  });

  root.querySelector('#btn-logout')?.addEventListener('click', async () => {
    await sendMsg({ type: 'LOGOUT_BACKEND' });
    toastMsg = 'Disconnected backend account';
    await refreshAndRender();
  });

  root.querySelector('#btn-sync-now')?.addEventListener('click', async () => {
    const res = await sendMsg<{ ok: boolean; syncedCount?: number; error?: string }>({ type: 'SYNC_TO_BACKEND' });
    toastMsg = res.ok ? `Synced ${res.syncedCount ?? 0} session(s) to PlaceX Dashboard` : res.error || 'Sync failed';
    await refreshAndRender();
  });
}

async function refreshAndRender(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;
  const data = await sendMsg<PopupPayload>({ type: 'GET_POPUP_DATA' });
  if (!data?.ok) {
    root.innerHTML = `<div class="card">Unable to connect to extension service worker.</div>`;
    return;
  }
  if (!data.state.consentGiven) {
    renderOptIn(root);
  } else {
    renderMain(root, data);
  }
}

void refreshAndRender();
