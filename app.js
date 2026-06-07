// Wartime Study Pomodoro App Logic
// Imports from official Google Firebase CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase Config derived from your CLI registration
const firebaseConfig = {
  projectId: "pomodoro-wartime-aaryan",
  appId: "1:584535670871:web:98eae4be571cf95ebba312",
  storageBucket: "pomodoro-wartime-aaryan.firebasestorage.app",
  apiKey: "AIzaSyDi3-xy0Qzwut1RCSOrT-DWZPRi_ldCP5c",
  authDomain: "pomodoro-wartime-aaryan.firebaseapp.com",
  messagingSenderId: "584535670871",
  projectNumber: "584535670871",
  version: "2"
};

// Application State
let db = null;
let isCloudActive = false;
const SYNC_PIN = "demis-cohort-aaryan"; // Shared document ID in Firestore

// Local cache structures
let studyLogs = [];
let sleepLogs = [];
let wasteLogs = [];
let routineLogs = [];
let customTasks = [];
let checkpoints = [];

// Exams state
const defaultExams = [
  { id: "exam-1", subject: "DSA Practical", type: "Practical", date: "2026-06-18", time: "09:00" },
  { id: "exam-2", subject: "React Practical", type: "Practical", date: "2026-06-20", time: "09:00" },
  { id: "exam-3", subject: "DSA & React Theory", type: "Theory", date: "2026-06-23", time: "10:00" },
  { id: "exam-4", subject: "Aptitude Theory", type: "Theory", date: "2026-06-24", time: "10:00" }
];
let examSchedule = [];

// Daily Target & Streak variables
let dailyTargetHours = 10.0;
let streakCount = 0;
let lastStreakDate = ""; // YYYY-MM-DD
let doomModeActive = false;
let yesterdayStudyMins = 0;

// Strategic Focus Lock & Countdown Variables
let activeFocusTaskId = null;
let tickerTargetType = "checkpoint"; // "checkpoint" or "exam"
let tickerIntervalId = null;

// Exhaustive Subject Syllabus Lists
const defaultSyllabus = {
  dsa: [
    { id: "dsa-1", text: "Linked Lists: Singly, Doubly, Circular Implementations [CRITICAL]", completed: false },
    { id: "dsa-2", text: "Linked Lists: Node insertion/deletion, List reversal, Floyd's Cycle detection", completed: false },
    { id: "dsa-3", text: "Stacks & Queues: Stack using array/list, parenthesis matching, infix-to-postfix", completed: false },
    { id: "dsa-4", text: "Queues: Linear, Circular queue, Deque, Priority Queue", completed: false },
    { id: "dsa-5", text: "Trees: Traversals (Preorder, Inorder, Postorder, Level order)", completed: false },
    { id: "dsa-6", text: "Trees: Binary Search Trees (BST Insertion, Search, Deletion) [CRITICAL]", completed: false },
    { id: "dsa-7", text: "Trees: AVL Trees (Rotations, Balance factors) [CRITICAL]", completed: false },
    { id: "dsa-8", text: "Trees: Threaded binary trees, B-Trees & B+ Trees (ISAM index concept)", completed: false },
    { id: "dsa-9", text: "Graphs: Matrix/List representation, BFS and DFS traversals", completed: false },
    { id: "dsa-10", text: "Graphs: Dijkstra's Shortest Path & Prim's/Kruskal's MST [CRITICAL]", completed: false },
    { id: "dsa-11", text: "Graphs: Topological sort, Bellman-Ford, Floyd-Warshall algorithms", completed: false },
    { id: "dsa-12", text: "Searching & Sorting: Linear/Binary search, Bubble, Insertion, Selection Sort", completed: false },
    { id: "dsa-13", text: "Sorting: Merge Sort, Quick Sort, Heap Sort, Radix Sort", completed: false },
    { id: "dsa-14", text: "Hashing: Hash functions, Collision resolution (Chaining, Open addressing)", completed: false },
    { id: "dsa-15", text: "File Organization: Sequential, Index sequential (ISAM) & Hashing [CRITICAL]", completed: false },
    { id: "dsa-16", text: "Complexity: Asymptotic notations (Big O, Theta, Omega), Time/Space analysis", completed: false },
    { id: "dsa-17", text: "Algorithms: Divide & Conquer, Greedy (fractional knapsack, Huffman coding)", completed: false },
    { id: "dsa-18", text: "Algorithms: Dynamic Programming (LCS, 0/1 Knapsack, MCM) [CRITICAL]", completed: false },
    { id: "dsa-19", text: "Algorithms: Backtracking (N-Queens, Subset Sum)", completed: false }
  ],
  react: [
    { id: "react-1", text: "Environment: Vite setup, JSX syntax, package.json rules", completed: false },
    { id: "react-2", text: "Components: Functional, Class, Props & PropTypes, Default props", completed: false },
    { id: "react-3", text: "State: useState hook, setState, event handling binding", completed: false },
    { id: "react-4", text: "State: Lifting state up, parent-child communication", completed: false },
    { id: "react-5", text: "Lifecycle: useEffect hook, cleanup functions, dependency arrays", completed: false },
    { id: "react-6", text: "DOM Refs: Controlled vs Uncontrolled components, useRef hook usage", completed: false },
    { id: "react-7", text: "Optimization: useMemo hook, useCallback hook, React.memo API", completed: false },
    { id: "react-8", text: "Global State: Context API (createContext, Provider/Consumer, useContext)", completed: false },
    { id: "react-9", text: "Routing: React Router setup, Routes, Link, NavLink, URL parameters", completed: false },
    { id: "react-10", text: "Routing: Programmatic navigation (useNavigate hook)", completed: false },
    { id: "react-11", text: "Patterns: Custom Hooks creation, HOC, Render Props, Error Boundaries", completed: false },
    { id: "react-12", text: "Styling & Build: CSS modules, Styled-components, production builds", completed: false }
  ],
  aptitude: [
    { id: "apt-1", text: "Arithmetic: Percentages, Fractions & Decimals conversion (CareerRide)", completed: false },
    { id: "apt-2", text: "Arithmetic: Ratios & Proportions, Average & Mixtures", completed: false },
    { id: "apt-3", text: "Arithmetic: Profit, Loss & Discount, Simple & Compound Interest", completed: false },
    { id: "apt-4", text: "Arithmetic: Time, Speed & Distance, Time & Work, Pipes & Cisterns", completed: false },
    { id: "apt-5", text: "Modern Math: Permutations & Combinations, Probability theory", completed: false },
    { id: "apt-6", text: "Modern Math: Number systems, HCF & LCM, Progressions (AP, GP, HP)", completed: false },
    { id: "apt-7", text: "Modern Math: Logarithms, Quadratic equations, Basic Geometry", completed: false },
    { id: "apt-8", text: "DI: Data Interpretation (Bar, Line, Pie, Radar graphs, Tables)", completed: false },
    { id: "apt-9", text: "DI: Caselets, Missing data sets, Mixed charts analysis", completed: false },
    { id: "apt-10", text: "LR: Seating Arrangements (Linear, Circular, Matrix puzzles)", completed: false },
    { id: "apt-11", text: "LR: Blood relations, Direction sense tests, Syllogisms", completed: false },
    { id: "apt-12", text: "LR: Coding-Decoding, Series completion, Clocks & Calendars", completed: false }
  ]
};

let syllabusProgress = JSON.parse(JSON.stringify(defaultSyllabus));

// Timer state
let timerInterval = null;
let timerTimeLeft = 50 * 60; // 50 mins default
let timerTotalDuration = 50 * 60;
let timerRunning = false;
let timerCategory = "aptitude"; // Current study category for timer

// Audio Context
let audioCtx = null;

// DOM Selectors
const docElements = {
  navLinks: document.querySelectorAll(".nav-link, .mobile-nav-item"),
  viewPanels: document.querySelectorAll(".view-panel"),
  
  // Countdown
  countDays: document.getElementById("count-days"),
  countHours: document.getElementById("count-hours"),
  countMins: document.getElementById("count-mins"),
  countSecs: document.getElementById("count-secs"),
  
  // Stats
  statSurvival: document.getElementById("stat-survival"),
  statSurvivalStatus: document.getElementById("stat-survival-status"),
  statStudyHrs: document.getElementById("stat-study-hrs"),
  statWastedHrs: document.getElementById("stat-wasted-hrs"),
  statStudyTrend: document.getElementById("stat-study-trend"),
  statWastedTrend: document.getElementById("stat-wasted-trend"),
  
  // Daily Target
  targetProgressText: document.getElementById("target-progress-text"),
  targetProgressFill: document.getElementById("target-progress-fill"),
  streakCounterBadge: document.getElementById("streak-counter-badge"),
  inputDailyTarget: document.getElementById("input-daily-target"),
  
  // Shame Banner
  shameBanner: document.getElementById("doom-shame-banner"),
  doomTargetYesterday: document.getElementById("doom-target-yesterday"),
  doomStudyYesterday: document.getElementById("doom-study-yesterday"),
  redemptionBarFill: document.getElementById("redemption-bar-fill"),
  redemptionPct: document.getElementById("redemption-pct"),
  
  // Checkpoint CRUD
  btnToggleCheckpointForm: document.getElementById("btn-toggle-checkpoint-form"),
  checkpointFormContainer: document.getElementById("checkpoint-form-container"),
  chkInputTitle: document.getElementById("chk-input-title"),
  chkInputStart: document.getElementById("chk-input-start"),
  chkInputEnd: document.getElementById("chk-input-end"),
  chkInputDesc: document.getElementById("chk-input-desc"),
  btnSaveCheckpoint: document.getElementById("btn-save-checkpoint"),
  btnCancelCheckpoint: document.getElementById("btn-cancel-checkpoint"),
  checkpointTimelineContainer: document.getElementById("checkpoint-timeline-container"),
  
  // Strategic Prioritizer & Focus Lock Elements
  prioritizerTotalBadge: document.getElementById("prioritizer-total-badge"),
  activeTargetLockPanel: document.getElementById("active-target-lock-panel"),
  activeTargetTitleDisplay: document.getElementById("active-target-title-display"),
  activeTargetMetaDisplay: document.getElementById("active-target-meta-display"),
  btnClearActiveTarget: document.getElementById("btn-clear-active-target"),
  
  focusTargetLockPanel: document.getElementById("focus-target-lock-panel"),
  focusTargetTitleDisplay: document.getElementById("focus-target-title-display"),
  focusTargetMetaDisplay: document.getElementById("focus-target-meta-display"),
  
  // Tier 0 (College Project Vault)
  inputProjectName: document.getElementById("input-project-name"),
  selectProjectType: document.getElementById("select-project-type"),
  btnAddProject: document.getElementById("btn-add-project"),
  projectVaultList: document.getElementById("project-vault-list"),
  
  // Tier 1
  inputT1Task: document.getElementById("input-t1-task"),
  selectT1Tag: document.getElementById("select-t1-tag"),
  btnAddT1: document.getElementById("btn-add-t1"),
  laneT1List: document.getElementById("lane-t1-list"),
  
  // Tier 2
  inputT2Task: document.getElementById("input-t2-task"),
  selectT2Tag: document.getElementById("select-t2-tag"),
  btnAddT2: document.getElementById("btn-add-t2"),
  laneT2List: document.getElementById("lane-t2-list"),
  
  // Tier 3
  inputT3Task: document.getElementById("input-t3-task"),
  selectT3Tag: document.getElementById("select-t3-tag"),
  btnAddT3: document.getElementById("btn-add-t3"),
  laneT3List: document.getElementById("lane-t3-list"),
  
  // Timer
  timerRing: document.getElementById("timer-ring"),
  timerTimeDisplay: document.getElementById("timer-time-display"),
  timerStatusDisplay: document.getElementById("timer-status-display"),
  btnTimerReset: document.getElementById("btn-timer-reset"),
  btnTimerToggle: document.getElementById("btn-timer-toggle"),
  btnTimerSkip: document.getElementById("btn-timer-skip"),
  iconTimerPlay: document.getElementById("icon-timer-play"),
  btnTriggerDeepFocus: document.getElementById("btn-trigger-deep-focus"),
  deepFocusOverlay: document.getElementById("deep-focus-overlay"),
  deepFocusActiveTask: document.getElementById("deep-focus-active-task"),
  deepFocusTimeDisplay: document.getElementById("deep-focus-time-display"),
  btnExitDeepFocus: document.getElementById("btn-exit-deep-focus"),
  btnPresets: document.querySelectorAll(".btn-preset:not(.study-duration-preset):not(.waste-duration-preset)"),
  
  // Custom Timer Duration
  inputCustomTimerMin: document.getElementById("input-custom-timer-min"),
  btnApplyCustomTimer: document.getElementById("btn-apply-custom-timer"),
  
  // Forms
  formStudy: document.getElementById("form-study-log"),
  formWaste: document.getElementById("form-waste-log"),
  formSleep: document.getElementById("form-sleep-log"),
  formRoutine: document.getElementById("form-routine-log"),
  studyCategory: document.getElementById("study-log-category"),
  studyDuration: document.getElementById("study-log-duration"),
  studyNotes: document.getElementById("study-log-notes"),
  studyDurationPresets: document.querySelectorAll(".study-duration-preset"),
  wasteCause: document.getElementById("waste-log-cause"),
  wasteDuration: document.getElementById("waste-log-duration"),
  wasteNotes: document.getElementById("waste-log-notes"),
  wasteDurationPresets: document.querySelectorAll(".waste-duration-preset"),
  sleepHours: document.getElementById("sleep-log-hours"),
  sleepQuality: document.getElementById("sleep-log-quality"),
  routineType: document.getElementById("routine-log-type"),
  routineDuration: document.getElementById("routine-log-duration"),
  
  // Charts
  canvas24h: document.getElementById("canvas-24h-ring"),
  canvasTrend: document.getElementById("canvas-trend-chart"),
  historyTable: document.getElementById("history-table-body"),
  
  // Syllabus Status Badges
  syllabusDSAStatus: document.getElementById("syllabus-dsa-status"),
  syllabusReactStatus: document.getElementById("syllabus-react-status"),
  syllabusAptitudeStatus: document.getElementById("syllabus-aptitude-status"),
  syllabusDSAList: document.getElementById("syllabus-dsa-list"),
  syllabusReactList: document.getElementById("syllabus-react-list"),
  syllabusAptitudeList: document.getElementById("syllabus-aptitude-list"),
  
  // Cloud & Settings
  cloudBanner: document.getElementById("cloud-api-banner"),
  btnResolveCloud: document.getElementById("btn-resolve-cloud"),
  sidebarSyncDot: document.getElementById("sidebar-sync-dot"),
  sidebarSyncText: document.getElementById("sidebar-sync-text"),
  sidebarSyncDesc: document.getElementById("sidebar-sync-desc"),
  btnQuickSync: document.getElementById("btn-quick-sync"),
  settingsSyncDot: document.getElementById("settings-sync-dot"),
  settingsSyncText: document.getElementById("settings-sync-text"),
  btnCopyPin: document.getElementById("btn-copy-pin"),
  btnExportData: document.getElementById("btn-export-data"),
  btnImportDataTrigger: document.getElementById("btn-import-data-trigger"),
  inputImportFile: document.getElementById("input-import-file"),
  btnResetData: document.getElementById("btn-reset-data")
};

