/* ==========================================================================
   xfvizzy — GATE Study OS Main Application Controller
   Wires all 8 views, Day-by-Day Must-Do Planner, 4-Stage Topic Audit,
   Daily Calendar, DSA, GATE Rank Engine, Notes/Journal, Pomodoro Timer,
   6 Themes, Unified PC/Mobile Sidebar, PWA Install & Auto GitHub Sync.
   ========================================================================== */

(() => {
  'use strict';

  const D = window.StudyData;
  const S = window.StudySync;
  const C = window.StudyCharts;
  const P = window.StudyPlanner;
  const $ = (id) => document.getElementById(id);

  const THEMES = ['midnight-cobalt', 'pastel-aurora', 'sunset-cobalt', 'editorial-mist', 'obsidian-emerald', 'midnight-gold'];
  const THEME_META_BG = {
    'midnight-cobalt': '#030407',
    'pastel-aurora': '#8db9f0',
    'sunset-cobalt': '#030407',
    'editorial-mist': '#f6f8fc',
    'obsidian-emerald': '#050a08',
    'midnight-gold': '#05060b'
  };
  const VIEW_TITLES = {
    dashboard: 'Dashboard & Journey',
    daily: 'Daily Progress Tracker',
    subjects: 'Full Syllabus & Software Spine',
    gate: 'GATE Rank Engine',
    notes: 'Notes & Personal Journal',
    analytics: 'Analytics & Reports',
    focus: 'Pomodoro, Revisions & Goals',
    settings: 'Themes & GitHub Sync'
  };

  let state = D.loadState();
  let currentView = 'dashboard';
  let selectedDate = D.getLocalDateStr();
  let calYear = D.parseLocalDate(selectedDate).getFullYear();
  let calMonth = D.parseLocalDate(selectedDate).getMonth();
  let activeNoteId = state.notes[0]?.id || null;
  let noteEditorMode = 'split';
  let openSubjectIds = new Set(state.subjects.filter(s => s.phase === 'P1').map(s => s.id));
  let pendingConfirmFn = null;

  // Auto-Sync State
  let autoPushTimer = null;
  let suppressAutoPush = false;

  // Helpers
  const getSubject = (id) => state.subjects.find(s => s.id === id);
  const getTopic = (id) => state.topics.find(t => t.id === id);
  const isMobileViewport = () => window.innerWidth <= 860;

  const ensureDayLog = (ds) => {
    if (!state.dailyLogs[ds]) {
      state.dailyLogs[ds] = {
        targetMin: state.settings.dailyTargetMin || 180,
        examPause: false,
        entries: [],
        achievements: [],
        reflection: '',
        mood: ''
      };
    }
    return state.dailyLogs[ds];
  };

  function scheduleAutoPush() {
    if (suppressAutoPush || !S.isConfigured() || !navigator.onLine) return;
    clearTimeout(autoPushTimer);
    autoPushTimer = setTimeout(async () => {
      try {
        const res = await S.pushToGitHub(state, false);
        if (res.ok) renderChrome();
      } catch (_) {}
    }, 5000);
  }

  function persist() {
    if (!suppressAutoPush) state.updatedAt = Date.now();
    if (!D.saveState(state)) showToast('Storage quota warning — export a JSON backup.');
    scheduleAutoPush();
  }

  function addActivity(text) {
    state.activities.unshift({ id: D.uid('act'), ts: Date.now(), text });
    if (state.activities.length > 35) state.activities.length = 35;
  }

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toastWrap').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.22s ease';
      setTimeout(() => el.remove(), 240);
    }, 2600);
  }

  function openModal(id) { $(id)?.classList.add('open'); }
  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
    pendingConfirmFn = null;
  }
  function openConfirm(title, message, onConfirm) {
    $('confirmTitle').textContent = title;
    $('confirmMessage').textContent = message;
    pendingConfirmFn = onConfirm;
    openModal('modal-confirm');
  }

  // Unified Sidebar Toggle (Works on Both PC & Phone)
  function setSidebarOpen(open) {
    if (isMobileViewport()) {
      $('sidebar').classList.toggle('open', open);
      $('sidebarBackdrop').classList.toggle('open', open);
    } else {
      document.body.classList.toggle('sidebar-collapsed', !open);
    }
  }

  function toggleSidebar() {
    if (isMobileViewport()) {
      setSidebarOpen(!$('sidebar').classList.contains('open'));
    } else {
      setSidebarOpen(document.body.classList.contains('sidebar-collapsed'));
    }
  }

  // Theme & Navigation
  function applyTheme(themeId) {
    const valid = THEMES.includes(themeId) ? themeId : 'midnight-cobalt';
    document.documentElement.setAttribute('data-theme', valid);
    state.settings.theme = valid;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_META_BG[valid] || '#030407');
    document.querySelectorAll('.theme-card').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.setTheme === valid);
    });
  }

  function switchView(viewId) {
    if (!viewId) return;
    currentView = viewId;
    document.querySelectorAll('.view-section').forEach(s => s.classList.toggle('active', s.id === `view-${viewId}`));
    document.querySelectorAll('.nav-btn[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
    document.querySelectorAll('.mob-btn[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === viewId));
    $('topbarTitle').textContent = VIEW_TITLES[viewId] || 'Dashboard';
    if (isMobileViewport()) setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderActiveView();
  }

  // Populate Dropdowns
  function populatePhaseAndTrackSelects() {
    const phaseOpts = D.PHASES.map(p => `<option value="${p.id}">${D.esc(p.label)} (${D.esc(p.range)})</option>`).join('');
    const trackOpts = D.TRACKS.map(t => `<option value="${t.id}">${D.esc(t.name)}</option>`).join('');

    if ($('sfPhase')) $('sfPhase').innerHTML = phaseOpts;
    if ($('sfTrack')) $('sfTrack').innerHTML = trackOpts;

    [['subjPhaseFilter', 'All Phases (1–8)'], ['analyticsPhaseFilter', 'All Phases']].forEach(([id, lbl]) => {
      const el = $(id);
      if (!el) return;
      const prev = el.value;
      el.innerHTML = `<option value="ALL">${lbl}</option>${phaseOpts}`;
      if (prev && [...el.options].some(o => o.value === prev)) el.value = prev;
    });

    const tf = $('subjTrackFilter');
    if (tf) {
      const prev = tf.value;
      tf.innerHTML = `<option value="ALL">All Tracks (GATE / Software / Lab)</option>${trackOpts}`;
      if (prev && [...tf.options].some(o => o.value === prev)) tf.value = prev;
    }
  }

  function populateSubjectDropdown(el, includeNone = false, noneLbl = 'General / Unlinked') {
    if (!el) return;
    const prev = el.value;
    let html = includeNone ? `<option value="">${D.esc(noneLbl)}</option>` : '';
    D.PHASES.forEach(p => {
      const subs = state.subjects.filter(s => s.phase === p.id);
      if (subs.length) {
        html += `<optgroup label="${D.esc(p.label)} · ${D.esc(p.range)}">`;
        subs.forEach(s => { html += `<option value="${D.esc(s.id)}">${D.esc(s.name)}</option>`; });
        html += `</optgroup>`;
      }
    });
    el.innerHTML = html;
    if (prev && [...el.options].some(o => o.value === prev)) el.value = prev;
  }

  function populateTopicDropdown(el, subjectId, includeNone = true) {
    if (!el) return;
    const prev = el.value;
    const list = subjectId ? state.topics.filter(t => t.subjectId === subjectId) : state.topics;
    el.innerHTML = (includeNone ? '<option value="">None / Custom</option>' : '') +
      list.map(t => `<option value="${D.esc(t.id)}">${D.esc(t.title)}</option>`).join('');
    if (prev && [...el.options].some(o => o.value === prev)) el.value = prev;
  }

  // Global Badges & Sync Status
  function renderChrome() {
    const st = D.computeStats(state);
    const today = D.getLocalDateStr();
    const tm = D.getDayMetrics(state, today);
    $('topbarDate').textContent = today;
    $('badgeTodayTasks').textContent = `${tm.completed}/${tm.total}`;
    $('badgeTopicsCount').textContent = st.totalTopics;
    $('badgeMocksCount').textContent = state.mocks.length;
    $('badgeRevDue').textContent = st.dueRevs.length;

    const cfg = S.loadConfig();
    if (S.isConfigured(cfg)) {
      const timeTxt = cfg.lastSyncedAt
        ? new Date(cfg.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'ready';
      $('sidebarSyncStatus').innerHTML = `<span class="live-dot"></span> ${D.esc(cfg.repo)} (${timeTxt})`;
    } else {
      $('sidebarSyncStatus').textContent = 'Offline local mode';
    }
  }

  // ==================== 1. DASHBOARD & JOURNEY ====================
  function renderDashboard() {
    const st = D.computeStats(state);
    const today = D.getLocalDateStr();
    const tm = D.getDayMetrics(state, today);
    const startStr = state.settings.startDate || '2027-01-04';
    const targetStr = state.settings.targetDate || '2028-12-31';

    const isFriday = D.parseLocalDate(today).getDay() === 5;
    $('fridayRecallBanner').style.display = isFriday ? 'flex' : 'none';

    const hr = new Date().getHours();
    const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    $('dashGreeting').textContent = `${greet}, ${state.settings.userName || 'Engineer'}`;
    $('dashDateBadge').textContent = D.formatPrettyDate(today);
    $('dashStreakBadge').textContent = `${st.currentStreak} day streak`;

    const daysToStart = D.daysBetween(today, startStr);
    const daysToEnd = D.daysBetween(today, targetStr);
    $('dashCountdownBadge').textContent = daysToStart > 0
      ? `Starts in ${daysToStart}d (${startStr})`
      : daysToEnd >= 0
        ? `${daysToEnd}d left to Dec 31, 2028`
        : '2027–2028 Window Complete';

    $('dashQuote').textContent = D.QUOTES[D.parseLocalDate(today).getDate() % D.QUOTES.length];

    const circ = 2 * Math.PI * 42;
    $('dashOverallRing').setAttribute('stroke-dashoffset', (circ * (1 - st.overallPct / 100)).toFixed(2));
    $('dashOverallPctText').textContent = `${st.overallPct}%`;
    $('dashOverallSub').textContent = `${st.completedTopics} of ${st.totalTopics} topics completed`;
    $('dashStageSub').textContent = `${st.doneStages} / ${st.totalStages} verification stages`;
    $('dashDsaSub').textContent = `DSA: ${st.dsaCount} / 300 solved`;

    const targetPct = tm.target ? Math.min(100, Math.round((tm.minutes / tm.target) * 100)) : 0;
    const dsaPct = Math.min(100, Math.round((st.dsaCount / 300) * 100));
    $('dashKpiGrid').innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Today's Study Target <span class="badge badge-accent">${targetPct}%</span></div>
        <div class="stat-value">${tm.minutes}m <span class="text-sm text-muted fw-600">/ ${tm.target}m</span></div>
        <div class="progress-track"><div class="progress-fill ${targetPct >= 100 ? 'success' : ''}" style="width:${targetPct}%"></div></div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Today's Tasks</div>
        <div class="stat-value">${tm.completed} <span class="text-sm text-muted fw-600">/ ${tm.total}</span></div>
        <div class="stat-meta">${tm.total - tm.completed} remaining · ${tm.examPause ? 'Exam Pause ON' : 'Active Day'}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Software Spine (DSA) <span class="badge badge-purple">${dsaPct}%</span></div>
        <div class="stat-value">${st.dsaCount} <span class="text-sm text-muted fw-600">/ 300</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${dsaPct}%;background:var(--purple);"></div></div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Streak &amp; Best Mock</div>
        <div class="stat-value">${st.currentStreak}d <span class="text-sm text-muted fw-600">best ${st.longestStreak}d</span></div>
        <div class="stat-meta">${st.totalHours}h total · Best Mock: ${st.bestMock !== null ? st.bestMock + '/100' : '—'}</div>
      </div>
    `;

    $('dashJourneyGrid').innerHTML = D.PHASES.map(p => {
      const pm = D.getPhaseMetrics(state, p.id);
      const isCurrent = today >= p.start && today <= p.end;
      const isNextUp = today < startStr && p.id === 'P1';
      return `
        <div class="phase-card ${isCurrent || isNextUp ? 'is-current' : ''}" data-open-phase="${p.id}">
          <div class="row-between">
            <span class="fw-700">${D.esc(p.label)}</span>
            <span class="badge ${pm.pct === 100 ? 'badge-success' : isCurrent || isNextUp ? 'badge-accent' : 'badge-neutral'}">${pm.pct}%</span>
          </div>
          <div class="text-sm text-muted mono">${D.esc(p.range)}</div>
          <div class="text-sm" style="flex:1;">${D.esc(p.focus)}</div>
          <div class="progress-track" style="height:6px;"><div class="progress-fill ${pm.pct === 100 ? 'success' : ''}" style="width:${pm.pct}%"></div></div>
          <div class="text-sm text-muted">${pm.done}/${pm.total} topics · ${pm.doneStages}/${pm.totalStages} checks</div>
        </div>
      `;
    }).join('');

    $('dashTodayMeta').textContent = `${tm.completed}/${tm.total} done · ${tm.minutes}m logged`;
    const entries = state.dailyLogs[today]?.entries || [];
    $('dashTodayList').innerHTML = entries.length ? entries.map(e => {
      const sub = getSubject(e.subjectId);
      const cls = e.status === 'Completed' ? 'badge-success' : e.status === 'In Progress' ? 'badge-warn' : 'badge-neutral';
      return `
        <div class="item-row">
          <div class="row-between">
            <div class="item-title">${D.esc(e.title)}</div>
            <div class="row" style="gap:6px;">
              <span class="badge ${cls}">${D.esc(e.status)}</span>
              <button class="btn btn-sm" type="button" data-cycle-daily="${D.esc(e.id)}" data-date="${today}">Next</button>
            </div>
          </div>
          <div class="item-meta">${sub ? `<span class="badge badge-accent">${D.esc(sub.name)}</span>` : ''}<span>${e.minutes || 0}m</span><span>${e.percent || 0}%</span></div>
        </div>`;
    }).join('') : `<div class="empty-state">No tasks logged today. Click <strong>+ Add</strong> to plan your PW Pi / DSA / Lab block.</div>`;

    $('dashSectionProgress').innerHTML = D.TRACKS.map(tr => {
      const sIds = new Set(state.subjects.filter(s => s.track === tr.id).map(s => s.id));
      const tTops = state.topics.filter(t => sIds.has(t.subjectId));
      const totalSt = tTops.length * 4;
      const doneSt = tTops.reduce((sum, t) => sum + (t.stages?.s1 ? 1 : 0) + (t.stages?.s2 ? 1 : 0) + (t.stages?.s3 ? 1 : 0) + (t.stages?.s4 ? 1 : 0), 0);
      const pct = totalSt ? Math.round((doneSt / totalSt) * 100) : 0;
      return `
        <div>
          <div class="row-between text-sm" style="margin-bottom:3px;">
            <span class="fw-600">${D.esc(tr.name)}</span>
            <span class="text-muted">${doneSt}/${totalSt} stages (${pct}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${tr.color};"></div></div>
        </div>`;
    }).join('');

    $('dashRevList').innerHTML = st.dueRevs.length ? st.dueRevs.slice(0, 5).map(t => {
      const sub = getSubject(t.subjectId);
      return `
        <div class="item-row" style="padding:10px 12px;">
          <div class="row-between">
            <div class="fw-600 text-sm">${D.esc(t.title)}</div>
            <button class="btn btn-sm" type="button" data-mark-revised="${D.esc(t.id)}">Mark Revised</button>
          </div>
          <div class="item-meta"><span>${sub ? D.esc(sub.name) : ''}</span><span class="badge badge-warn">${D.esc(t.revision)}</span></div>
        </div>`;
    }).join('') : `<div class="empty-state">No topics due for revision right now.</div>`;

    $('dashActivityList').innerHTML = state.activities.length ? state.activities.slice(0, 6).map(a => {
      const d = new Date(a.ts);
      const ts = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      return `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--border);font-size:13px;"><span style="min-width:0;overflow-wrap:anywhere;">${D.esc(a.text)}</span><span class="text-sm text-muted" style="white-space:nowrap;">${D.esc(ts)}</span></div>`;
    }).join('') : `<div class="empty-state">Activity log is empty.</div>`;
  }

  // ==================== 2. DAILY TRACKER & CALENDAR ====================
  function renderCalendar() {
    const first = new Date(calYear, calMonth, 1);
    const days = new Date(calYear, calMonth + 1, 0).getDate();
    const startDow = first.getDay();
    const today = D.getLocalDateStr();
    $('calMonthLabel').textContent = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    let html = '<div class="cal-cell empty"></div>'.repeat(startDow);
    for (let d = 1; d <= days; d++) {
      const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const m = D.getDayMetrics(state, ds);
      const cls = ['cal-cell'];
      if (m.status === 'done') cls.push('status-done');
      else if (m.status === 'partial') cls.push('status-partial');
      else if (m.status === 'exam') cls.push('status-exam');
      if (ds === today) cls.push('is-today');
      if (ds === selectedDate) cls.push('is-selected');
      html += `<button type="button" class="${cls.join(' ')}" data-select-date="${ds}" title="${ds}: ${m.minutes}m, ${m.completed}/${m.total}"><span>${d}</span>${m.status !== 'none' ? '<span class="cal-dot"></span>' : ''}</button>`;
    }
    $('calDaysGrid').innerHTML = html;
  }

  function renderSelectedDay() {
    const m = D.getDayMetrics(state, selectedDate);
    const log = state.dailyLogs[selectedDate] || { targetMin: state.settings.dailyTargetMin || 180, examPause: false, entries: [], achievements: [], reflection: '', mood: '' };

    $('selectedDateHeading').textContent = D.formatPrettyDate(selectedDate);
    $('selectedDateSummary').textContent = `${m.minutes} min logged · ${m.completed}/${m.total} tasks completed${m.examPause ? ' · College Exam Pause' : ''}`;
    $('achDateLabel').textContent = selectedDate;
    $('reflDateLabel').textContent = selectedDate;
    $('dayTargetInput').value = log.targetMin || state.settings.dailyTargetMin || 180;
    $('dayExamPauseToggle').checked = !!log.examPause;

    const tPct = m.target ? Math.min(100, Math.round((m.minutes / m.target) * 100)) : 0;
    $('dayTimeVal').textContent = `${m.minutes}m`;
    $('dayTimeBar').style.width = `${tPct}%`;
    $('dayCompVal').textContent = `${m.avgPct}%`;
    $('dayCompBar').style.width = `${m.avgPct}%`;
    $('dayCountsVal').textContent = `${m.completed} / ${m.total}`;
    $('dayStatusLabel').textContent = m.status === 'done' ? 'Target Met' : m.status === 'partial' ? 'Partial Progress' : m.status === 'exam' ? 'Exam Pause (Protected)' : 'No activity';

    $('dayReflectionInput').value = log.reflection || '';
    $('reflMoodSelect').value = log.mood || '';

    const achs = log.achievements || [];
    $('achList').innerHTML = achs.length ? achs.map(a => `
      <div class="row-between" style="padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius-sm);">
        <label class="subtask-item ${a.done ? 'done' : ''}" style="flex:1;cursor:pointer;"><input type="checkbox" ${a.done ? 'checked' : ''} data-toggle-ach="${D.esc(a.id)}"><span>${D.esc(a.text)}</span></label>
        <button class="btn btn-ghost btn-sm" type="button" data-del-ach="${D.esc(a.id)}">&times;</button>
      </div>`).join('') : `<div class="text-sm text-muted">No achievements logged yet.</div>`;

    const entries = log.entries || [];
    $('dailyEntriesList').innerHTML = entries.length ? entries.map(e => {
      const sub = getSubject(e.subjectId), top = getTopic(e.topicId);
      const cls = e.status === 'Completed' ? 'badge-success' : e.status === 'In Progress' ? 'badge-warn' : 'badge-neutral';
      const stHtml = (e.subtasks || []).length ? `<div class="subtask-list">${e.subtasks.map((st, i) => `<label class="subtask-item ${st.done ? 'done' : ''}" style="cursor:pointer;"><input type="checkbox" ${st.done ? 'checked' : ''} data-toggle-subtask="${D.esc(e.id)}" data-st-idx="${i}"><span>${D.esc(st.text)}</span></label>`).join('')}</div>` : '';
      return `
        <div class="item-row">
          <div class="row-between">
            <div class="item-title">${D.esc(e.title)}</div>
            <div class="row" style="gap:6px;">
              <span class="badge ${cls}">${D.esc(e.status)}</span>
              <button class="btn btn-sm" type="button" data-edit-daily="${D.esc(e.id)}">Edit</button>
              <button class="btn btn-sm btn-danger" type="button" data-del-daily="${D.esc(e.id)}">Del</button>
            </div>
          </div>
          <div class="item-meta">
            ${sub ? `<span class="badge badge-accent">${D.esc(sub.name)}</span>` : ''}
            ${top ? `<span class="badge badge-purple">${D.esc(top.title)}</span>` : ''}
            <span class="fw-600">${e.minutes || 0} min</span>
            <span>${e.percent || 0}%</span>
          </div>
          <div class="progress-track" style="height:6px;"><div class="progress-fill ${e.status === 'Completed' ? 'success' : ''}" style="width:${e.percent || 0}%"></div></div>
          ${stHtml}
          ${e.notes ? `<div class="text-sm text-muted">Note: ${D.esc(e.notes)}</div>` : ''}
        </div>`;
    }).join('') : `<div class="empty-state">No entries logged for ${D.esc(selectedDate)} yet. Complete a Must-Do task above or click <strong>+ Add Entry</strong>.</div>`;

    // Auto-Scheduled Must-Do Mission Plan for selectedDate
    if (P && typeof P.getDayPlan === 'function') {
      const plan = P.getDayPlan(state, selectedDate);
      $('dayPlanPhaseBadge').textContent = plan.phaseLabel;
      $('dayPlanWeekBadge').textContent = plan.weekLabel;
      $('dayPlanSummary').textContent = plan.summary;

      const loggedPlanIds = new Set(entries.map(e => e.planId).filter(Boolean));
      $('dayMustDoList').innerHTML = plan.tasks.map(t => {
        const isDone = loggedPlanIds.has(t.id) && entries.some(e => e.planId === t.id && e.status === 'Completed');
        const isLoaded = loggedPlanIds.has(t.id);
        return `
          <div class="item-row" style="background:var(--surface);">
            <div class="row-between">
              <div class="row" style="gap:6px;min-width:0;flex:1;">
                <span class="badge badge-accent">${D.esc(t.tag)}</span>
                <span class="fw-700 text-sm">${D.esc(t.title)}</span>
              </div>
              <div class="row" style="gap:6px;">
                <span class="badge badge-neutral">${t.minutes}m</span>
                ${isDone
                  ? '<span class="badge badge-success">Done ✓</span>'
                  : `<button class="btn btn-sm ${isLoaded ? '' : 'btn-primary'}" type="button" data-complete-plan="${D.esc(t.id)}">${isLoaded ? 'Mark Done ✓' : '✓ Complete'}</button>`}
              </div>
            </div>
            <div class="text-sm text-muted">${D.esc(t.detail)}</div>
          </div>`;
      }).join('');
    }

    // Extra Data Logged on selectedDate (DSA, GATE Mocks, Pomodoro)
    const dayDsa = (state.dsaLogs || []).filter(x => x.date === selectedDate);
    const dayMocks = (state.mocks || []).filter(x => x.date === selectedDate);
    const daySess = (state.sessions || []).filter(x => x.date === selectedDate);
    const extraParts = [];
    if (dayDsa.length) {
      extraParts.push(`<div class="item-row"><div class="fw-700 text-sm">DSA Solved on ${selectedDate} (${dayDsa.length})</div><div class="row" style="gap:6px;">${dayDsa.map(p => `<span class="badge badge-purple">${D.esc(p.title)} (${D.esc(p.diff)})</span>`).join('')}</div></div>`);
    }
    if (dayMocks.length) {
      extraParts.push(`<div class="item-row"><div class="fw-700 text-sm">GATE Mocks Taken on ${selectedDate}</div><div class="row" style="gap:6px;">${dayMocks.map(mk => `<span class="badge badge-success">${D.esc(mk.name)}: ${mk.score}/${mk.max}</span>`).join('')}</div></div>`);
    }
    if (daySess.length) {
      const sMin = daySess.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
      extraParts.push(`<div class="item-row"><div class="fw-700 text-sm">Pomodoro Sessions on ${selectedDate} (${daySess.length} blocks · ${sMin}m)</div></div>`);
    }
    $('dayExtraLogsBox').innerHTML = extraParts.join('');
  }

  // ==================== 3. FULL SYLLABUS & SOFTWARE SPINE ====================
  function filterTopics(subId, q, stF) {
    return state.topics.filter(t => {
      if (t.subjectId !== subId) return false;
      if (stF === 'REV:DUE' && t.revision !== 'Needs Revision') return false;
      else if (stF === 'PRI:High' && t.priority !== 'High') return false;
      else if (stF !== 'ALL' && !stF.includes(':') && t.status !== stF) return false;
      if (q) {
        const sub = getSubject(t.subjectId);
        if (!`${t.title} ${sub?.name || ''} ${sub?.book || ''} ${t.priority}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  function renderSubjects() {
    populatePhaseAndTrackSelects();

    const dsa = state.dsaLogs || [];
    const easy = dsa.filter(x => x.diff === 'Easy').length;
    const med = dsa.filter(x => x.diff === 'Medium').length;
    const hard = dsa.filter(x => x.diff === 'Hard').length;
    const dsaPct = Math.min(100, Math.round((dsa.length / 300) * 100));
    $('dsaCountLabel').textContent = `${dsa.length} / 300 Solved (${dsaPct}%)`;
    $('dsaBreakdownLabel').textContent = `Easy: ${easy} · Med: ${med} · Hard: ${hard}`;
    $('dsaProgressBar').style.width = `${dsaPct}%`;

    $('dsaRecentList').innerHTML = dsa.length ? dsa.slice().reverse().slice(0, 12).map(p => {
      const dc = p.diff === 'Hard' ? 'badge-danger' : p.diff === 'Medium' ? 'badge-warn' : 'badge-success';
      return `
        <div class="row-between" style="padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius-sm);font-size:12px;">
          <div style="min-width:0;flex:1;">
            <span class="fw-600">${D.esc(p.title)}</span>
            <span class="text-muted"> · ${D.esc(p.pattern || p.lang)}</span>
          </div>
          <div class="row" style="gap:5px;">
            <span class="badge ${dc}">${D.esc(p.diff)}</span>
            <button class="btn btn-ghost btn-sm" type="button" data-del-dsa="${D.esc(p.id)}">&times;</button>
          </div>
        </div>`;
    }).join('') : `<div class="text-sm text-muted">No DSA problems logged yet. Aim for 3–4 steady problems/week starting Phase 2.</div>`;

    const caps = state.capstones || [];
    const capsDone = caps.filter(c => c.done).length;
    $('capstoneCountBadge').textContent = `${capsDone} / ${caps.length} Done`;
    $('capstoneList').innerHTML = caps.map(c => `
      <label class="subtask-item ${c.done ? 'done' : ''}" style="padding:7px 9px;border:1px solid var(--border);border-radius:var(--radius-sm);cursor:pointer;">
        <input type="checkbox" ${c.done ? 'checked' : ''} data-toggle-capstone="${D.esc(c.id)}" style="margin-top:3px;accent-color:var(--success);">
        <div style="min-width:0;">
          <div class="fw-600 text-sm">${D.esc(c.title)}</div>
          <div class="text-sm text-muted">${D.esc(c.phase)} · ${D.esc(c.stack)}</div>
        </div>
      </label>`).join('');

    const q = ($('subjSearchInput').value || '').trim().toLowerCase();
    const pF = $('subjPhaseFilter').value;
    const tF = $('subjTrackFilter').value;
    const sF = $('subjStatusFilter').value;

    const subs = state.subjects.filter(s => {
      if (pF !== 'ALL' && s.phase !== pF) return false;
      if (tF !== 'ALL' && s.track !== tF) return false;
      const vt = filterTopics(s.id, q, sF);
      if (sF !== 'ALL') return vt.length > 0;
      return !q || s.name.toLowerCase().includes(q) || (s.book || '').toLowerCase().includes(q) || vt.length > 0;
    });

    if (!subs.length) {
      $('subjectsContainer').innerHTML = `<div class="empty-state">No subjects or topics match your filters.</div>`;
      return;
    }

    $('subjectsContainer').innerHTML = subs.map(s => {
      const all = state.topics.filter(t => t.subjectId === s.id);
      const vis = filterTopics(s.id, q, sF);
      const done = all.filter(t => t.status === 'Completed').length;
      const totalSt = all.length * 4;
      const doneSt = all.reduce((sum, t) => sum + (t.stages?.s1 ? 1 : 0) + (t.stages?.s2 ? 1 : 0) + (t.stages?.s3 ? 1 : 0) + (t.stages?.s4 ? 1 : 0), 0);
      const pct = totalSt ? Math.round((doneSt / totalSt) * 100) : 0;
      const open = openSubjectIds.has(s.id) || q.length > 0 || pF !== 'ALL' || sF !== 'ALL';

      const body = vis.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Topic</th><th>4-Stage Verification (Click to Toggle)</th><th>Status</th><th>Revision</th><th>Target</th><th style="text-align:right;">Actions</th></tr></thead>
        <tbody>${vis.map(t => {
          const st = t.stages || { s1: false, s2: false, s3: false, s4: false };
          const sc = t.status === 'Completed' ? 'badge-success' : t.status === 'In Progress' ? 'badge-warn' : 'badge-neutral';
          const rc = t.revision === 'Mastered' ? 'badge-success' : t.revision === 'Needs Revision' ? 'badge-danger' : t.revision === 'Revised 1x' ? 'badge-accent' : 'badge-neutral';
          return `
            <tr>
              <td>
                <div class="fw-600">${D.esc(t.title)}</div>
                <div class="text-sm text-muted">${t.gate ? 'GATE EC · ' : ''}${D.esc(t.priority)} Priority</div>
              </td>
              <td>
                <div class="stage-group">
                  <button type="button" class="stage-chip ${st.s1 ? 'done' : ''}" data-toggle-stage="${D.esc(t.id)}" data-stage="s1">PW Pi</button>
                  <button type="button" class="stage-chip ${st.s2 ? 'done' : ''}" data-toggle-stage="${D.esc(t.id)}" data-stage="s2">DPP</button>
                  <button type="button" class="stage-chip ${st.s3 ? 'done' : ''}" data-toggle-stage="${D.esc(t.id)}" data-stage="s3">PYQ</button>
                  <button type="button" class="stage-chip ${st.s4 ? 'done' : ''}" data-toggle-stage="${D.esc(t.id)}" data-stage="s4">Lab/Book</button>
                </div>
              </td>
              <td><button type="button" class="badge ${sc}" style="border:none;cursor:pointer;" data-cycle-topic="${D.esc(t.id)}">${D.esc(t.status)}</button></td>
              <td><button type="button" class="badge ${rc}" style="border:none;cursor:pointer;" data-cycle-rev="${D.esc(t.id)}">${D.esc(t.revision || 'None')}</button></td>
              <td class="mono text-sm text-muted">${t.deadline ? D.esc(t.deadline) : '—'}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button class="btn btn-sm" type="button" data-edit-topic="${D.esc(t.id)}">Edit</button>
                <button class="btn btn-sm btn-danger" type="button" data-del-topic="${D.esc(t.id)}">Del</button>
              </td>
            </tr>`;
        }).join('')}</tbody></table></div>` : `<div class="text-sm text-muted">No topics yet. Click <strong>+ Topic</strong> to add one.</div>`;

      return `
        <div class="subject-card ${open ? 'open' : ''}">
          <div class="subject-head" data-toggle-subject="${D.esc(s.id)}">
            <div class="row" style="flex:1;min-width:0;">
              <span style="width:10px;height:10px;border-radius:50%;background:${D.esc(s.color)};flex-shrink:0;"></span>
              <div style="min-width:0;">
                <div class="fw-700">${D.esc(s.name)} <span class="badge badge-neutral">${D.esc(s.phase)}</span></div>
                <div class="text-sm text-muted">${D.esc(s.book || 'Custom source')} · ${done}/${all.length} topics done · ${doneSt}/${totalSt} checks</div>
              </div>
            </div>
            <div class="row" style="gap:10px;">
              <div style="width:108px;">
                <div class="row-between text-sm" style="margin-bottom:2px;"><span class="fw-700">${pct}%</span><span class="text-muted">${doneSt}/${totalSt}</span></div>
                <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${pct}%;background:${D.esc(s.color)};"></div></div>
              </div>
              <button class="btn btn-sm" type="button" data-add-topic-for="${D.esc(s.id)}">+ Topic</button>
              <button class="btn btn-sm" type="button" data-edit-subject="${D.esc(s.id)}">Edit</button>
              <button class="btn btn-sm btn-danger" type="button" data-del-subject="${D.esc(s.id)}">Del</button>
              <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>
          <div class="subject-body">${body}</div>
        </div>`;
    }).join('');
  }

  // ==================== 4. GATE RANK ENGINE ====================
  function renderGateView() {
    const mocks = state.mocks || [];
    const avgScore = mocks.length
      ? (mocks.reduce((s, m) => s + ((Number(m.score) || 0) / Math.max(1, Number(m.max) || 100)) * 100, 0) / mocks.length).toFixed(1)
      : '—';
    const bestScore = mocks.length
      ? Math.max(...mocks.map(m => ((Number(m.score) || 0) / Math.max(1, Number(m.max) || 100)) * 100)).toFixed(1)
      : '—';
    const avgNeg = mocks.length
      ? (mocks.reduce((s, m) => s + (Number(m.neg) || 0), 0) / mocks.length).toFixed(2)
      : '0.00';

    $('gateKpiGrid').innerHTML = `
      <div class="stat-card"><div class="stat-label">Mocks Completed</div><div class="stat-value">${mocks.length} <span class="text-sm text-muted fw-600">/ 45 target</span></div><div class="stat-meta">Peak phase: Oct–Dec 2028</div></div>
      <div class="stat-card"><div class="stat-label">Best Mock Score</div><div class="stat-value">${bestScore}${bestScore !== '—' ? '%' : ''}</div><div class="stat-meta">AIR &lt;100 zone: 68+ · AIR &lt;50: 75+</div></div>
      <div class="stat-card"><div class="stat-label">Average Score / Neg. Lost</div><div class="stat-value">${avgScore}${avgScore !== '—' ? '%' : ''}</div><div class="stat-meta">Avg negative marks lost: -${avgNeg}</div></div>
      <div class="stat-card"><div class="stat-label">Mistake Notebook Entries</div><div class="stat-value">${state.mistakes.length}</div><div class="stat-meta">Revise 3x before Dec 31, 2028</div></div>
    `;

    C.drawMocks($('chartMockContainer'), state);

    $('mockHistoryBody').innerHTML = mocks.length ? mocks.slice().reverse().map(m => {
      const pct = (((Number(m.score) || 0) / Math.max(1, Number(m.max) || 100)) * 100).toFixed(1);
      const cls = pct >= 75 ? 'badge-success' : pct >= 68 ? 'badge-accent' : 'badge-warn';
      return `
        <tr>
          <td class="mono text-sm">${D.esc(m.date)}</td>
          <td><div class="fw-600">${D.esc(m.name)}</div><div class="text-sm text-muted">${D.esc(m.kind)} · Acc ${m.acc || 0}%</div></td>
          <td><span class="badge ${cls}">${m.score}/${m.max} (${pct}%)</span></td>
          <td class="text-sm text-muted">-${m.neg || 0}</td>
          <td style="text-align:right;"><button class="btn btn-ghost btn-sm" type="button" data-del-mock="${D.esc(m.id)}">&times;</button></td>
        </tr>`;
    }).join('') : `<tr><td colspan="5" class="text-muted" style="text-align:center;padding:18px;">No mock tests logged yet.</td></tr>`;

    const mq = ($('mistakeSearchInput').value || '').trim().toLowerCase();
    const mType = $('mistakeTypeFilter').value;
    const filteredM = (state.mistakes || []).filter(ms => {
      if (mType !== 'ALL' && ms.type !== mType) return false;
      if (mq && !`${ms.title} ${ms.fix} ${ms.type}`.toLowerCase().includes(mq)) return false;
      return true;
    });

    $('mistakesList').innerHTML = filteredM.length ? filteredM.slice().reverse().map(ms => {
      const sub = getSubject(ms.subjectId);
      const tc = ms.type === 'Concept Gap' ? 'badge-danger' : ms.type === 'Formula Slip' ? 'badge-warn' : ms.type === 'Time Trap' ? 'badge-purple' : 'badge-accent';
      return `
        <div class="item-row">
          <div class="row-between">
            <div class="row" style="gap:6px;">
              <span class="badge ${tc}">${D.esc(ms.type)}</span>
              ${sub ? `<span class="badge badge-neutral">${D.esc(sub.name)}</span>` : ''}
            </div>
            <button class="btn btn-ghost btn-sm" type="button" data-del-mistake="${D.esc(ms.id)}">&times;</button>
          </div>
          <div class="fw-600">${D.esc(ms.title)}</div>
          <div class="text-sm text-muted" style="white-space:pre-wrap;">Fix: ${D.esc(ms.fix)}</div>
        </div>`;
    }).join('') : `<div class="empty-state">Your Mistake &amp; Derivation Notebook is clean. Log every tricky DPP, PYQ, or mock error here.</div>`;
  }

  // ==================== 5. NOTES & JOURNAL ====================
  function renderNotePreview(md) {
    const box = $('notePreviewBox');
    if (!md.trim()) {
      box.innerHTML = `<div class="text-sm text-muted">Live preview supports ## Headings, - Bullets, and - [ ] Interactive Checklists.</div>`;
      return;
    }
    let html = '', inUl = false;
    md.split('\n').forEach((line, i) => {
      const tr = line.trim();
      if (/^-\s*\[[ xX]\]\s/.test(tr)) {
        if (inUl) { html += '</ul>'; inUl = false; }
        const chk = tr[3].toLowerCase() === 'x';
        html += `<label class="note-check-row ${chk ? 'checked' : ''}"><input type="checkbox" ${chk ? 'checked' : ''} data-note-check-line="${i}"><span>${D.esc(tr.slice(6))}</span></label>`;
      } else if (tr.startsWith('### ')) { if (inUl) { html += '</ul>'; inUl = false; } html += `<h4>${D.esc(tr.slice(4))}</h4>`; }
      else if (tr.startsWith('## ') || tr.startsWith('# ')) { if (inUl) { html += '</ul>'; inUl = false; } html += `<h3>${D.esc(tr.replace(/^#+\s+/, ''))}</h3>`; }
      else if (tr.startsWith('- ') || tr.startsWith('* ')) { if (!inUl) { html += '<ul>'; inUl = true; } html += `<li>${D.esc(tr.slice(2))}</li>`; }
      else { if (inUl) { html += '</ul>'; inUl = false; } if (tr) html += `<p style="margin:4px 0;">${D.esc(line)}</p>`; }
    });
    if (inUl) html += '</ul>';
    box.innerHTML = html;
  }

  function applyNoteMode() {
    const sp = $('noteEditorSplit'), ta = $('noteContentInput'), pv = $('notePreviewBox');
    sp.style.gridTemplateColumns = noteEditorMode === 'split' ? '' : '1fr';
    ta.style.display = noteEditorMode === 'preview' ? 'none' : 'block';
    pv.style.display = noteEditorMode === 'edit' ? 'none' : 'block';
  }

  function renderNotes() {
    populateSubjectDropdown($('notesSubjectFilter'), true, 'All Subjects');
    populateSubjectDropdown($('noteSubjectSelect'), true, 'General / Unlinked');
    const q = ($('notesSearchInput').value || '').trim().toLowerCase();
    const sf = $('notesSubjectFilter').value;
    const pinnedOnly = $('notesPinnedFilterBtn').dataset.active === 'true';

    const list = state.notes
      .filter(n => (!pinnedOnly || n.pinned) && (!sf || sf === 'ALL' || n.subjectId === sf) && (!q || `${n.title} ${n.content}`.toLowerCase().includes(q)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0));

    $('notesListEl').innerHTML = list.length ? list.map(n => {
      const sub = getSubject(n.subjectId);
      return `
        <div class="note-list-item ${n.id === activeNoteId ? 'active' : ''}" data-select-note="${D.esc(n.id)}">
          <div class="row-between" style="margin-bottom:3px;">
            <div class="fw-600 text-sm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${D.esc(n.title || 'Untitled Note')}</div>
            ${n.pinned ? '<span class="badge badge-warn">Pinned</span>' : ''}
          </div>
          <div class="text-sm text-muted">${D.esc(n.date || '')}${sub ? ' · ' + D.esc(sub.name) : ''}</div>
        </div>`;
    }).join('') : `<div class="empty-state">No notes found.</div>`;

    const active = state.notes.find(n => n.id === activeNoteId) || list[0] || null;
    if (active) activeNoteId = active.id;
    $('noteEditorCard').style.opacity = active ? '1' : '0.5';
    if (active) {
      $('noteTitleInput').value = active.title || '';
      $('noteDateInput').value = active.date || D.getLocalDateStr();
      $('noteSubjectSelect').value = active.subjectId || '';
      populateTopicDropdown($('noteTopicSelect'), active.subjectId, true);
      $('noteTopicSelect').value = active.topicId || '';
      $('noteContentInput').value = active.content || '';
      $('notePinBtn').textContent = active.pinned ? 'Unpin' : 'Pin';
      renderNotePreview(active.content || '');
    } else {
      $('noteTitleInput').value = '';
      $('noteContentInput').value = '';
      $('notePreviewBox').innerHTML = '<div class="text-sm text-muted">Create or select a note to start writing.</div>';
    }
    applyNoteMode();

    const jq = ($('journalSearchInput').value || '').trim().toLowerCase();
    const dates = Object.keys(state.dailyLogs).filter(d => {
      const l = state.dailyLogs[d];
      return ((l.reflection || '').trim() || l.mood) && (!jq || `${d} ${l.reflection || ''}`.toLowerCase().includes(jq));
    }).sort((a, b) => b.localeCompare(a));

    $('journalArchiveList').innerHTML = dates.length ? dates.map(d => {
      const l = state.dailyLogs[d], m = D.getDayMetrics(state, d);
      return `
        <div class="item-row">
          <div class="row-between">
            <div class="fw-600">${D.esc(D.formatPrettyDate(d))} <span class="text-sm text-muted mono">(${d})</span></div>
            <div class="row" style="gap:6px;">
              ${l.mood ? `<span class="badge badge-accent">Focus ${D.esc(l.mood)}/5</span>` : ''}
              <span class="badge badge-neutral">${m.minutes}m</span>
              <button class="btn btn-sm" type="button" data-open-journal-date="${d}">Open Day</button>
            </div>
          </div>
          <div style="white-space:pre-wrap;">${D.esc(l.reflection || 'No text.')}</div>
        </div>`;
    }).join('') : `<div class="empty-state">No daily reflections saved yet. Write reflections in the Daily Tracker.</div>`;
  }

  // ==================== 6. ANALYTICS & REPORTS ====================
  function renderAnalytics() {
    populatePhaseAndTrackSelects();
    const st = D.computeStats(state);

    $('analyticsKpiGrid').innerHTML = `
      <div class="stat-card"><div class="stat-label">4-Stage Mastery</div><div class="stat-value">${st.overallPct}%</div><div class="progress-track"><div class="progress-fill success" style="width:${st.overallPct}%"></div></div></div>
      <div class="stat-card"><div class="stat-label">Topics Done / Pending</div><div class="stat-value">${st.completedTopics} <span class="text-sm text-muted fw-600">/ ${st.pendingTopics}</span></div><div class="stat-meta">${st.inProgressTopics} in progress · ${st.doneStages}/${st.totalStages} checks</div></div>
      <div class="stat-card"><div class="stat-label">Total Study Hours</div><div class="stat-value">${st.totalHours}h</div><div class="stat-meta">Daily avg: ${st.avgDailyMin}m (${st.activeDays} active days)</div></div>
      <div class="stat-card"><div class="stat-label">Current / Best Streak</div><div class="stat-value">${st.currentStreak}d <span class="text-sm text-muted fw-600">/ ${st.longestStreak}d</span></div><div class="stat-meta">DSA: ${st.dsaCount}/300 · Mocks: ${state.mocks.length}</div></div>
    `;

    C.drawPie($('chartPieContainer'), state);
    C.drawDaily($('chartDailyContainer'), state);
    C.drawWeekly($('chartWeeklyContainer'), state);
    C.drawMonthly($('chartMonthlyContainer'), state);
    C.drawSubjects($('chartSubjectsContainer'), state, $('analyticsPhaseFilter').value);

    let wMin = 0, wDone = 0, wAct = 0;
    for (let i = 0; i < 7; i++) {
      const m = D.getDayMetrics(state, D.offsetDateStr(-i));
      wMin += m.minutes; wDone += m.completed; if (m.minutes > 0) wAct++;
    }
    $('weeklyReportBox').innerHTML = `
      <div class="row-between"><span>Study Time (vs 20h target)</span><strong>${(wMin / 60).toFixed(1)}h (${wMin}m)</strong></div>
      <div class="row-between"><span>Active Study Days</span><strong>${wAct} / 7</strong></div>
      <div class="row-between"><span>Daily Tasks Completed</span><strong>${wDone}</strong></div>
      <div class="row-between"><span>Avg per Active Day</span><strong>${wAct ? Math.round(wMin / wAct) : 0} min</strong></div>
    `;

    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let mMin = 0, mDone = 0, mAct = 0;
    Object.keys(state.dailyLogs).forEach(d => {
      if (d.startsWith(ym)) {
        const m = D.getDayMetrics(state, d);
        mMin += m.minutes; mDone += m.completed; if (m.minutes > 0) mAct++;
      }
    });
    $('monthlyReportBox').innerHTML = `
      <div class="row-between"><span>Month (${ym}) Study Time</span><strong>${(mMin / 60).toFixed(1)}h (${mMin}m)</strong></div>
      <div class="row-between"><span>Active Study Days</span><strong>${mAct}</strong></div>
      <div class="row-between"><span>Daily Tasks Completed</span><strong>${mDone}</strong></div>
      <div class="row-between"><span>Pomodoro Sessions</span><strong>${state.sessions.filter(s => s.date.startsWith(ym)).length}</strong></div>
    `;
  }

  // ==================== 7. POMODORO, REVISIONS & GOALS ====================
  function renderFocus() {
    populateSubjectDropdown($('pomoSubjectSel'), true, 'General Study');
    populateTopicDropdown($('pomoTopicSel'), $('pomoSubjectSel').value, true);

    const due = D.getDueRevisions(state);
    $('revQueueCount').textContent = `${due.length} due`;
    $('revisionQueueList').innerHTML = due.length ? due.map(t => {
      const sub = getSubject(t.subjectId);
      return `
        <div class="item-row">
          <div class="row-between">
            <div class="fw-600">${D.esc(t.title)}</div>
            <button class="btn btn-primary btn-sm" type="button" data-mark-revised="${D.esc(t.id)}">Mark Revised</button>
          </div>
          <div class="item-meta"><span>${sub ? D.esc(sub.name) : ''}</span><span class="badge badge-warn">${D.esc(t.revision)}</span><span>${t.nextRevision ? 'Due ' + D.esc(t.nextRevision) : 'Review now'}</span></div>
        </div>`;
    }).join('') : `<div class="empty-state">No topics due for revision right now.</div>`;

    $('goalsGrid').innerHTML = state.goals.length ? state.goals.map(g => `
      <div class="item-row">
        <div class="row-between"><span class="badge badge-accent">${D.esc(g.horizon)}</span><span class="text-sm text-muted mono">${g.deadline ? D.esc(g.deadline) : 'No deadline'}</span></div>
        <div class="item-title">${D.esc(g.title)}</div>
        ${g.notes ? `<div class="text-sm text-muted">${D.esc(g.notes)}</div>` : ''}
        <div class="row-between text-sm"><span class="fw-700">${g.progress}%</span>${g.progress >= 100 ? '<span class="badge badge-success">Achieved</span>' : ''}</div>
        <div class="progress-track"><div class="progress-fill ${g.progress >= 100 ? 'success' : ''}" style="width:${g.progress}%"></div></div>
        <div class="row" style="margin-top:4px;">
          <button class="btn btn-sm" type="button" data-bump-goal="${D.esc(g.id)}">+10%</button>
          <button class="btn btn-sm" type="button" data-edit-goal="${D.esc(g.id)}">Edit</button>
          <button class="btn btn-sm btn-danger" type="button" data-del-goal="${D.esc(g.id)}">Del</button>
        </div>
      </div>`).join('') : `<div class="empty-state" style="grid-column:1/-1;">No goals set yet.</div>`;

    $('sessionHistoryBody').innerHTML = state.sessions.length ? state.sessions.slice().reverse().slice(0, 30).map(s => {
      const sub = getSubject(s.subjectId), top = getTopic(s.topicId);
      return `<tr><td class="mono text-sm">${D.esc(s.date)} ${D.esc(s.time || '')}</td><td>${sub ? D.esc(sub.name) : 'General'}</td><td>${top ? D.esc(top.title) : '—'}</td><td class="fw-600">${s.minutes}m</td><td><span class="badge badge-accent">${D.esc(s.type || 'Focus')}</span></td><td style="text-align:right;"><button class="btn btn-sm btn-ghost" type="button" data-del-session="${D.esc(s.id)}">&times;</button></td></tr>`;
    }).join('') : `<tr><td colspan="6" class="text-muted" style="text-align:center;padding:16px;">No Pomodoro sessions logged yet.</td></tr>`;
  }

  // ==================== 8. SETTINGS & GITHUB SYNC ====================
  function renderSettings() {
    applyTheme(state.settings.theme);
    $('settingUserName').value = state.settings.userName || 'Engineer';
    $('settingDailyTarget').value = state.settings.dailyTargetMin || 180;
    $('settingStartDate').value = state.settings.startDate || '2027-01-04';
    $('settingTargetDate').value = state.settings.targetDate || '2028-12-31';

    const cfg = S.loadConfig();
    $('ghOwner').value = cfg.owner || '';
    $('ghRepo').value = cfg.repo || '';
    $('ghBranch').value = cfg.branch || 'main';
    $('ghPath').value = cfg.path || 'study-data.json';
    $('ghToken').value = cfg.token || '';

    const ok = S.isConfigured(cfg);
    $('ghSyncBadge').className = `badge ${ok ? 'badge-success' : 'badge-neutral'}`;
    $('ghSyncBadge').textContent = ok ? 'Configured' : 'Not Configured';
    if (cfg.lastSyncedAt) {
      $('ghStatusLog').textContent = `Last synced: ${new Date(cfg.lastSyncedAt).toLocaleString()} (SHA ${cfg.lastSha.slice(0, 7)})`;
    }

    const kb = (new Blob([JSON.stringify(state)]).size / 1024).toFixed(1);
    $('storageStatsText').textContent = `Local storage: ${kb} KB · ${state.subjects.length} subjects · ${state.topics.length} topics · ${state.dsaLogs.length} DSA · ${state.mocks.length} mocks · ${state.notes.length} notes · ${Object.keys(state.dailyLogs).length} tracked days.`;
  }

  function renderActiveView() {
    renderChrome();
    if (currentView === 'dashboard') renderDashboard();
    else if (currentView === 'daily') { renderCalendar(); renderSelectedDay(); }
    else if (currentView === 'subjects') renderSubjects();
    else if (currentView === 'gate') renderGateView();
    else if (currentView === 'notes') renderNotes();
    else if (currentView === 'analytics') renderAnalytics();
    else if (currentView === 'focus') renderFocus();
    else if (currentView === 'settings') renderSettings();
  }

  // ==================== GITHUB SYNC ACTIONS ====================
  async function handlePushSync(force = false) {
    clearTimeout(autoPushTimer);
    try {
      $('ghStatusLog').textContent = 'Pushing commit to GitHub...';
      showToast('Pushing commit to GitHub...');
      const res = await S.pushToGitHub(state, force);
      if (res.conflict) {
        openConfirm(
          'Remote Changes Detected',
          `Your other device pushed newer data at ${res.remoteTime}. Click Confirm to overwrite GitHub with this device's data, or Cancel and click Pull Latest first.`,
          () => handlePushSync(true)
        );
        $('ghStatusLog').textContent = `Conflict: remote updated at ${res.remoteTime}. Pull first or overwrite.`;
        return;
      }
      $('ghStatusLog').textContent = `Committed cleanly at ${new Date(res.syncedAt).toLocaleTimeString()} (SHA ${res.sha.slice(0, 7)})`;
      renderChrome();
      showToast('Synced! Commit pushed to GitHub.');
    } catch (err) {
      $('ghStatusLog').textContent = `Push error: ${err.message}`;
      showToast(`Sync failed: ${err.message}`);
    }
  }

  async function handlePullSync() {
    clearTimeout(autoPushTimer);
    try {
      $('ghStatusLog').textContent = 'Pulling latest commit from GitHub...';
      showToast('Pulling latest data from GitHub...');
      const res = await S.pullFromGitHub();
      suppressAutoPush = true;
      state = res.data;
      state.topics.forEach(t => { t.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, t.stages || {}); });
      activeNoteId = state.notes?.[0]?.id || null;
      applyTheme(state.settings?.theme || 'midnight-cobalt');
      D.saveState(state);
      suppressAutoPush = false;
      renderActiveView();
      $('ghStatusLog').textContent = `Pulled latest data at ${new Date(res.syncedAt).toLocaleTimeString()}.`;
      showToast('Pulled latest progress from GitHub!');
    } catch (err) {
      suppressAutoPush = false;
      $('ghStatusLog').textContent = `Pull error: ${err.message}`;
      showToast(`Pull failed: ${err.message}`);
    }
  }

  async function autoPullOnStart() {
    if (!S.isConfigured() || !navigator.onLine) return;
    try {
      const res = await S.pullFromGitHub();
      if (res.ok && (res.data.updatedAt || 0) > (state.updatedAt || 0)) {
        suppressAutoPush = true;
        state = res.data;
        state.topics.forEach(t => { t.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, t.stages || {}); });
        activeNoteId = state.notes?.[0]?.id || null;
        applyTheme(state.settings?.theme || 'midnight-cobalt');
        D.saveState(state);
        suppressAutoPush = false;
        renderActiveView();
        showToast('Auto-synced latest progress from GitHub.');
      }
    } catch (_) {
      suppressAutoPush = false;
    }
  }

  // ==================== POMODORO ENGINE ====================
  const pomo = { mode: 'work', total: 1500, remain: 1500, running: false, timer: null };
  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.32);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + i * 0.14);
        o.stop(ctx.currentTime + i * 0.14 + 0.34);
      });
    } catch (_) {}
  }

  function updatePomoUI() {
    $('pomoTimeDisplay').textContent = `${String(Math.floor(pomo.remain / 60)).padStart(2, '0')}:${String(pomo.remain % 60).padStart(2, '0')}`;
    const circ = 2 * Math.PI * 82;
    $('pomoRing').setAttribute('stroke-dashoffset', (circ * (pomo.total ? (1 - pomo.remain / pomo.total) : 0)).toFixed(2));
    $('pomoStateLabel').textContent = pomo.running ? (pomo.mode === 'work' ? 'Deep focus...' : 'Break...') : 'Ready / Paused';
  }

  function setPomoMode(mode) {
    pomo.mode = mode; clearInterval(pomo.timer); pomo.running = false;
    const mins = mode === 'work' ? (Number($('pomoWorkMin').value) || 25)
      : mode === 'short' ? (Number($('pomoShortMin').value) || 5)
      : (Number($('pomoLongMin').value) || 15);
    pomo.total = Math.max(1, mins) * 60;
    pomo.remain = pomo.total;
    document.querySelectorAll('#pomoModeTabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.pomoMode === mode));
    updatePomoUI();
  }

  function logPomo(minutes) {
    if (minutes < 1) { showToast('Focus at least 1 minute first.'); return; }
    const today = D.getLocalDateStr(), time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const subId = $('pomoSubjectSel').value, topId = $('pomoTopicSel').value;
    const sub = getSubject(subId), top = getTopic(topId);
    state.sessions.push({ id: D.uid('ses'), date: today, time, subjectId: subId, topicId: topId, minutes, type: 'Focus' });
    ensureDayLog(today).entries.push({
      id: D.uid('de'), subjectId: subId, topicId: topId,
      title: top ? `Focus: ${top.title}` : sub ? `Focus: ${sub.name}` : 'Pomodoro Study Block',
      status: 'Completed', percent: 100, minutes, subtasks: [], notes: `Logged from Pomodoro at ${time}`
    });
    addActivity(`Logged ${minutes}m focus session`);
    persist(); renderActiveView(); showToast(`Logged ${minutes}m to Today's Tracker!`);
  }

  // ==================== MODAL OPENERS ====================
  function openDailyModal(editId = null, preTitle = '') {
    $('dailyEntryForm').reset();
    populateSubjectDropdown($('deSubject'), true, 'General / Unlinked');
    $('deId').value = ''; $('deDate').value = selectedDate; $('dailyModalTitle').textContent = 'Add Daily Study Entry';
    $('dePercent').value = 50; $('dePercentVal').textContent = '50';
    if (preTitle) $('deTitle').value = preTitle;
    if (editId) {
      const e = state.dailyLogs[selectedDate]?.entries.find(x => x.id === editId);
      if (e) {
        $('dailyModalTitle').textContent = 'Edit Daily Study Entry';
        $('deId').value = e.id; $('deMinutes').value = e.minutes || 0; $('deSubject').value = e.subjectId || '';
        populateTopicDropdown($('deTopic'), e.subjectId, true); $('deTopic').value = e.topicId || '';
        $('deTitle').value = e.title || ''; $('deStatus').value = e.status || 'In Progress';
        $('dePercent').value = e.percent ?? 50; $('dePercentVal').textContent = String(e.percent ?? 50);
        $('deSubtasks').value = (e.subtasks || []).map(s => s.text).join('\n'); $('deNotes').value = e.notes || '';
      }
    } else populateTopicDropdown($('deTopic'), $('deSubject').value, true);
    openModal('modal-daily');
  }

  function openSubjectModal(editId = null) {
    populatePhaseAndTrackSelects(); $('subjectForm').reset(); $('sfId').value = ''; $('subjectModalTitle').textContent = 'Add Subject';
    if (editId) {
      const s = getSubject(editId);
      if (s) {
        $('subjectModalTitle').textContent = 'Edit Subject'; $('sfId').value = s.id; $('sfName').value = s.name;
        $('sfPhase').value = s.phase; $('sfTrack').value = s.track; $('sfBook').value = s.book || ''; $('sfColor').value = s.color;
      }
    }
    openModal('modal-subject');
  }

  function openTopicModal(editId = null, preSub = null) {
    populateSubjectDropdown($('tfSubject'), false); $('topicForm').reset(); $('tfId').value = ''; $('topicModalTitle').textContent = 'Add Topic';
    if (preSub) $('tfSubject').value = preSub;
    if (editId) {
      const t = getTopic(editId);
      if (t) {
        const st = t.stages || {};
        $('topicModalTitle').textContent = 'Edit Topic'; $('tfId').value = t.id; $('tfSubject').value = t.subjectId;
        $('tfTitle').value = t.title; $('tfStatus').value = t.status; $('tfPriority').value = t.priority;
        $('tfRevision').value = t.revision || 'None'; $('tfDeadline').value = t.deadline || ''; $('tfNextRev').value = t.nextRevision || '';
        $('tfS1').checked = !!st.s1; $('tfS2').checked = !!st.s2; $('tfS3').checked = !!st.s3; $('tfS4').checked = !!st.s4;
        $('tfGate').checked = !!t.gate;
      }
    }
    openModal('modal-topic');
  }

  function openGoalModal(editId = null) {
    $('goalForm').reset(); $('gfId').value = ''; $('goalModalTitle').textContent = 'Add Strategic Goal';
    $('gfProgress').value = 0; $('gfProgressVal').textContent = '0';
    if (editId) {
      const g = state.goals.find(x => x.id === editId);
      if (g) {
        $('goalModalTitle').textContent = 'Edit Goal'; $('gfId').value = g.id; $('gfTitle').value = g.title;
        $('gfHorizon').value = g.horizon; $('gfDeadline').value = g.deadline || '';
        $('gfProgress').value = g.progress || 0; $('gfProgressVal').textContent = String(g.progress || 0); $('gfNotes').value = g.notes || '';
      }
    }
    openModal('modal-goal');
  }

  // ==================== EVENT BINDINGS ====================
  document.querySelectorAll('.nav-btn[data-view], .mob-btn[data-view]').forEach(b => {
    b.addEventListener('click', () => switchView(b.dataset.view));
  });

  $('menuToggleBtn')?.addEventListener('click', toggleSidebar);
  $('sidebarCloseBtn')?.addEventListener('click', () => setSidebarOpen(false));
  $('sidebarBackdrop')?.addEventListener('click', () => setSidebarOpen(false));
  $('mobMenuBtn')?.addEventListener('click', () => setSidebarOpen(true));

  $('quickThemeBtn').addEventListener('click', () => {
    const next = THEMES[(THEMES.indexOf(state.settings.theme) + 1) % THEMES.length];
    applyTheme(next); persist(); showToast(`Theme: ${next}`);
  });
  $('quickExportBtn').addEventListener('click', () => { S.exportJson(state); showToast('JSON backup downloaded.'); });
  $('topDownloadBtn').addEventListener('click', () => { S.exportJson(state); showToast('JSON backup downloaded.'); });
  $('analyticsExportJsonBtn').addEventListener('click', () => { S.exportJson(state); showToast('JSON backup downloaded.'); });
  $('topQuickLogBtn').addEventListener('click', () => { selectedDate = D.getLocalDateStr(); openDailyModal(); });
  $('logFridayRecallBtn').addEventListener('click', () => { selectedDate = D.getLocalDateStr(); openDailyModal(null, 'Friday Recall Shield: 5 Mixed Previous-Phase Problems'); });
  $('sidebarPushBtn').addEventListener('click', () => handlePushSync(false));
  $('sidebarPullBtn').addEventListener('click', handlePullSync);

  // Delegated Clicks
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-open-modal],[data-jump-view],[data-close-modal],[data-open-phase],[data-select-date],[data-complete-plan],[data-cycle-daily],[data-edit-daily],[data-del-daily],[data-del-ach],[data-toggle-subject],[data-add-topic-for],[data-edit-subject],[data-del-subject],[data-toggle-stage],[data-cycle-topic],[data-cycle-rev],[data-edit-topic],[data-del-topic],[data-del-dsa],[data-del-mock],[data-del-mistake],[data-select-note],[data-md-insert],[data-note-mode],[data-open-journal-date],[data-mark-revised],[data-bump-goal],[data-edit-goal],[data-del-goal],[data-del-session],[data-set-theme]');
    if (!el) return;

    if (el.hasAttribute('data-close-modal')) return closeAllModals();
    if (el.dataset.jumpView) return switchView(el.dataset.jumpView);
    if (el.dataset.setTheme) { applyTheme(el.dataset.setTheme); persist(); showToast(`Theme applied: ${el.dataset.setTheme}`); return; }

    if (el.dataset.openPhase) {
      populatePhaseAndTrackSelects();
      $('subjPhaseFilter').value = el.dataset.openPhase;
      state.subjects.filter(s => s.phase === el.dataset.openPhase).forEach(s => openSubjectIds.add(s.id));
      return switchView('subjects');
    }

    if (el.dataset.openModal) {
      const m = el.dataset.openModal;
      if (m === 'daily') return openDailyModal();
      if (m === 'subject') return openSubjectModal();
      if (m === 'topic') return openTopicModal();
      if (m === 'goal') return openGoalModal();
      if (m === 'dsa') { $('dsaForm').reset(); $('dsaDate').value = D.getLocalDateStr(); return openModal('modal-dsa'); }
      if (m === 'mock') { $('mockForm').reset(); $('mkDate').value = D.getLocalDateStr(); return openModal('modal-mock'); }
      if (m === 'mistake') { $('mistakeForm').reset(); populateSubjectDropdown($('msSubject'), true, 'General ECE'); return openModal('modal-mistake'); }
    }

    if (el.dataset.selectDate) { selectedDate = el.dataset.selectDate; renderCalendar(); renderSelectedDay(); return; }

    if (el.dataset.completePlan && P) {
      const plan = P.getDayPlan(state, selectedDate);
      const item = plan.tasks.find(t => t.id === el.dataset.completePlan);
      if (item) {
        const log = ensureDayLog(selectedDate);
        const existing = log.entries.find(x => x.planId === item.id);
        if (existing) {
          existing.status = 'Completed';
          existing.percent = 100;
          if (!existing.minutes) existing.minutes = item.minutes;
          (existing.subtasks || []).forEach(st => { st.done = true; });
        } else {
          log.entries.push({
            id: D.uid('de'),
            planId: item.id,
            subjectId: item.subjectId || '',
            topicId: item.topicId || '',
            title: `${item.tag}: ${item.title}`,
            status: 'Completed',
            percent: 100,
            minutes: item.minutes,
            subtasks: (item.subtasks || []).map(txt => ({ text: txt, done: true })),
            notes: item.detail
          });
        }
        if (item.topicId) {
          const top = getTopic(item.topicId);
          if (top) {
            top.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, top.stages || {});
            if (item.stageKey) top.stages[item.stageKey] = true;
            const c = (top.stages.s1 ? 1 : 0) + (top.stages.s2 ? 1 : 0) + (top.stages.s3 ? 1 : 0) + (top.stages.s4 ? 1 : 0);
            top.status = c === 4 ? 'Completed' : c > 0 ? 'In Progress' : 'Not Started';
          }
        }
        addActivity(`Completed Must-Do (${selectedDate}): ${item.title}`);
        persist(); renderActiveView();
        showToast(`Completed & logged ${item.minutes}m!`);
      }
      return;
    }

    if (el.dataset.cycleDaily) {
      const ent = state.dailyLogs[el.dataset.date || selectedDate]?.entries.find(x => x.id === el.dataset.cycleDaily);
      if (ent) {
        const o = ['Not Started', 'In Progress', 'Completed'];
        ent.status = o[(o.indexOf(ent.status) + 1) % 3];
        ent.percent = ent.status === 'Completed' ? 100 : ent.status === 'In Progress' ? 50 : 0;
        if (ent.topicId) { const t = getTopic(ent.topicId); if (t) t.status = ent.status; }
        persist(); renderActiveView(); showToast(`Marked ${ent.status}`);
      }
      return;
    }

    if (el.dataset.editDaily) return openDailyModal(el.dataset.editDaily);
    if (el.dataset.delDaily) {
      const id = el.dataset.delDaily;
      return openConfirm('Delete Entry', 'Remove this daily study entry?', () => {
        if (state.dailyLogs[selectedDate]) state.dailyLogs[selectedDate].entries = state.dailyLogs[selectedDate].entries.filter(x => x.id !== id);
        persist(); renderActiveView(); showToast('Entry deleted.');
      });
    }

    if (el.dataset.delAch) {
      if (state.dailyLogs[selectedDate]) state.dailyLogs[selectedDate].achievements = state.dailyLogs[selectedDate].achievements.filter(a => a.id !== el.dataset.delAch);
      persist(); renderSelectedDay(); return;
    }

    if (el.dataset.addTopicFor) { e.stopPropagation(); return openTopicModal(null, el.dataset.addTopicFor); }
    if (el.dataset.editSubject) { e.stopPropagation(); return openSubjectModal(el.dataset.editSubject); }
    if (el.dataset.delSubject) {
      e.stopPropagation();
      const sId = el.dataset.delSubject, s = getSubject(sId);
      return openConfirm('Delete Subject', `Delete "${s?.name}" and all its topics?`, () => {
        state.subjects = state.subjects.filter(x => x.id !== sId);
        state.topics = state.topics.filter(t => t.subjectId !== sId);
        persist(); renderActiveView(); showToast('Subject deleted.');
      });
    }

    if (el.dataset.toggleSubject) {
      const id = el.dataset.toggleSubject;
      openSubjectIds.has(id) ? openSubjectIds.delete(id) : openSubjectIds.add(id);
      return renderSubjects();
    }

    if (el.dataset.toggleStage) {
      const t = getTopic(el.dataset.toggleStage);
      const key = el.dataset.stage;
      if (t && key) {
        t.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, t.stages || {});
        t.stages[key] = !t.stages[key];
        const count = (t.stages.s1 ? 1 : 0) + (t.stages.s2 ? 1 : 0) + (t.stages.s3 ? 1 : 0) + (t.stages.s4 ? 1 : 0);
        t.status = count === 4 ? 'Completed' : count > 0 ? 'In Progress' : 'Not Started';
        if (count === 4 && t.revision === 'None') {
          t.revision = 'Needs Revision';
          t.nextRevision = D.offsetDateStr(3);
        }
        addActivity(`Verified stage on "${t.title}" (${count}/4)`);
        persist(); renderActiveView();
      }
      return;
    }

    if (el.dataset.cycleTopic) {
      const t = getTopic(el.dataset.cycleTopic);
      if (t) {
        const o = ['Not Started', 'In Progress', 'Completed'];
        t.status = o[(o.indexOf(t.status) + 1) % 3];
        if (t.status === 'Completed') {
          t.stages = { s1: true, s2: true, s3: true, s4: true };
          if (t.revision === 'None') { t.revision = 'Needs Revision'; t.nextRevision = D.offsetDateStr(3); }
        } else if (t.status === 'Not Started') {
          t.stages = { s1: false, s2: false, s3: false, s4: false };
        }
        addActivity(`Topic "${t.title}" -> ${t.status}`);
        persist(); renderActiveView();
      }
      return;
    }

    if (el.dataset.cycleRev) {
      const t = getTopic(el.dataset.cycleRev);
      if (t) {
        const o = ['None', 'Needs Revision', 'Revised 1x', 'Mastered'];
        t.revision = o[(o.indexOf(t.revision || 'None') + 1) % 4];
        t.nextRevision = t.revision === 'Needs Revision' ? D.offsetDateStr(1) : t.revision === 'Revised 1x' ? D.offsetDateStr(7) : '';
        persist(); renderActiveView();
      }
      return;
    }

    if (el.dataset.editTopic) return openTopicModal(el.dataset.editTopic);
    if (el.dataset.delTopic) {
      const id = el.dataset.delTopic, t = getTopic(id);
      return openConfirm('Delete Topic', `Delete "${t?.title}"?`, () => {
        state.topics = state.topics.filter(x => x.id !== id);
        persist(); renderActiveView(); showToast('Topic deleted.');
      });
    }

    if (el.dataset.delDsa) { state.dsaLogs = state.dsaLogs.filter(x => x.id !== el.dataset.delDsa); persist(); renderActiveView(); return; }
    if (el.dataset.delMock) {
      const id = el.dataset.delMock;
      return openConfirm('Delete Mock', 'Remove this mock test record?', () => {
        state.mocks = state.mocks.filter(x => x.id !== id);
        persist(); renderActiveView(); showToast('Mock deleted.');
      });
    }
    if (el.dataset.delMistake) {
      const id = el.dataset.delMistake;
      return openConfirm('Delete Mistake', 'Remove this mistake notebook entry?', () => {
        state.mistakes = state.mistakes.filter(x => x.id !== id);
        persist(); renderGateView(); showToast('Mistake removed.');
      });
    }

    if (el.dataset.selectNote) { activeNoteId = el.dataset.selectNote; return renderNotes(); }
    if (el.dataset.mdInsert) {
      const ta = $('noteContentInput'), s = ta.selectionStart, before = ta.value.slice(0, s);
      ta.value = before + (before && !before.endsWith('\n') ? '\n' : '') + el.dataset.mdInsert + ta.value.slice(ta.selectionEnd);
      ta.focus(); ta.dispatchEvent(new Event('input')); return;
    }
    if (el.dataset.noteMode) {
      noteEditorMode = el.dataset.noteMode;
      document.querySelectorAll('[data-note-mode]').forEach(b => b.classList.toggle('active', b.dataset.noteMode === noteEditorMode));
      return applyNoteMode();
    }
    if (el.dataset.openJournalDate) {
      selectedDate = el.dataset.openJournalDate;
      const d = D.parseLocalDate(selectedDate); calYear = d.getFullYear(); calMonth = d.getMonth();
      return switchView('daily');
    }

    if (el.dataset.markRevised) {
      const t = getTopic(el.dataset.markRevised);
      if (t) {
        if (t.revision === 'Needs Revision' || t.revision === 'None') { t.revision = 'Revised 1x'; t.nextRevision = D.offsetDateStr(7); }
        else { t.revision = 'Mastered'; t.nextRevision = ''; }
        addActivity(`Revised "${t.title}" -> ${t.revision}`);
        persist(); renderActiveView(); showToast(`Revision updated: ${t.revision}`);
      }
      return;
    }

    if (el.dataset.bumpGoal) { const g = state.goals.find(x => x.id === el.dataset.bumpGoal); if (g) { g.progress = Math.min(100, (g.progress || 0) + 10); persist(); renderFocus(); } return; }
    if (el.dataset.editGoal) return openGoalModal(el.dataset.editGoal);
    if (el.dataset.delGoal) {
      const id = el.dataset.delGoal;
      return openConfirm('Delete Goal', 'Remove this strategic goal?', () => {
        state.goals = state.goals.filter(x => x.id !== id);
        persist(); renderFocus(); showToast('Goal deleted.');
      });
    }
    if (el.dataset.delSession) { state.sessions = state.sessions.filter(x => x.id !== el.dataset.delSession); persist(); renderFocus(); return; }
  });

  // Delegated Checkboxes
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.toggleSubtask) {
      const ent = state.dailyLogs[selectedDate]?.entries.find(x => x.id === el.dataset.toggleSubtask);
      const st = ent?.subtasks?.[Number(el.dataset.stIdx)];
      if (st) {
        st.done = el.checked;
        ent.percent = Math.round((ent.subtasks.filter(x => x.done).length / ent.subtasks.length) * 100);
        ent.status = ent.percent === 100 ? 'Completed' : ent.percent > 0 ? 'In Progress' : 'Not Started';
        persist(); renderCalendar(); renderSelectedDay(); renderChrome();
      }
    } else if (el.dataset.toggleAch) {
      const a = state.dailyLogs[selectedDate]?.achievements?.find(x => x.id === el.dataset.toggleAch);
      if (a) { a.done = el.checked; persist(); renderSelectedDay(); }
    } else if (el.dataset.toggleCapstone) {
      const c = state.capstones.find(x => x.id === el.dataset.toggleCapstone);
      if (c) {
        c.done = el.checked;
        addActivity(`${c.done ? 'Completed' : 'Reopened'} capstone: ${c.phase}`);
        persist(); renderSubjects();
      }
    } else if (el.dataset.noteCheckLine !== undefined) {
      const n = state.notes.find(x => x.id === activeNoteId);
      if (n) {
        const lines = (n.content || '').split('\n'), idx = Number(el.dataset.noteCheckLine);
        if (lines[idx] !== undefined) {
          lines[idx] = el.checked ? lines[idx].replace(/-\s*\[\s\]/, '- [x]') : lines[idx].replace(/-\s*\[[xX]\]/, '- [ ]');
          n.content = lines.join('\n'); n.updatedAt = Date.now();
          $('noteContentInput').value = n.content; persist(); renderNotePreview(n.content);
        }
      }
    }
  });

  // Calendar & Day Listeners
  $('calPrevBtn').addEventListener('click', () => { if (--calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
  $('calNextBtn').addEventListener('click', () => { if (++calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
  $('calStartBtn').addEventListener('click', () => {
    selectedDate = state.settings.startDate || '2027-01-04';
    const d = D.parseLocalDate(selectedDate); calYear = d.getFullYear(); calMonth = d.getMonth();
    renderCalendar(); renderSelectedDay();
  });
  $('calTodayBtn').addEventListener('click', () => {
    selectedDate = D.getLocalDateStr();
    const d = D.parseLocalDate(selectedDate); calYear = d.getFullYear(); calMonth = d.getMonth();
    renderCalendar(); renderSelectedDay();
  });
  $('addDailyEntryBtn').addEventListener('click', () => openDailyModal());

  $('loadDayPlanBtn')?.addEventListener('click', () => {
    if (!P) return;
    const plan = P.getDayPlan(state, selectedDate);
    const log = ensureDayLog(selectedDate);
    const existingIds = new Set(log.entries.map(e => e.planId).filter(Boolean));
    let added = 0;
    plan.tasks.forEach(t => {
      if (existingIds.has(t.id)) return;
      log.entries.push({
        id: D.uid('de'),
        planId: t.id,
        subjectId: t.subjectId || '',
        topicId: t.topicId || '',
        title: `${t.tag}: ${t.title}`,
        status: 'Not Started',
        percent: 0,
        minutes: 0,
        subtasks: (t.subtasks || []).map(txt => ({ text: txt, done: false })),
        notes: t.detail
      });
      added++;
    });
    if (added > 0) {
      addActivity(`Loaded ${added} Must-Do tasks for ${selectedDate}`);
      persist(); renderActiveView();
      showToast(`Loaded ${added} Must-Do tasks into ${selectedDate}!`);
    } else {
      showToast('All Must-Do tasks for this date are already in your log.');
    }
  });

  $('dayTargetInput').addEventListener('change', e => {
    ensureDayLog(selectedDate).targetMin = Math.max(15, Number(e.target.value) || 180);
    persist(); renderCalendar(); renderSelectedDay(); showToast('Daily target updated.');
  });
  $('dayExamPauseToggle').addEventListener('change', e => {
    ensureDayLog(selectedDate).examPause = e.target.checked;
    persist(); renderCalendar(); renderSelectedDay();
    showToast(e.target.checked ? 'College Exam Pause ON (streak protected).' : 'College Exam Pause OFF.');
  });

  let reflT = null;
  const saveRefl = () => {
    const l = ensureDayLog(selectedDate);
    l.reflection = $('dayReflectionInput').value;
    l.mood = $('reflMoodSelect').value;
    persist(); $('reflSaveBadge').textContent = 'Saved';
  };
  $('dayReflectionInput').addEventListener('input', () => { $('reflSaveBadge').textContent = 'Saving...'; clearTimeout(reflT); reflT = setTimeout(saveRefl, 300); });
  $('reflMoodSelect').addEventListener('change', saveRefl);

  $('achForm').addEventListener('submit', e => {
    e.preventDefault();
    const txt = $('achInput').value.trim(); if (!txt) return;
    ensureDayLog(selectedDate).achievements.push({ id: D.uid('ach'), text: txt, done: false });
    $('achInput').value = ''; persist(); renderSelectedDay();
  });

  // Form Submits
  $('deSubject').addEventListener('change', e => populateTopicDropdown($('deTopic'), e.target.value, true));
  $('deTopic').addEventListener('change', e => { const t = getTopic(e.target.value); if (t && !$('deTitle').value.trim()) $('deTitle').value = t.title; });
  $('dePercent').addEventListener('input', e => { const v = Number(e.target.value); $('dePercentVal').textContent = v; $('deStatus').value = v === 100 ? 'Completed' : v > 0 ? 'In Progress' : 'Not Started'; });
  $('deStatus').addEventListener('change', e => { const p = e.target.value === 'Completed' ? 100 : e.target.value === 'In Progress' ? 50 : 0; $('dePercent').value = p; $('dePercentVal').textContent = p; });

  $('dailyEntryForm').addEventListener('submit', e => {
    e.preventDefault();
    const editId = $('deId').value, ds = $('deDate').value || selectedDate, title = $('deTitle').value.trim();
    if (!title) return;
    const data = {
      subjectId: $('deSubject').value, topicId: $('deTopic').value, title,
      status: $('deStatus').value, percent: Number($('dePercent').value) || 0,
      minutes: Math.max(0, Number($('deMinutes').value) || 0), notes: $('deNotes').value.trim()
    };
    const subLines = $('deSubtasks').value.split('\n').map(s => s.trim()).filter(Boolean);
    const log = ensureDayLog(ds);
    if (editId && ds === selectedDate) {
      const ex = log.entries.find(x => x.id === editId);
      if (ex) {
        const old = new Map((ex.subtasks || []).map(s => [s.text, s.done]));
        Object.assign(ex, data, { subtasks: subLines.map(text => ({ text, done: !!old.get(text) })) });
      }
    } else {
      if (editId && state.dailyLogs[selectedDate]) state.dailyLogs[selectedDate].entries = state.dailyLogs[selectedDate].entries.filter(x => x.id !== editId);
      log.entries.push({ id: D.uid('de'), ...data, subtasks: subLines.map(text => ({ text, done: data.status === 'Completed' })) });
    }
    if (data.topicId && $('deSyncTopic').checked) { const t = getTopic(data.topicId); if (t) t.status = data.status; }
    selectedDate = ds; const dt = D.parseLocalDate(ds); calYear = dt.getFullYear(); calMonth = dt.getMonth();
    addActivity(`${editId ? 'Updated' : 'Logged'}: ${title} (${data.minutes}m)`);
    persist(); closeAllModals(); renderActiveView(); showToast('Study entry saved.');
  });

  $('subjectForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('sfId').value, name = $('sfName').value.trim();
    if (!name) return;
    const data = { name, phase: $('sfPhase').value, track: $('sfTrack').value, book: $('sfBook').value.trim(), color: $('sfColor').value };
    if (id) { const s = getSubject(id); if (s) Object.assign(s, data); }
    else { const nid = D.uid('subj'); state.subjects.push({ id: nid, ...data }); openSubjectIds.add(nid); addActivity(`Added subject: ${name}`); }
    persist(); closeAllModals(); renderActiveView(); showToast('Subject saved.');
  });

  $('topicForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('tfId').value;
    const stages = { s1: $('tfS1').checked, s2: $('tfS2').checked, s3: $('tfS3').checked, s4: $('tfS4').checked };
    const data = {
      subjectId: $('tfSubject').value, title: $('tfTitle').value.trim(), status: $('tfStatus').value,
      priority: $('tfPriority').value, revision: $('tfRevision').value,
      deadline: $('tfDeadline').value, nextRevision: $('tfNextRev').value,
      gate: $('tfGate').checked, stages
    };
    if (!data.title || !data.subjectId) return;
    if (id) { const t = getTopic(id); if (t) Object.assign(t, data); }
    else { state.topics.push({ id: D.uid('top'), ...data }); openSubjectIds.add(data.subjectId); addActivity(`Added topic: ${data.title}`); }
    persist(); closeAllModals(); renderActiveView(); showToast('Topic saved.');
  });

  $('dsaForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('dsaTitle').value.trim(); if (!title) return;
    state.dsaLogs.push({
      id: D.uid('dsa'), title, pattern: $('dsaPattern').value.trim(),
      diff: $('dsaDiff').value, lang: $('dsaLang').value,
      date: $('dsaDate').value || D.getLocalDateStr(), note: $('dsaNote').value.trim()
    });
    addActivity(`Solved DSA (${$('dsaDiff').value}): ${title}`);
    persist(); closeAllModals(); renderActiveView(); showToast('DSA problem logged!');
  });

  $('mockForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('mkName').value.trim(); if (!name) return;
    const score = Number($('mkScore').value);
    state.mocks.push({
      id: D.uid('mk'), name, date: $('mkDate').value || D.getLocalDateStr(),
      kind: $('mkKind').value, score, max: Number($('mkMax').value) || 100,
      neg: Number($('mkNeg').value) || 0, acc: Number($('mkAcc').value) || 0
    });
    addActivity(`Logged GATE Mock: ${name} (${score}/${$('mkMax').value})`);
    persist(); closeAllModals(); renderActiveView(); showToast('GATE mock score saved!');
  });

  $('mistakeForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('msTitle').value.trim(), fix = $('msFix').value.trim();
    if (!title || !fix) return;
    state.mistakes.push({
      id: D.uid('ms'), subjectId: $('msSubject').value, type: $('msType').value,
      title, fix, date: D.getLocalDateStr()
    });
    addActivity(`Logged Mistake (${$('msType').value}): ${title}`);
    persist(); closeAllModals(); renderGateView(); showToast('Added to Mistake Notebook.');
  });

  $('gfProgress').addEventListener('input', e => { $('gfProgressVal').textContent = e.target.value; });
  $('goalForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('gfId').value;
    const data = { title: $('gfTitle').value.trim(), horizon: $('gfHorizon').value, deadline: $('gfDeadline').value, progress: Number($('gfProgress').value) || 0, notes: $('gfNotes').value.trim() };
    if (!data.title) return;
    if (id) { const g = state.goals.find(x => x.id === id); if (g) Object.assign(g, data); }
    else { state.goals.push({ id: D.uid('goal'), ...data }); addActivity(`Added goal: ${data.title}`); }
    persist(); closeAllModals(); renderFocus(); showToast('Goal saved.');
  });

  // Filters
  ['subjSearchInput', 'subjPhaseFilter', 'subjTrackFilter', 'subjStatusFilter'].forEach(id => {
    $(id).addEventListener('input', renderSubjects);
    $(id).addEventListener('change', renderSubjects);
  });
  $('expandAllSubjBtn').addEventListener('click', () => { state.subjects.forEach(s => openSubjectIds.add(s.id)); renderSubjects(); });
  $('collapseAllSubjBtn').addEventListener('click', () => { openSubjectIds.clear(); renderSubjects(); });

  ['mistakeSearchInput', 'mistakeTypeFilter'].forEach(id => {
    $(id).addEventListener('input', renderGateView);
    $(id).addEventListener('change', renderGateView);
  });

  // Notes Listeners
  document.querySelectorAll('#notesTabs .tab-btn').forEach(b => b.addEventListener('click', () => {
    const tab = b.dataset.notesTab;
    document.querySelectorAll('#notesTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.notesTab === tab));
    $('notesTabPane').style.display = tab === 'notes' ? 'block' : 'none';
    $('journalTabPane').style.display = tab === 'journal' ? 'block' : 'none';
  }));

  $('createNoteBtn').addEventListener('click', () => {
    const n = { id: D.uid('note'), title: 'New Study Note', date: D.getLocalDateStr(), subjectId: '', topicId: '', pinned: false, updatedAt: Date.now(), content: '## Key Derivations\n- \n## Verification Checklist\n- [ ] ' };
    state.notes.unshift(n); activeNoteId = n.id; persist();
    document.querySelector('[data-notes-tab="notes"]').click(); renderNotes(); $('noteTitleInput').focus();
  });

  let noteT = null;
  const saveActiveNote = () => {
    const n = state.notes.find(x => x.id === activeNoteId); if (!n) return;
    n.title = $('noteTitleInput').value; n.date = $('noteDateInput').value;
    n.subjectId = $('noteSubjectSelect').value; n.topicId = $('noteTopicSelect').value;
    n.content = $('noteContentInput').value; n.updatedAt = Date.now();
    persist(); renderNotePreview(n.content); $('noteAutoSaveState').textContent = 'Saved';
    const item = document.querySelector(`[data-select-note="${n.id}"] .fw-600`);
    if (item) item.textContent = n.title || 'Untitled Note';
  };
  ['noteTitleInput', 'noteContentInput'].forEach(id => $(id).addEventListener('input', () => {
    $('noteAutoSaveState').textContent = 'Saving...';
    renderNotePreview($('noteContentInput').value);
    clearTimeout(noteT); noteT = setTimeout(saveActiveNote, 280);
  }));
  $('noteDateInput').addEventListener('change', saveActiveNote);
  $('noteTopicSelect').addEventListener('change', saveActiveNote);
  $('noteSubjectSelect').addEventListener('change', e => { populateTopicDropdown($('noteTopicSelect'), e.target.value, true); saveActiveNote(); });
  $('notePinBtn').addEventListener('click', () => { const n = state.notes.find(x => x.id === activeNoteId); if (!n) return; n.pinned = !n.pinned; persist(); renderNotes(); });
  $('noteDeleteBtn').addEventListener('click', () => {
    const n = state.notes.find(x => x.id === activeNoteId); if (!n) return;
    openConfirm('Delete Note', `Delete "${n.title || 'Untitled Note'}"?`, () => {
      state.notes = state.notes.filter(x => x.id !== n.id);
      activeNoteId = state.notes[0]?.id || null;
      persist(); renderNotes(); showToast('Note deleted.');
    });
  });
  ['notesSearchInput', 'notesSubjectFilter'].forEach(id => { $(id).addEventListener('input', renderNotes); $(id).addEventListener('change', renderNotes); });
  $('notesPinnedFilterBtn').addEventListener('click', e => {
    const a = e.currentTarget.dataset.active === 'true';
    e.currentTarget.dataset.active = String(!a);
    e.currentTarget.classList.toggle('btn-primary', !a);
    renderNotes();
  });
  $('journalSearchInput').addEventListener('input', renderNotes);

  // Analytics & Tooltip
  $('analyticsPhaseFilter').addEventListener('change', e => C.drawSubjects($('chartSubjectsContainer'), state, e.target.value));
  $('downloadReportBtn').addEventListener('click', () => { S.exportHtmlReport(state); showToast('HTML Progress Report downloaded.'); });
  $('settingsReportBtn').addEventListener('click', () => { S.exportHtmlReport(state); showToast('HTML Progress Report downloaded.'); });

  const tip = $('chartTooltip');
  document.addEventListener('mousemove', e => {
    const h = e.target.closest('[data-tip]');
    if (h) {
      tip.textContent = h.getAttribute('data-tip');
      tip.style.opacity = '1';
      tip.style.left = `${Math.min(window.innerWidth - 270, e.clientX + 12)}px`;
      tip.style.top = `${Math.max(10, e.clientY - 38)}px`;
    } else tip.style.opacity = '0';
  });

  // Pomodoro Listeners
  document.querySelectorAll('#pomoModeTabs .tab-btn').forEach(b => b.addEventListener('click', () => setPomoMode(b.dataset.pomoMode)));
  ['pomoWorkMin', 'pomoShortMin', 'pomoLongMin'].forEach(id => $(id).addEventListener('change', () => { if (!pomo.running) setPomoMode(pomo.mode); }));
  $('pomoSubjectSel').addEventListener('change', e => populateTopicDropdown($('pomoTopicSel'), e.target.value, true));
  $('pomoStartBtn').addEventListener('click', () => {
    if (pomo.running) return;
    pomo.running = true; updatePomoUI();
    pomo.timer = setInterval(() => {
      if (--pomo.remain <= 0) {
        clearInterval(pomo.timer); pomo.running = false; pomo.remain = 0; updatePomoUI(); playChime();
        if (pomo.mode === 'work') logPomo(Math.round(pomo.total / 60)); else showToast('Break complete!');
        setPomoMode(pomo.mode === 'work' ? 'short' : 'work');
      } else updatePomoUI();
    }, 1000);
  });
  $('pomoPauseBtn').addEventListener('click', () => { clearInterval(pomo.timer); pomo.running = false; updatePomoUI(); });
  $('pomoResetBtn').addEventListener('click', () => setPomoMode(pomo.mode));
  $('pomoLogNowBtn').addEventListener('click', () => {
    const m = Math.round((pomo.total - pomo.remain) / 60);
    if (m >= 1) { logPomo(m); setPomoMode(pomo.mode); } else showToast('Focus at least 1 minute first.');
  });

  // Settings & GitHub Sync Listeners
  $('saveSettingsBtn').addEventListener('click', () => {
    state.settings.userName = $('settingUserName').value.trim() || 'Engineer';
    state.settings.dailyTargetMin = Math.max(15, Number($('settingDailyTarget').value) || 180);
    state.settings.startDate = $('settingStartDate').value || '2027-01-04';
    state.settings.targetDate = $('settingTargetDate').value || '2028-12-31';
    persist(); renderActiveView(); showToast('Preferences saved.');
  });

  $('ghSaveCfgBtn').addEventListener('click', () => {
    const prev = S.loadConfig();
    const cfg = Object.assign(prev, {
      owner: $('ghOwner').value.trim(),
      repo: $('ghRepo').value.trim(),
      branch: $('ghBranch').value.trim() || 'main',
      path: $('ghPath').value.trim() || 'study-data.json',
      token: $('ghToken').value.trim()
    });
    S.saveConfig(cfg);
    renderSettings(); renderChrome();
    showToast('GitHub sync config saved locally on this device.');
  });
  $('ghPushBtn').addEventListener('click', () => handlePushSync(false));
  $('ghPullBtn').addEventListener('click', handlePullSync);

  $('exportJsonBtn').addEventListener('click', () => { S.exportJson(state); showToast('Full JSON backup downloaded.'); });
  $('importJsonTriggerBtn').addEventListener('click', () => $('importJsonInput').click());
  $('importJsonInput').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const p = JSON.parse(r.result);
        if (!p || !Array.isArray(p.subjects) || !Array.isArray(p.topics)) throw new Error();
        state = p;
        state.topics.forEach(t => { t.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, t.stages || {}); });
        activeNoteId = state.notes?.[0]?.id || null;
        applyTheme(state.settings?.theme || 'midnight-cobalt');
        persist(); renderActiveView(); showToast('JSON backup restored!');
      } catch (_) { showToast('Invalid JSON backup file.'); }
    };
    r.readAsText(f); e.target.value = '';
  });

  $('clearProgressKeepCurrBtn').addEventListener('click', () => openConfirm(
    'Reset Progress Only',
    'Clear all daily logs, DSA logs, mocks, mistakes, sessions, and uncheck all 4-stage topic checkboxes while keeping your full Jan 4, 2027 – Dec 31, 2028 syllabus?',
    () => {
      state.topics.forEach(t => { t.status = 'Not Started'; t.revision = 'None'; t.nextRevision = ''; t.stages = { s1: false, s2: false, s3: false, s4: false }; });
      state.capstones.forEach(c => { c.done = false; });
      state.dailyLogs = {}; state.dsaLogs = []; state.mocks = []; state.mistakes = []; state.sessions = [];
      state.activities = [{ id: D.uid('act'), ts: Date.now(), text: 'Progress reset — ready for Jan 4, 2027 launch' }];
      persist(); renderActiveView(); showToast('Progress cleared. Ready for Day 1!');
    }
  ));

  $('reloadDefaultCurrBtn').addEventListener('click', () => openConfirm(
    'Reload Default 2027–2028 Plan',
    'Restore the original Jan 4, 2027 – Dec 31, 2028 GATE AIR <100 + PW Pi + Software Spine template?',
    () => {
      const keepTheme = state.settings.theme;
      const keepName = state.settings.userName;
      state = D.buildDefaultState();
      state.settings.theme = keepTheme;
      state.settings.userName = keepName;
      activeNoteId = state.notes[0]?.id || null;
      openSubjectIds = new Set(state.subjects.filter(s => s.phase === 'P1').map(s => s.id));
      persist(); renderActiveView(); showToast('Default 2027–2028 plan restored.');
    }
  ));

  $('wipeAllDataBtn').addEventListener('click', () => openConfirm(
    'Wipe All Data',
    'Permanently erase every subject, topic, log, note, mock, and goal? Export a JSON backup first if needed.',
    () => {
      state = {
        version: 1, updatedAt: Date.now(), settings: state.settings,
        subjects: [], topics: [], dailyLogs: {}, dsaLogs: [], capstones: [],
        mocks: [], mistakes: [], notes: [], goals: [], sessions: [], activities: []
      };
      activeNoteId = null; persist(); renderActiveView(); showToast('All data wiped.');
    }
  ));

  $('confirmProceedBtn').addEventListener('click', () => { const fn = pendingConfirmFn; closeAllModals(); if (fn) fn(); });
  document.querySelectorAll('.modal-backdrop').forEach(mb => mb.addEventListener('click', e => { if (e.target === mb) closeAllModals(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllModals(); });

  // xfvizzy PWA Registration & Native Install Prompt (PC + Phone)
  let deferredInstallPrompt = null;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  if (window.matchMedia('(display-mode: standalone)').matches && $('installAppBtn')) {
    $('installAppBtn').textContent = 'xfvizzy Installed ✓';
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = $('installAppBtn');
    if (btn) btn.textContent = 'Install xfvizzy App';
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    const btn = $('installAppBtn');
    if (btn) btn.textContent = 'xfvizzy Installed ✓';
    showToast('xfvizzy installed!');
  });

  $('installAppBtn')?.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === 'accepted') showToast('Installing xfvizzy...');
      return;
    }
    if (window.matchMedia('(display-mode: standalone)').matches) {
      showToast('xfvizzy is already running as an installed app.');
    } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      showToast('On iPhone: tap Share -> Add to Home Screen.');
    } else {
      showToast('Open browser menu (⋮) -> Install xfvizzy / Install app.');
    }
  });

  window.addEventListener('online', () => scheduleAutoPush());

  // BOOT
  applyTheme(state.settings.theme || 'midnight-cobalt');
  populatePhaseAndTrackSelects();
  updatePomoUI();
  renderActiveView();
  autoPullOnStart();
})();