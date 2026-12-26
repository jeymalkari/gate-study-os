/* ==========================================================================
   GATE Study OS — Native Offline SVG Charts Engine (Zero External Libraries)
   Interactive hover tooltips, responsive viewBox scaling & live updates.
   ========================================================================== */

window.StudyCharts = (() => {
  'use strict';

  const D = window.StudyData;

  // 1. Topic Completion Donut Chart (Completed vs In Progress vs Not Started)
  function drawPie(container, state) {
    if (!container) return;
    const st = D.computeStats(state);
    const notStarted = Math.max(0, st.totalTopics - st.completedTopics - st.inProgressTopics);
    const pieData = [
      { label: 'Completed', val: st.completedTopics, color: 'var(--success)' },
      { label: 'In Progress', val: st.inProgressTopics, color: 'var(--warn)' },
      { label: 'Not Started', val: notStarted, color: 'var(--border-strong)' }
    ];

    const total = st.totalTopics || 1;
    const cx = 104, cy = 104, r = 74, ir = 47;
    let angle = -Math.PI / 2;

    const slices = pieData.map(item => {
      if (item.val <= 0) return '';
      const frac = item.val / total;
      const pct = Math.round(frac * 100);
      if (frac >= 0.999) {
        return `<circle class="chart-hover" cx="${cx}" cy="${cy}" r="${(r + ir) / 2}" fill="none" stroke="${item.color}" stroke-width="${r - ir}" data-tip="${D.esc(item.label)}: ${item.val} topics (${pct}%)"/>`;
      }
      const end = angle + frac * Math.PI * 2;
      const largeArc = frac > 0.5 ? 1 : 0;
      const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      const ix1 = cx + ir * Math.cos(end), iy1 = cy + ir * Math.sin(end);
      const ix2 = cx + ir * Math.cos(angle), iy2 = cy + ir * Math.sin(angle);
      const path = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${ir} ${ir} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)} Z`;
      angle = end;
      return `<path class="chart-hover" d="${path}" fill="${item.color}" data-tip="${D.esc(item.label)}: ${item.val} topics (${pct}%)"/>`;
    }).join('');

    const emptyRing = st.totalTopics === 0
      ? `<circle cx="${cx}" cy="${cy}" r="${(r + ir) / 2}" fill="none" stroke="var(--surface-2)" stroke-width="${r - ir}"/>`
      : '';

    const legend = pieData.map((item, idx) => {
      const pct = st.totalTopics ? Math.round((item.val / st.totalTopics) * 100) : 0;
      return `
        <g transform="translate(216, ${46 + idx * 40})">
          <rect width="12" height="12" rx="3" fill="${item.color}"/>
          <text x="20" y="10" font-size="13" font-weight="700" fill="var(--text)">${D.esc(item.label)}</text>
          <text x="20" y="26" font-size="11" fill="var(--text-muted)">${item.val} topics (${pct}%)</text>
        </g>`;
    }).join('');

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 380 208" role="img" aria-label="Topic Completion Breakdown">
        ${emptyRing}
        ${slices}
        <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text)">${st.overallPct}%</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" fill="var(--text-muted)">4-Stage Mastery</text>
        ${legend}
      </svg>`;
  }

  // 2. Daily Study Time Bar Chart (Last 14 Days + Daily Target Line)
  function drawDaily(container, state) {
    if (!container) return;
    const days = Array.from({ length: 14 }, (_, idx) => {
      const ds = D.offsetDateStr(idx - 13);
      const m = D.getDayMetrics(state, ds);
      const dt = D.parseLocalDate(ds);
      return {
        ds,
        lbl: `${dt.getDate()}/${dt.getMonth() + 1}`,
        min: m.minutes,
        tgt: m.target,
        examPause: m.examPause
      };
    });

    const target = state.settings.dailyTargetMin || 180;
    const maxVal = Math.max(target, ...days.map(d => d.min), 60);
    const W = 480, H = 210, pL = 40, pR = 14, pT = 20, pB = 32;
    const pw = W - pL - pR, ph = H - pT - pB;
    const step = pw / 14;
    const bw = Math.max(12, step - 7);
    const targetY = pT + ph - (target / maxVal) * ph;

    const bars = days.map((d, i) => {
      const bh = (d.min / maxVal) * ph;
      const x = pL + i * step + (step - bw) / 2;
      const y = pT + ph - bh;
      const color = d.min >= d.tgt && d.min > 0
        ? 'var(--success)'
        : d.min > 0
          ? 'var(--accent)'
          : d.examPause
            ? 'var(--purple)'
            : 'var(--surface-2)';
      const tip = d.examPause && d.min === 0
        ? `${d.ds}: College Exam Pause (Streak Protected)`
        : `${d.ds}: ${d.min} min (Target: ${d.tgt} min)`;
      return `
        <rect class="chart-hover" x="${x.toFixed(1)}" y="${(d.min > 0 ? y : pT + ph - 3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, bh).toFixed(1)}" rx="4" fill="${color}" data-tip="${D.esc(tip)}"/>
        ${(i % 2 === 0 || i === 13) ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${d.lbl}</text>` : ''}`;
    }).join('');

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily Study Time Bar Chart">
        <line x1="${pL}" y1="${pT + ph}" x2="${W - pR}" y2="${pT + ph}" stroke="var(--border)"/>
        <line x1="${pL}" y1="${targetY.toFixed(1)}" x2="${W - pR}" y2="${targetY.toFixed(1)}" stroke="var(--warn)" stroke-width="1.4" stroke-dasharray="4 4"/>
        <text x="${W - pR}" y="${Math.max(11, targetY - 5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--warn)">Target ${target}m</text>
        <text x="${pL - 6}" y="${pT + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${maxVal}m</text>
        <text x="${pL - 6}" y="${pT + ph}" text-anchor="end" font-size="10" fill="var(--text-muted)">0</text>
        ${bars}
      </svg>`;
  }

  // 3. Weekly Study Progress (Last 8 Weeks + 20h Target Line)
  function drawWeekly(container, state) {
    if (!container) return;
    const weeks = Array.from({ length: 8 }, (_, idx) => {
      const w = 7 - idx;
      let mins = 0, tasks = 0;
      for (let k = -((w + 1) * 7 - 1); k <= -(w * 7); k++) {
        const m = D.getDayMetrics(state, D.offsetDateStr(k));
        mins += m.minutes;
        tasks += m.completed;
      }
      return { lbl: w === 0 ? 'This Wk' : `W-${w}`, hrs: +(mins / 60).toFixed(1), tasks };
    });

    const targetHrs = 20;
    const maxH = Math.max(targetHrs, ...weeks.map(w => w.hrs), 10);
    const W = 480, H = 210, pL = 40, pR = 14, pT = 20, pB = 32;
    const pw = W - pL - pR, ph = H - pT - pB;
    const step = pw / 8;
    const bw = Math.min(34, step - 12);
    const targetY = pT + ph - (targetHrs / maxH) * ph;
    const pts = [];

    const bars = weeks.map((w, i) => {
      const bh = (w.hrs / maxH) * ph;
      const xc = pL + i * step + step / 2;
      const y = pT + ph - bh;
      pts.push(`${xc.toFixed(1)},${y.toFixed(1)}`);
      return `
        <rect class="chart-hover" x="${(xc - bw / 2).toFixed(1)}" y="${(w.hrs > 0 ? y : pT + ph - 3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, bh).toFixed(1)}" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2" data-tip="${D.esc(w.lbl)}: ${w.hrs} hrs · ${w.tasks} tasks completed"/>
        <circle cx="${xc.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="var(--accent)"/>
        <text x="${xc.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${w.lbl}</text>`;
    }).join('');

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly Study Hours Chart">
        <line x1="${pL}" y1="${pT + ph}" x2="${W - pR}" y2="${pT + ph}" stroke="var(--border)"/>
        <line x1="${pL}" y1="${targetY.toFixed(1)}" x2="${W - pR}" y2="${targetY.toFixed(1)}" stroke="var(--success)" stroke-width="1.3" stroke-dasharray="4 4"/>
        <text x="${W - pR}" y="${Math.max(11, targetY - 5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--success)">20h Pace</text>
        <text x="${pL - 6}" y="${pT + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${maxH}h</text>
        <text x="${pL - 6}" y="${pT + ph}" text-anchor="end" font-size="10" fill="var(--text-muted)">0h</text>
        <polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${pts.join(' ')}"/>
        ${bars}
      </svg>`;
  }

  // 4. Monthly Progress Bar Chart (Last 6 Months)
  function drawMonthly(container, state) {
    if (!container) return;
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, idx) => {
      const dt = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      let mins = 0, done = 0;
      Object.keys(state.dailyLogs).forEach(ds => {
        if (ds.startsWith(ym)) {
          const m = D.getDayMetrics(state, ds);
          mins += m.minutes;
          done += m.completed;
        }
      });
      return {
        lbl: dt.toLocaleDateString(undefined, { month: 'short' }),
        ym,
        hrs: +(mins / 60).toFixed(1),
        done
      };
    });

    const maxH = Math.max(...months.map(m => m.hrs), 20);
    const W = 480, H = 210, pL = 40, pR = 14, pT = 20, pB = 32;
    const pw = W - pL - pR, ph = H - pT - pB;
    const step = pw / 6;
    const bw = Math.min(44, step - 16);

    const bars = months.map((mo, i) => {
      const bh = (mo.hrs / maxH) * ph;
      const xc = pL + i * step + step / 2;
      const y = pT + ph - bh;
      return `
        <rect class="chart-hover" x="${(xc - bw / 2).toFixed(1)}" y="${(mo.hrs > 0 ? y : pT + ph - 3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, bh).toFixed(1)}" rx="6" fill="var(--purple)" data-tip="${mo.ym}: ${mo.hrs} hrs · ${mo.done} tasks done"/>
        <text x="${xc.toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">${mo.hrs}h</text>
        <text x="${xc.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${mo.lbl}</text>`;
    }).join('');

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly Study Hours Chart">
        <line x1="${pL}" y1="${pT + ph}" x2="${W - pR}" y2="${pT + ph}" stroke="var(--border)"/>
        <text x="${pL - 6}" y="${pT + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${maxH}h</text>
        <text x="${pL - 6}" y="${pT + ph}" text-anchor="end" font-size="10" fill="var(--text-muted)">0h</text>
        ${bars}
      </svg>`;
  }

  // 5. Subject-Wise Mastery Horizontal Bar Chart (4-Stage Progress)
  function drawSubjects(container, state, phaseFilter = 'ALL') {
    if (!container) return;
    const subs = state.subjects.filter(s => phaseFilter === 'ALL' || s.phase === phaseFilter);
    if (!subs.length) {
      container.innerHTML = `<div class="empty-state">No subjects in this phase filter.</div>`;
      return;
    }

    const rowH = 30;
    const W = 760;
    const labelW = 270;
    const barAreaW = W - labelW - 68;
    const H = subs.length * rowH + 14;

    const rows = subs.map((s, i) => {
      const tops = state.topics.filter(t => t.subjectId === s.id);
      const totalSt = tops.length * 4;
      const doneSt = tops.reduce((sum, t) => sum + (t.stages?.s1 ? 1 : 0) + (t.stages?.s2 ? 1 : 0) + (t.stages?.s3 ? 1 : 0) + (t.stages?.s4 ? 1 : 0), 0);
      const doneTops = tops.filter(t => t.status === 'Completed').length;
      const pct = totalSt ? Math.round((doneSt / totalSt) * 100) : 0;
      const y = 8 + i * rowH;
      const shortName = s.name.length > 36 ? s.name.slice(0, 34) + '…' : s.name;
      const fillW = pct > 0 ? Math.max(8, (pct / 100) * barAreaW) : 0;

      return `
        <g class="chart-hover" data-tip="${D.esc(s.name)} (${s.phase}): ${doneTops}/${tops.length} topics done · ${doneSt}/${totalSt} verification stages (${pct}%)">
          <text x="${labelW - 10}" y="${y + 15}" text-anchor="end" font-size="12" fill="var(--text)">${D.esc(shortName)}</text>
          <rect x="${labelW}" y="${y + 5}" width="${barAreaW}" height="14" rx="7" fill="var(--surface-2)"/>
          <rect x="${labelW}" y="${y + 5}" width="${fillW.toFixed(1)}" height="14" rx="7" fill="${D.esc(s.color || 'var(--accent)')}"/>
          <text x="${labelW + barAreaW + 10}" y="${y + 16}" font-size="12" font-weight="700" fill="var(--text)">${pct}%</text>
        </g>`;
    }).join('');

    container.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Subject-Wise Mastery Chart">${rows}</svg>`;
  }

  // 6. GATE EC Mock Trajectory Chart (with AIR <100 = 68+ and AIR <50 = 75+ Benchmark Lines)
  function drawMocks(container, state) {
    if (!container) return;
    const mocks = (state.mocks || []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    if (!mocks.length) {
      container.innerHTML = `<div class="empty-state">No GATE mock tests logged yet. Click <strong>+ Log Mock Test</strong> once you begin Phase 6–8 tests to track your climb toward <strong>68+ (AIR &lt;100)</strong> and <strong>75+ (AIR &lt;50)</strong>.</div>`;
      return;
    }

    const normalized = mocks.map(m => {
      const max = Math.max(1, Number(m.max) || 100);
      const raw = Number(m.score) || 0;
      const pct100 = +((raw / max) * 100).toFixed(2);
      return { ...m, pct100 };
    });

    const W = 760, H = 240, pL = 44, pR = 20, pT = 22, pB = 34;
    const pw = W - pL - pR, ph = H - pT - pB;
    const minY = Math.min(0, ...normalized.map(m => m.pct100));
    const maxY = 100;
    const rangeY = Math.max(1, maxY - minY);
    const mapY = (val) => pT + ph - ((val - minY) / rangeY) * ph;

    const yAir100 = mapY(68);
    const yAir50 = mapY(75);
    const yZero = mapY(0);

    const pts = [];
    const dots = normalized.map((m, i) => {
      const x = normalized.length === 1
        ? pL + pw / 2
        : pL + (i / (normalized.length - 1)) * pw;
      const y = mapY(m.pct100);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      const fill = m.pct100 >= 75 ? 'var(--success)' : m.pct100 >= 68 ? 'var(--accent)' : 'var(--warn)';
      const tip = `${m.date} · ${m.name} (${m.kind}): ${m.score}/${m.max} (${m.pct100}%) · Neg: -${m.neg || 0}`;
      const showLbl = normalized.length <= 10 || i === 0 || i === normalized.length - 1 || i % Math.ceil(normalized.length / 8) === 0;
      return `
        <circle class="chart-hover" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${fill}" stroke="var(--surface)" stroke-width="2" data-tip="${D.esc(tip)}"/>
        <text x="${x.toFixed(1)}" y="${Math.max(14, y - 10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text)">${m.pct100}</text>
        ${showLbl ? `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${D.esc(m.date.slice(5))}</text>` : ''}`;
    }).join('');

    const poly = pts.length > 1
      ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" points="${pts.join(' ')}"/>`
      : '';

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="GATE EC Mock Score Trajectory">
        <line x1="${pL}" y1="${yZero.toFixed(1)}" x2="${W - pR}" y2="${yZero.toFixed(1)}" stroke="var(--border)"/>
        <line x1="${pL}" y1="${yAir100.toFixed(1)}" x2="${W - pR}" y2="${yAir100.toFixed(1)}" stroke="var(--warn)" stroke-width="1.4" stroke-dasharray="5 4"/>
        <text x="${W - pR}" y="${(yAir100 - 4).toFixed(1)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--warn)">AIR &lt;100 Zone (~68/100)</text>
        <line x1="${pL}" y1="${yAir50.toFixed(1)}" x2="${W - pR}" y2="${yAir50.toFixed(1)}" stroke="var(--success)" stroke-width="1.4" stroke-dasharray="5 4"/>
        <text x="${W - pR}" y="${(yAir50 - 4).toFixed(1)}" text-anchor="end" font-size="10" font-weight="700" fill="var(--success)">AIR &lt;50 Zone (75+/100)</text>
        <text x="${pL - 6}" y="${pT + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">100</text>
        <text x="${pL - 6}" y="${(yZero + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--text-muted)">0</text>
        ${poly}
        ${dots}
      </svg>`;
  }

  return { drawPie, drawDaily, drawWeekly, drawMonthly, drawSubjects, drawMocks };
})();