document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  loadLocalData();
  initFirebase();
  renderExams();
  startCinematicTicker();
  renderJuneCalendar();
  setupPrioritizerListeners();
  auditYesterdayTarget();
  renderSyllabusChecklists();
  renderTasks();
  renderCheckpoints();
  updateStats();
  renderCharts();
  setupTimerPresets();
  setupTimerControls();
  setupFormListeners();
  setupSettingsListeners();
  setupCheckpointCRUDListeners();
  setupCustomTimerListener();
  setupExamSheetListeners();
  setupSyllabusParserListeners();
  setupSidebarToggleListener();
  
  // Redraw charts cleanly on window resize
  window.addEventListener("resize", () => {
    renderCharts();
  });
});

// Toast notification system (replaces alert())
function showToast(message, type = 'success', duration = 3000) {
  const existing = document.getElementById('toast-notification');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.id = 'toast-notification';
  
  const colors = {
    success: { bg: 'rgba(16, 185, 129, 0.15)', border: 'rgba(16, 185, 129, 0.4)', color: '#10b981' },
    error: { bg: 'rgba(239, 68, 68, 0.15)', border: 'rgba(239, 68, 68, 0.4)', color: '#ef4444' },
    warning: { bg: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.4)', color: '#f59e0b' },
    info: { bg: 'rgba(6, 182, 212, 0.15)', border: 'rgba(6, 182, 212, 0.4)', color: '#06b6d4' }
  };
  const c = colors[type] || colors.success;
  
  toast.style.cssText = `
    position: fixed;
    bottom: 80px;
    right: 24px;
    background: ${c.bg};
    border: 1px solid ${c.border};
    color: ${c.color};
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    padding: 12px 20px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
    z-index: 3000;
    max-width: 320px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    animation: toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    font-family: var(--font-sans);
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  // Add animation keyframes if not already present
  if (!document.getElementById('toast-style')) {
    const style = document.createElement('style');
    style.id = 'toast-style';
    style.textContent = `
      @keyframes toastSlideIn {
        from { opacity: 0; transform: translateY(12px) scale(0.95); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes toastFadeOut {
        from { opacity: 1; transform: translateY(0); }
        to { opacity: 0; transform: translateY(-8px); }
      }
    `;
    document.head.appendChild(style);
  }
  
  setTimeout(() => {
    toast.style.animation = 'toastFadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// 1. NAVIGATION CONTROL
function setupNavigation() {
  docElements.navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetView = link.getAttribute("data-view");
      
      // Update active links
      docElements.navLinks.forEach(l => {
        if (l.getAttribute("data-view") === targetView) {
          l.classList.add("active");
        } else {
          l.classList.remove("active");
        }
      });
      
      // Toggle panels
      docElements.viewPanels.forEach(panel => {
        if (panel.id === `view-${targetView}`) {
          panel.classList.add("active");
        } else {
          panel.classList.remove("active");
        }
      });

      // Reset scroll position to top
      window.scrollTo(0, 0);

      // Redraw charts if entering analytics view
      if (targetView === "analytics") {
        setTimeout(renderCharts, 50);
      }
    });
  });
}

// 2. DATA MANAGEMENT (LOCAL STORAGE & CLOUD MERGE)
function loadLocalData() {
  studyLogs = JSON.parse(localStorage.getItem("timer_study_logs")) || [];
  sleepLogs = JSON.parse(localStorage.getItem("timer_sleep_logs")) || [];
  wasteLogs = JSON.parse(localStorage.getItem("timer_waste_logs")) || [];
  routineLogs = JSON.parse(localStorage.getItem("timer_routine_logs")) || [];
  customTasks = JSON.parse(localStorage.getItem("timer_tasks")) || [];
  checkpoints = JSON.parse(localStorage.getItem("timer_checkpoints")) || [];
  examSchedule = JSON.parse(localStorage.getItem("timer_exam_schedule")) || JSON.parse(JSON.stringify(defaultExams));
  
  const savedSyllabus = localStorage.getItem("timer_syllabus_progress");
  if (savedSyllabus) {
    try {
      syllabusProgress = JSON.parse(savedSyllabus);
      // Migrate missing items if any new topics are added to codebase lists
      ["dsa", "react", "aptitude"].forEach(sub => {
        defaultSyllabus[sub].forEach(defaultItem => {
          const exists = syllabusProgress[sub].find(i => i.id === defaultItem.id);
          if (!exists) {
            syllabusProgress[sub].push(JSON.parse(JSON.stringify(defaultItem)));
          }
        });
      });
    } catch (e) {
      syllabusProgress = JSON.parse(JSON.stringify(defaultSyllabus));
    }
  } else {
    syllabusProgress = JSON.parse(JSON.stringify(defaultSyllabus));
  }
  
  dailyTargetHours = Number(localStorage.getItem("timer_daily_target")) || 10.0;
  streakCount = Number(localStorage.getItem("timer_streak_count")) || 0;
  lastStreakDate = localStorage.getItem("timer_last_streak_date") || "";
  doomModeActive = localStorage.getItem("timer_doom_active") === "true";
  
  if (docElements.inputDailyTarget) {
    docElements.inputDailyTarget.value = dailyTargetHours;
  }
  
  activeFocusTaskId = localStorage.getItem("timer_active_focus_task_id") || null;
  tickerTargetType = localStorage.getItem("timer_ticker_target_type") || "checkpoint";

  // Level baseline initialization
  const totalStudyMinutes = studyLogs.reduce((acc, log) => acc + Number(log.durationMinutes), 0);
  const currentLevel = Math.floor(totalStudyMinutes / 300) + 1;
  if (!localStorage.getItem("timer_user_level")) {
    localStorage.setItem("timer_user_level", currentLevel);
  }

  // Restore sidebar collapse state
  const sidebarCollapsed = localStorage.getItem("timer_sidebar_collapsed") === "true";
  if (sidebarCollapsed) {
    document.body.classList.add("sidebar-collapsed");
  }
}

function saveLocalData() {
  localStorage.setItem("timer_study_logs", JSON.stringify(studyLogs));
  localStorage.setItem("timer_sleep_logs", JSON.stringify(sleepLogs));
  localStorage.setItem("timer_waste_logs", JSON.stringify(wasteLogs));
  localStorage.setItem("timer_routine_logs", JSON.stringify(routineLogs));
  localStorage.setItem("timer_tasks", JSON.stringify(customTasks));
  localStorage.setItem("timer_checkpoints", JSON.stringify(checkpoints));
  localStorage.setItem("timer_exam_schedule", JSON.stringify(examSchedule));
  localStorage.setItem("timer_syllabus_progress", JSON.stringify(syllabusProgress));
  
  localStorage.setItem("timer_daily_target", dailyTargetHours);
  localStorage.setItem("timer_streak_count", streakCount);
  localStorage.setItem("timer_last_streak_date", lastStreakDate);
  localStorage.setItem("timer_doom_active", doomModeActive);
  
  if (activeFocusTaskId) {
    localStorage.setItem("timer_active_focus_task_id", activeFocusTaskId);
  } else {
    localStorage.removeItem("timer_active_focus_task_id");
  }
  localStorage.setItem("timer_ticker_target_type", tickerTargetType);
}

// Initialize Firebase Cloud Connection
async function initFirebase() {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    
    const docRef = doc(db, "configs", SYNC_PIN);
    await getDoc(docRef);
    
    isCloudActive = true;
    updateSyncUI(true, "Cloud Synced", "Live Firestore database active");
    await syncCloudData();
  } catch (error) {
    isCloudActive = false;
    updateSyncUI(false, "Offline Backup", "Firestore API not active. Save is local.");
    docElements.cloudBanner.classList.add("active");
  }
}

function updateSyncUI(online, text, desc) {
  const dotElements = [docElements.sidebarSyncDot, docElements.settingsSyncDot];
  const textElements = [docElements.sidebarSyncText, docElements.settingsSyncText];
  
  dotElements.forEach(dot => {
    if (dot) {
      if (online) {
        dot.classList.add("online");
      } else {
        dot.classList.remove("online");
      }
    }
  });

  textElements.forEach(t => {
    if (t) t.innerText = text;
  });

  if (docElements.sidebarSyncDesc) {
    docElements.sidebarSyncDesc.innerText = desc;
  }
}

// Sync LocalStorage & Firebase Document
async function syncCloudData() {
  if (!isCloudActive || !db) return;
  
  try {
    const docRef = doc(db, "sync", SYNC_PIN);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const cloudData = docSnap.data();
      
      studyLogs = mergeArrays(studyLogs, cloudData.studyLogs || []);
      sleepLogs = mergeArrays(sleepLogs, cloudData.sleepLogs || []);
      wasteLogs = mergeArrays(wasteLogs, cloudData.wasteLogs || []);
      routineLogs = mergeArrays(routineLogs, cloudData.routineLogs || []);
      customTasks = mergeArrays(customTasks, cloudData.customTasks || []);
      checkpoints = mergeArrays(checkpoints, cloudData.checkpoints || []);
      examSchedule = mergeArrays(examSchedule, cloudData.examSchedule || []);
      
      dailyTargetHours = cloudData.dailyTargetHours || dailyTargetHours;
      streakCount = cloudData.streakCount || streakCount;
      lastStreakDate = cloudData.lastStreakDate || lastStreakDate;
      doomModeActive = cloudData.doomModeActive !== undefined ? cloudData.doomModeActive : doomModeActive;
      
      if (docElements.inputDailyTarget) {
        docElements.inputDailyTarget.value = dailyTargetHours;
      }
      
      if (cloudData.syllabusProgress) {
        mergeSyllabus(cloudData.syllabusProgress);
      }
      
      saveLocalData();
    }
    
    await setDoc(docRef, {
      studyLogs,
      sleepLogs,
      wasteLogs,
      routineLogs,
      customTasks,
      checkpoints,
      examSchedule,
      syllabusProgress,
      dailyTargetHours,
      streakCount,
      lastStreakDate,
      doomModeActive,
      lastSync: new Date().toISOString()
    });
    
    updateSyncUI(true, "Cloud Synced", "Database sync complete");
    renderTasks();
    renderCheckpoints();
    renderExams();
    renderJuneCalendar();
    renderSyllabusChecklists();
    updateStats();
    renderCharts();
  } catch (err) {
    console.error("Error during background sync:", err);
    updateSyncUI(false, "Sync Error", "Server could not be reached");
  }
}

function mergeArrays(localArr, cloudArr) {
  const map = new Map();
  localArr.forEach(item => map.set(item.id, item));
  cloudArr.forEach(item => {
    map.set(item.id, item);
  });
  return Array.from(map.values());
}

function mergeSyllabus(cloudSyllabus) {
  ["dsa", "react", "aptitude"].forEach(sub => {
    if (cloudSyllabus[sub]) {
      cloudSyllabus[sub].forEach(cloudItem => {
        const localItem = syllabusProgress[sub].find(i => i.id === cloudItem.id);
        if (localItem) {
          localItem.completed = localItem.completed || cloudItem.completed;
        }
      });
    }
  });
}

// Helper to get the earliest exam in the schedule
function getEarliestExam() {
  if (examSchedule.length === 0) return null;
  const sorted = [...examSchedule].sort((a, b) => {
    const ta = new Date(`${a.date}T${a.time || "00:00"}`).getTime();
    const tb = new Date(`${b.date}T${b.time || "00:00"}`).getTime();
    return ta - tb;
  });
  return sorted[0];
}

// 3. WARTIME BOMB TICKER & JUNE STATUS BOARD
function startCinematicTicker() {
  const tickerDisplay = document.getElementById("movie-countdown-ticker");
  const btnTargetCheckpoint = document.getElementById("btn-target-checkpoint");
  const btnTargetExam = document.getElementById("btn-target-exam");
  const targetLabel = document.getElementById("ticker-target-label");
  
  if (btnTargetCheckpoint && btnTargetExam) {
    // Setup Ticker buttons click listeners
    btnTargetCheckpoint.addEventListener("click", () => {
      tickerTargetType = "checkpoint";
      btnTargetCheckpoint.classList.add("active");
      btnTargetExam.classList.remove("active");
      saveLocalData();
    });
    
    btnTargetExam.addEventListener("click", () => {
      tickerTargetType = "exam";
      btnTargetExam.classList.add("active");
      btnTargetCheckpoint.classList.remove("active");
      saveLocalData();
    });
    
    // Set initially active class based on state
    if (tickerTargetType === "checkpoint") {
      btnTargetCheckpoint.classList.add("active");
      btnTargetExam.classList.remove("active");
    } else {
      btnTargetExam.classList.add("active");
      btnTargetCheckpoint.classList.remove("active");
    }
  }
  
  // High-frequency ticker update loop (centisecond accuracy, updates every 33ms)
  function updateTicker() {
    let targetDateStr = "2026-06-08T09:00:00+05:30"; // checkpoint
    let labelText = "Target Checkpoint: June 8, 2026 at 09:00:00 AM";
    
    if (tickerTargetType === "exam") {
      const earliestExam = getEarliestExam();
      if (earliestExam) {
        targetDateStr = `${earliestExam.date}T${earliestExam.time || "09:00"}:00+05:30`;
        const d = new Date(targetDateStr);
        const formatted = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) + " at " + earliestExam.time;
        labelText = `Target Exam: ${earliestExam.subject} (${formatted})`;
      } else {
        targetDateStr = "2026-06-20T09:00:00+05:30"; // fallback
        labelText = "Target Exam Start: June 20, 2026 at 09:00:00 AM";
      }
    }
    
    const targetTime = new Date(targetDateStr).getTime();
    const now = new Date().getTime();
    const diff = targetTime - now;
    
    if (targetLabel) targetLabel.innerText = labelText;
    
    if (diff <= 0) {
      if (tickerDisplay) tickerDisplay.innerHTML = `00<span class="digital-unit">d</span> : 00<span class="digital-unit">h</span> : 00<span class="digital-unit">m</span> : 00<span class="digital-unit">s</span> : 00<span class="digital-unit">cs</span>`;
      return;
    }
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    const centis = Math.floor((diff % 1000) / 10);
    
    if (tickerDisplay) {
      tickerDisplay.innerHTML = `
        ${String(days).padStart(2, "0")}<span class="digital-unit">d</span> : 
        ${String(hours).padStart(2, "0")}<span class="digital-unit">h</span> : 
        ${String(mins).padStart(2, "0")}<span class="digital-unit">m</span> : 
        ${String(secs).padStart(2, "0")}<span class="digital-unit">s</span> : 
        ${String(centis).padStart(2, "0")}<span class="digital-unit">cs</span>
      `;
    }
  }
  
  // Ticking loop
  if (tickerIntervalId) clearInterval(tickerIntervalId);
  updateTicker();
  tickerIntervalId = setInterval(updateTicker, 33);
}

function renderJuneCalendar() {
  const calendarBody = document.getElementById("june-calendar-body");
  const wastedBadge = document.getElementById("calendar-days-wasted-badge");
  if (!calendarBody) return;
  
  calendarBody.innerHTML = "";
  
  const now = new Date();
  
  // Today's day number in June 2026. Today in local time is June 7th.
  // We determine dynamically or fallback to 7 if not in June 2026.
  const isJune2026 = now.getFullYear() === 2026 && now.getMonth() === 5; // Month 5 is June
  let currentDay = 7;
  if (isJune2026) {
    currentDay = now.getDate();
  }
  
  if (wastedBadge) {
    const wastedDays = Math.max(0, currentDay - 1);
    wastedBadge.innerText = `${wastedDays} DAYS WASTED • GONE FOREVER`;
  }
  
  // June 2026 has 30 days. It starts on a Monday (June 1st).
  for (let day = 1; day <= 30; day++) {
    const dayCell = document.createElement("div");
    dayCell.className = "calendar-day";
    
    dayCell.innerHTML = `<span class="day-label">${day}</span>`;
    
    // Find if there is a specific scheduled exam for this day in June 2026
    const examForDay = examSchedule.find(ex => {
      const parts = ex.date.split("-");
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const dDay = parseInt(parts[2], 10);
        return year === 2026 && month === 6 && dDay === day;
      }
      return false;
    });
    
    // Day Types:
    if (day < currentDay) {
      // Past Wasted Day
      dayCell.classList.add("day-past");
      dayCell.title = `Day ${day} is in the past. Time wasted/lost forever.`;
    } else if (day === currentDay) {
      // Today (pulsing)
      dayCell.classList.add("day-today");
      
      // Elapsed day percentage
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const elapsedMs = now.getTime() - startOfDay;
      const totalMs = 24 * 60 * 60 * 1000;
      const pctExpired = (elapsedMs / totalMs) * 100;
      
      dayCell.innerHTML += `<span class="day-subtext">${pctExpired.toFixed(0)}% EXP</span>`;
      dayCell.title = `Today is June ${day}. Ticking away. Make it count.`;
    } else if (examForDay) {
      // Scheduled Exam Day
      dayCell.classList.add("day-exam");
      // Find short subtext, e.g. "DSA Prac", "React Prac", "Theory"
      let shortSub = examForDay.subject.split(" ").map(w => w.substring(0, 5)).join(" ");
      dayCell.innerHTML += `<span class="day-subtext" style="color:#ff4444; font-size:6px; font-weight:800; text-transform:uppercase;">${shortSub}</span>`;
      dayCell.title = `Exam: ${examForDay.subject} (${examForDay.type}) at ${examForDay.time}`;
    } else if (day === 8) {
      // June 8 Checkpoint
      dayCell.classList.add("day-checkpoint");
      dayCell.innerHTML += `<span class="day-subtext" style="color:var(--color-aptitude); font-weight:800; font-size:6px;">CLIFF</span>`;
      dayCell.title = "LAST SAFE CHECKPOINT: College Practical Project Release";
    } else if (day >= 9 && day <= 19) {
      // Precaution Phase: Extreme Caution
      dayCell.classList.add("day-precaution");
      dayCell.innerHTML += `<span class="day-subtext" style="color:var(--color-aptitude); font-size:5px; font-weight:700;">CAUTION</span>`;
      dayCell.title = "PRECAUTION PHASE: High value day. Use with care and extreme precaution.";
    } else if (day >= 20 && day <= 27) {
      // General Exam War Zone (if no specific exam covers it)
      dayCell.classList.add("day-exam");
      dayCell.innerHTML += `<span class="day-subtext" style="color:#ff4444; font-size:5px; font-weight:800;">EXAMS</span>`;
      dayCell.title = "EXAM WAR ZONE: Main cohort exams in progress.";
    }
    
    calendarBody.appendChild(dayCell);
  }
}

// 4. STATS, STREAKS & DOOM MODE AUDIT
function auditYesterdayTarget() {
  const studyDaysCount = studyLogs.length;
  if (studyDaysCount === 0) {
    doomModeActive = false;
    saveLocalData();
    return;
  }
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];
  
  const yesterdayMins = studyLogs
    .filter(l => l.date === yesterdayStr)
    .reduce((sum, l) => sum + Number(l.durationMinutes), 0);
  
  yesterdayStudyMins = yesterdayMins;
  const yesterdayHrs = yesterdayMins / 60;
  
  if (yesterdayHrs < dailyTargetHours) {
    doomModeActive = true;
    document.body.classList.add("doom-mode");
    docElements.shameBanner.classList.add("active");
    docElements.doomTargetYesterday.innerText = dailyTargetHours.toFixed(1);
    docElements.doomStudyYesterday.innerText = yesterdayHrs.toFixed(1);
    
    if (lastStreakDate !== yesterdayStr && lastStreakDate !== new Date().toISOString().split("T")[0]) {
      streakCount = 0;
    }
  } else {
    doomModeActive = false;
    document.body.classList.remove("doom-mode");
    docElements.shameBanner.classList.remove("active");
  }
  saveLocalData();
}

function getRankNameForLevel(level) {
  if (level === 1) return "WAR PRIVATE";
  if (level === 2) return "TACTICAL INITIATE";
  if (level === 3) return "FOCUS SPECIALIST";
  if (level === 4) return "SURVIVAL VETERAN";
  if (level === 5) return "BATTLE COMMANDER";
  if (level === 6) return "STRATEGIC OPERATIVE";
  if (level === 7) return "COHORT LEADER";
  if (level === 8) return "DSA WARLORD";
  if (level === 9) return "ALGORITHM GENERAL";
  return "ANTIGRAVITY CHIEF";
}

function triggerLevelUpCelebration(level) {
  // Play C Major Arpeggio sound
  try {
    initAudio();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        playBeep(freq, 0.4);
      }, i * 150);
    });
  } catch (e) {}
  
  // Level up custom Modal
  const dialog = document.createElement("div");
  dialog.style = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) scale(0.9);
    background: rgba(15, 15, 21, 0.95);
    backdrop-filter: blur(25px);
    -webkit-backdrop-filter: blur(25px);
    border: 2px solid var(--color-sleep);
    box-shadow: 0 20px 50px rgba(16, 185, 129, 0.3), 0 0 100px rgba(16, 185, 129, 0.1);
    padding: 30px;
    border-radius: 24px;
    z-index: 2000;
    text-align: center;
    max-width: 400px;
    width: 90%;
    opacity: 0;
    transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    color: #fff;
  `;
  
  const rank = getRankNameForLevel(level);
  dialog.innerHTML = `
    <div style="font-size: 50px; margin-bottom: 16px;">🏆</div>
    <h2 style="font-weight: 800; font-size: 24px; background: linear-gradient(135deg, #10b981, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 8px;">LEVEL PROMOTION!</h2>
    <p style="font-size: 14px; color: var(--text-muted); margin-bottom: 20px;">
      You have ascended to <strong>Level ${level}</strong>!
    </p>
    <div style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 12px; border: 1px solid var(--border-color); margin-bottom: 24px;">
      <div style="font-size: 10px; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">NEW WAR-ROOM RANK</div>
      <div style="font-size: 18px; font-weight: 800; color: var(--color-sleep); margin-top: 4px;">${rank}</div>
    </div>
    <button class="btn-submit" style="background: linear-gradient(135deg, var(--color-sleep), #059669); margin: 0; width: 100%; border-radius: 12px;" id="btn-close-lvl-up">EXECUTE DIRECTIVES</button>
  `;
  
  document.body.appendChild(dialog);
  
  // Close handler
  dialog.querySelector("#btn-close-lvl-up").addEventListener("click", () => {
    dialog.remove();
  });
  
  // Animate in
  setTimeout(() => {
    dialog.style.opacity = "1";
    dialog.style.transform = "translate(-50%, -50%) scale(1)";
  }, 50);
}

function updateStats() {
  const totalStudyMinutes = studyLogs.reduce((acc, log) => acc + Number(log.durationMinutes), 0);
  const totalStudyHours = totalStudyMinutes / 60;
  docElements.statStudyHrs.innerText = `${totalStudyHours.toFixed(1)}h`;
  
  const totalWastedMinutes = wasteLogs.reduce((acc, log) => acc + Number(log.durationMinutes), 0);
  const totalWastedHours = totalWastedMinutes / 60;
  docElements.statWastedHrs.innerText = `${totalWastedHours.toFixed(1)}h`;
  
  // XP & Level calculations
  const currentLevel = Math.floor(totalStudyMinutes / 300) + 1;
  const xpInLevel = totalStudyMinutes % 300;
  
  const previousLevel = Number(localStorage.getItem("timer_user_level")) || 1;
  if (currentLevel > previousLevel) {
    localStorage.setItem("timer_user_level", currentLevel);
    triggerLevelUpCelebration(currentLevel);
  } else if (currentLevel < previousLevel) {
    localStorage.setItem("timer_user_level", currentLevel);
  }

  // Update Rank & Level Displays
  const userRankDisplay = document.getElementById("user-rank-display");
  const userLevelDisplay = document.getElementById("user-level-display");
  const levelXpDisplay = document.getElementById("level-xp-display");
  const levelProgressFill = document.getElementById("level-progress-fill");
  
  if (userRankDisplay) userRankDisplay.innerText = getRankNameForLevel(currentLevel);
  if (userLevelDisplay) userLevelDisplay.innerText = `LVL ${currentLevel}`;
  if (levelXpDisplay) levelXpDisplay.innerText = `${xpInLevel} / 300 mins`;
  if (levelProgressFill) {
    levelProgressFill.style.width = `${(xpInLevel / 300) * 100}%`;
  }
  
  // Strategic Efficiency Quotient (SEQ)
  const seqValueDisplay = document.getElementById("seq-value-display");
  const seqStatusDisplay = document.getElementById("seq-status-display");
  
  const highPriorityMins = studyLogs
    .filter(l => l.category === "dsa" || l.category === "react")
    .reduce((sum, l) => sum + Number(l.durationMinutes), 0);
  const otherStudyMins = studyLogs
    .filter(l => l.category !== "dsa" && l.category !== "react")
    .reduce((sum, l) => sum + Number(l.durationMinutes), 0);
  const wastedMins = wasteLogs.reduce((sum, l) => sum + Number(l.durationMinutes), 0);
  
  let seq = 100;
  const totalEffort = highPriorityMins + otherStudyMins + (2 * wastedMins);
  if (totalEffort > 0) {
    seq = Math.round((highPriorityMins / totalEffort) * 100);
  }
  
  if (seqValueDisplay) seqValueDisplay.innerText = `${seq}%`;
  if (seqStatusDisplay) {
    if (seq >= 85) {
      seqStatusDisplay.innerText = "TACTICAL GENIUS (HIGH FOCUS)";
      seqStatusDisplay.style.color = "var(--color-sleep)";
    } else if (seq >= 65) {
      seqStatusDisplay.innerText = "STRATEGIC ALIGNMENT (OK)";
      seqStatusDisplay.style.color = "var(--color-react)";
    } else if (seq >= 45) {
      seqStatusDisplay.innerText = "TACTICAL DRIFT (DISTRACTED)";
      seqStatusDisplay.style.color = "var(--color-aptitude)";
    } else {
      seqStatusDisplay.innerText = "STRATEGIC FOG (CRITICAL)";
      seqStatusDisplay.style.color = "var(--color-wasted)";
    }
  }

  let survivalPercent = 50;
  if (totalStudyHours > 0 || totalWastedHours > 0) {
    const denominator = totalStudyHours + (2 * totalWastedHours);
    if (denominator > 0) {
      survivalPercent = Math.round((totalStudyHours / denominator) * 100);
    } else {
      survivalPercent = 0;
    }
  } else if (totalStudyHours === 0 && totalWastedHours > 0) {
    survivalPercent = 0;
  }
  
  docElements.statSurvival.innerText = `${survivalPercent}%`;
  
  if (survivalPercent >= 80) {
    docElements.statSurvivalStatus.innerText = "Excellent. High survival probability.";
    docElements.statSurvivalStatus.className = "stat-trend trend-up";
    docElements.statSurvival.style.color = "var(--color-sleep)";
  } else if (survivalPercent >= 60) {
    docElements.statSurvivalStatus.innerText = "Good. Block out minor distractions.";
    docElements.statSurvivalStatus.className = "stat-trend trend-neutral";
    docElements.statSurvival.style.color = "var(--color-aptitude)";
  } else if (survivalPercent >= 40) {
    docElements.statSurvivalStatus.innerText = "Danger! AI proctor will crush you. Gear up!";
    docElements.statSurvivalStatus.className = "stat-trend trend-down";
    docElements.statSurvival.style.color = "var(--color-wasted)";
  } else {
    docElements.statSurvivalStatus.innerText = "DOOMED. Shut down phone and study!";
    docElements.statSurvivalStatus.className = "stat-trend trend-down";
    docElements.statSurvival.style.color = "var(--color-wasted)";
    docElements.statSurvival.style.textShadow = "0 0 10px rgba(239, 68, 68, 0.4)";
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const todayStudyMins = studyLogs
    .filter(l => l.date === todayStr)
    .reduce((sum, l) => sum + Number(l.durationMinutes), 0);
  const todayStudyHrs = todayStudyMins / 60;
  
  docElements.targetProgressText.innerText = `${todayStudyHrs.toFixed(1)} / ${dailyTargetHours.toFixed(1)}h`;
  const targetPct = Math.min(100, Math.round((todayStudyHrs / dailyTargetHours) * 100));
  docElements.targetProgressFill.style.width = `${targetPct}%`;
  
  if (todayStudyHrs >= dailyTargetHours) {
    if (lastStreakDate !== todayStr) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      
      if (lastStreakDate === yesterdayStr || lastStreakDate === "") {
        streakCount++;
      } else {
        streakCount = 1;
      }
      lastStreakDate = todayStr;
      saveLocalData();
    }
  }
  docElements.streakCounterBadge.innerText = `🔥 ${streakCount} DAY STREAK`;

  const daysActive = getUniqueDaysCount();
  const avgStudyPerDay = daysActive > 0 ? (totalStudyHours / daysActive) : totalStudyHours;
  docElements.statStudyTrend.innerText = avgStudyPerDay >= dailyTargetHours 
    ? `Avg: ${avgStudyPerDay.toFixed(1)}h/day. Meeting Target!` 
    : `Avg: ${avgStudyPerDay.toFixed(1)}h/day. Target: ${dailyTargetHours}h`;
  
  const avgWastedPerDay = daysActive > 0 ? (totalWastedHours / daysActive) : totalWastedHours;
  if (avgWastedPerDay > 1.5) {
    docElements.statWastedTrend.innerText = `Avg: ${avgWastedPerDay.toFixed(1)}h/day. RED ALERT.`;
    docElements.statWastedTrend.className = "stat-trend trend-down";
  } else {
    docElements.statWastedTrend.innerText = `Avg: ${avgWastedPerDay.toFixed(1)}h/day. Controlled.`;
    docElements.statWastedTrend.className = "stat-trend trend-up";
  }
}

function getUniqueDaysCount() {
  const dates = new Set();
  studyLogs.forEach(l => dates.add(l.date));
  wasteLogs.forEach(l => dates.add(l.date));
  sleepLogs.forEach(l => dates.add(l.date));
  routineLogs.forEach(l => dates.add(l.date));
  return dates.size;
}

function setupCheckpointCRUDListeners() {
  const btnToggle = document.getElementById("btn-toggle-checkpoint-form");
  const formContainer = document.getElementById("checkpoint-form-container");
  const chkTitle = document.getElementById("chk-input-title");
  const chkStart = document.getElementById("chk-input-start");
  const chkEnd = document.getElementById("chk-input-end");
  const chkDesc = document.getElementById("chk-input-desc");
  const btnSave = document.getElementById("btn-save-checkpoint");
  const btnCancel = document.getElementById("btn-cancel-checkpoint");
  const timelineContainer = document.getElementById("checkpoint-timeline-container");
  
  if (!btnToggle || !formContainer) {
    console.warn("Checkpoint form elements not found");
    return;
  }
  
  function toggleForm(show) {
    if (show === undefined) {
      // Toggle
      const currentlyHidden = formContainer.style.display === "none" || formContainer.style.display === "";
      formContainer.style.display = currentlyHidden ? "flex" : "none";
      formContainer.style.flexDirection = "column";
    } else {
      formContainer.style.display = show ? "flex" : "none";
      if (show) formContainer.style.flexDirection = "column";
    }
  }
  
  // Ensure form starts hidden
  formContainer.style.display = "none";
  
  btnToggle.addEventListener("click", () => {
    const isHidden = formContainer.style.display === "none" || formContainer.style.display === "";
    toggleForm(isHidden);
    
    if (isHidden) {
      if (chkTitle) chkTitle.value = "";
      if (chkStart) chkStart.value = new Date().toISOString().split("T")[0];
      if (chkEnd) chkEnd.value = "";
      if (chkDesc) chkDesc.value = "";
      if (chkTitle) chkTitle.focus();
    }
  });
  
  if (btnCancel) {
    btnCancel.addEventListener("click", () => {
      toggleForm(false);
    });
  }
  
  if (btnSave) {
    btnSave.addEventListener("click", () => {
      const title = chkTitle ? chkTitle.value.trim() : "";
      const startDate = chkStart ? chkStart.value : "";
      const endDate = chkEnd ? chkEnd.value : "";
      const desc = chkDesc ? chkDesc.value.trim() : "";
      
      if (!title || !startDate || !endDate) {
        showToast("Please fill in Milestone Title, Start Date, and End Date.", 'warning');
        return;
      }
      
      const newCheckpoint = {
        id: "checkpoint-" + Date.now(),
        title,
        startDate,
        endDate,
        desc,
        completed: false
      };
      
      checkpoints.push(newCheckpoint);
      checkpoints.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
      
      saveLocalData();
      renderCheckpoints();
      toggleForm(false);
      showToast(`✓ Checkpoint "${title}" added!`, 'success');
      triggerSyncQuiet();
    });
  }
}

// Timezone-safe formatting helper that prevents RangeError crashes
function formatDateUTC(dateStr) {
  try {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "N/A";
    
    // Check if the input is YYYY-MM-DD (length 10). If so, let's format using UTC to avoid offset shifts.
    if (dateStr.length === 10 && dateStr.includes("-")) {
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    }
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch (e) {
    return "N/A";
  }
}

function renderCheckpoints() {
  docElements.checkpointTimelineContainer.innerHTML = "";
  
  if (checkpoints.length === 0) {
    docElements.checkpointTimelineContainer.innerHTML = `
      <div style="text-align: center; padding: 20px 0; color: var(--text-muted); font-size: 13px;">
        No checkpoints added. Click "+ Add Checkpoint" to define your targets.
      </div>
    `;
    return;
  }
  
  const todayStr = new Date().toISOString().split("T")[0];
  
  checkpoints.forEach(chk => {
    const isNodeActive = todayStr >= chk.startDate && todayStr <= chk.endDate;
    
    const node = document.createElement("div");
    node.className = `checkpoint-node ${isNodeActive ? 'active' : ''} ${chk.completed ? 'completed' : ''}`;
    
    const d1 = formatDateUTC(chk.startDate);
    const d2 = formatDateUTC(chk.endDate);
    
    node.innerHTML = `
      <div class="checkpoint-bullet"></div>
      <div class="checkpoint-node-header">
        <div>
          <div class="checkpoint-date">${d1} – ${d2}</div>
          <div class="checkpoint-title" style="cursor: pointer;">${chk.title}</div>
        </div>
        <button class="btn-delete-node" data-id="${chk.id}">✕</button>
      </div>
      <p class="checkpoint-desc">${chk.desc || 'No objectives written.'}</p>
    `;
    
    const bullet = node.querySelector(".checkpoint-bullet");
    const title = node.querySelector(".checkpoint-title");
    [bullet, title].forEach(elem => {
      elem.addEventListener("click", () => {
        chk.completed = !chk.completed;
        saveLocalData();
        renderCheckpoints();
        triggerSyncQuiet();
      });
    });
    
    const delBtn = node.querySelector(".btn-delete-node");
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm(`Delete checkpoint "${chk.title}"?`)) {
        checkpoints = checkpoints.filter(c => c.id !== chk.id);
        saveLocalData();
        renderCheckpoints();
        triggerSyncQuiet();
      }
    });
    
    docElements.checkpointTimelineContainer.appendChild(node);
  });
}

