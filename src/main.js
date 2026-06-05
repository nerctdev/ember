import { Ember } from './ember.js';
import { FireCrackle } from './audio.js';

// --- Breathing patterns ---
const PATTERNS = {
  box:     { inhale: 4, hold1: 4, exhale: 4, hold2: 4, label: 'Box' },
  '478':   { inhale: 4, hold1: 7, exhale: 8, hold2: 0, label: '4-7-8' },
  simple:  { inhale: 4, hold1: 4, exhale: 4, hold2: 0, label: 'Simple' },
  custom:  { inhale: 4, hold1: 4, exhale: 4, hold2: 4, label: 'Custom' },
};

const PHASES = ['inhale', 'hold1', 'exhale', 'hold2'];
const PHASE_LABELS = { inhale: 'INHALE', hold1: 'HOLD', exhale: 'EXHALE', hold2: 'HOLD' };

// --- State ---
let state = {
  pattern: 'box',
  durationMinutes: 3,
  isRunning: false,
  isPaused: false,
  currentPhase: 0,    // index into PHASES
  phaseElapsed: 0,    // seconds into current phase
  breathCount: 0,
  sessionElapsed: 0,  // total seconds elapsed
  totalSeconds: 180,  // computed from duration
  soundOn: false,
};

let animFrameId = null;
let lastTimestamp = 0;
let settingsVisible = false;

// --- DOM refs ---
const canvas = document.getElementById('ember-canvas');
const phaseLabel = document.getElementById('phase-label');
const breathCount = document.getElementById('breath-count');
const timeRemaining = document.getElementById('time-remaining');
const progressArc = document.getElementById('progress-arc');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const btnSound = document.getElementById('btn-sound');
const settings = document.getElementById('settings');
const patternBtns = document.querySelectorAll('#pattern-selector .opt-btn');
const durationBtns = document.querySelectorAll('#duration-selector .opt-btn');
const customSettings = document.getElementById('custom-settings');
const customInhale = document.getElementById('custom-inhale');
const customHold1 = document.getElementById('custom-hold1');
const customExhale = document.getElementById('custom-exhale');
const customHold2 = document.getElementById('custom-hold2');

// --- Init ---
const ember = new Ember(canvas);
const fire = new FireCrackle();

const CIRCUMFERENCE = 2 * Math.PI * 54; // r=54 ≈ 339.292

function getPatternDurations() {
  const p = PATTERNS[state.pattern];
  if (state.pattern === 'custom') {
    return {
      inhale: Math.max(1, parseInt(customInhale.value) || 4),
      hold1: Math.max(0, parseInt(customHold1.value) || 4),
      exhale: Math.max(1, parseInt(customExhale.value) || 4),
      hold2: Math.max(0, parseInt(customHold2.value) || 4),
    };
  }
  return p;
}

function getCycleDuration() {
  const d = getPatternDurations();
  return d.inhale + d.hold1 + d.exhale + d.hold2;
}

