/* ==========================================================================
   GATE Study OS — Day-by-Day Must-Do Mission Planner (Jan 4, 2027 – Dec 31, 2028)
   Computes exact daily Must-Do tasks for any clicked calendar date.
   ========================================================================== */

window.StudyPlanner = (() => {
  'use strict';

  const D = window.StudyData;

  function findActiveTopicForDate(state, subjectId, phase, dateStr) {
    const tops = state.topics.filter(t => t.subjectId === subjectId);
    if (!tops.length) return null;

    let idx = tops.findIndex(t => t.deadline && dateStr <= t.deadline);
    if (idx === -1) idx = tops.length - 1;

    const topic = tops[idx];
    const prevDeadline = idx > 0 && tops[idx - 1].deadline ? tops[idx - 1].deadline : null;
    const winStart = prevDeadline ? D.offsetDateStr(1, prevDeadline) : phase.start;
    const winEnd = topic.deadline || phase.end;

    const totalDays = Math.max(1, D.daysBetween(winStart, winEnd) + 1);
    const dayNum = Math.min(totalDays, Math.max(1, D.daysBetween(winStart, dateStr) + 1));
    const ratio = dayNum / totalDays;

    let stepLabel = 'PW Pi Detailed Lecture + Core Derivations + Same-Day DPP';
    let stageKey = 's1';
    let subtasks = [
      'Watch PW Pi detailed lecture (pause & derive equations yourself)',
      'Solve matching PW Pi DPP the same day without peeking',
      'Write key formulas & traps in your notes'
    ];

    if (ratio > 0.85) {
      stepLabel = 'Exit Check: Closed-Book Derivation + Textbook/Lab Verification';
      stageKey = 's4';
      subtasks = [
        'Derive core equations closed-book without notes',
        'Verify with LTspice / Python / selective textbook problems',
        'Flag any weak spots in Spaced Revision Queue'
      ];
    } else if (ratio > 0.60) {
      stepLabel = 'GATE EC 25-Year PYQ Drill (Target >=80%) + Mistake Logging';
      stageKey = 's3';
      subtasks = [
        'Solve 12–15 topic-wise GATE EC PYQs timed',
        'Log every concept gap or calc error in Mistake Notebook',
        'Review missed solutions thoroughly'
      ];
    } else if (ratio > 0.35) {
      stepLabel = 'DPP Completion + Standard Problem-Solving Practice';
      stageKey = 's2';
      subtasks = [
        'Complete all pending PW Pi DPP questions',
        'Solve 6–8 conceptual numericals from reference book',
        'Re-attempt any incorrect questions unassisted'
      ];
    }

    return { topic, dayNum, totalDays, stepLabel, stageKey, subtasks };
  }

  function getDayPlan(state, dateStr) {
    const startDate = state.settings.startDate || '2027-01-04';
    const targetDate = state.settings.targetDate || '2028-12-31';
    const dt = D.parseLocalDate(dateStr);
    const dow = dt.getDay(); // 0=Sun, 1=Mon ... 6=Sat

    // 1. Pre-launch window (before Jan 4, 2027)
    if (dateStr < startDate) {
      return {
        phaseLabel: 'Pre-Launch Setup',
        weekLabel: `Starts ${startDate}`,
        summary: 'Prepare your 0%-college-dependency tools & PW Pi playlists before Day 1.',
        tasks: [
          {
            id: `plan_${dateStr}_pre1`,
            tag: 'Desk Lab Setup',
            title: 'Install LTspice, Python (NumPy/SciPy/Matplotlib), GCC & Git',
            detail: 'Verify your completely offline laptop lab stack works smoothly.',
            minutes: 45,
            subjectId: '',
            topicId: '',
            stageKey: '',
            subtasks: ['Install LTspice & run 1 test RC circuit', 'Verify Python + GCC in terminal']
          },
          {
            id: `plan_${dateStr}_pre2`,
            tag: 'PW Pi Queue',
            title: 'Queue Phase 1 PW Pi Playlists (Math, Network Theory, Digital I)',
            detail: 'Bookmark only Phase 1 detailed courses + DPPs. Ignore one-shots for now.',
            minutes: 30,
            subjectId: '',
            topicId: '',
            stageKey: '',
            subtasks: ['Bookmark Engineering Math Calculus playlist', 'Bookmark Network Theory & Digital I playlists']
          },
          {
            id: `plan_${dateStr}_pre3`,
            tag: 'Sync Setup',
            title: 'Configure Private GitHub Repo for Phone <-> Laptop Sync',
            detail: 'Open Themes & GitHub Sync to connect your private data repo.',
            minutes: 20,
            subjectId: '',
            topicId: '',
            stageKey: '',
            subtasks: ['Create private repo gate-study-os-data', 'Save Fine-Grained PAT & test Push Sync']
          }
        ]
      };
    }

    // 2. Post-2028 window (Jan–Feb 2029 GATE Final Sprint)
    if (dateStr > targetDate) {
      return {
        phaseLabel: '2029 GATE Final Sprint',
        weekLabel: 'AIR <100 Exam Window',
        summary: 'Final mock accuracy conditioning, Mistake Notebook revision & exam calmness.',
        tasks: [
          {
            id: `plan_${dateStr}_post1`,
            tag: 'Final Revision',
            title: 'Rapid Revision: Mistake & Derivation Notebook + Formula Sheets',
            detail: 'Zero new theory. Review top traps across all 8 GATE EC sections.',
            minutes: 90,
            subjectId: '',
            topicId: '',
            stageKey: '',
            subtasks: ['Revise 15 Mistake Notebook entries', 'Drill Virtual Calculator speed']
          },
          {
            id: `plan_${dateStr}_post2`,
            tag: 'Mock Drill',
            title: 'Timed Full-Length GATE EC Mock + Error Audit',
            detail: 'Maintain 72–80+/100 with under 5% negative-marking loss.',
            minutes: 180,
            subjectId: '',
            topicId: '',
            stageKey: '',
            subtasks: ['3-hour strict exam timing', 'Classify every error immediately']
          }
        ]
      };
    }

    // 3. Active Journey Window (Jan 4, 2027 – Dec 31, 2028)
    const phase = D.PHASES.find(p => dateStr >= p.start && dateStr <= p.end) || D.PHASES[0];
    const dayOffset = Math.max(0, D.daysBetween(phase.start, dateStr));
    const weekNum = Math.floor(dayOffset / 7) + 1;

    const phaseSubs = state.subjects.filter(s => s.phase === phase.id);
    const coreSubs = phaseSubs.filter(s => s.track !== 'SW');
    const swSub = phaseSubs.find(s => s.track === 'SW') || null;
    const tasks = [];

    // Mon – Thu: Core Theory (120m) + Software Spine / Maintenance (60m)
    if (dow >= 1 && dow <= 4) {
      let chosenCore = null;
      if (coreSubs.length) {
        if (dow === 1) chosenCore = coreSubs[0];
        else if (dow === 2) chosenCore = coreSubs[1 % coreSubs.length];
        else if (dow === 3) chosenCore = coreSubs[2 % coreSubs.length];
        else chosenCore = coreSubs[(weekNum - 1) % coreSubs.length];
      }

      if (chosenCore) {
        const info = findActiveTopicForDate(state, chosenCore.id, phase, dateStr);
        if (info) {
          tasks.push({
            id: `plan_${dateStr}_core`,
            tag: `${chosenCore.name}`,
            title: `${info.topic.title}`,
            detail: `Day ${info.dayNum}/${info.totalDays} · ${info.stepLabel} · Ref: ${chosenCore.book || 'PW Pi'}`,
            minutes: 120,
            subjectId: chosenCore.id,
            topicId: info.topic.id,
            stageKey: info.stageKey,
            subtasks: info.subtasks
          });
        }
      }

      if (swSub) {
        const swInfo = findActiveTopicForDate(state, swSub.id, phase, dateStr);
        if (swInfo) {
          tasks.push({
            id: `plan_${dateStr}_sw`,
            tag: 'Software Spine',
            title: `${swInfo.topic.title}`,
            detail: `Day ${swInfo.dayNum}/${swInfo.totalDays} · Hands-on coding / 1 DSA problem · Ref: ${swSub.book || 'GCC / Sheet'}`,
            minutes: 60,
            subjectId: swSub.id,
            topicId: swInfo.topic.id,
            stageKey: 's4',
            subtasks: ['Write & run code cleanly without copy-pasting', 'Commit progress or log solved DSA problem']
          });
        }
      } else {
        tasks.push({
          id: `plan_${dateStr}_apt`,
          tag: 'Aptitude + DSA Maintenance',
          title: 'General Aptitude (30m) + 1 Timed DSA / Formula Drill (30m)',
          detail: 'Lock 13–14/15 free Aptitude marks while keeping coding sharp.',
          minutes: 60,
          subjectId: '',
          topicId: '',
          stageKey: '',
          subtasks: ['Solve 10 timed General Aptitude questions', 'Solve 1 medium DSA problem or revise Mistake Notebook']
        });
      }
    }

    // Friday: Recall Shield (60m) + Weekly GATE PYQ Drill (120m)
    else if (dow === 5) {
      const earlierTopics = state.topics.filter(t => t.deadline && t.deadline < dateStr).slice(-3);
      const recallHint = earlierTopics.length
        ? earlierTopics.map(t => t.title).join(' · ')
        : 'Current week derivations & core formulas (closed-book)';
      tasks.push({
        id: `plan_${dateStr}_fri1`,
        tag: 'Friday Recall Shield',
        title: 'Closed-Book Recall: 5 Mixed Unseen Problems from Earlier Topics',
        detail: `Focus areas: ${recallHint}`,
        minutes: 60,
        subjectId: '',
        topicId: '',
        stageKey: '',
        subtasks: ['Solve 5 mixed problems without opening notes', 'Flag any forgotten concept as Needs Revision']
      });

      const activeSummary = coreSubs.map(s => {
        const i = findActiveTopicForDate(state, s.id, phase, dateStr);
        return i ? `${s.name}: ${i.topic.title}` : s.name;
      }).join(' | ');
      const primarySub = coreSubs[0] || null;
      const primaryInfo = primarySub ? findActiveTopicForDate(state, primarySub.id, phase, dateStr) : null;

      tasks.push({
        id: `plan_${dateStr}_fri2`,
        tag: 'PYQ & Mistake Block',
        title: 'Weekly GATE EC PYQ Drill + Mistake & Derivation Notebook',
        detail: activeSummary || 'Solve 15–20 GATE PYQs from this week and log every trap.',
        minutes: 120,
        subjectId: primarySub?.id || '',
        topicId: primaryInfo?.topic.id || '',
        stageKey: 's3',
        subtasks: ['Solve 15–20 topic GATE PYQs under timer', 'Add every mistake to GATE Rank Engine -> Mistake Notebook']
      });
    }

    // Saturday: Deep International Textbook Problem Block (180m)
    else if (dow === 6) {
      const books = [...new Set(coreSubs.map(s => s.book).filter(Boolean))].join(' · ');
      const satSub = coreSubs[(weekNum) % Math.max(1, coreSubs.length)] || coreSubs[0];
      const satInfo = satSub ? findActiveTopicForDate(state, satSub.id, phase, dateStr) : null;
      tasks.push({
        id: `plan_${dateStr}_sat1`,
        tag: 'International Depth',
        title: satInfo ? `Deep Problem Solving: ${satInfo.topic.title}` : 'Deep Textbook Problem Block & PW Pi Quiz',
        detail: `Books: ${books || 'Standard International Textbooks'} · Solve hard conceptual exercises + weekly quiz.`,
        minutes: 180,
        subjectId: satSub?.id || '',
        topicId: satInfo?.topic.id || '',
        stageKey: 's4',
        subtasks: ['Solve 8–10 tough back-of-chapter conceptual problems', 'Take PW Pi topic/chapter quiz under timed mode']
      });
    }

    // Sunday: Desk-Lab Capstone Build (120m) + Weekly Audit & Sync (45m)
    else if (dow === 0) {
      const cap = (state.capstones || []).find(c => c.phase === phase.id);
      tasks.push({
        id: `plan_${dateStr}_sun1`,
        tag: '0%-College Desk Lab',
        title: cap ? cap.title : 'Phase Verification: Full Mock Analysis & Weak-Topic Repair',
        detail: cap ? `Stack: ${cap.stack} · Build, simulate, measure & push to GitHub.` : 'Analyze this week\'s timed tests and repair sub-65% topics.',
        minutes: 120,
        subjectId: '',
        topicId: '',
        stageKey: '',
        subtasks: ['Run simulation / hardware test & capture waveform or output', 'Commit build notes & code to GitHub']
      });
      tasks.push({
        id: `plan_${dateStr}_sun2`,
        tag: 'Weekly Audit & Sync',
        title: 'Weekly Velocity Check (vs 20h Target) + GitHub Push Sync',
        detail: 'Check Analytics weekly hours, clear due revisions, and sync phone <-> laptop.',
        minutes: 45,
        subjectId: '',
        topicId: '',
        stageKey: '',
        subtasks: ['Review Analytics -> Weekly Report', 'Click Push Sync to commit backup to private GitHub repo']
      });
    }

    // Add any Spaced Revisions specifically due on this date
    const dueToday = state.topics.filter(t => t.nextRevision === dateStr && t.revision !== 'Mastered');
    dueToday.forEach((t, idx) => {
      const sub = state.subjects.find(s => s.id === t.subjectId);
      tasks.push({
        id: `plan_${dateStr}_rev_${idx}`,
        tag: 'Revision Due Today',
        title: `Spaced Revision: ${t.title}`,
        detail: `${sub ? sub.name + ' · ' : ''}Active recall + 5 quick numericals.`,
        minutes: 30,
        subjectId: t.subjectId,
        topicId: t.id,
        stageKey: '',
        subtasks: ['Recall key formulas closed-book', 'Mark topic Revised in Curriculum']
      });
    });

    return {
      phaseLabel: `${phase.label} (${phase.range})`,
      weekLabel: `Week ${weekNum}`,
      summary: phase.focus,
      tasks
    };
  }

  return { getDayPlan };
})();