function renderExams() {
  const examList = document.getElementById("dashboard-exam-list");
  if (!examList) return;
  examList.innerHTML = "";
  
  if (examSchedule.length === 0) {
    examList.innerHTML = `
      <div style="text-align: center; padding: 10px 0; color: var(--text-muted); font-size: 12px;">
        No exams in schedule. Add one above.
      </div>
    `;
    return;
  }
  
  // Sort by date
  examSchedule.sort((a, b) => new Date(`${a.date}T${a.time || "00:00"}`) - new Date(`${b.date}T${b.time || "00:00"}`));
  
  examSchedule.forEach(ex => {
    const dateFormatted = formatDateUTC(ex.date);
    
    const div = document.createElement("div");
    div.style = "display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.02); padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-color);";
    
    div.innerHTML = `
      <div>
        <div style="font-weight: 700; font-size: 13px;">${ex.subject}</div>
        <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono); margin-top: 2px;">
          ${ex.type} • ${dateFormatted} at ${ex.time || "09:00"}
        </div>
      </div>
      <button class="btn-delete-node btn-delete-exam" data-id="${ex.id}" style="opacity: 1; color: var(--text-dark); background: transparent; border: none; cursor: pointer;">✕</button>
    `;
    
    const delBtn = div.querySelector(".btn-delete-exam");
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm(`Delete exam entry for "${ex.subject}"?`)) {
        examSchedule = examSchedule.filter(item => item.id !== ex.id);
        saveLocalData();
        renderExams();
        renderJuneCalendar();
        startCinematicTicker();
        triggerSyncQuiet();
      }
    });
    
    examList.appendChild(div);
  });
}