function updateTotalSeconds() {
  state.totalSeconds = state.durationMinutes * 60;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateUI() {
  const remaining = Math.max(0, state.totalSeconds - state.sessionElapsed);
  timeRemaining.textContent = formatTime(remaining);
  breathCount.textContent = state.breathCount;

  // Progress arc
  const progress = state.totalSeconds > 0 ? state.sessionElapsed / state.totalSeconds : 0;
  const offset = CIRCUMFERENCE * (1 - Math.min(1, progress));
  progressArc.style.strokeDashoffset = offset;
}

function setPhaseLabel(phaseName) {
  phaseLabel.textContent = PHASE_LABELS[phaseName] || '';
  // Animate in
  phaseLabel.style.opacity = '0';
  requestAnimationFrame(() => {
    phaseLabel.style.opacity = '1';
  });
}

function vibrate() {
  if (navigator.vibrate) {
    navigator.vibrate(30);
  }
}

// --- Breathing cycle ---
function advanceBreath() {
  const durations = getPatternDurations();
  const phases = ['inhale', 'hold1', 'exhale', 'hold2'];
  const phaseDurations = [durations.inhale, durations.hold1, durations.exhale, durations.hold2];

  // Move to next non-zero-duration phase
  let nextPhase = state.currentPhase;
  let attempts = 0;
  do {
    nextPhase = (nextPhase + 1) % 4;
    attempts++;
  } while (phaseDurations[nextPhase] === 0 && attempts < 4);

  if (nextPhase === 0) {
    // Completed a full breath cycle
    state.breathCount++;
    vibrate();
  }

  state.currentPhase = nextPhase;
  state.phaseElapsed = 0;
  setPhaseLabel(phases[nextPhase]);
}

// --- Main loop ---
function tick(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  if (state.isRunning && !state.isPaused) {
    state.sessionElapsed += dt;
    state.phaseElapsed += dt;

    const durations = getPatternDurations();
    const phases = ['inhale', 'hold1', 'exhale', 'hold2'];
    const phaseDurations = [durations.inhale, durations.hold1, durations.exhale, durations.hold2];
    const currentPhaseDuration = phaseDurations[state.currentPhase];

    // Check if phase is complete
    if (state.phaseElapsed >= currentPhaseDuration && currentPhaseDuration > 0) {
      advanceBreath();
    }

    // Session complete
    if (state.sessionElapsed >= state.totalSeconds) {
      state.isRunning = false;
      state.isPaused = false;
      btnStart.classList.remove('hidden');
      btnPause.classList.add('hidden');
      phaseLabel.textContent = 'DONE';
      phaseLabel.style.color = 'var(--ember-bright)';
      ember.setBreathPhase(0.3);
    }

    updateUI();
  }

  // Ember visual
  if (!state.isRunning) {
    ember.setBreathPhase(0.3);
  } else if (!state.isPaused) {
    const phases = ['inhale', 'hold1', 'exhale', 'hold2'];
    const durations = getPatternDurations();
    const phaseDurations = [durations.inhale, durations.hold1, durations.exhale, durations.hold2];
    const currentPhaseDuration = phaseDurations[state.currentPhase];

    if (currentPhaseDuration > 0) {
      let phaseProgress = state.phaseElapsed / currentPhaseDuration;

      if (PHASES[state.currentPhase] === 'inhale') {
        // 0→0.5 during inhale
        ember.setBreathPhase(phaseProgress * 0.5);
      } else if (PHASES[state.currentPhase] === 'hold1') {
        ember.setBreathPhase(0.5);
      } else if (PHASES[state.currentPhase] === 'exhale') {
        // 0.5→1
        ember.setBreathPhase(0.5 + phaseProgress * 0.5);
      } else if (PHASES[state.currentPhase] === 'hold2') {
        ember.setBreathPhase(1);
      }
    }
  }

  ember.update(dt);
  ember.draw();

  animFrameId = requestAnimationFrame(tick);
}

// --- Controls ---
function startSession() {
  if (state.isRunning && state.isPaused) {
    // Resume
    state.isPaused = false;
    btnStart.classList.add('hidden');
    btnPause.classList.remove('hidden');
    return;
  }

  // Fresh start
  state.isRunning = true;
  state.isPaused = false;
  state.currentPhase = 0;
  state.phaseElapsed = 0;
  state.breathCount = 0;
  state.sessionElapsed = 0;
  updateTotalSeconds();
  phaseLabel.style.color = '';
  setPhaseLabel('inhale');
  btnStart.classList.add('hidden');
  btnPause.classList.remove('hidden');
}

function pauseSession() {
  state.isPaused = true;
  btnPause.classList.add('hidden');
  btnStart.classList.remove('hidden');
}

function resetSession() {
  state.isRunning = false;
  state.isPaused = false;
  state.currentPhase = 0;
  state.phaseElapsed = 0;
  state.breathCount = 0;
  state.sessionElapsed = 0;
  updateTotalSeconds();
  phaseLabel.textContent = 'EMBER';
  phaseLabel.style.color = '';
  ember.setBreathPhase(0.3);
  btnStart.classList.remove('hidden');
  btnPause.classList.add('hidden');
  updateUI();
}

function toggleSettings() {
  settingsVisible = !settingsVisible;
  settings.classList.toggle('visible', settingsVisible);
}

// --- Event listeners ---
btnStart.addEventListener('click', startSession);
btnPause.addEventListener('click', pauseSession);
btnReset.addEventListener('click', resetSession);

btnSound.addEventListener('click', () => {
  state.soundOn = fire.toggle();
  btnSound.style.opacity = state.soundOn ? '1' : '0.5';
});

// Pattern selection
patternBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    patternBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.pattern = btn.dataset.pattern;
    customSettings.classList.toggle('hidden', state.pattern !== 'custom');
    if (!state.isRunning) updateUI();
  });
});

// Duration selection
durationBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    durationBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.durationMinutes = parseInt(btn.dataset.minutes);
    if (!state.isRunning) {
      updateTotalSeconds();
      updateUI();
    }
  });
});

// Custom input changes update timing
[customInhale, customHold1, customExhale, customHold2].forEach(input => {
  input.addEventListener('change', () => {
    if (state.pattern === 'custom' && !state.isRunning) {
      updateUI();
    }
  });
});

// Tap on phase label to show/hide settings
phaseLabel.addEventListener('click', toggleSettings);

// Settings hint on bottom
const hint = document.createElement('div');
hint.id = 'settings-hint';
hint.textContent = 'tap to configure';
hint.addEventListener('click', toggleSettings);
document.getElementById('app').appendChild(hint);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Space') {
    e.preventDefault();
    if (state.isRunning && !state.isPaused) pauseSession();
    else startSession();
  }
  if (e.key === 'r' || e.key === 'R') resetSession();
  if (e.key === 's' || e.key === 'S') {
    state.soundOn = fire.toggle();
    btnSound.style.opacity = state.soundOn ? '1' : '0.5';
  }
});

// --- Start animation ---
phaseLabel.textContent = 'EMBER';
phaseLabel.style.color = '';
updateTotalSeconds();
updateUI();
ember.setBreathPhase(0.3);
animFrameId = requestAnimationFrame(tick);
