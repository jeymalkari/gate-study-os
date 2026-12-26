/* ==========================================================================
   GATE Study OS — GitHub Commit Sync Engine + Offline JSON/HTML Exporters
   Stores your Fine-Grained PAT strictly in local browser storage (never pushed).
   ========================================================================== */

window.StudySync = (() => {
  'use strict';

  const D = window.StudyData;

  function loadConfig() {
    try {
      const raw = localStorage.getItem(D.GH_CFG_KEY);
      if (raw) {
        return Object.assign(
          { owner: '', repo: '', branch: 'main', path: 'study-data.json', token: '', lastSha: '', lastSyncedAt: 0 },
          JSON.parse(raw)
        );
      }
    } catch (_) {}
    return { owner: '', repo: '', branch: 'main', path: 'study-data.json', token: '', lastSha: '', lastSyncedAt: 0 };
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(D.GH_CFG_KEY, JSON.stringify(cfg));
      return true;
    } catch (_) {
      return false;
    }
  }

  function isConfigured(cfg = loadConfig()) {
    return !!(cfg.owner && cfg.repo && cfg.token && cfg.path);
  }

  // UTF-8 safe Base64 encode/decode for GitHub Contents API
  function toBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function fromBase64(b64) {
    const clean = String(b64 || '').replace(/\s/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function apiUrl(cfg) {
    const cleanPath = cfg.path.replace(/^\/+/, '');
    return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cleanPath}`;
  }

  function apiHeaders(cfg) {
    return {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    };
  }

  async function fetchRemoteFile(cfg) {
    const url = `${apiUrl(cfg)}?ref=${encodeURIComponent(cfg.branch || 'main')}&_t=${Date.now()}`;
    const res = await fetch(url, { method: 'GET', headers: apiHeaders(cfg) });
    if (res.status === 404) return { exists: false, sha: '', data: null };
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `GitHub GET failed (${res.status})`);
    }
    const json = await res.json();
    const decoded = fromBase64(json.content || '');
    const data = JSON.parse(decoded);
    return { exists: true, sha: json.sha, data };
  }

  async function pushToGitHub(state, force = false) {
    const cfg = loadConfig();
    if (!isConfigured(cfg)) {
      throw new Error('Configure GitHub Username, Repo, and Fine-Grained PAT first.');
    }

    // Check remote SHA & timestamp to protect against accidental overwrite
    const remote = await fetchRemoteFile(cfg);
    if (!force && remote.exists && cfg.lastSha && remote.sha !== cfg.lastSha) {
      const remoteTs = remote.data?.updatedAt || 0;
      if (remoteTs > (cfg.lastSyncedAt || 0)) {
        return {
          ok: false,
          conflict: true,
          remoteTime: new Date(remoteTs).toLocaleString(),
          remoteSha: remote.sha
        };
      }
    }

    const nowStr = `${D.getLocalDateStr()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const payload = {
      message: `Sync GATE Study OS (${nowStr})`,
      content: toBase64(JSON.stringify(state, null, 2)),
      branch: cfg.branch || 'main'
    };
    if (remote.exists && remote.sha) payload.sha = remote.sha;

    const res = await fetch(apiUrl(cfg), {
      method: 'PUT',
      headers: apiHeaders(cfg),
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `GitHub commit failed (${res.status})`);
    }

    const out = await res.json();
    cfg.lastSha = out.content?.sha || '';
    cfg.lastSyncedAt = Date.now();
    saveConfig(cfg);
    return { ok: true, sha: cfg.lastSha, syncedAt: cfg.lastSyncedAt };
  }

  async function pullFromGitHub() {
    const cfg = loadConfig();
    if (!isConfigured(cfg)) {
      throw new Error('Configure GitHub Username, Repo, and Fine-Grained PAT first.');
    }
    const remote = await fetchRemoteFile(cfg);
    if (!remote.exists || !remote.data) {
      throw new Error(`File "${cfg.path}" not found in ${cfg.owner}/${cfg.repo}. Push from your first device to create it.`);
    }
    if (!Array.isArray(remote.data.subjects) || !Array.isArray(remote.data.topics)) {
      throw new Error('Remote JSON file does not match Study OS schema.');
    }
    cfg.lastSha = remote.sha;
    cfg.lastSyncedAt = Date.now();
    saveConfig(cfg);
    return { ok: true, data: remote.data, syncedAt: cfg.lastSyncedAt };
  }

  // Offline File Download Helpers
  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function exportJson(state) {
    const today = D.getLocalDateStr();
    triggerDownload(`gate-study-os-backup-${today}.json`, JSON.stringify(state, null, 2), 'application/json');
  }

  function exportHtmlReport(state) {
    const st = D.computeStats(state);
    const today = D.getLocalDateStr();
    const esc = D.esc;

    const phaseRows = D.PHASES.map(p => {
      const pm = D.getPhaseMetrics(state, p.id);
      return `<tr><td><strong>${esc(p.label)}</strong></td><td>${esc(p.range)}</td><td>${esc(p.focus)}</td><td>${pm.done}/${pm.total}</td><td>${pm.doneStages}/${pm.totalStages} (${pm.pct}%)</td></tr>`;
    }).join('');

    const subjRows = state.subjects.map(s => {
      const tops = state.topics.filter(t => t.subjectId === s.id);
      const done = tops.filter(t => t.status === 'Completed').length;
      const pct = tops.length ? Math.round((done / tops.length) * 100) : 0;
      return `<tr><td>${esc(s.phase)}</td><td>${esc(s.name)}</td><td>${esc(s.book || '—')}</td><td>${done}/${tops.length}</td><td>${pct}%</td></tr>`;
    }).join('');

    const mockRows = state.mocks.length
      ? state.mocks.map(m => `<tr><td>${esc(m.date)}</td><td>${esc(m.name)}</td><td>${esc(m.kind)}</td><td><strong>${m.score}/${m.max}</strong></td><td>-${m.neg || 0}</td></tr>`).join('')
      : '<tr><td colspan="5">No mock tests logged yet.</td></tr>';

    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>GATE Study OS Report — ${today}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;max-width:940px;margin:28px auto;padding:0 20px;color:#0f172a;line-height:1.5}
  h1,h2{margin:18px 0 8px} table{width:100%;border-collapse:collapse;margin:10px 0 20px}
  th,td{border:1px solid #cbd5e1;padding:7px 10px;text-align:left;font-size:13px}
  th{background:#f1f5f9;font-size:12px;text-transform:uppercase}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
  .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#f8fafc}
  @media print{body{margin:0}}
</style></head>
<body>
  <h1>GATE EC AIR &lt;100 + Systems Progress Report</h1>
  <p>Generated: <strong>${today}</strong> · Engineer: <strong>${esc(state.settings.userName)}</strong> · Journey: ${esc(state.settings.startDate)} → ${esc(state.settings.targetDate)}</p>
  <div class="kpis">
    <div class="kpi"><strong>Overall Mastery</strong><br>${st.overallPct}% (${st.doneStages}/${st.totalStages} stages)</div>
    <div class="kpi"><strong>Study Hours</strong><br>${st.totalHours} hrs (${st.avgDailyMin}m/active day)</div>
    <div class="kpi"><strong>Study Streak</strong><br>${st.currentStreak}d current (Best: ${st.longestStreak}d)</div>
    <div class="kpi"><strong>Software &amp; Mocks</strong><br>DSA: ${st.dsaCount}/300 · Best Mock: ${st.bestMock !== null ? st.bestMock : '—'}</div>
  </div>
  <h2>8-Phase Journey Roadmap</h2>
  <table><thead><tr><th>Phase</th><th>Window</th><th>Focus</th><th>Topics Done</th><th>4-Stage Progress</th></tr></thead><tbody>${phaseRows}</tbody></table>
  <h2>Subject-Wise Breakdown</h2>
  <table><thead><tr><th>Phase</th><th>Subject</th><th>Reference</th><th>Topics Done</th><th>%</th></tr></thead><tbody>${subjRows}</tbody></table>
  <h2>GATE Mock Test History</h2>
  <table><thead><tr><th>Date</th><th>Test</th><th>Type</th><th>Score</th><th>Neg. Lost</th></tr></thead><tbody>${mockRows}</tbody></table>
</body></html>`;

    triggerDownload(`gate-progress-report-${today}.html`, html, 'text/html');
  }

  return {
    loadConfig, saveConfig, isConfigured,
    pushToGitHub, pullFromGitHub,
    exportJson, exportHtmlReport
  };
})();