function setupExamSheetListeners() {
  const toggleBtn = document.getElementById("btn-toggle-exam-form");
  const formContainer = document.getElementById("exam-form-container");
  const cancelBtn = document.getElementById("btn-cancel-exam");
  const saveBtn = document.getElementById("btn-save-exam");
  
  if (!toggleBtn || !formContainer) return;
  
  // Ensure form starts hidden
  formContainer.style.display = "none";
  
  function toggleExamForm(show) {
    if (show === undefined) {
      const currentlyHidden = formContainer.style.display === "none" || formContainer.style.display === "";
      formContainer.style.display = currentlyHidden ? "flex" : "none";
      if (formContainer.style.display === "flex") formContainer.style.flexDirection = "column";
    } else {
      formContainer.style.display = show ? "flex" : "none";
      if (show) formContainer.style.flexDirection = "column";
    }
  }
  
  toggleBtn.addEventListener("click", () => {
    const isHidden = formContainer.style.display === "none" || formContainer.style.display === "";
    toggleExamForm(isHidden);
    
    if (isHidden) {
      const subjectInput = document.getElementById("exam-input-subject");
      const dateInput = document.getElementById("exam-input-date");
      const timeInput = document.getElementById("exam-input-time");
      if (subjectInput) { subjectInput.value = ""; subjectInput.focus(); }
      if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];
      if (timeInput) timeInput.value = "09:00";
    }
  });
  
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      toggleExamForm(false);
    });
  }
  
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const subject = document.getElementById("exam-input-subject").value.trim();
      const type = document.getElementById("exam-input-type").value;
      const date = document.getElementById("exam-input-date").value;
      const time = document.getElementById("exam-input-time").value;
      
      if (!subject || !date || !time) {
        showToast("Please fill in Exam Subject, Date, and Time.", 'warning');
        return;
      }
      
      const newExam = {
        id: "exam-" + Date.now(),
        subject,
        type,
        date,
        time
      };
      
      examSchedule.push(newExam);
      saveLocalData();
      renderExams();
      renderJuneCalendar();
      startCinematicTicker();
      toggleExamForm(false);
      showToast(`✓ Exam "${subject}" added!`, 'success');
      triggerSyncQuiet();
    });
  }
}

