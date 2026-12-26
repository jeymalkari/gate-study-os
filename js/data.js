/* ==========================================================================
   GATE Study OS — Complete Jan 4, 2027 – Dec 31, 2028 Curriculum & State Engine
   Zero-build plain script (works offline via file:// and on GitHub Pages)
   ========================================================================== */

window.StudyData = (() => {
  'use strict';

  const STORAGE_KEY = 'gate_study_os_2027_2028_v1';
  const GH_CFG_KEY = 'gate_study_os_gh_sync_cfg_v1';

  const PHASES = [
    { id: 'P1', label: 'Phase 1', range: 'Jan 4 – Mar 31, 2027', start: '2027-01-04', end: '2027-03-31', focus: 'Math Ramp, Network Theory, Digital I, C & LTspice' },
    { id: 'P2', label: 'Phase 2', range: 'Apr 1 – Jun 30, 2027', start: '2027-04-01', end: '2027-06-30', focus: 'Linear Algebra, Electronic Devices, Digital II/COA, C++ DSA' },
    { id: 'P3', label: 'Phase 3', range: 'Jul 1 – Sep 30, 2027', start: '2027-07-01', end: '2027-09-30', focus: 'Probability/Complex, Signals & DSP, Analog I, Python SciPy' },
    { id: 'P4', label: 'Phase 4', range: 'Oct 1 – Dec 31, 2027', start: '2027-10-01', end: '2027-12-31', focus: 'Vector Calc/DE, Analog II, Control Systems, Bare-Metal C' },
    { id: 'P5', label: 'Phase 5', range: 'Jan 1 – Mar 31, 2028', start: '2028-01-01', end: '2028-03-31', focus: 'Electromagnetics, Communications I, Verilog RTL & DP' },
    { id: 'P6', label: 'Phase 6', range: 'Apr 1 – Jun 30, 2028', start: '2028-04-01', end: '2028-06-30', focus: 'Communications II, General Aptitude, 25-Yr PYQ Sweep #1' },
    { id: 'P7', label: 'Phase 7', range: 'Jul 1 – Sep 30, 2028', start: '2028-07-01', end: '2028-09-30', focus: 'Subject & Multi-Subject Test Series + Weak-Topic Surgery' },
    { id: 'P8', label: 'Phase 8', range: 'Oct 1 – Dec 31, 2028', start: '2028-10-01', end: '2028-12-31', focus: '35–45 Full-Length Mocks, Mistake Cycles & AIR <100 Peak' }
  ];

  const TRACKS = [
    { id: 'MATH', name: 'Engineering Mathematics (GATE Sec 1)', color: '#3b82f6' },
    { id: 'ECE', name: 'Core ECE (GATE Sec 2–8)', color: '#ef4444' },
    { id: 'APT', name: 'General Aptitude (15 Marks)', color: '#eab308' },
    { id: 'SW', name: 'Software Spine (C/C++, DSA, Python, Embedded, Verilog)', color: '#8b5cf6' },
    { id: 'TEST', name: 'PYQ Sweeps, Mocks & Rank Conditioning', color: '#10b981' }
  ];

  const QUOTES = [
    'Problem-solving time must always equal or exceed PW Pi lecture time. Never watch passively.',
    'AIR <100 in GATE EC is built on 68–75/100 ruthless accuracy—lock Aptitude (14/15) and Math (12/13) first.',
    '0% college dependency means 100% ownership: derive closed-book, solve PYQs, and verify in LTspice/Python.',
    'Protect the Friday Recall Shield: 45 minutes of old mixed problems prevents 18 months of decay.',
    'Three steady DSA problems a week quietly compounds into 300+ problems by December 2028.'
  ];

  // Timezone-safe Local Date Utilities
  function getLocalDateStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function parseLocalDate(s) {
    const [y, m, d] = (s || getLocalDateStr()).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function offsetDateStr(days, base = null) {
    const d = base ? parseLocalDate(base) : new Date();
    d.setDate(d.getDate() + days);
    return getLocalDateStr(d);
  }

  function daysBetween(startStr, endStr) {
    return Math.round((parseLocalDate(endStr) - parseLocalDate(startStr)) / 86400000);
  }

  function formatPrettyDate(s) {
    return parseLocalDate(s).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Build Complete Clean Jan 4, 2027 – Dec 31, 2028 Curriculum (0% Initial Progress)
  function buildDefaultState() {
    const subjects = [];
    const topics = [];

    // [phase, track, name, book, color, [ [title, priority, gate, deadline] ]]
    const blueprint = [
      // PHASE 1: Jan 4 – Mar 31, 2027
      ['P1', 'MATH', 'Math Ramp from Zero & Calculus I', 'PW Pi + Kreyszig / MIT 18.01', '#3b82f6', [
        ['Algebra, Trigonometry, Functions & Complex Numbers Ramp', 'High', true, '2027-01-24'],
        ['Limits, Continuity, Mean Value Theorems & Differentiation', 'High', true, '2027-02-14'],
        ['Definite/Indefinite Integration & Applications', 'High', true, '2027-03-07'],
        ['First-Order & Basic Second-Order ODEs', 'High', true, '2027-03-31']
      ]],
      ['P1', 'ECE', 'Network Theory (GATE Sec 2)', 'PW Pi + Alexander & Sadiku', '#ef4444', [
        ['KCL, KVL, Nodal & Mesh Analysis + Dependent Sources', 'High', true, '2027-01-24'],
        ['Superposition, Thevenin, Norton, Reciprocity & Max Power', 'High', true, '2027-02-10'],
        ['Sinusoidal Steady-State: Phasors, Resonance & Complex Power', 'High', true, '2027-02-28'],
        ['RC, RL & RLC Transient Analysis (Time & Laplace Domain)', 'High', true, '2027-03-18'],
        ['Two-Port Networks (Z, Y, h, ABCD) & Wye-Delta Transforms', 'High', true, '2027-03-31']
      ]],
      ['P1', 'ECE', 'Digital Electronics I (GATE Sec 5)', 'PW Pi + Harris & Harris', '#f97316', [
        ['Number Systems (Binary, Signed Integer, Floating-Point)', 'High', true, '2027-01-25'],
        ['Boolean Algebra, Logic Gates & K-Map Minimisation', 'High', true, '2027-02-14'],
        ['Combinational Circuits: Mux, Decoders, Adders & Comparators', 'High', true, '2027-03-05'],
        ['Latches, Flip-Flops, Counters, Shift Registers & FSMs', 'High', true, '2027-03-31']
      ]],
      ['P1', 'SW', 'C Foundations, Linux & Git Workflow', 'K&R C + GCC + Git', '#8b5cf6', [
        ['Linux Terminal, GCC Compilation & Git/GitHub Workflow', 'High', false, '2027-01-20'],
        ['C Fundamentals: Pointers, Arrays, Structs & Memory Layout', 'High', false, '2027-02-20'],
        ['Bit Manipulation, File I/O & Modular Debugging in C', 'Medium', false, '2027-03-31']
      ]],

      // PHASE 2: Apr 1 – Jun 30, 2027
      ['P2', 'MATH', 'Linear Algebra & Multivariable Calculus', 'PW Pi + Gilbert Strang (18.06)', '#2563eb', [
        ['Vector Spaces, Basis, Linear Independence & Rank', 'High', true, '2027-04-22'],
        ['Systems of Linear Equations, Eigenvalues, Eigenvectors & SVD', 'High', true, '2027-05-18'],
        ['Partial Derivatives, Maxima/Minima, Taylor Series & Multiple Integrals', 'High', true, '2027-06-30']
      ]],
      ['P2', 'ECE', 'Electronic Devices (GATE Sec 3)', 'PW Pi + Donald Neamen', '#dc2626', [
        ['Energy Bands in Solids, Intrinsic/Extrinsic & Carrier Concentration', 'High', true, '2027-04-20'],
        ['Drift, Diffusion, Mobility, Generation-Recombination & Continuity Eq.', 'High', true, '2027-05-08'],
        ['PN Junction Electrostatics, Breakdown & Zener Diode Physics', 'High', true, '2027-05-25'],
        ['BJT Device Physics, MOS Capacitor, MOSFET & MOSFET Scaling', 'High', true, '2027-06-15'],
        ['Optoelectronics: LED, Photodiode & Solar Cell', 'Medium', true, '2027-06-30']
      ]],
      ['P2', 'ECE', 'Digital II & Computer Organisation (GATE Sec 5)', 'PW Pi + Harris & Harris', '#ea580c', [
        ['Static CMOS Gates, Propagation Delay, Setup/Hold & Critical Path', 'High', true, '2027-04-25'],
        ['Sample-and-Hold, ADCs, DACs & Semiconductor Memories (ROM/SRAM/DRAM)', 'High', true, '2027-05-20'],
        ['Machine Instructions, Addressing Modes, ALU, Datapath & Pipelining', 'High', true, '2027-06-30']
      ]],
      ['P2', 'SW', 'C++ STL, Python Scientific Stack & DSA I', 'Striver/NeetCode + NumPy', '#7c3aed', [
        ['C++ STL Essentials & Python NumPy/Matplotlib Plotting', 'Medium', false, '2027-04-25'],
        ['DSA Block 1: Arrays, Strings, Recursion & Two Pointers (20+ probs)', 'High', false, '2027-05-25'],
        ['DSA Block 2: Linked Lists, Stacks & Queues (40+ cumulative)', 'High', false, '2027-06-30']
      ]],

      // PHASE 3: Jul 1 – Sep 30, 2027
      ['P3', 'MATH', 'Probability, Statistics & Complex Analysis', 'PW Pi + Kreyszig', '#1d4ed8', [
        ['Combinatorial & Conditional Probability, Bayes & Joint Distributions', 'High', true, '2027-07-24'],
        ['Binomial, Poisson, Exponential, Normal + Correlation & Regression', 'High', true, '2027-08-18'],
        ['Analytic Functions, Cauchy Integral, Taylor/Laurent & Residue Theorem', 'High', true, '2027-09-30']
      ]],
      ['P3', 'ECE', 'Signals, Systems & DSP (GATE Sec 2)', 'PW Pi + Alan Oppenheim', '#d97706', [
        ['LTI Systems, Causality, Stability, Impulse Response & Convolution', 'High', true, '2027-07-20'],
        ['Fourier Series, Continuous/Discrete Fourier Transform & Frequency Resp.', 'High', true, '2027-08-10'],
        ['Laplace Transform, Poles/Zeros, Group & Phase Delay', 'High', true, '2027-08-28'],
        ['Nyquist Sampling, Reconstruction, Z-Transform, DFT/FFT & FIR/IIR Filters', 'High', true, '2027-09-30']
      ]],
      ['P3', 'ECE', 'Analog Circuits I (GATE Sec 4)', 'PW Pi + Behzad Razavi', '#b91c1c', [
        ['Diode Clippers, Clampers, Rectifiers & Voltage Regulators', 'High', true, '2027-07-25'],
        ['BJT & MOSFET DC Biasing, Stability & AC Coupling', 'High', true, '2027-08-20'],
        ['Small-Signal Models, Single-Stage Amplifiers & Frequency Response', 'High', true, '2027-09-30']
      ]],
      ['P3', 'SW', 'DSA II (Trees/Heaps) & Python SciPy DSP', 'SciPy + Curated DSA Sheet', '#6d28d9', [
        ['DSA Block 3: Binary Search, Trees, BSTs & Heaps (90+ cumulative)', 'High', false, '2027-09-15'],
        ['Python SciPy FFT Spectrum Analysis & Digital Filter Verification', 'Medium', false, '2027-09-30']
      ]],

      // PHASE 4: Oct 1 – Dec 31, 2027
      ['P4', 'MATH', 'Vector Calculus, Higher ODEs & PDEs', 'PW Pi + Kreyszig', '#0284c7', [
        ['Gradient, Divergence, Curl + Gauss, Green & Stokes Theorems', 'High', true, '2027-10-30'],
        ['Higher-Order Linear ODEs, Euler-Cauchy & Variation of Parameters', 'High', true, '2027-11-30'],
        ['Partial Differential Equations (Variable Separable) & Numerical Methods', 'Medium', true, '2027-12-31']
      ]],
      ['P4', 'ECE', 'Analog Circuits II (GATE Sec 4)', 'PW Pi + Behzad Razavi', '#991b1b', [
        ['Current Mirrors, Active Loads & Differential Amplifiers', 'High', true, '2027-10-28'],
        ['Op-Amp Circuits: Amplifiers, Integrators, Filters & Schmitt Trigger', 'High', true, '2027-11-28'],
        ['Feedback Topologies, Oscillators, Miller Compensation & Phase Margin', 'High', true, '2027-12-31']
      ]],
      ['P4', 'ECE', 'Control Systems (GATE Sec 6)', 'PW Pi + Norman Nise', '#059669', [
        ['Feedback Principle, Transfer Functions, Block Diagrams & Signal Flow', 'High', true, '2027-10-25'],
        ['Transient/Steady-State Response, Routh-Hurwitz & Root Locus', 'High', true, '2027-11-18'],
        ['Bode Plots, Nyquist Stability, Compensators & PID Controllers', 'High', true, '2027-12-12'],
        ['State-Space Models, Controllability & Observability', 'High', true, '2027-12-31']
      ]],
      ['P4', 'SW', 'Bare-Metal Embedded C & DSA III (Graphs)', 'STM32/ESP32 + Graphs', '#9333ea', [
        ['Bare-Metal C: GPIO, Timers, Interrupts, PWM & UART/SPI/I2C', 'High', false, '2027-11-25'],
        ['DSA Block 4: Graphs, BFS/DFS, Topological Sort & Shortest Paths (140+)', 'High', false, '2027-12-31']
      ]],

      // PHASE 5: Jan 1 – Mar 31, 2028
      ['P5', 'ECE', 'Electromagnetics (GATE Sec 8)', 'PW Pi + Matthew Sadiku', '#0891b2', [
        ['Maxwell Equations, Boundary Conditions, Wave Eq. & Poynting Vector', 'High', true, '2028-01-28'],
        ['Plane Waves: Reflection, Refraction, Polarization & Skin Depth', 'High', true, '2028-02-15'],
        ['Transmission Lines, Impedance Matching, S-Parameters & Smith Chart', 'High', true, '2028-03-05'],
        ['Rectangular/Circular Waveguides, Optical Fibers & Dipole/Array Antennas', 'High', true, '2028-03-31']
      ]],
      ['P5', 'ECE', 'Communications I: Random & Analog (GATE Sec 7)', 'PW Pi + B.P. Lathi', '#ca8a04', [
        ['Random Processes, Autocorrelation, PSD, White Noise & LTI Filtering', 'High', true, '2028-02-10'],
        ['AM, DSB-SC, SSB, FM/PM Modulation, Demodulation & Superheterodyne', 'High', true, '2028-03-31']
      ]],
      ['P5', 'SW', 'Verilog RTL Basics & DSA IV (Dynamic Prog.)', 'Icarus Verilog + DP Sheet', '#7e22ce', [
        ['Verilog RTL: Combinational/Sequential Design, FSMs & Testbenches', 'High', false, '2028-02-28'],
        ['DSA Block 5: Greedy & Dynamic Programming (200+ cumulative)', 'High', false, '2028-03-31']
      ]],

      // PHASE 6: Apr 1 – Jun 30, 2028
      ['P6', 'ECE', 'Communications II: Digital & Info Theory (GATE Sec 7)', 'PW Pi + B.P. Lathi', '#b45309', [
        ['Information Theory: Entropy, Source Coding, Mutual Info & Capacity', 'High', true, '2028-04-22'],
        ['PCM, DPCM, ASK, PSK, FSK, QAM, Bandwidth & ISI', 'High', true, '2028-05-15'],
        ['MAP/ML Detection, Matched Filter, BER, Hamming Codes & CRC', 'High', true, '2028-06-10']
      ]],
      ['P6', 'APT', 'General Aptitude (15 High-ROI Marks)', 'PW Pi Aptitude + GATE PYQs', '#eab308', [
        ['Quantitative Aptitude: Algebra, Geometry, Ratios, Permutations & Data', 'High', true, '2028-05-20'],
        ['Verbal, Analytical & Spatial Aptitude Daily Drill (Target 13–14/15)', 'High', true, '2028-06-30']
      ]],
      ['P6', 'TEST', '25-Year GATE EC PYQ Sweep #1 & DSA V', 'GATE EC 2003–2028 PYQs', '#10b981', [
        ['Complete 25-Year PYQs: Math, Networks, Digital & Control', 'High', true, '2028-05-25'],
        ['Complete 25-Year PYQs: Devices, Analog, Signals, Comms & EM', 'High', true, '2028-06-30'],
        ['DSA Steady State Block (250+ cumulative problems)', 'Medium', false, '2028-06-30']
      ]],

      // PHASE 7: Jul 1 – Sep 30, 2028
      ['P7', 'TEST', 'Subject/Multi-Subject Test Series & Depth Repair', '2 National Test Series + Textbooks', '#059669', [
        ['All 8 Single-Subject Timed Tests (Score >=65% on each)', 'High', true, '2028-08-10'],
        ['Weak-Subject Surgery: Razavi / Oppenheim / Lathi Hard Problems', 'High', true, '2028-09-05'],
        ['Multi-Subject Mixed Tests (Consistently 65–72+/100)', 'High', true, '2028-09-30'],
        ['DSA Maintenance Mode (290–300+ cumulative problems)', 'Medium', false, '2028-09-30']
      ]],

      // PHASE 8: Oct 1 – Dec 31, 2028
      ['P8', 'TEST', 'AIR <100 Peak Conditioning (Full Mocks)', '35–45 Full-Length Mocks + Mistake Book', '#16a34a', [
        ['Full-Length Mocks #1–15 (Virtual Calculator Mastery + 3h Analysis)', 'High', true, '2028-10-31'],
        ['Full-Length Mocks #16–30 + Mistake Notebook Cycle #1 & #2', 'High', true, '2028-11-30'],
        ['Full-Length Mocks #31–45 + Final Rapid Revision (72–80+/100 steady)', 'High', true, '2028-12-31']
      ]]
    ];

    blueprint.forEach(([phase, track, name, book, color, tList], sIdx) => {
      const sId = `subj_${phase}_${sIdx + 1}`;
      subjects.push({ id: sId, phase, track, name, book, color });
      tList.forEach(([title, priority, gate, deadline], tIdx) => {
        topics.push({
          id: `top_${sIdx + 1}_${tIdx + 1}`,
          subjectId: sId,
          title,
          status: 'Not Started',
          priority,
          revision: 'None',
          deadline,
          nextRevision: '',
          gate,
          stages: { s1: false, s2: false, s3: false, s4: false }
        });
      });
    });

    const capstones = [
      { id: 'cap_1', phase: 'P1', title: 'Q1 2027: RC/RLC Transient & Thevenin Analyzer (LTspice + Breadboard + C/Python)', stack: 'LTspice · Breadboard · C', done: false },
      { id: 'cap_2', phase: 'P2', title: 'Q2 2027: PN Junction & MOSFET Scaling Curves + Static CMOS Delay Sim', stack: 'Python NumPy · LTspice', done: false },
      { id: 'cap_3', phase: 'P3', title: 'Q3 2027: Real-Time FFT Spectrum Analyzer & FIR/IIR Filter + Amplifier Gain Check', stack: 'Python SciPy · LTspice', done: false },
      { id: 'cap_4', phase: 'P4', title: 'Q4 2027: Bare-Metal STM32/ESP32 PWM Control Loop (Logic Analyzer Verified)', stack: 'Embedded C · USB LA', done: false },
      { id: 'cap_5', phase: 'P5', title: 'Q5 2028: Parameterized ALU / UART Transmitter in Verilog RTL + Smith Chart Viz', stack: 'Icarus Verilog · Python', done: false }
    ];

    const goals = [
      { id: 'goal_p1', title: 'Phase 1 Exit Gate: >=80% on 50 Network + Digital I PYQs & Q1 Build', horizon: 'Phase Exit Gate', deadline: '2027-03-31', progress: 0, notes: 'Starts Jan 4, 2027. Finish Math Ramp, Networks, Digital I, and C fundamentals.' },
      { id: 'goal_p4', title: 'Year 1 Exit Gate: 5.5/8 GATE Sections Done + 4 Builds + 140 DSA', horizon: 'Phase Exit Gate', deadline: '2027-12-31', progress: 0, notes: 'Complete Math, Networks, Devices, Digital/COA, Signals, Analog, Control, Embedded C.' },
      { id: 'goal_p6', title: 'Phase 6 Exit Gate: 100% GATE EC Syllabus + 25-Yr PYQ Sweep #1', horizon: 'Phase Exit Gate', deadline: '2028-06-30', progress: 0, notes: 'Finish EM, Comms I/II, Aptitude, and full 2003–2028 PYQ Mistake Notebook.' },
      { id: 'goal_air', title: 'Dec 31, 2028 Target: 35–45 Mocks @ 72–80+/100 (AIR <100 Ready)', horizon: 'GATE AIR <100 / 2029', deadline: '2028-12-31', progress: 0, notes: 'Under 5% negative-marking loss; 300+ DSA problems solved; ready for Feb 2029 exam.' }
    ];

    const notes = [
      {
        id: 'note_protocol',
        title: 'Operating Protocol: Jan 4, 2027 – Dec 31, 2028',
        date: '2027-01-04',
        subjectId: '',
        topicId: '',
        pinned: true,
        updatedAt: Date.now(),
        content: '## Non-Negotiable Rules\n- Problem-solving time >= PW Pi lecture time (never binge-watch).\n- Verify every topic across 4 stages: PW Pi -> DPP -> PYQ (>=80%) -> Textbook/Lab.\n- Protect Friday Recall Shield: 45–60 min on mixed previous-phase problems.\n- 0% College Dependency: 5–7 days of past university papers before exams for 8.0–8.5+ CGPA.\n## Pre-Launch Checklist (Before Jan 4, 2027)\n- [ ] Install LTspice, Python (NumPy/SciPy/Matplotlib), GCC/WSL, and Git\n- [ ] Queue Phase 1 PW Pi playlists: Math, Network Theory, Digital Electronics\n- [ ] Set up Private GitHub Repo for Phone <-> Laptop Commit Sync'
      },
      {
        id: 'note_week_tpl',
        title: 'Weekly 20-Hour Execution Template',
        date: '2027-01-04',
        subjectId: '',
        topicId: '',
        pinned: true,
        updatedAt: Date.now() - 2000,
        content: '## Mon – Thu (3 hrs/day)\n- 2.0 hrs: Core Theory (1 hr PW Pi lecture + 1 hr immediate DPP & numericals)\n- 1.0 hr: Software Spine (C/C++ -> 3–4 DSA problems/week -> Python/Embedded/Verilog)\n## Friday (3 hrs)\n- 1.0 hr: Friday Recall Shield (4–5 old mixed problems)\n- 2.0 hrs: GATE PYQ Drill + Mistake & Derivation Notebook\n## Saturday (3 hrs) & Sunday (2–3 hrs)\n- Sat: Selective International Textbook derivations & hard back-of-chapter problems\n- Sun: Desk Lab Capstone Build (LTspice / Python / Hardware) + GitHub Push Sync'
      }
    ];

    return {
      version: 1,
      updatedAt: Date.now(),
      settings: {
        userName: 'Engineer',
        dailyTargetMin: 180,
        theme: 'midnight-cobalt',
        startDate: '2027-01-04',
        targetDate: '2028-12-31'
      },
      subjects,
      topics,
      dailyLogs: {},
      dsaLogs: [],
      capstones,
      mocks: [],
      mistakes: [],
      notes,
      goals,
      sessions: [],
      activities: [
        { id: uid('act'), ts: Date.now(), text: 'Initialized clean Jan 4, 2027 – Dec 31, 2028 AIR <100 Plan' }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Array.isArray(p.subjects) && Array.isArray(p.topics)) {
          p.settings = Object.assign(
            { userName: 'Engineer', dailyTargetMin: 180, theme: 'midnight-cobalt', startDate: '2027-01-04', targetDate: '2028-12-31' },
            p.settings || {}
          );
          p.dailyLogs = p.dailyLogs || {};
          p.dsaLogs = p.dsaLogs || [];
          p.capstones = p.capstones || buildDefaultState().capstones;
          p.mocks = p.mocks || [];
          p.mistakes = p.mistakes || [];
          p.notes = p.notes || [];
          p.goals = p.goals || [];
          p.sessions = p.sessions || [];
          p.activities = p.activities || [];
          p.topics.forEach(t => {
            t.stages = Object.assign({ s1: false, s2: false, s3: false, s4: false }, t.stages || {});
          });
          return p;
        }
      }
    } catch (err) {
      console.error('State load failed:', err);
    }
    const fresh = buildDefaultState();
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    state.updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }

  // Day & Global Metrics
  function getDayMetrics(state, dateStr) {
    const log = state.dailyLogs[dateStr];
    const defT = state.settings.dailyTargetMin || 180;
    if (!log) return { minutes: 0, target: defT, total: 0, completed: 0, avgPct: 0, status: 'none', examPause: false };
    const entries = log.entries || [];
    const minutes = entries.reduce((a, e) => a + (Number(e.minutes) || 0), 0);
    const total = entries.length;
    const completed = entries.filter(e => e.status === 'Completed').length;
    const avgPct = total ? Math.round(entries.reduce((a, e) => a + (Number(e.percent) || 0), 0) / total) : 0;
    const target = Number(log.targetMin) || defT;
    const examPause = !!log.examPause;
    let status = 'none';
    if (minutes > 0 || total > 0) {
      status = ((minutes >= target && target > 0) || (total > 0 && completed === total && minutes > 0)) ? 'done' : 'partial';
    } else if (examPause) {
      status = 'exam';
    }
    return { minutes, target, total, completed, avgPct, status, examPause };
  }

  function computeStreaks(state) {
    const allDates = Object.keys(state.dailyLogs).sort();
    const activeSet = new Set();
    const pauseSet = new Set();

    allDates.forEach(d => {
      const m = getDayMetrics(state, d);
      if (m.minutes > 0 || m.completed > 0) activeSet.add(d);
      else if (m.examPause) pauseSet.add(d);
    });

    if (activeSet.size === 0) return { current: 0, longest: 0 };

    // Longest streak (exam-pause days bridge without adding to count)
    const minDate = allDates[0];
    const maxDate = allDates[allDates.length - 1];
    let longest = 0, run = 0;
    let cursor = minDate;
    let guard = 0;
    while (cursor <= maxDate && guard < 2000) {
      guard++;
      if (activeSet.has(cursor)) {
        run++;
        if (run > longest) longest = run;
      } else if (!pauseSet.has(cursor)) {
        run = 0;
      }
      cursor = offsetDateStr(1, cursor);
    }

    // Current streak walking backward from today (or yesterday)
    const today = getLocalDateStr();
    const yest = offsetDateStr(-1);
    let curDate = (activeSet.has(today) || pauseSet.has(today)) ? today : (activeSet.has(yest) || pauseSet.has(yest)) ? yest : null;
    let current = 0;
    guard = 0;
    while (curDate && (activeSet.has(curDate) || pauseSet.has(curDate)) && guard < 2000) {
      guard++;
      if (activeSet.has(curDate)) current++;
      curDate = offsetDateStr(-1, curDate);
    }

    return { current, longest };
  }

  function getDueRevisions(state) {
    const cutoff = offsetDateStr(7);
    return state.topics
      .filter(t => t.revision === 'Needs Revision' || (t.nextRevision && t.nextRevision <= cutoff && t.revision !== 'Mastered'))
      .sort((a, b) => (a.nextRevision || '9999').localeCompare(b.nextRevision || '9999'));
  }

  function getPhaseMetrics(state, phaseId) {
    const subIds = new Set(state.subjects.filter(s => s.phase === phaseId).map(s => s.id));
    const pTopics = state.topics.filter(t => subIds.has(t.subjectId));
    const done = pTopics.filter(t => t.status === 'Completed').length;
    const totalStages = pTopics.length * 4;
    const doneStages = pTopics.reduce((sum, t) => sum + (t.stages?.s1 ? 1 : 0) + (t.stages?.s2 ? 1 : 0) + (t.stages?.s3 ? 1 : 0) + (t.stages?.s4 ? 1 : 0), 0);
    const pct = totalStages ? Math.round((doneStages / totalStages) * 100) : 0;
    return { total: pTopics.length, done, totalStages, doneStages, pct };
  }

  function computeStats(state) {
    const totalTopics = state.topics.length;
    const completedTopics = state.topics.filter(t => t.status === 'Completed').length;
    const inProgressTopics = state.topics.filter(t => t.status === 'In Progress').length;
    const pendingTopics = totalTopics - completedTopics;

    const totalStages = totalTopics * 4;
    const doneStages = state.topics.reduce((s, t) => s + (t.stages?.s1 ? 1 : 0) + (t.stages?.s2 ? 1 : 0) + (t.stages?.s3 ? 1 : 0) + (t.stages?.s4 ? 1 : 0), 0);
    const overallPct = totalStages ? Math.round((doneStages / totalStages) * 100) : 0;

    let totalMinutes = 0, activeDays = 0;
    Object.keys(state.dailyLogs).forEach(d => {
      const m = getDayMetrics(state, d);
      totalMinutes += m.minutes;
      if (m.minutes > 0) activeDays++;
    });

    const streaks = computeStreaks(state);
    const bestMock = state.mocks.length ? Math.max(...state.mocks.map(m => Number(m.score) || 0)) : null;

    return {
      totalTopics, completedTopics, inProgressTopics, pendingTopics,
      totalStages, doneStages, overallPct,
      totalMinutes, totalHours: +(totalMinutes / 60).toFixed(1), activeDays,
      avgDailyMin: activeDays ? Math.round(totalMinutes / activeDays) : 0,
      currentStreak: streaks.current, longestStreak: streaks.longest,
      dueRevs: getDueRevisions(state),
      dsaCount: state.dsaLogs.length,
      bestMock
    };
  }

  return {
    STORAGE_KEY, GH_CFG_KEY, PHASES, TRACKS, QUOTES,
    getLocalDateStr, parseLocalDate, offsetDateStr, daysBetween, formatPrettyDate, uid, esc,
    buildDefaultState, loadState, saveState,
    getDayMetrics, computeStreaks, getDueRevisions, getPhaseMetrics, computeStats
  };
})();