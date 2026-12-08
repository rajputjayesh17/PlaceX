# PlaceX Active Learning Tracker — Chrome Extension (Manifest V3)

Privacy-first Chrome Extension that measures active browsing time on approved educational platforms and synchronizes sessions with your PlaceX / PlacementIQ dashboard.

> **Transparency Notice:** Active browsing time measures tab focus on an approved learning platform—it is **not** proof of attention or learning.

---

## Privacy & Security Architecture

- **Explicit Opt-In:** Nothing tracks until the student explicitly clicks **Enable Active Learning Tracker**.
- **Minimal MV3 Permissions:** Requests only `tabs`, `idle`, `storage`, and `alarms`. Does **not** inject `<all_urls>` content scripts, does **not** read page DOM inputs, and never collects keystrokes, passwords, messages, or unrelated browsing history.
- **Allowlist-Only Recording:** Non-allowlisted URLs are evaluated in memory and immediately discarded without storing domains or URLs.
- **Pause Conditions:** Automatically pauses when changing tabs, leaving an approved domain, closing the tab, losing browser window focus, becoming idle/locked (`60s` detection), or toggling Pause/Disable.
- **Full Deletion Control:** Delete tracked extension history from the popup (`Delete Tracked History`) or from the PlaceX Dashboard (`Learning Tracker`), removing local and synced extension records while keeping manual entries intact.

---

## Supported Platforms

- **Built-In Allowlist:** LeetCode, GeeksforGeeks, Codeforces, Coursera, Udemy, NPTEL (`nptel.ac.in`, `swayam.gov.in`), ExusSkills, and GitHub.
- **Custom Domains:** Students can approve additional learning domains (e.g. `cp-algorithms.com`, `developer.mozilla.org`) from **History & Sync**.

---

## Build & Local Chrome Installation Instructions

### 1. Build the Extension Bundle

From `d:\Program Files\PlaceX\extension`:

```bash
npm install
npm run build
```

This outputs the production Manifest V3 extension package to `extension/dist/` (`manifest.json`, `background.js`, `popup.html`, `assets/*`, and `icons/*.png`).

### 2. Load Unpacked in Google Chrome

1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the **`d:\Program Files\PlaceX\extension\dist`** folder (not the `extension/` root).
5. Pin **PlaceX Active Learning Tracker** to the Chrome toolbar so you can see the live status badge (`ON`, `PAUSE`, `IDLE`, `OFF`).

### 3. Synchronize with PlaceX Dashboard

- **Option A — Live Backend Sync (Recommended when running `backend/` + Supabase):**
  1. Start the PlaceX backend (`npm run dev` in `backend/`, listening on `http://localhost:4000`).
  2. Open the extension popup -> **History & Sync** -> sign in with your PlaceX student email/password -> click **Sync Dashboard**.
- **Option B — Offline / Demo Dashboard Import:**
  1. In the extension popup -> **History & Sync**, click **Export JSON** to download `placex-learning-sessions.json`.
  2. Open the PlaceX web app (`/learning`) and click **Import Extension JSON**.

---

## Scripts

```bash
npm run dev     # Watch build into dist/
npm run build   # Typecheck + Vite MV3 bundle
npm run lint    # ESLint checks
npm run test    # Run Vitest unit & sync tests
```