// 6. PRIORITIZER & STRATEGIC COMMAND LOGIC
function renderTasks() {
  if (!docElements.projectVaultList) return; // safety check
  
  // Clear all lists
  docElements.projectVaultList.innerHTML = "";
  docElements.laneT1List.innerHTML = "";
  docElements.laneT2List.innerHTML = "";
  docElements.laneT3List.innerHTML = "";
  
  let pendingCount = 0;
  
  customTasks.forEach(task => {
    if (!task.completed) {
      pendingCount++;
    }
    
    const itemDOM = createPrioritizedTaskDOM(task);
    
    // Distribute to lanes based on tier
    if (task.tier === 0) {
      docElements.projectVaultList.appendChild(itemDOM);
    } else if (task.tier === 1 || task.tier === undefined) {
      // Map legacy tasks to T1
      task.tier = 1;
      docElements.laneT1List.appendChild(itemDOM);
    } else if (task.tier === 2) {
      docElements.laneT2List.appendChild(itemDOM);
    } else if (task.tier === 3) {
      docElements.laneT3List.appendChild(itemDOM);
    }
  });
  
  // Update Badges
  if (docElements.prioritizerTotalBadge) {
    docElements.prioritizerTotalBadge.innerText = `${pendingCount} tasks pending`;
  }
  
  // Update Focus Lock Panels
  updateFocusLockState();
}

function updateFocusLockState() {
  const activeTask = activeFocusTaskId ? customTasks.find(t => t.id === activeFocusTaskId) : null;
  
  if (activeTask) {
    // Lock panel on Dashboard
    if (docElements.activeTargetTitleDisplay) {
      docElements.activeTargetTitleDisplay.innerText = `LOCKED: ${activeTask.text}`;
    }
    if (docElements.activeTargetMetaDisplay) {
      const tierLabel = activeTask.tier === 0 ? "College Project" : `Tier ${activeTask.tier}`;
      docElements.activeTargetMetaDisplay.innerText = `Category: ${activeTask.category.toUpperCase()} • ${tierLabel} • Locked and Active`;
    }
    if (docElements.btnClearActiveTarget) {
      docElements.btnClearActiveTarget.style.display = "inline-block";
    }
    if (docElements.activeTargetLockPanel) {
      docElements.activeTargetLockPanel.style.borderLeftColor = "var(--color-sleep)"; // turn green
      docElements.activeTargetLockPanel.style.boxShadow = "0 4px 20px rgba(16, 185, 129, 0.15)";
    }
    
    // Lock badge on Dashboard
    const dbBadge = document.getElementById("active-target-lock-badge");
    if (dbBadge) {
      dbBadge.innerText = "✓ LOCKED ACTIVE";
      dbBadge.style.background = "rgba(16, 185, 129, 0.15)";
      dbBadge.style.color = "var(--color-sleep)";
      dbBadge.style.borderColor = "rgba(16, 185, 129, 0.3)";
    }
    
    // Focus Zone panel
    if (docElements.focusTargetTitleDisplay) {
      docElements.focusTargetTitleDisplay.innerText = activeTask.text;
    }
    if (docElements.focusTargetMetaDisplay) {
      const tierLabel = activeTask.tier === 0 ? "College Project" : `Tier ${activeTask.tier}`;
      docElements.focusTargetMetaDisplay.innerText = `Category: ${activeTask.category.toUpperCase()} • ${tierLabel} • Study block unlocked. Execute.`;
    }
    if (docElements.focusTargetLockPanel) {
      docElements.focusTargetLockPanel.style.borderLeftColor = "var(--color-sleep)";
      docElements.focusTargetLockPanel.style.boxShadow = "0 4px 20px rgba(16, 185, 129, 0.15)";
    }
    
    // Sync timerCategory automatically
    timerCategory = activeTask.category;
    if (docElements.timerStatusDisplay && !timerRunning) {
      docElements.timerStatusDisplay.innerText = `Target: ${activeTask.category.toUpperCase()}`;
    }
    
    // Set style of timer ring stroke
    updateTimerDisplayColor();
  } else {
    // Unlocked / default state
    if (docElements.activeTargetTitleDisplay) {
      docElements.activeTargetTitleDisplay.innerText = "NO ACTIVE COMMAND TARGET SET";
    }
    if (docElements.activeTargetMetaDisplay) {
      docElements.activeTargetMetaDisplay.innerText = "To start focus session and track study logs, lock an active task from Tier 1 or a College Project below.";
    }
    if (docElements.btnClearActiveTarget) {
      docElements.btnClearActiveTarget.style.display = "none";
    }
    if (docElements.activeTargetLockPanel) {
      docElements.activeTargetLockPanel.style.borderLeftColor = "var(--color-wasted)"; // red warning
      docElements.activeTargetLockPanel.style.boxShadow = "0 4px 25px rgba(239, 68, 68, 0.15)";
    }
    
    const dbBadge = document.getElementById("active-target-lock-badge");
    if (dbBadge) {
      dbBadge.innerText = "🔒 FOCUS LOCK";
      dbBadge.style.background = "rgba(239, 68, 68, 0.15)";
      dbBadge.style.color = "#ff4444";
      dbBadge.style.borderColor = "rgba(239, 68, 68, 0.3)";
    }
    
    // Focus Zone panel
    if (docElements.focusTargetTitleDisplay) {
      docElements.focusTargetTitleDisplay.innerText = "NO ACTIVE TARGET LOCKED";
    }
    if (docElements.focusTargetMetaDisplay) {
      docElements.focusTargetMetaDisplay.innerText = "Go to the Dashboard and lock a high-priority task or college project to unlock the focus timer controls.";
    }
    if (docElements.focusTargetLockPanel) {
      docElements.focusTargetLockPanel.style.borderLeftColor = "var(--color-wasted)";
      docElements.focusTargetLockPanel.style.boxShadow = "0 4px 25px rgba(239, 68, 68, 0.15)";
    }
  }
}

function updateTimerDisplayColor() {
  if (!docElements.timerRing) return;
  if (timerCategory === "react") {
    docElements.timerRing.style.stroke = "var(--color-react)";
  } else if (timerCategory === "dsa") {
    docElements.timerRing.style.stroke = "var(--color-dsa)";
  } else if (timerCategory === "aptitude") {
    docElements.timerRing.style.stroke = "var(--color-aptitude)";
  } else {
    docElements.timerRing.style.stroke = "var(--color-routine)";
  }
}

function createPrioritizedTaskDOM(task) {
  const div = document.createElement("div");
  div.className = "priority-task-item";
  if (task.id === activeFocusTaskId) {
    div.classList.add("active-focused");
  }
  if (task.completed) {
    div.classList.add("completed");
  }
  
  const isLockable = (task.tier === 0 || task.tier === 1) && !task.completed;
  
  div.innerHTML = `
    <div class="priority-task-content">${task.text}</div>
    <div class="priority-task-footer">
      <span class="priority-task-tag-badge tag-${task.category}">${task.category.toUpperCase()}</span>
      <div class="priority-task-actions">
        ${isLockable ? `
          <button class="btn-task-action btn-task-focus ${task.id === activeFocusTaskId ? 'active' : ''}" data-id="${task.id}">
            ${task.id === activeFocusTaskId ? 'Locked 🔒' : 'Lock 🎯'}
          </button>
        ` : ''}
        <button class="btn-task-action btn-task-complete" data-id="${task.id}">
          ${task.completed ? 'Reopen' : 'Complete ✓'}
        </button>
        <button class="btn-task-action btn-task-delete" data-id="${task.id}">🗑️</button>
      </div>
    </div>
  `;
  
  // Lock click
  if (isLockable) {
    const btnLock = div.querySelector(".btn-task-focus");
    btnLock.addEventListener("click", () => {
      if (activeFocusTaskId === task.id) {
        activeFocusTaskId = null;
      } else {
        activeFocusTaskId = task.id;
        // set category of timer automatically to match
        timerCategory = task.category;
      }
      saveLocalData();
      renderTasks();
    });
  }
  
  // Complete click
  const btnComplete = div.querySelector(".btn-task-complete");
  btnComplete.addEventListener("click", () => {
    // ENFORCE ORDER RULES
    if (!task.completed && (task.tier === 2 || task.tier === 3)) {
      const hasPendingT0 = customTasks.some(t => !t.completed && t.tier === 0);
      const hasPendingT1 = customTasks.some(t => !t.completed && t.tier === 1);
      
      if (hasPendingT0) {
        showToast("🔒 Complete College Projects (Tier 0) before Tier 2/3 tasks.", 'warning', 4000);
        return;
      } else if (hasPendingT1) {
        showToast("🔒 Complete Tier 1 Critical tasks before Tier 2/3 tasks.", 'warning', 4000);
        return;
      }
    }
    
    task.completed = !task.completed;
    
    if (task.completed && task.id === activeFocusTaskId) {
      activeFocusTaskId = null;
    }
    
    saveLocalData();
    renderTasks();
    updateStats();
    triggerSyncQuiet();
  });
  
  // Delete click
  const btnDelete = div.querySelector(".btn-task-delete");
  btnDelete.addEventListener("click", () => {
    customTasks = customTasks.filter(t => t.id !== task.id);
    if (task.id === activeFocusTaskId) {
      activeFocusTaskId = null;
    }
    saveLocalData();
    renderTasks();
    updateStats();
    triggerSyncQuiet();
  });
  
  return div;
}

// Add task handlers for Tiers
function addNewCollegeProject() {
  const text = docElements.inputProjectName.value.trim();
  const category = docElements.selectProjectType.value;
  if (!text) return;
  
  const newTask = {
    id: "task-" + Date.now(),
    text: `[PRACTICAL] ${text}`,
    category,
    tier: 0,
    completed: false
  };
  
  customTasks.push(newTask);
  docElements.inputProjectName.value = "";
  
  saveLocalData();
  renderTasks();
  triggerSyncQuiet();
}

function addNewT1Task() {
  const text = docElements.inputT1Task.value.trim();
  const category = docElements.selectT1Tag.value;
  if (!text) return;
  
  // Max 3 active T1 tasks
  const pendingT1Count = customTasks.filter(t => !t.completed && t.tier === 1).length;
  if (pendingT1Count >= 3) {
    showToast("🔒 Max 3 Tier 1 tasks allowed. Complete existing items first.", 'warning', 4000);
    return;
  }
  
  const newTask = {
    id: "task-" + Date.now(),
    text,
    category,
    tier: 1,
    completed: false
  };
  
  customTasks.push(newTask);
  docElements.inputT1Task.value = "";
  
  saveLocalData();
  renderTasks();
  triggerSyncQuiet();
}

function addNewT2Task() {
  const text = docElements.inputT2Task.value.trim();
  const category = docElements.selectT2Tag.value;
  if (!text) return;
  
  // Max 5 active T2 tasks
  const pendingT2Count = customTasks.filter(t => !t.completed && t.tier === 2).length;
  if (pendingT2Count >= 5) {
    showToast("🔒 Max 5 Tier 2 tasks allowed. Execute the current list first.", 'warning', 4000);
    return;
  }
  
  const newTask = {
    id: "task-" + Date.now(),
    text,
    category,
    tier: 2,
    completed: false
  };
  
  customTasks.push(newTask);
  docElements.inputT2Task.value = "";
  
  saveLocalData();
  renderTasks();
  triggerSyncQuiet();
}

function addNewT3Task() {
  const text = docElements.inputT3Task.value.trim();
  const category = docElements.selectT3Tag.value;
  if (!text) return;
  
  const newTask = {
    id: "task-" + Date.now(),
    text,
    category,
    tier: 3,
    completed: false
  };
  
  customTasks.push(newTask);
  docElements.inputT3Task.value = "";
  
  saveLocalData();
  renderTasks();
  triggerSyncQuiet();
}

function setupPrioritizerListeners() {
  if (docElements.btnAddProject) {
    docElements.btnAddProject.addEventListener("click", addNewCollegeProject);
    docElements.inputProjectName.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addNewCollegeProject();
    });
  }
  
  if (docElements.btnAddT1) {
    docElements.btnAddT1.addEventListener("click", addNewT1Task);
    docElements.inputT1Task.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addNewT1Task();
    });
  }
  
  if (docElements.btnAddT2) {
    docElements.btnAddT2.addEventListener("click", addNewT2Task);
    docElements.inputT2Task.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addNewT2Task();
    });
  }
  
  if (docElements.btnAddT3) {
    docElements.btnAddT3.addEventListener("click", addNewT3Task);
    docElements.inputT3Task.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addNewT3Task();
    });
  }
}

// 7. SYLLABUS & CURRICULUM CHECKLIST
function renderSyllabusChecklists() {
  docElements.syllabusDSAList.innerHTML = "";
  docElements.syllabusReactList.innerHTML = "";
  docElements.syllabusAptitudeList.innerHTML = "";
  
  syllabusProgress.dsa.forEach(item => {
    docElements.syllabusDSAList.appendChild(createSyllabusDOM(item, "dsa"));
  });
  
  syllabusProgress.react.forEach(item => {
    docElements.syllabusReactList.appendChild(createSyllabusDOM(item, "react"));
  });
  
  syllabusProgress.aptitude.forEach(item => {
    docElements.syllabusAptitudeList.appendChild(createSyllabusDOM(item, "aptitude"));
  });
  
  updateSyllabusBadges();
}

function createSyllabusDOM(item, category) {
  const li = document.createElement("li");
  li.className = "task-item";
  
  li.innerHTML = `
    <div class="task-checkbox-container">
      <input type="checkbox" class="task-checkbox" id="syll-${item.id}" ${item.completed ? 'checked' : ''}>
    </div>
    <div class="task-details" style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
      <span class="task-text">${item.text}</span>
      <button class="btn-delete-task btn-delete-syllabus" style="opacity: 0.3; padding: 2px 8px; font-size: 11px; background: transparent; border: none; cursor: pointer; color: var(--text-dark); transition: opacity var(--transition-fast) ease;">✕</button>
    </div>
  `;
  
  const chk = li.querySelector(".task-checkbox");
  chk.addEventListener("change", () => {
    item.completed = chk.checked;
    saveLocalData();
    updateSyllabusBadges();
    triggerSyncQuiet();
  });
  
  const delBtn = li.querySelector(".btn-delete-syllabus");
  delBtn.addEventListener("click", () => {
    if (confirm(`Delete topic "${item.text}" from curriculum?`)) {
      syllabusProgress[category] = syllabusProgress[category].filter(i => i.id !== item.id);
      saveLocalData();
      renderSyllabusChecklists();
      triggerSyncQuiet();
    }
  });
  
  li.addEventListener("mouseenter", () => {
    delBtn.style.opacity = "1";
    delBtn.style.color = "var(--color-wasted)";
  });
  li.addEventListener("mouseleave", () => {
    delBtn.style.opacity = "0.3";
    delBtn.style.color = "var(--text-dark)";
  });
  
  return li;
}

function updateSyllabusBadges() {
  const calcPercent = (arr) => {
    if (arr.length === 0) return 0;
    const completed = arr.filter(i => i.completed).length;
    return Math.round((completed / arr.length) * 100);
  };
  
  const dsaPct = calcPercent(syllabusProgress.dsa);
  const reactPct = calcPercent(syllabusProgress.react);
  const aptPct = calcPercent(syllabusProgress.aptitude);
  
  docElements.syllabusDSAStatus.innerText = `${dsaPct}% Done`;
  docElements.syllabusReactStatus.innerText = `${reactPct}% Done`;
  docElements.syllabusAptitudeStatus.innerText = `${aptPct}% Done`;
  
  if (dsaPct >= 100) docElements.syllabusDSAStatus.style.background = "var(--color-sleep)";
  if (reactPct >= 100) docElements.syllabusReactStatus.style.background = "var(--color-sleep)";
  if (aptPct >= 100) docElements.syllabusAptitudeStatus.style.background = "var(--color-sleep)";
}

function setupSyllabusParserListeners() {
  const parseReplaceBtn = document.getElementById("btn-syllabus-parse-replace");
  const parseAppendBtn = document.getElementById("btn-syllabus-parse-append");
  const singleAddBtn = document.getElementById("btn-syllabus-single-add");
  const clearBtn = document.getElementById("btn-syllabus-clear");
  
  if (!parseReplaceBtn) return;
  
  const parseInput = (text, category) => {
    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    const parsed = lines.map((line, idx) => {
      const isCritical = line.toUpperCase().includes("[CRITICAL]");
      let cleanedText = line.replace(/\[CRITICAL\]/i, "").trim();
      cleanedText = cleanedText.replace(/^[\s\-\*\d\.\)]+/, "").trim();
      
      return {
        id: `${category}-${Date.now()}-${idx}`,
        text: isCritical ? `${cleanedText} [CRITICAL]` : cleanedText,
        completed: false
      };
    });
    return parsed;
  };
  
  parseReplaceBtn.addEventListener("click", () => {
    const target = document.getElementById("select-syllabus-target").value;
    const text = document.getElementById("textarea-syllabus-paste").value.trim();
    
    if (!text) {
      showToast("Please paste some syllabus topics first.", 'warning');
      return;
    }
    
    if (confirm(`Are you sure you want to overwrite your entire ${target.toUpperCase()} curriculum checklist with this pasted text?`)) {
      const parsedItems = parseInput(text, target);
      syllabusProgress[target] = parsedItems;
      document.getElementById("textarea-syllabus-paste").value = "";
      saveLocalData();
      renderSyllabusChecklists();
      showToast(`✓ ${parsedItems.length} topics loaded into ${target.toUpperCase()}!`, 'success');
      triggerSyncQuiet();
    }
  });
  
  parseAppendBtn.addEventListener("click", () => {
    const target = document.getElementById("select-syllabus-target").value;
    const text = document.getElementById("textarea-syllabus-paste").value.trim();
    
    if (!text) {
      showToast("Please paste some syllabus topics first.", 'warning');
      return;
    }
    
    const parsedItems = parseInput(text, target);
    syllabusProgress[target] = [...syllabusProgress[target], ...parsedItems];
    document.getElementById("textarea-syllabus-paste").value = "";
    saveLocalData();
    renderSyllabusChecklists();
    showToast(`✓ Appended ${parsedItems.length} topics to ${target.toUpperCase()}!`, 'success');
    triggerSyncQuiet();
  });
  
  singleAddBtn.addEventListener("click", () => {
    const target = document.getElementById("select-syllabus-target").value;
    const text = document.getElementById("input-syllabus-single-text").value.trim();
    
    if (!text) {
      showToast("Please enter a topic title.", 'warning');
      return;
    }
    
    const isCritical = text.toUpperCase().includes("[CRITICAL]");
    let cleanedText = text.replace(/\[CRITICAL\]/i, "").trim();
    cleanedText = cleanedText.replace(/^[\s\-\*\d\.\)]+/, "").trim();
    
    const newItem = {
      id: `${target}-${Date.now()}`,
      text: isCritical ? `${cleanedText} [CRITICAL]` : cleanedText,
      completed: false
    };
    
    syllabusProgress[target].push(newItem);
    document.getElementById("input-syllabus-single-text").value = "";
    saveLocalData();
    renderSyllabusChecklists();
    showToast(`✓ Topic added to ${target.toUpperCase()}!`, 'success');
    triggerSyncQuiet();
  });
  
  clearBtn.addEventListener("click", () => {
    const target = document.getElementById("select-syllabus-target").value;
    if (confirm(`Wipe entire ${target.toUpperCase()} curriculum list?`)) {
      syllabusProgress[target] = [];
      saveLocalData();
      renderSyllabusChecklists();
      showToast(`${target.toUpperCase()} curriculum cleared.`, 'warning');
      triggerSyncQuiet();
    }
  });
}

// 8. FOCUS TIMER ENGINE
function setupTimerPresets() {
  docElements.btnPresets.forEach(btn => {
    btn.addEventListener("click", () => {
      docElements.btnPresets.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      const durationMins = Number(btn.getAttribute("data-duration"));
      timerCategory = btn.getAttribute("data-type");
      
      timerTotalDuration = durationMins * 60;
      timerTimeLeft = timerTotalDuration;
      
      updateTimerDisplay();
      
      if (timerRunning) {
        pauseTimer();
      }
    });
  });
}

function setupCustomTimerListener() {
  docElements.btnApplyCustomTimer.addEventListener("click", () => {
    const mins = Number(docElements.inputCustomTimerMin.value);
    if (isNaN(mins) || mins <= 0) {
      alert("Please enter a valid duration greater than 0 minutes.");
      return;
    }
    
    docElements.btnPresets.forEach(b => b.classList.remove("active"));
    timerCategory = "custom";
    
    timerTotalDuration = mins * 60;
    timerTimeLeft = timerTotalDuration;
    
    updateTimerDisplay();
    
    if (timerRunning) {
      pauseTimer();
    }
    playBeep(440, 0.1);
  });
}

function setupTimerControls() {
  docElements.btnTimerToggle.addEventListener("click", () => {
    if (timerRunning) {
      pauseTimer();
    } else {
      if (!activeFocusTaskId) {
        showToast("🔒 Lock a task from Dashboard first to start a focus session.", 'warning', 4000);
        return;
      }
      startTimer();
    }
  });
  
  docElements.btnTimerReset.addEventListener("click", () => {
    pauseTimer();
    timerTimeLeft = timerTotalDuration;
    updateTimerDisplay();
    updateRedemptionProgress();
  });
  
  docElements.btnTimerSkip.addEventListener("click", () => {
    pauseTimer();
    completeStudySession();
  });

  docElements.btnTriggerDeepFocus.addEventListener("click", () => {
    if (!activeFocusTaskId) {
      showToast("🔒 Go to Dashboard → Lock a Tier 1 task or College Project first, then activate Deep Focus.", 'warning', 5000);
      return;
    }
    const activeTask = customTasks.find(t => t.id === activeFocusTaskId);
    docElements.deepFocusActiveTask.innerText = activeTask 
      ? `ATTACKING TARGET: ${activeTask.text}` 
      : "EXECUTION PRESENCE: General syllabus study block";
      
    docElements.deepFocusOverlay.classList.add("active");
    if (!timerRunning) {
      startTimer();
    }
  });

  docElements.btnExitDeepFocus.addEventListener("click", () => {
    docElements.deepFocusOverlay.classList.remove("active");
  });
}

function startTimer() {
  if (timerRunning) return;
  playBeep(440, 0.1);
  
  timerRunning = true;
  docElements.timerStatusDisplay.innerText = `Focusing: ${timerCategory.toUpperCase()}`;
  docElements.iconTimerPlay.innerHTML = `<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>`; // Pause icon
  
  timerInterval = setInterval(() => {
    timerTimeLeft--;
    updateTimerDisplay();
    updateRedemptionProgress();
    
    if (timerTimeLeft <= 0) {
      clearInterval(timerInterval);
      completeStudySession();
    }
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  docElements.timerStatusDisplay.innerText = "Session Paused";
  docElements.iconTimerPlay.innerHTML = `<path d="M8 5v14l11-7z"/>`; // Play icon
  playBeep(330, 0.1);
}

function updateTimerDisplay() {
  const mins = Math.floor(timerTimeLeft / 60);
  const secs = timerTimeLeft % 60;
  const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  
  docElements.timerTimeDisplay.innerText = timeStr;
  docElements.deepFocusTimeDisplay.innerText = timeStr;
  
  document.title = timerRunning ? `(${timeStr}) Deep Focus Zone` : "Wartime Focus";
  
  const progressRatio = timerTimeLeft / timerTotalDuration;
  const offset = 289 * (1 - progressRatio);
  docElements.timerRing.style.strokeDashoffset = offset;
  
  if (timerCategory === "react") {
    docElements.timerRing.style.stroke = "var(--color-react)";
  } else if (timerCategory === "dsa") {
    docElements.timerRing.style.stroke = "var(--color-dsa)";
  } else if (timerCategory === "aptitude") {
    docElements.timerRing.style.stroke = "var(--color-aptitude)";
  } else {
    docElements.timerRing.style.stroke = "var(--color-routine)";
  }
}

function updateRedemptionProgress() {
  if (!doomModeActive) return;
  
  const elapsedSeconds = timerTotalDuration - timerTimeLeft;
  const redemptionPercentage = Math.min(100, Math.round((elapsedSeconds / 3600) * 100));
  
  docElements.redemptionBarFill.style.width = `${redemptionPercentage}%`;
  docElements.redemptionPct.innerText = `${redemptionPercentage}%`;
}

function completeStudySession() {
  playCompletionSound();
  
  const elapsedMins = Math.round((timerTotalDuration - timerTimeLeft) / 60);
  
  if (elapsedMins >= 1) {
    const today = new Date();
    const dateStr = today.toISOString().split("T")[0];
    const timestamp = today.toISOString();
    
    let activeTask = null;
    if (activeFocusTaskId) {
      activeTask = customTasks.find(t => t.id === activeFocusTaskId);
    }
    const category = activeTask ? activeTask.category : timerCategory;
    const notes = activeTask ? `Focused on: ${activeTask.text}` : `Focus block completed.`;
    
    const newLog = {
      id: "study-" + Date.now(),
      timestamp,
      date: dateStr,
      category: category,
      durationMinutes: elapsedMins,
      notes: notes
    };
    
    studyLogs.push(newLog);
    saveLocalData();
    updateStats();
    renderCharts();
    
    if (doomModeActive && (timerTotalDuration - timerTimeLeft) >= 3600) {
      doomModeActive = false;
      document.body.classList.remove("doom-mode");
      docElements.shameBanner.classList.remove("active");
      saveLocalData();
      showToast("✨ REDEMPTION EARNED. Doom Mode lifted. Keep up this study pace!", 'success', 5000);
    } else {
      showToast(`⚡ Focus block complete! +${elapsedMins} mins to ${category.toUpperCase()}`, 'success', 4000);
    }
    triggerSyncQuiet();
  }
  
  timerTimeLeft = timerTotalDuration;
  updateTimerDisplay();
  pauseTimer();
  updateRedemptionProgress();
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playBeep(freq, duration) {
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.log("Audio gesture delay.");
  }
}

function playCompletionSound() {
  try {
    initAudio();
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
    osc1.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.3);
    
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1109, audioCtx.currentTime + 0.15); // C#6
    
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, audioCtx.currentTime + 0.8);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc1.start();
    osc2.start();
    osc1.stop(audioCtx.currentTime + 0.8);
    osc2.stop(audioCtx.currentTime + 0.8);
  } catch (e) {
    console.error("Audio failure:", e);
  }
}

// 9. LOGGING FORMS CONTROLLERS
function setupFormListeners() {
  docElements.studyDurationPresets.forEach(btn => {
    btn.addEventListener("click", () => {
      docElements.studyDurationPresets.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      docElements.studyDuration.value = btn.getAttribute("data-mins");
    });
  });

  docElements.wasteDurationPresets.forEach(btn => {
    btn.addEventListener("click", () => {
      docElements.wasteDurationPresets.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      docElements.wasteDuration.value = btn.getAttribute("data-mins");
    });
  });

  // Submit Study Log
  docElements.formStudy.addEventListener("submit", (e) => {
    e.preventDefault();
    const duration = Number(docElements.studyDuration.value);
    if (!duration || duration <= 0) {
      showToast("Please enter a valid study duration.", 'warning');
      return;
    }
    const today = new Date();
    
    const log = {
      id: "study-" + Date.now(),
      timestamp: today.toISOString(),
      date: today.toISOString().split("T")[0],
      category: docElements.studyCategory.value,
      durationMinutes: duration,
      notes: docElements.studyNotes.value.trim() || "Manual study block."
    };
    
    studyLogs.push(log);
    docElements.studyNotes.value = "";
    saveLocalData();
    updateStats();
    renderCharts();
    showToast(`✓ ${duration}m of ${log.category.toUpperCase()} logged!`, 'success');
    triggerSyncQuiet();
  });

  // Submit Wasted Time Log
  docElements.formWaste.addEventListener("submit", (e) => {
    e.preventDefault();
    const duration = Number(docElements.wasteDuration.value);
    if (!duration || duration <= 0) {
      showToast("Please enter a valid duration.", 'warning');
      return;
    }
    const today = new Date();
    
    const log = {
      id: "waste-" + Date.now(),
      timestamp: today.toISOString(),
      date: today.toISOString().split("T")[0],
      cause: docElements.wasteCause.value,
      durationMinutes: duration,
      notes: docElements.wasteNotes.value.trim() || "Manual distraction record."
    };
    
    wasteLogs.push(log);
    docElements.wasteNotes.value = "";
    saveLocalData();
    updateStats();
    renderCharts();
    showToast(`⚠️ ${duration}m wasted logged. Focus up!`, 'warning');
    triggerSyncQuiet();
  });

  // Submit Sleep Log
  docElements.formSleep.addEventListener("submit", (e) => {
    e.preventDefault();
    const hours = Number(docElements.sleepHours.value);
    if (!hours || hours <= 0) {
      showToast("Please enter valid sleep hours.", 'warning');
      return;
    }
    const today = new Date();
    
    const log = {
      id: "sleep-" + Date.now(),
      timestamp: today.toISOString(),
      date: today.toISOString().split("T")[0],
      durationHours: hours,
      quality: Number(docElements.sleepQuality.value)
    };
    
    sleepLogs.push(log);
    saveLocalData();
    updateStats();
    renderCharts();
    showToast(`✓ ${hours}h sleep logged. Rest is recovery.`, 'info');
    triggerSyncQuiet();
  });

  // Submit Routine Log
  docElements.formRoutine.addEventListener("submit", (e) => {
    e.preventDefault();
    const duration = Number(docElements.routineDuration.value);
    if (!duration || duration <= 0) {
      showToast("Please enter a valid duration.", 'warning');
      return;
    }
    const today = new Date();
    
    const log = {
      id: "routine-" + Date.now(),
      timestamp: today.toISOString(),
      date: today.toISOString().split("T")[0],
      type: docElements.routineType.value,
      durationMinutes: duration
    };
    
    routineLogs.push(log);
    saveLocalData();
    updateStats();
    renderCharts();
    showToast(`✓ ${duration}m ${log.type} activity logged.`, 'info');
    triggerSyncQuiet();
  });
}

function triggerSyncQuiet() {
  if (isCloudActive) {
    syncCloudData();
  }
}

// 10. CANVAS DRAWING (RETINA DEVICE PIXEL RATIO SCALED)
function renderCharts() {
  render24hRing();
  renderTrendChart();
  renderHistoryTable();
}

function render24hRing() {
  const canvas = docElements.canvas24h;
  if (!canvas) return;
  
  const container = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const containerRect = container.getBoundingClientRect();
  const size = Math.min(260, containerRect.width - 24);
  
  if (size <= 70) {
    canvas.style.display = "none";
    return;
  }
  canvas.style.display = "block";
  
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  
  ctx.clearRect(0, 0, size, size);
  
  const centerX = size / 2;
  const centerY = size / 2;
  const outerRadius = (size / 2) - 10;
  const innerRadius = (size / 2) - 35;
  
  const today = new Date().toISOString().split("T")[0];
  
  const studyMins = studyLogs.filter(l => l.date === today).reduce((s, l) => s + Number(l.durationMinutes), 0);
  const sleepMins = sleepLogs.filter(l => l.date === today).reduce((s, l) => s + (Number(l.durationHours) * 60), 0);
  const wasteMins = wasteLogs.filter(l => l.date === today).reduce((s, l) => s + Number(l.durationMinutes), 0);
  const routineMins = routineLogs.filter(l => l.date === today).reduce((s, l) => s + Number(l.durationMinutes), 0);
  
  const totalLoggedMins = studyMins + sleepMins + wasteMins + routineMins;
  const untrackedMins = Math.max(0, (24 * 60) - totalLoggedMins);
  
  const data = [
    { value: studyMins, color: "#8b5cf6" },   // DSA purple
    { value: sleepMins, color: "#10b981" },   // Sleep green
    { value: wasteMins, color: "#ef4444" },   // Wasted red
    { value: routineMins, color: "#64748b" }, // Routine slate
    { value: untrackedMins, color: "#1c1c24" } // Untracked dark
  ];
  
  const totalValue = data.reduce((sum, item) => sum + item.value, 0);
  let startAngle = -Math.PI / 2;
  
  data.forEach(slice => {
    if (slice.value <= 0) return;
    
    const sliceAngle = (slice.value / totalValue) * 2 * Math.PI;
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, startAngle, startAngle + sliceAngle);
    ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true);
    ctx.closePath();
    
    ctx.fillStyle = slice.color;
    ctx.fill();
    
    startAngle += sliceAngle;
  });
  
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  
  const studyHoursToday = studyMins / 60;
  ctx.fillText(`${studyHoursToday.toFixed(1)}h`, centerX, centerY - 6);
  
  ctx.fillStyle = "#8e8ea0";
  ctx.font = "bold 9px 'Inter', sans-serif";
  ctx.fillText("STUDIED TODAY", centerX, centerY + 14);
}

function renderTrendChart() {
  const canvas = docElements.canvasTrend;
  if (!canvas) return;
  
  const container = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const containerRect = container.getBoundingClientRect();
  const width = containerRect.width - 24;
  const height = 240;
  
  if (width <= 60) {
    canvas.style.display = "none";
    return;
  }
  canvas.style.display = "block";
  
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  
  ctx.clearRect(0, 0, width, height);
  
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 30;
  const paddingBottom = 40;
  
  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;
  
  const past7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    past7Days.push(date.toISOString().split("T")[0]);
  }
  
  const studyHours = [];
  const wasteHours = [];
  
  past7Days.forEach(day => {
    const sMins = studyLogs.filter(l => l.date === day).reduce((sum, l) => sum + Number(l.durationMinutes), 0);
    const wMins = wasteLogs.filter(l => l.date === day).reduce((sum, l) => sum + Number(l.durationMinutes), 0);
    studyHours.push(sMins / 60);
    wasteHours.push(wMins / 60);
  });
  
  const maxVal = Math.max(10, ...studyHours, ...wasteHours);
  
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  
  const yTicks = 4;
  for (let i = 0; i <= yTicks; i++) {
    const yVal = (maxVal / yTicks) * i;
    const yPos = height - paddingBottom - (yVal / maxVal) * graphHeight;
    
    ctx.beginPath();
    ctx.moveTo(paddingLeft, yPos);
    ctx.lineTo(width - paddingRight, yPos);
    ctx.stroke();
    
    ctx.fillStyle = "#8e8ea0";
    ctx.font = "9px 'JetBrains Mono', monospace";
    ctx.textAlign = "right";
    ctx.fillText(`${yVal.toFixed(0)}h`, paddingLeft - 8, yPos + 3);
  }
  
  const barGap = Math.max(6, Math.min(16, graphWidth / 24));
  const numDays = past7Days.length;
  const barGroupWidth = graphWidth / numDays;
  const barWidth = (barGroupWidth - barGap * 2) / 2;
  
  past7Days.forEach((day, index) => {
    const xBase = paddingLeft + (index * barGroupWidth) + barGap;
    
    // Study Bar (Purple/Red)
    const sH = studyHours[index];
    const sBarHeight = (sH / maxVal) * graphHeight;
    const sY = height - paddingBottom - sBarHeight;
    
    if (sH > 0) {
      ctx.fillStyle = doomModeActive ? "#ef4444" : "#8b5cf6";
      ctx.beginPath();
      ctx.roundRect(xBase, sY, barWidth, sBarHeight, [4, 4, 0, 0]);
      ctx.fill();
    }
    
    // Waste Bar (Red)
    const wH = wasteHours[index];
    const wBarHeight = (wH / maxVal) * graphHeight;
    const wY = height - paddingBottom - wBarHeight;
    
    if (wH > 0) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.roundRect(xBase + barWidth + 2, wY, barWidth, wBarHeight, [4, 4, 0, 0]);
      ctx.fill();
    }
    
    const parsedDate = new Date(day);
    const dayLabel = parsedDate.toLocaleDateString("en-US", { weekday: "short" }).substring(0, 3);
    
    ctx.fillStyle = "#8e8ea0";
    ctx.font = "bold 9px 'Inter', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(dayLabel, xBase + barWidth, height - paddingBottom + 16);
  });
}

function renderHistoryTable() {
  const table = docElements.historyTable;
  if (!table) return;
  table.innerHTML = "";
  
  const allLogs = [];
  
  studyLogs.forEach(l => {
    allLogs.push({
      timestamp: l.timestamp,
      type: "study",
      topic: l.category.toUpperCase(),
      duration: `${l.durationMinutes} mins`,
      notes: l.notes
    });
  });
  
  wasteLogs.forEach(l => {
    allLogs.push({
      timestamp: l.timestamp,
      type: "distraction",
      topic: l.cause.toUpperCase(),
      duration: `${l.durationMinutes} mins`,
      notes: l.notes
    });
  });
  
  sleepLogs.forEach(l => {
    allLogs.push({
      timestamp: l.timestamp,
      type: "sleep",
      topic: "REST",
      duration: `${l.durationHours} hours`,
      notes: `Sleep quality rated ${l.quality}/5 stars`
    });
  });
  
  routineLogs.forEach(l => {
    allLogs.push({
      timestamp: l.timestamp,
      type: "routine",
      topic: l.type.toUpperCase(),
      duration: `${l.durationMinutes} mins`,
      notes: "Routine activity block."
    });
  });
  
  allLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  allLogs.slice(0, 15).forEach(log => {
    const tr = document.createElement("tr");
    
    const dateObj = new Date(log.timestamp);
    const dateStr = dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + 
                    " " + dateObj.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    
    let badgeColor = "var(--color-routine)";
    if (log.type === "study") badgeColor = "var(--color-dsa)";
    if (log.type === "distraction") badgeColor = "var(--color-wasted)";
    if (log.type === "sleep") badgeColor = "var(--color-sleep)";
    
    tr.innerHTML = `
      <td style="font-family: var(--font-mono); font-size: 11px;">${dateStr}</td>
      <td><span class="badge-row" style="background: ${badgeColor}20; color: ${badgeColor}; border: 1px solid ${badgeColor}35;">${log.type}</span></td>
      <td><span style="font-weight: 600; font-size: 12px;">${log.topic}</span></td>
      <td style="font-family: var(--font-mono);">${log.duration}</td>
      <td style="color: var(--text-muted); font-size: 12px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${log.notes}</td>
    `;
    
    table.appendChild(tr);
  });
  
  if (allLogs.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5" style="text-align: center; color: var(--text-muted);">No activity blocks recorded yet. Get to work!</td>`;
    table.appendChild(tr);
  }
}

// 11. SYSTEM SETTINGS LISTENERS
function setupSettingsListeners() {
  docElements.inputDailyTarget.addEventListener("change", () => {
    const target = Number(docElements.inputDailyTarget.value);
    if (target > 0 && target <= 24) {
      dailyTargetHours = target;
      saveLocalData();
      updateStats();
      auditYesterdayTarget();
      triggerSyncQuiet();
    }
  });

  docElements.btnResolveCloud.addEventListener("click", () => {
    window.open(`https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=pomodoro-wartime-aaryan`, "_blank");
  });

  docElements.btnCopyPin.addEventListener("click", () => {
    navigator.clipboard.writeText(SYNC_PIN).then(() => {
      docElements.btnCopyPin.innerText = "COPIED!";
      setTimeout(() => {
        docElements.btnCopyPin.innerText = "COPY PIN";
      }, 1500);
    }).catch(() => {
      showToast('PIN: ' + SYNC_PIN, 'info', 4000);
    });
  });

  docElements.btnQuickSync.addEventListener("click", async () => {
    docElements.btnQuickSync.innerText = "Syncing...";
    await syncCloudData();
    docElements.btnQuickSync.innerText = "Push Sync";
    showToast("Sync complete!", 'success');
  });

  docElements.btnExportData.addEventListener("click", () => {
    const backup = {
      studyLogs,
      sleepLogs,
      wasteLogs,
      routineLogs,
      customTasks,
      checkpoints,
      examSchedule,
      syllabusProgress,
      dailyTargetHours,
      streakCount,
      lastStreakDate,
      exportedAt: new Date().toISOString()
    };
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup));
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `wartime-pomodoro-backup-${Date.now()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
  });

  docElements.btnImportDataTrigger.addEventListener("click", () => {
    docElements.inputImportFile.click();
  });

  docElements.inputImportFile.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const imported = JSON.parse(evt.target.result);
        
        if (confirm("Do you want to override your current logs with this backup file?")) {
          studyLogs = imported.studyLogs || [];
          sleepLogs = imported.sleepLogs || [];
          wasteLogs = imported.wasteLogs || [];
          routineLogs = imported.routineLogs || [];
          customTasks = imported.customTasks || [];
          checkpoints = imported.checkpoints || [];
          examSchedule = imported.examSchedule || JSON.parse(JSON.stringify(defaultExams));
          syllabusProgress = imported.syllabusProgress || JSON.parse(JSON.stringify(defaultSyllabus));
          
          dailyTargetHours = imported.dailyTargetHours || 10.0;
          streakCount = imported.streakCount || 0;
          lastStreakDate = imported.lastStreakDate || "";
          
          docElements.inputDailyTarget.value = dailyTargetHours;
          
          saveLocalData();
          auditYesterdayTarget();
          updateStats();
          renderTasks();
          renderCheckpoints();
          renderExams();
          renderJuneCalendar();
          startCinematicTicker();
          renderSyllabusChecklists();
          renderCharts();
          
          showToast("✓ Backup restored successfully!", 'success');
          triggerSyncQuiet();
        }
      } catch (err) {
        showToast("Invalid backup file structure.", 'error');
      }
    };
    reader.readAsText(file);
  });

  docElements.btnResetData.addEventListener("click", () => {
    if (confirm("☢️ WARNING: Wipe all local logs, tasks, checkpoints, and syllabus?")) {
      localStorage.clear();
      studyLogs = [];
      sleepLogs = [];
      wasteLogs = [];
      routineLogs = [];
      customTasks = [];
      checkpoints = [];
      examSchedule = JSON.parse(JSON.stringify(defaultExams));
      syllabusProgress = JSON.parse(JSON.stringify(defaultSyllabus));
      dailyTargetHours = 10.0;
      streakCount = 0;
      lastStreakDate = "";
      doomModeActive = false;
      
      docElements.inputDailyTarget.value = dailyTargetHours;
      document.body.classList.remove("doom-mode");
      docElements.shameBanner.classList.remove("active");
      
      saveLocalData();
      updateStats();
      renderTasks();
      renderCheckpoints();
      renderExams();
      renderJuneCalendar();
      startCinematicTicker();
      renderSyllabusChecklists();
      renderCharts();
      
      showToast("System Reset Complete. Fresh start.", 'info');
      triggerSyncQuiet();
    }
  });
}

function setupSidebarToggleListener() {
  const toggleBtn = document.getElementById("btn-toggle-sidebar");
  
  // Restore saved sidebar state
  const savedCollapsed = localStorage.getItem("timer_sidebar_collapsed");
  if (savedCollapsed === "true") {
    document.body.classList.add("sidebar-collapsed");
  }
  
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      document.body.classList.toggle("sidebar-collapsed");
      const isCollapsed = document.body.classList.contains("sidebar-collapsed");
      localStorage.setItem("timer_sidebar_collapsed", isCollapsed);
    });
  }
}
