/*
  《星雲小水滴：水循環大冒險》
  ------------------------------------------------------------
  技術：p5.js 2D 圖片精靈 + HTML/CSS 介面
  教學對象：國小五年級（約 10～11 歲）
  教學內容：自然科學「水循環」——蒸發、凝結、降水與集水

  核心流程：
  1. 玩家在橫向捲軸世界中移動、跳躍並收集水滴。
  2. 接近三位提問者時，依序觸發劇情對話。
  3. 每位提問者從 data/questions.csv 的對應分類隨機抽 2 題。
  4. 玩家可呼叫提示角色「朵朵」，取得兩階段提示。
  5. 答對至少 4 題進入成功結局，否則進入失敗／再挑戰結局。
*/

'use strict';

/* ============================================================
   一、常數與遊戲資料
   ============================================================ */

const WORLD_WIDTH = 4500;
const PORTAL_X = 4310;
const TOTAL_QUESTIONS = 6;
const PASS_CORRECT = 4;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ZONES = [
  {
    id: 'evaporation',
    name: '湖畔蒸發站',
    subtitle: '陽光正在把湖水變成看不見的水蒸氣',
    start: 0,
    end: 1500,
    background: 0,
    accent: '#ffb340'
  },
  {
    id: 'condensation',
    name: '雲端凝結站',
    subtitle: '水蒸氣遇冷，聚集成小水滴與雲',
    start: 1500,
    end: 3000,
    background: 1,
    accent: '#7756c7'
  },
  {
    id: 'precipitation',
    name: '山坡降水站',
    subtitle: '雨水落下，流入河川，也滲入地下',
    start: 3000,
    end: WORLD_WIDTH,
    background: 2,
    accent: '#1677c8'
  }
];

const QUESTIONERS = [
  {
    id: 1,
    name: '提問者 1・阿蒸',
    shortName: '阿蒸',
    role: '蒸發博士',
    category: '蒸發',
    x: 1120,
    color: '#ff8a3d',
    tint: '#ffd7ad',
    accessory: 'sun-hat',
    intro: [
      '等等，小小探險家！我是提問者 1——蒸發博士阿蒸。',
      '湖水看起來少了一點，其實它正悄悄變成水蒸氣。回答我兩道題，我就打開前往雲端的路！'
    ],
    completeGood: '太好了！你已經看懂水如何離開湖面。往前走，雲端凝結站正在等你。',
    completeTry: '沒關係，蒸發本來就看不見，比較難想像。記住解析，繼續往雲端前進吧！'
  },
  {
    id: 2,
    name: '提問者 2・凝凝',
    shortName: '凝凝',
    role: '凝結教授',
    category: '凝結',
    x: 2520,
    color: '#7756c7',
    tint: '#ddd2ff',
    accessory: 'glasses',
    intro: [
      '你好，我是提問者 2——凝結教授凝凝。這裡的空氣比較冷，水蒸氣開始抱成一團。',
      '想知道雲、霧和露水是怎麼來的嗎？先回答我的兩道問題吧！'
    ],
    completeGood: '答得漂亮！你已經能分辨蒸發和凝結了。山坡上的雨聲正在呼喚你。',
    completeTry: '雲朵的祕密藏在「遇冷」兩個字裡。帶著這個想法，前往最後一站吧！'
  },
  {
    id: 3,
    name: '提問者 3・霖霖',
    shortName: '霖霖',
    role: '降水守護者',
    category: '降水與集水',
    x: 3920,
    color: '#1677c8',
    tint: '#c7eaff',
    accessory: 'rain-cape',
    intro: [
      '終於來到山坡了！我是提問者 3——降水守護者霖霖。',
      '最後兩題會考你雨水落下後去了哪裡。答完後，就能前往水循環水晶！'
    ],
    completeGood: '你完成了三站考驗！往右走到發光的水晶前，看看彩虹會不會回來。',
    completeTry: '你已經走完整趟水循環。往右走到水晶前，我們一起看看最後結果。'
  }
];

// 12 顆可收集水滴：位置固定，讓老師示範時容易重現；跳躍可拿到較高處的水滴。
const DROPLET_POSITIONS = [
  { x: 430, lift: 0 }, { x: 720, lift: 92 }, { x: 930, lift: 0 },
  { x: 1320, lift: 78 }, { x: 1710, lift: 0 }, { x: 2020, lift: 105 },
  { x: 2280, lift: 0 }, { x: 2720, lift: 88 }, { x: 3070, lift: 0 },
  { x: 3370, lift: 108 }, { x: 3660, lift: 0 }, { x: 4140, lift: 82 }
];

const CATEGORY_LABELS = ['蒸發', '凝結', '降水與集水'];

/* ============================================================
   二、狀態與 DOM 參照
   ============================================================ */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const dom = {
  hud: $('#hud'),
  zoneLabel: $('#zone-label'),
  score: $('#score-value'),
  correct: $('#correct-value'),
  droplets: $('#droplet-value'),
  time: $('#time-value'),
  journeyFill: $('#journey-fill'),
  journeyStops: $$('.journey-stop'),
  title: $('#title-screen'),
  start: $('#start-button'),
  how: $('#how-button'),
  bestScore: $('#best-score'),
  loadStatus: $('#load-status'),
  help: $('#help-screen'),
  helpButton: $('#help-button'),
  soundButton: $('#sound-button'),
  pauseButton: $('#pause-button'),
  dialogue: $('#dialogue-panel'),
  speakerAvatar: $('#speaker-avatar'),
  speakerName: $('#speaker-name'),
  speakerRole: $('#speaker-role'),
  dialogueText: $('#dialogue-text'),
  dialogueNext: $('#dialogue-next'),
  question: $('#question-panel'),
  questionCategory: $('#question-category'),
  questionDifficulty: $('#question-difficulty'),
  questionCount: $('#question-count'),
  questionTimer: $('#question-timer'),
  questionSpeaker: $('#question-speaker'),
  questionText: $('#question-text'),
  answerList: $('#answer-list'),
  hintBox: $('#hint-box'),
  hintText: $('#hint-text'),
  hintButton: $('#hint-button'),
  feedbackBox: $('#feedback-box'),
  feedbackIcon: $('#feedback-icon'),
  feedbackTitle: $('#feedback-title'),
  feedbackText: $('#feedback-text'),
  feedbackScore: $('#feedback-score'),
  continueButton: $('#continue-button'),
  sceneCard: $('#scene-card'),
  sceneKicker: $('#scene-card-kicker'),
  sceneTitle: $('#scene-card-title'),
  sceneSubtitle: $('#scene-card-subtitle'),
  pause: $('#pause-screen'),
  resume: $('#resume-button'),
  restartFromPause: $('#restart-from-pause'),
  homeFromPause: $('#home-from-pause'),
  ending: $('#ending-screen'),
  endingEmblem: $('#ending-emblem'),
  endingKicker: $('#ending-kicker'),
  endingTitle: $('#ending-title'),
  endingCopy: $('#ending-copy'),
  resultScore: $('#result-score'),
  resultCorrect: $('#result-correct'),
  resultDroplets: $('#result-droplets'),
  resultTime: $('#result-time'),
  masteryList: $('#mastery-list'),
  reviewList: $('#review-list'),
  playAgain: $('#play-again-button'),
  home: $('#home-button'),
  touchControls: $('#touch-controls'),
  touchLeft: $('#touch-left-button'),
  touchRight: $('#touch-right-button'),
  touchJump: $('#touch-jump-button'),
  toast: $('#toast'),
  srStatus: $('#screen-reader-status')
};

const game = {
  mode: 'loading', // loading / title / playing / dialogue / question / feedback / paused / ending
  previousMode: 'title',
  helpReturnMode: null,
  ready: false,
  usingFallbackQuestions: false,
  questions: [],
  selectedQuestions: [[], [], []],
  currentQuestioner: 0,
  currentQuestionIndex: 0,
  currentQuestion: null,
  displayedOptions: [],
  answered: false,
  hintLevel: 0,
  hintCostThisQuestion: 0,
  score: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  dropletsCollected: 0,
  elapsedSeconds: 0,
  questionSeconds: 0,
  results: [],
  completedQuestioners: [false, false, false],
  startedQuestioners: [false, false, false],
  stationCorrect: [0, 0, 0],
  currentZone: 0,
  cameraX: 0,
  shake: 0,
  effect: null,
  effectStartedAt: 0,
  endingBonusApplied: false,
  muted: localStorage.getItem('water-cycle-muted') === 'true',
  dialogueQueue: [],
  dialogueCallback: null,
  sceneCardTimer: null,
  toastTimer: null
};

const player = {
  x: 190,
  y: 0,
  vy: 0,
  facing: 1,
  moving: false,
  onGround: true,
  walkCycle: 0
};

const hintCharacter = {
  active: false,
  x: 0,
  y: -140,
  targetX: 0,
  targetY: 0,
  excitement: 0
};

const keys = { left: false, right: false };
const touch = { left: false, right: false };
let droplets = [];
let particles = [];
let floatingTexts = [];
let backgroundImages = [];
let heroStopImage;
let heroWalkImage;
let guardImage;
let correctSound;
let wrongSound;
let audioContext = null;

/* ============================================================
   三、工具函式
   ============================================================ */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function groundY() {
  return height * 0.82;
}

function characterScale() {
  return clamp(Math.min(width / 980, height / 680), 0.58, 1.12);
}

function characterHeight() {
  return 154 * characterScale();
}

function announce(message) {
  dom.srStatus.textContent = message;
}

function showToast(message, duration = 2600) {
  window.clearTimeout(game.toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.remove('hidden');
  game.toastTimer = window.setTimeout(() => dom.toast.classList.add('hidden'), duration);
}

function setVisible(element, visible) {
  element.classList.toggle('hidden', !visible);
}

function updateBestScoreLabel() {
  const best = Number(localStorage.getItem('water-cycle-best-score') || 0);
  dom.bestScore.textContent = best > 0 ? `🏅 你的最佳成績：${best} 分` : '第一次冒險？答對 4 題就能修復水晶！';
}

function updateSoundButton() {
  dom.soundButton.textContent = game.muted ? '🔇' : '🔊';
  dom.soundButton.setAttribute('aria-label', game.muted ? '開啟音效' : '關閉音效');
}

/* ============================================================
   四、CSV 題庫讀取
   ============================================================ */

// 小型 CSV 解析器：支援引號、欄位內逗號與換行，避免題目文字被切錯。
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(field.trim());
      field = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i += 1;
      row.push(field.trim());
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field.trim());
    if (row.some((value) => value !== '')) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows[0].map((header) => header.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] || ''])));
}

function normalizeQuestion(row, index) {
  const options = {
    A: row['選項A'],
    B: row['選項B'],
    C: row['選項C'],
    D: row['選項D']
  };
  const answer = String(row['答案'] || '').trim().toUpperCase();

  return {
    id: index + 1,
    text: row['題目'],
    options,
    answer,
    hint: row['提示'],
    hint2: row['提示2'] || '再讀一次題目，找出關鍵字，然後刪掉最不可能的選項。',
    category: row['分類'] || '水循環',
    difficulty: row['難度'] || '中',
    explanation: row['解析'] || '回到水循環的過程想一想，就能找到答案。'
  };
}

function validateQuestions(questions) {
  if (questions.length < 10) throw new Error(`題庫只有 ${questions.length} 題，至少需要 10 題。`);

  for (const questioner of QUESTIONERS) {
    const count = questions.filter((question) => question.category === questioner.category).length;
    if (count < 2) throw new Error(`${questioner.category} 分類只有 ${count} 題，至少需要 2 題。`);
  }

  const invalid = questions.find((question) => !question.text || !question.options[question.answer]);
  if (invalid) throw new Error(`第 ${invalid.id} 題的題目或答案欄位不完整。`);
}

async function loadQuestions() {
  dom.start.disabled = true;
  dom.loadStatus.textContent = '正在載入題庫與素材……';
  dom.loadStatus.classList.remove('error');

  try {
    const response = await fetch('data/questions.csv', { cache: 'no-store' });
    if (!response.ok) throw new Error(`CSV 讀取失敗（${response.status}）`);
    const text = await response.text();
    game.questions = parseCSV(text).map(normalizeQuestion);
    game.usingFallbackQuestions = false;
  } catch (error) {
    // 直接雙擊 index.html 時，瀏覽器常會阻擋本機 CSV；備援題庫讓遊戲仍可開啟。
    console.warn('無法讀取 data/questions.csv，改用備援題庫。', error);
    game.questions = (window.QUESTION_FALLBACK || []).map(normalizeQuestion);
    game.usingFallbackQuestions = true;
  }

  try {
    validateQuestions(game.questions);
    game.ready = true;
    dom.start.disabled = false;
    dom.loadStatus.textContent = game.usingFallbackQuestions
      ? `題庫載入完成：共 ${game.questions.length} 題（目前使用本機備援題庫）`
      : `題庫載入完成：共 ${game.questions.length} 題，每局隨機抽 6 題`;
    announce('遊戲載入完成，可以開始冒險。');
    maybeStartDemoMode();
  } catch (error) {
    game.ready = false;
    dom.loadStatus.textContent = `題庫載入失敗：${error.message}`;
    dom.loadStatus.classList.add('error');
    console.error(error);
  }
}

function chooseQuestionsForRun() {
  game.selectedQuestions = QUESTIONERS.map((questioner) => {
    const pool = game.questions.filter((question) => question.category === questioner.category);
    return shuffle(pool).slice(0, 2);
  });
}

/* ============================================================
   五、音效：老師提供的答對／答錯音效 + Web Audio 合成音
   ============================================================ */

function ensureAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioContext = new AudioContextClass();
  }
  if (audioContext?.state === 'suspended') audioContext.resume();
}

function playTone(frequency, startDelay = 0, duration = 0.16, type = 'sine', volume = 0.08) {
  if (game.muted) return;
  ensureAudioContext();
  if (!audioContext) return;

  const start = audioContext.currentTime + startDelay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playSynth(name) {
  if (game.muted) return;
  const patterns = {
    click: [[660, 0, 0.08, 'triangle', 0.045]],
    jump: [[360, 0, 0.12, 'sine', 0.05], [620, 0.07, 0.14, 'sine', 0.045]],
    droplet: [[880, 0, 0.12, 'sine', 0.06], [1320, 0.08, 0.18, 'sine', 0.05]],
    hint: [[523, 0, 0.16, 'triangle', 0.055], [659, 0.12, 0.16, 'triangle', 0.055], [784, 0.24, 0.24, 'triangle', 0.06]],
    unlock: [[392, 0, 0.16, 'triangle', 0.06], [523, 0.13, 0.16, 'triangle', 0.06], [659, 0.26, 0.28, 'triangle', 0.07]],
    fanfare: [[523, 0, 0.22, 'triangle', 0.07], [659, 0.18, 0.22, 'triangle', 0.07], [784, 0.36, 0.28, 'triangle', 0.08], [1047, 0.58, 0.5, 'triangle', 0.08]],
    gentleFail: [[392, 0, 0.28, 'sine', 0.055], [330, 0.24, 0.34, 'sine', 0.05], [262, 0.52, 0.48, 'sine', 0.045]]
  };
  (patterns[name] || []).forEach(([frequency, delay, duration, type, volume]) => {
    playTone(frequency, delay, duration, type, volume);
  });
}

function playFileSound(sound) {
  if (game.muted || !sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {
    // 瀏覽器若阻擋自動播放，合成音仍會提供回饋。
  });
}

/* ============================================================
   六、遊戲流程控制
   ============================================================ */

function resetRun() {
  chooseQuestionsForRun();
  game.mode = 'playing';
  game.currentQuestioner = 0;
  game.currentQuestionIndex = 0;
  game.currentQuestion = null;
  game.displayedOptions = [];
  game.answered = false;
  game.hintLevel = 0;
  game.hintCostThisQuestion = 0;
  game.score = 0;
  game.correct = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.dropletsCollected = 0;
  game.elapsedSeconds = 0;
  game.questionSeconds = 0;
  game.results = [];
  game.completedQuestioners = [false, false, false];
  game.startedQuestioners = [false, false, false];
  game.stationCorrect = [0, 0, 0];
  game.currentZone = 0;
  game.cameraX = 0;
  game.shake = 0;
  game.effect = null;
  game.endingBonusApplied = false;
  game.dialogueQueue = [];
  game.dialogueCallback = null;

  player.x = 190;
  player.y = 0;
  player.vy = 0;
  player.facing = 1;
  player.moving = false;
  player.onGround = true;
  player.walkCycle = 0;

  droplets = DROPLET_POSITIONS.map((position, index) => ({ ...position, id: index, collected: false }));
  particles = [];
  floatingTexts = [];
  hintCharacter.active = false;

  setVisible(dom.title, false);
  setVisible(dom.help, false);
  setVisible(dom.dialogue, false);
  setVisible(dom.question, false);
  setVisible(dom.pause, false);
  setVisible(dom.ending, false);
  setVisible(dom.hud, true);
  updateTouchVisibility();
  updateHUD();
  showSceneCard(ZONES[0], '第一站');
  announce('冒險開始。向右移動，前往湖畔蒸發站。');
}

function goHome() {
  game.mode = 'title';
  player.x = 190;
  player.y = 0;
  game.cameraX = 0;
  hintCharacter.active = false;
  setVisible(dom.title, true);
  setVisible(dom.help, false);
  setVisible(dom.dialogue, false);
  setVisible(dom.question, false);
  setVisible(dom.pause, false);
  setVisible(dom.ending, false);
  setVisible(dom.hud, false);
  setVisible(dom.touchControls, false);
  updateBestScoreLabel();
  announce('回到主畫面。');
}

function updateHUD() {
  dom.zoneLabel.textContent = ZONES[game.currentZone].name;
  dom.score.textContent = game.score;
  dom.correct.textContent = `${game.correct} / ${TOTAL_QUESTIONS}`;
  dom.droplets.textContent = `${game.dropletsCollected} / ${DROPLET_POSITIONS.length}`;
  dom.time.textContent = formatTime(game.elapsedSeconds);

  const progress = clamp(player.x / PORTAL_X, 0, 1);
  dom.journeyFill.style.width = `${progress * 100}%`;
  dom.journeyStops.forEach((stop, index) => {
    stop.classList.toggle('done', index < 3 && game.completedQuestioners[index]);
    stop.classList.toggle('active', index === game.currentZone || (index === 3 && game.completedQuestioners[2]));
  });
}

function showSceneCard(zone, kicker = '進入新場景') {
  window.clearTimeout(game.sceneCardTimer);
  dom.sceneKicker.textContent = kicker;
  dom.sceneTitle.textContent = zone.name;
  dom.sceneSubtitle.textContent = zone.subtitle;
  dom.sceneCard.classList.remove('hidden', 'leaving');
  game.sceneCardTimer = window.setTimeout(() => {
    dom.sceneCard.classList.add('leaving');
    window.setTimeout(() => dom.sceneCard.classList.add('hidden'), 440);
  }, 2100);
}

function startDialogue(lines, speaker, callback) {
  dom.sceneCard.classList.add('hidden');
  game.mode = 'dialogue';
  game.dialogueQueue = lines.map((text) => ({ text, speaker }));
  game.dialogueCallback = callback;
  setVisible(dom.question, false);
  setVisible(dom.touchControls, false);
  showNextDialogue();
}

function showNextDialogue() {
  const item = game.dialogueQueue[0];
  if (!item) {
    setVisible(dom.dialogue, false);
    const callback = game.dialogueCallback;
    game.dialogueCallback = null;
    if (callback) callback();
    return;
  }

  dom.speakerAvatar.textContent = item.speaker.avatar || '🦉';
  dom.speakerAvatar.style.background = item.speaker.badgeBackground || 'linear-gradient(145deg, #efe7ff, #cdbcf7)';
  dom.speakerName.textContent = item.speaker.name;
  dom.speakerRole.textContent = item.speaker.role;
  dom.dialogueText.textContent = item.text;
  dom.dialogueNext.textContent = game.dialogueQueue.length > 1 ? '繼續 ▸' : '知道了 ▸';
  setVisible(dom.dialogue, true);
  announce(`${item.speaker.name}：${item.text}`);
}

function advanceDialogue() {
  if (game.mode !== 'dialogue') return;
  playSynth('click');
  game.dialogueQueue.shift();
  showNextDialogue();
}

function triggerQuestioner(index) {
  if (game.startedQuestioners[index] || game.completedQuestioners[index]) return;
  game.startedQuestioners[index] = true;
  game.currentQuestioner = index;
  game.currentQuestionIndex = 0;
  const questioner = QUESTIONERS[index];
  player.moving = false;
  startDialogue(questioner.intro, {
    name: questioner.name,
    role: questioner.role,
    avatar: '🦉',
    badgeBackground: `linear-gradient(145deg, #ffffff, ${questioner.color}55)`
  }, () => showQuestion());
}

function showQuestion() {
  dom.sceneCard.classList.add('hidden');
  const questioner = QUESTIONERS[game.currentQuestioner];
  const question = game.selectedQuestions[game.currentQuestioner][game.currentQuestionIndex];
  game.currentQuestion = question;
  game.mode = 'question';
  game.answered = false;
  game.hintLevel = 0;
  game.hintCostThisQuestion = 0;
  game.questionSeconds = 0;
  hintCharacter.active = false;

  // 選項順序每題洗牌，避免學生只背 A、B、C、D 的位置。
  game.displayedOptions = shuffle(Object.entries(question.options).map(([letter, text]) => ({ letter, text })));

  dom.questionCategory.textContent = question.category;
  dom.questionDifficulty.textContent = `難度：${question.difficulty}`;
  const overallIndex = game.currentQuestioner * 2 + game.currentQuestionIndex + 1;
  dom.questionCount.textContent = `第 ${overallIndex} / ${TOTAL_QUESTIONS} 題`;
  dom.questionTimer.textContent = '⏱ 0 秒';
  dom.questionSpeaker.textContent = `${questioner.name}問你：`;
  dom.questionText.textContent = question.text;
  dom.answerList.innerHTML = '';

  game.displayedOptions.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer-button';
    button.dataset.letter = option.letter;
    button.setAttribute('aria-label', `選項 ${index + 1}：${option.text}`);
    button.innerHTML = `<span class="answer-letter">${index + 1}</span><span></span>`;
    button.querySelector('span:last-child').textContent = option.text;
    button.addEventListener('click', () => answerQuestion(option.letter, button));
    dom.answerList.appendChild(button);
  });

  setVisible(dom.hintBox, false);
  setVisible(dom.feedbackBox, false);
  setVisible(dom.continueButton, false);
  dom.hintButton.disabled = false;
  dom.hintButton.innerHTML = '☁️ 呼叫朵朵提示 <small>−10 分</small>';
  setVisible(dom.dialogue, false);
  setVisible(dom.question, true);
  setVisible(dom.touchControls, false);
  announce(`${questioner.name}出題：${question.text}`);
  window.setTimeout(() => dom.answerList.querySelector('button')?.focus({ preventScroll: true }), 80);
}

function summonHint() {
  if (game.mode !== 'question' || game.answered || game.hintLevel >= 2) return;

  game.hintLevel += 1;
  const cost = game.hintLevel === 1 ? 10 : 15;
  const actualCost = Math.min(cost, game.score);
  game.score -= actualCost;
  game.hintCostThisQuestion += actualCost;

  hintCharacter.active = true;
  hintCharacter.x = width + 120;
  hintCharacter.y = -90;
  hintCharacter.targetX = width * (width < 640 ? 0.78 : 0.86);
  hintCharacter.targetY = height * 0.22;
  hintCharacter.excitement = 1;
  playSynth('hint');
  spawnSparkles(hintCharacter.targetX, hintCharacter.targetY, 18, '#8ed8ff');

  if (game.hintLevel === 1) {
    dom.hintText.textContent = game.currentQuestion.hint;
    dom.hintButton.innerHTML = '☁️ 再給我一點提示 <small>−15 分，並刪掉一個錯選項</small>';
    showToast('朵朵飛來了！先用概念提示想一想。');
  } else {
    dom.hintText.textContent = `${game.currentQuestion.hint} ${game.currentQuestion.hint2}`;
    dom.hintButton.textContent = '☁️ 朵朵已經幫你縮小範圍了';
    dom.hintButton.disabled = true;
    eliminateOneWrongOption();
    showToast('朵朵刪掉了一個不可能的選項。');
  }

  setVisible(dom.hintBox, true);
  updateHUD();
  announce(`朵朵的提示：${dom.hintText.textContent}`);
}

function eliminateOneWrongOption() {
  const wrongButtons = [...dom.answerList.querySelectorAll('.answer-button')]
    .filter((button) => button.dataset.letter !== game.currentQuestion.answer && !button.disabled);
  if (!wrongButtons.length) return;
  const target = wrongButtons[Math.floor(Math.random() * wrongButtons.length)];
  target.disabled = true;
  target.classList.add('eliminated');
  target.setAttribute('aria-label', `${target.getAttribute('aria-label')}，已被朵朵排除`);
}

function answerQuestion(selectedLetter, selectedButton) {
  if (game.mode !== 'question' || game.answered) return;
  game.answered = true;
  game.mode = 'feedback';

  const question = game.currentQuestion;
  const questioner = QUESTIONERS[game.currentQuestioner];
  const isCorrect = selectedLetter === question.answer;
  const correctText = question.options[question.answer];
  const selectedText = question.options[selectedLetter];

  [...dom.answerList.querySelectorAll('.answer-button')].forEach((button) => {
    button.disabled = true;
    if (button.dataset.letter === question.answer) button.classList.add('correct');
    if (button === selectedButton && !isCorrect) button.classList.add('wrong');
  });

  let earned = 0;
  let scoreBreakdown = '';

  if (isCorrect) {
    const speedBonus = Math.max(0, Math.round(30 - Math.max(0, game.questionSeconds - 5)));
    const streakBonus = Math.min(20, game.streak * 10);
    earned = 100 + speedBonus + streakBonus;
    game.score += earned;
    game.correct += 1;
    game.stationCorrect[game.currentQuestioner] += 1;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    scoreBreakdown = `+${earned} 分（基本 100 + 速度獎勵 ${speedBonus} + 連對獎勵 ${streakBonus}${game.hintCostThisQuestion ? `；提示已扣 ${game.hintCostThisQuestion} 分` : ''}）`;
    dom.feedbackIcon.textContent = game.streak >= 3 ? '🌈' : '🎉';
    dom.feedbackTitle.textContent = game.streak >= 3 ? `太厲害了，連對 ${game.streak} 題！` : '答對了！';
    dom.feedbackText.textContent = question.explanation;
    dom.feedbackBox.classList.remove('wrong-feedback');
    game.effect = 'correct';
    playFileSound(correctSound);
    spawnConfetti(width / 2, height * 0.34, REDUCED_MOTION ? 24 : 90);
    spawnFloatingText(`+${earned}`, width / 2, height * 0.3, '#087a55');
  } else {
    game.streak = 0;
    scoreBreakdown = game.hintCostThisQuestion
      ? `這題沒有得分；提示已扣 ${game.hintCostThisQuestion} 分。看完解析，下一題再挑戰！`
      : '這題沒有得分。看完解析，下一題再挑戰！';
    dom.feedbackIcon.textContent = '🌧️';
    dom.feedbackTitle.textContent = `差一點！正確答案是「${correctText}」`;
    dom.feedbackText.textContent = question.explanation;
    dom.feedbackBox.classList.add('wrong-feedback');
    game.effect = 'wrong';
    game.shake = REDUCED_MOTION ? 0 : 9;
    playFileSound(wrongSound);
    spawnRainBurst(width / 2, height * 0.2, REDUCED_MOTION ? 18 : 55);
  }

  game.effectStartedAt = millis();
  dom.feedbackScore.textContent = scoreBreakdown;
  setVisible(dom.feedbackBox, true);
  dom.hintButton.disabled = true;
  dom.hintButton.textContent = game.hintLevel ? '☁️ 已使用朵朵提示' : '☁️ 這題沒有使用提示';
  dom.continueButton.textContent = game.currentQuestionIndex === 0 ? '下一題 ▸' : '完成這一站 ▸';
  setVisible(dom.continueButton, true);

  game.results.push({
    questioner: questioner.name,
    category: question.category,
    question: question.text,
    selectedText,
    correctText,
    isCorrect,
    explanation: question.explanation,
    hintLevel: game.hintLevel,
    seconds: Math.round(game.questionSeconds),
    earned
  });

  updateHUD();
  announce(isCorrect ? `答對了。${question.explanation}` : `答錯了，正確答案是${correctText}。${question.explanation}`);
  window.setTimeout(() => dom.continueButton.focus({ preventScroll: true }), 80);
}

function continueAfterFeedback() {
  if (game.mode !== 'feedback') return;
  playSynth('click');
  game.effect = null;
  hintCharacter.active = false;

  if (game.currentQuestionIndex === 0) {
    game.currentQuestionIndex = 1;
    showQuestion();
    return;
  }

  const index = game.currentQuestioner;
  const questioner = QUESTIONERS[index];
  game.completedQuestioners[index] = true;
  setVisible(dom.question, false);
  playSynth('unlock');
  spawnSparkles(questioner.x - game.cameraX, groundY() - characterHeight() * 0.72, 34, questioner.color);
  updateHUD();

  const line = game.stationCorrect[index] === 2
    ? questioner.completeGood
    : game.stationCorrect[index] === 1
      ? `這一站答對 1 題，已經很接近了！${index < 2 ? '帶著剛學到的概念，繼續往前走吧。' : '往右走到水晶前，看看最後結果。'}`
      : questioner.completeTry;

  startDialogue([line], {
    name: questioner.name,
    role: questioner.role,
    avatar: '🦉',
    badgeBackground: `linear-gradient(145deg, #ffffff, ${questioner.color}55)`
  }, () => {
    game.mode = 'playing';
    updateTouchVisibility();
    if (index < 2) showToast(`前往下一站：${ZONES[index + 1].name}`);
    else showToast('三站完成！往右走到水循環水晶。');
  });
}

function finishGame() {
  if (game.mode === 'ending') return;
  game.mode = 'ending';
  game.currentZone = 2;
  dom.toast.classList.add('hidden');
  dom.sceneCard.classList.add('hidden');
  const success = game.correct >= PASS_CORRECT;

  if (success && !game.endingBonusApplied) {
    game.score += 100;
    game.endingBonusApplied = true;
  }

  const previousBest = Number(localStorage.getItem('water-cycle-best-score') || 0);
  if (game.score > previousBest) localStorage.setItem('water-cycle-best-score', String(game.score));

  dom.endingEmblem.textContent = success ? '🌈' : '☁️';
  dom.endingKicker.textContent = success ? '成功結局' : '失敗結局・再挑戰';
  dom.endingTitle.textContent = success ? '水循環水晶修復成功！' : '霧還沒有完全散開……';
  dom.endingCopy.textContent = success
    ? `你答對 ${game.correct} 題，成功把蒸發、凝結與降水重新連起來。湖水升上天空、雲朵聚集成雨，星雲村的彩虹回來了！`
    : `你答對 ${game.correct} 題，還差一點就能修復水晶。別灰心，先看下面的解析，再玩一次時題目會重新抽選，你一定能讓彩虹回來。`;

  dom.resultScore.textContent = game.score;
  dom.resultCorrect.textContent = `${game.correct} / ${TOTAL_QUESTIONS}`;
  dom.resultDroplets.textContent = `${game.dropletsCollected} / ${DROPLET_POSITIONS.length}`;
  dom.resultTime.textContent = formatTime(game.elapsedSeconds);
  renderMastery();
  renderReview();

  setVisible(dom.dialogue, false);
  setVisible(dom.question, false);
  setVisible(dom.touchControls, false);
  setVisible(dom.ending, true);
  updateHUD();
  playSynth(success ? 'fanfare' : 'gentleFail');
  if (success) spawnConfetti(width / 2, height * 0.28, REDUCED_MOTION ? 35 : 140);
  announce(success ? '成功結局，水循環水晶修復成功。' : '失敗結局，可以查看解析後再玩一次。');
}

function renderMastery() {
  dom.masteryList.innerHTML = '';
  CATEGORY_LABELS.forEach((category, index) => {
    const correct = game.stationCorrect[index];
    const percent = Math.round((correct / 2) * 100);
    const row = document.createElement('div');
    row.className = 'mastery-row';
    row.innerHTML = `
      <span>${category}</span>
      <span class="mastery-track"><span class="mastery-fill" style="display:block;width:${percent}%"></span></span>
      <span>${correct} / 2</span>
    `;
    dom.masteryList.appendChild(row);
  });
}

function renderReview() {
  dom.reviewList.innerHTML = '';
  game.results.forEach((result, index) => {
    const item = document.createElement('article');
    item.className = 'review-item';
    const status = result.isCorrect
      ? '<span class="review-correct">✓ 答對</span>'
      : '<span class="review-wrong">✗ 答錯</span>';
    item.innerHTML = `
      <strong>${index + 1}. ${result.question}</strong>
      <p>${status}｜你的答案：<span class="selected-answer"></span>｜正確答案：<span class="correct-answer"></span></p>
      <p class="review-explanation"></p>
      <p>分類：${result.category}｜用時：${result.seconds} 秒｜提示：${result.hintLevel} 次｜得分：${result.earned}</p>
    `;
    item.querySelector('.selected-answer').textContent = result.selectedText;
    item.querySelector('.correct-answer').textContent = result.correctText;
    item.querySelector('.review-explanation').textContent = `解析：${result.explanation}`;
    dom.reviewList.appendChild(item);
  });
}

/* ============================================================
   七、粒子與回饋特效
   ============================================================ */

function spawnConfetti(x, y, count) {
  const colors = ['#ff6b5e', '#ffb340', '#37b889', '#38b6c9', '#7756c7', '#ff7eb6'];
  for (let i = 0; i < count; i += 1) {
    particles.push({
      type: 'confetti',
      x,
      y,
      vx: random(-5.2, 5.2),
      vy: random(-8.5, -2.5),
      gravity: 0.18,
      size: random(5, 11),
      rotation: random(TWO_PI),
      spin: random(-0.18, 0.18),
      color: random(colors),
      life: random(70, 125),
      maxLife: 125
    });
  }
}

function spawnSparkles(x, y, count, color = '#ffd166') {
  for (let i = 0; i < count; i += 1) {
    const angle = random(TWO_PI);
    const speed = random(0.6, 3.4);
    particles.push({
      type: 'sparkle',
      x,
      y,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed - 0.7,
      gravity: -0.015,
      size: random(3, 8),
      rotation: random(TWO_PI),
      spin: random(-0.12, 0.12),
      color,
      life: random(42, 82),
      maxLife: 82
    });
  }
}

function spawnRainBurst(x, y, count) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      type: 'rain',
      x: x + random(-width * 0.32, width * 0.32),
      y: y + random(-70, 30),
      vx: random(-1.1, 0.4),
      vy: random(6, 11),
      gravity: 0.08,
      size: random(10, 22),
      rotation: 0,
      spin: 0,
      color: '#4aa3df',
      life: random(38, 68),
      maxLife: 68
    });
  }
}

function spawnFloatingText(text, x, y, color) {
  floatingTexts.push({ text, x, y, color, life: 78, maxLife: 78 });
}

function updateAndDrawParticles() {
  particles = particles.filter((particle) => particle.life > 0);
  for (const particle of particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.gravity;
    particle.rotation += particle.spin;
    particle.life -= 1;

    const alpha = clamp(particle.life / particle.maxLife, 0, 1) * 255;
    push();
    translate(particle.x, particle.y);
    rotate(particle.rotation);
    noStroke();
    const c = color(particle.color);
    c.setAlpha(alpha);
    fill(c);
    if (particle.type === 'confetti') {
      rectMode(CENTER);
      rect(0, 0, particle.size, particle.size * 0.55, 2);
    } else if (particle.type === 'rain') {
      stroke(c);
      strokeWeight(2.4);
      line(0, 0, -3, particle.size);
    } else {
      drawSparkleShape(0, 0, particle.size);
    }
    pop();
  }

  floatingTexts = floatingTexts.filter((item) => item.life > 0);
  for (const item of floatingTexts) {
    item.y -= 0.75;
    item.life -= 1;
    const alpha = clamp(item.life / item.maxLife, 0, 1) * 255;
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(clamp(width * 0.045, 28, 46));
    const c = color(item.color);
    c.setAlpha(alpha);
    fill(c);
    stroke(255, alpha * 0.85);
    strokeWeight(5);
    text(item.text, item.x, item.y);
    pop();
  }
}

function drawSparkleShape(x, y, size) {
  beginShape();
  vertex(x, y - size);
  quadraticVertex(x, y, x + size, y);
  quadraticVertex(x, y, x, y + size);
  quadraticVertex(x, y, x - size, y);
  quadraticVertex(x, y, x, y - size);
  endShape(CLOSE);
}

/* ============================================================
   八、玩家移動、收集與場景觸發
   ============================================================ */

function updateGame() {
  const dt = clamp(deltaTime / 16.667, 0.35, 2.2);

  if (game.mode === 'title') {
    // 主畫面背景緩慢移動，讓玩家先看到世界正在呼吸。
    game.cameraX = REDUCED_MOTION ? 0 : (sin(millis() * 0.00012) * 0.5 + 0.5) * 260;
    player.moving = false;
  }

  if (game.mode === 'playing') {
    const direction = (keys.right || touch.right ? 1 : 0) - (keys.left || touch.left ? 1 : 0);
    const speed = 4.35 * characterScale() * dt;
    player.moving = direction !== 0;
    if (direction !== 0) {
      player.facing = direction;
      player.x += direction * speed;
      player.walkCycle += dt * 0.22;
    }

    // 未完成提問者考驗前，不能直接穿過他。
    QUESTIONERS.forEach((questioner, index) => {
      if (!game.completedQuestioners[index] && player.x > questioner.x - 78 && player.x < questioner.x + 40) {
        player.x = questioner.x - 78;
      }
    });

    player.x = clamp(player.x, 70, WORLD_WIDTH - 70);

    // 跳躍物理：y 是離地高度，vy 是垂直速度。
    if (!player.onGround || player.y > 0) {
      player.y += player.vy * dt;
      player.vy -= 0.72 * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        player.onGround = true;
        spawnSparkles(player.x - game.cameraX, groundY() - 4, 7, '#ffffff');
      }
    }

    checkDropletCollection();
    checkZoneChange();
    checkQuestionerTrigger();

    if (game.completedQuestioners[2] && player.x >= PORTAL_X - 72) {
      finishGame();
    }
  }

  const targetCamera = clamp(player.x - width * 0.38, 0, Math.max(0, WORLD_WIDTH - width));
  if (game.mode !== 'title') {
    game.cameraX += (targetCamera - game.cameraX) * (REDUCED_MOTION ? 1 : 0.085 * dt);
  }

  if (hintCharacter.active) {
    hintCharacter.x += (hintCharacter.targetX - hintCharacter.x) * 0.075 * dt;
    hintCharacter.y += (hintCharacter.targetY - hintCharacter.y) * 0.075 * dt;
    hintCharacter.excitement = Math.max(0, hintCharacter.excitement - 0.012 * dt);
  }

  if (game.shake > 0) game.shake = Math.max(0, game.shake - 0.45 * dt);
  updateHUD();
}

function jump() {
  if (game.mode !== 'playing' || !player.onGround) return;
  player.vy = 13.2 * characterScale();
  player.onGround = false;
  playSynth('jump');
}

function checkDropletCollection() {
  const playerCenterY = groundY() - player.y - characterHeight() * 0.52;
  for (const droplet of droplets) {
    if (droplet.collected) continue;
    const dropletY = groundY() - 62 * characterScale() - droplet.lift * characterScale();
    const distance = dist(player.x, playerCenterY, droplet.x, dropletY);
    if (distance < 68 * characterScale()) {
      droplet.collected = true;
      game.dropletsCollected += 1;
      game.score += 10;
      playSynth('droplet');
      spawnSparkles(droplet.x - game.cameraX, dropletY, 16, '#38b6c9');
      spawnFloatingText('+10', droplet.x - game.cameraX, dropletY - 34, '#08748a');
      if (game.dropletsCollected === DROPLET_POSITIONS.length) {
        showToast('太棒了！你收集了全部 12 顆水滴。');
      }
      updateHUD();
    }
  }
}

function checkZoneChange() {
  const zoneIndex = ZONES.findIndex((zone) => player.x >= zone.start && player.x < zone.end);
  if (zoneIndex >= 0 && zoneIndex !== game.currentZone) {
    game.currentZone = zoneIndex;
    showSceneCard(ZONES[zoneIndex], `第 ${zoneIndex + 1} 站`);
    announce(`進入${ZONES[zoneIndex].name}。${ZONES[zoneIndex].subtitle}`);
  }
}

function checkQuestionerTrigger() {
  QUESTIONERS.forEach((questioner, index) => {
    if (!game.startedQuestioners[index] && Math.abs(player.x - questioner.x) < 158) {
      triggerQuestioner(index);
    }
  });
}

/* ============================================================
   九、p5.js 繪圖：世界、場景與角色
   ============================================================ */

function drawWorld() {
  push();
  if (game.shake > 0) translate(random(-game.shake, game.shake), random(-game.shake, game.shake));

  drawSkyAndBackgrounds();
  drawCelestialBodies();
  drawCloudLayer();
  drawZoneProps();
  drawGroundAndPath();
  drawDroplets();
  drawPortal();
  QUESTIONERS.forEach((questioner, index) => drawQuestioner(questioner, index));
  drawPlayer();
  drawHintCharacter();
  drawWeatherEffects();
  pop();

  updateAndDrawParticles();
  drawVignette();
}

function drawSkyAndBackgrounds() {
  // 先鋪滿天空，避免視窗比例不同時出現空白。
  const sky = drawingContext.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#79c7ef');
  sky.addColorStop(0.48, '#cdefff');
  sky.addColorStop(1, '#e8f7d9');
  drawingContext.fillStyle = sky;
  drawingContext.fillRect(0, 0, width, height);

  // 三張老師提供的背景分別對應三站，依世界座標排列形成場景轉換。
  ZONES.forEach((zone) => {
    const backgroundImage = backgroundImages[zone.background];
    if (!backgroundImage) return;
    const screenX = zone.start - game.cameraX;
    const zoneWidth = zone.end - zone.start;
    if (screenX + zoneWidth < -80 || screenX > width + 80) return;
    imageMode(CORNER);
    tint(255, 242);
    image(backgroundImage, screenX, 0, zoneWidth, height);
    noTint();
  });

  // 場景交界的柔光，讓切換不像硬切圖片。
  [1500, 3000].forEach((boundary) => {
    const x = boundary - game.cameraX;
    if (x < -160 || x > width + 160) return;
    const gradient = drawingContext.createLinearGradient(x - 130, 0, x + 130, 0);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    drawingContext.fillStyle = gradient;
    drawingContext.fillRect(x - 130, 0, 260, height);
  });
}

function drawCelestialBodies() {
  const time = millis() * 0.001;

  // 第一站太陽與熱氣上升線，視覺化「蒸發」。
  const sunX = 360 - game.cameraX * 0.32;
  const sunY = height * 0.17;
  if (sunX > -180 && sunX < width + 180) {
    push();
    noStroke();
    for (let radius = 118; radius > 48; radius -= 14) {
      fill(255, 196, 64, 18);
      circle(sunX, sunY, radius * 2);
    }
    fill('#ffd166');
    circle(sunX, sunY, 96);
    fill('#fff3b0');
    circle(sunX - 12, sunY - 12, 62);
    stroke(255, 170, 60, 150);
    strokeWeight(5);
    for (let i = 0; i < 12; i += 1) {
      const angle = (TWO_PI / 12) * i + time * 0.08;
      line(
        sunX + cos(angle) * 62,
        sunY + sin(angle) * 62,
        sunX + cos(angle) * 82,
        sunY + sin(angle) * 82
      );
    }
    pop();
  }

  // 第三站月亮與星星，讓結局前有夜晚氛圍。
  const moonX = 4080 - game.cameraX * 0.9;
  if (moonX > -140 && moonX < width + 140) {
    push();
    noStroke();
    fill(255, 248, 205, 210);
    circle(moonX, height * 0.16, 74);
    fill(83, 91, 145, 190);
    circle(moonX + 24, height * 0.145, 66);
    pop();
  }

  if (game.cameraX > 2500) {
    push();
    noStroke();
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 173 + 41) % width;
      const y = (i * 97 + 23) % Math.max(120, height * 0.48);
      const twinkle = 110 + sin(time * 2 + i) * 70;
      fill(255, 255, 255, twinkle);
      circle(x, y, i % 5 === 0 ? 3.4 : 2);
    }
    pop();
  }
}

function drawCloudLayer() {
  const time = millis() * 0.001;
  const clouds = [
    { x: 620, y: 0.16, s: 0.8 }, { x: 1120, y: 0.23, s: 0.62 },
    { x: 1760, y: 0.15, s: 1.05 }, { x: 2220, y: 0.25, s: 0.82 },
    { x: 2760, y: 0.17, s: 1.18 }, { x: 3260, y: 0.22, s: 0.78 },
    { x: 3820, y: 0.15, s: 0.94 }
  ];

  clouds.forEach((cloud, index) => {
    const drift = REDUCED_MOTION ? 0 : sin(time * 0.35 + index) * 16;
    const x = cloud.x - game.cameraX * 0.68 + drift;
    const y = height * cloud.y;
    if (x < -240 || x > width + 240) return;
    drawCloudShape(x, y, cloud.s * characterScale(), index >= 4 ? 218 : 242);
  });
}

function drawCloudShape(x, y, scaleFactor, alpha = 240) {
  push();
  translate(x, y);
  scale(scaleFactor);
  noStroke();
  fill(255, 255, 255, alpha);
  ellipse(0, 12, 170, 58);
  circle(-52, 4, 72);
  circle(-8, -18, 96);
  circle(48, 2, 78);
  fill(222, 242, 255, alpha * 0.72);
  ellipse(4, 28, 150, 34);
  pop();
}

function drawZoneProps() {
  const gy = groundY();
  const scaleFactor = characterScale();

  // 第一站：湖泊、蘆葦與蒸發上升的波浪線。
  const lakeX = 470 - game.cameraX;
  if (lakeX > -520 && lakeX < width + 520) {
    push();
    noStroke();
    fill(56, 182, 201, 190);
    ellipse(lakeX, gy + 18 * scaleFactor, 620 * scaleFactor, 92 * scaleFactor);
    fill(142, 216, 255, 190);
    ellipse(lakeX - 40 * scaleFactor, gy + 8 * scaleFactor, 500 * scaleFactor, 58 * scaleFactor);
    stroke(255, 255, 255, 150);
    strokeWeight(3);
    for (let i = 0; i < 5; i += 1) {
      const waveX = lakeX - 210 * scaleFactor + i * 96 * scaleFactor;
      const waveY = gy + (4 + (i % 2) * 14) * scaleFactor;
      noFill();
      arc(waveX, waveY, 58 * scaleFactor, 16 * scaleFactor, 0.15, PI - 0.15);
    }
    drawReeds(lakeX - 285 * scaleFactor, gy + 18 * scaleFactor, scaleFactor);
    drawReeds(lakeX + 285 * scaleFactor, gy + 18 * scaleFactor, scaleFactor);
    drawEvaporationWisps(lakeX, gy - 34 * scaleFactor, scaleFactor);
    pop();
  }

  // 第二站：雲朵平台、溫度計與天氣觀測站。
  drawWeatherStation(1960 - game.cameraX, gy, scaleFactor);
  drawCloudPlatform(2240 - game.cameraX, gy - 150 * scaleFactor, scaleFactor);
  drawCloudPlatform(2860 - game.cameraX, gy - 118 * scaleFactor, scaleFactor * 0.82);

  // 第三站：山坡、松樹與河流。
  drawMountain(3430 - game.cameraX, gy, scaleFactor);
  drawPineTree(3180 - game.cameraX, gy, scaleFactor * 0.9);
  drawPineTree(3650 - game.cameraX, gy, scaleFactor * 1.08);
  drawPineTree(4080 - game.cameraX, gy, scaleFactor * 0.82);
  drawRiver(3740 - game.cameraX, gy, scaleFactor);

  // 每站入口牌，幫助學生知道目前學到哪個概念。
  drawSign(250 - game.cameraX, gy, '蒸發', '#ff8a3d', scaleFactor);
  drawSign(1660 - game.cameraX, gy, '凝結', '#7756c7', scaleFactor);
  drawSign(3160 - game.cameraX, gy, '降水', '#1677c8', scaleFactor);
}

function drawReeds(x, y, scaleFactor) {
  push();
  stroke('#2f7d4f');
  strokeWeight(4 * scaleFactor);
  for (let i = -2; i <= 2; i += 1) {
    const reedX = x + i * 13 * scaleFactor;
    const topY = y - (72 + Math.abs(i) * -7) * scaleFactor;
    line(reedX, y, reedX + i * 4 * scaleFactor, topY);
    noStroke();
    fill('#8a5a2b');
    ellipse(reedX + i * 4 * scaleFactor, topY - 8 * scaleFactor, 10 * scaleFactor, 30 * scaleFactor);
    stroke('#2f7d4f');
  }
  pop();
}

function drawEvaporationWisps(x, y, scaleFactor) {
  const time = millis() * 0.002;
  push();
  noFill();
  stroke(255, 255, 255, 165);
  strokeWeight(4 * scaleFactor);
  for (let i = -2; i <= 2; i += 1) {
    const startX = x + i * 82 * scaleFactor;
    beginShape();
    for (let step = 0; step <= 20; step += 1) {
      const progress = step / 20;
      const px = startX + sin(progress * TWO_PI + time + i) * 13 * scaleFactor;
      const py = y - progress * 132 * scaleFactor;
      vertex(px, py);
    }
    endShape();
  }
  pop();
}

function drawWeatherStation(x, gy, scaleFactor) {
  if (x < -260 || x > width + 260) return;
  push();
  translate(x, gy);
  scale(scaleFactor);
  noStroke();
  fill('#8a5a2b');
  rect(-8, -150, 16, 150, 6);
  fill('#fffdf7');
  rect(-58, -218, 116, 82, 16);
  fill('#dff3ff');
  rect(-46, -206, 92, 42, 10);
  fill('#17324f');
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(23);
  text('天氣站', 0, -185);
  textSize(17);
  fill('#47627d');
  text('溫度・濕度', 0, -153);
  stroke('#47627d');
  strokeWeight(4);
  line(0, -218, 0, -268);
  noStroke();
  fill('#ff6b5e');
  triangle(0, -268, 54, -254, 0, -240);
  pop();
}

function drawCloudPlatform(x, y, scaleFactor) {
  if (x < -260 || x > width + 260) return;
  drawCloudShape(x, y, scaleFactor * 1.05, 235);
}

function drawMountain(x, gy, scaleFactor) {
  if (x < -620 || x > width + 620) return;
  push();
  noStroke();
  fill(76, 116, 132, 210);
  triangle(x - 430 * scaleFactor, gy, x, gy - 330 * scaleFactor, x + 430 * scaleFactor, gy);
  fill(255, 255, 255, 230);
  triangle(x - 92 * scaleFactor, gy - 258 * scaleFactor, x, gy - 330 * scaleFactor, x + 92 * scaleFactor, gy - 258 * scaleFactor);
  fill(52, 122, 82, 190);
  triangle(x - 330 * scaleFactor, gy, x - 90 * scaleFactor, gy - 190 * scaleFactor, x + 150 * scaleFactor, gy);
  pop();
}

function drawPineTree(x, gy, scaleFactor) {
  if (x < -180 || x > width + 180) return;
  push();
  translate(x, gy);
  scale(scaleFactor);
  noStroke();
  fill('#7a4a21');
  rect(-10, -62, 20, 62, 5);
  fill('#26734d');
  triangle(-58, -48, 58, -48, 0, -138);
  fill('#2f8a5b');
  triangle(-48, -98, 48, -98, 0, -178);
  fill('#37a36b');
  triangle(-36, -142, 36, -142, 0, -212);
  pop();
}

function drawRiver(x, gy, scaleFactor) {
  if (x < -520 || x > width + 520) return;
  push();
  noStroke();
  fill(56, 182, 201, 190);
  beginShape();
  vertex(x - 330 * scaleFactor, gy + 72 * scaleFactor);
  bezierVertex(x - 170 * scaleFactor, gy + 18 * scaleFactor, x + 40 * scaleFactor, gy + 92 * scaleFactor, x + 330 * scaleFactor, gy + 34 * scaleFactor);
  vertex(x + 330 * scaleFactor, gy + 92 * scaleFactor);
  bezierVertex(x + 80 * scaleFactor, gy + 132 * scaleFactor, x - 180 * scaleFactor, gy + 72 * scaleFactor, x - 330 * scaleFactor, gy + 112 * scaleFactor);
  endShape(CLOSE);
  stroke(255, 255, 255, 145);
  strokeWeight(3);
  noFill();
  arc(x - 80 * scaleFactor, gy + 58 * scaleFactor, 130 * scaleFactor, 24 * scaleFactor, 0.1, PI - 0.1);
  arc(x + 130 * scaleFactor, gy + 66 * scaleFactor, 110 * scaleFactor, 20 * scaleFactor, 0.1, PI - 0.1);
  pop();
}

function drawSign(x, gy, label, accent, scaleFactor) {
  if (x < -180 || x > width + 180) return;
  push();
  translate(x, gy);
  scale(scaleFactor);
  noStroke();
  fill('#8a5a2b');
  rect(-7, -92, 14, 92, 5);
  fill('#fffdf7');
  rect(-64, -158, 128, 76, 16);
  fill(accent);
  rect(-64, -158, 128, 14, 7);
  fill('#17324f');
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(46);
  text(label, 0, -116);
  pop();
}

function drawGroundAndPath() {
  const gy = groundY();
  push();
  noStroke();
  fill(91, 64, 42, 225);
  rect(0, gy + 34, width, height - gy);
  fill(62, 160, 84, 235);
  rect(0, gy, width, 38);

  // 依世界座標畫石板路，移動時能感受到前進速度。
  const startIndex = Math.floor(game.cameraX / 92) - 1;
  for (let i = startIndex; i < startIndex + Math.ceil(width / 92) + 3; i += 1) {
    const x = i * 92 - game.cameraX + (i % 2) * 12;
    fill(255, 244, 214, 205);
    ellipse(x, gy + 58 + (i % 3) * 8, 62, 17);
    fill(255, 255, 255, 90);
    ellipse(x - 10, gy + 53 + (i % 3) * 8, 34, 8);
  }

  // 草叢與小花。
  const flowerColors = ['#ff7eb6', '#ffd166', '#ffffff', '#cdbcf7'];
  for (let i = startIndex; i < startIndex + Math.ceil(width / 92) + 3; i += 1) {
    const x = i * 92 - game.cameraX + 38;
    stroke('#2f8a5b');
    strokeWeight(3);
    line(x, gy + 18, x - 7, gy - 4);
    line(x + 7, gy + 18, x + 13, gy - 2);
    noStroke();
    fill(flowerColors[Math.abs(i) % flowerColors.length]);
    circle(x + 18, gy + 4, 9);
    fill('#ffb340');
    circle(x + 18, gy + 4, 3.5);
  }
  pop();
}

function drawDroplets() {
  const gy = groundY();
  const scaleFactor = characterScale();
  const time = millis() * 0.004;
  droplets.forEach((droplet, index) => {
    if (droplet.collected) return;
    const x = droplet.x - game.cameraX;
    if (x < -80 || x > width + 80) return;
    const y = gy - 62 * scaleFactor - droplet.lift * scaleFactor + sin(time + index * 0.8) * 6;
    push();
    translate(x, y);
    scale(scaleFactor * 0.78);
    noStroke();
    fill(56, 182, 201, 70);
    circle(0, 4, 58 + sin(time * 1.4 + index) * 6);
    fill('#38b6c9');
    beginShape();
    vertex(0, -28);
    bezierVertex(18, -4, 24, 8, 24, 20);
    bezierVertex(24, 38, 12, 48, 0, 48);
    bezierVertex(-12, 48, -24, 38, -24, 20);
    bezierVertex(-24, 8, -18, -4, 0, -28);
    endShape(CLOSE);
    fill(255, 255, 255, 205);
    ellipse(-8, 15, 10, 22);
    pop();
  });
}

function drawPortal() {
  const x = PORTAL_X - game.cameraX;
  const gy = groundY();
  const scaleFactor = characterScale();
  if (x < -280 || x > width + 280) return;
  const unlocked = game.completedQuestioners[2];
  const time = millis() * 0.002;

  push();
  translate(x, gy);
  scale(scaleFactor);
  noStroke();
  fill(unlocked ? 'rgba(142,216,255,0.34)' : 'rgba(180,190,205,0.25)');
  ellipse(0, -118, 190 + sin(time * 2) * 12, 250 + cos(time * 2) * 10);
  stroke(unlocked ? '#38b6c9' : '#9aa9b8');
  strokeWeight(7);
  noFill();
  ellipse(0, -118, 142, 218);

  // 水循環水晶：三個切面分別代表蒸發、凝結、降水。
  noStroke();
  fill(unlocked ? '#8ed8ff' : '#cbd9e6');
  beginShape();
  vertex(0, -238);
  vertex(48, -150);
  vertex(28, -52);
  vertex(-28, -52);
  vertex(-48, -150);
  endShape(CLOSE);
  fill(unlocked ? '#38b6c9' : '#9fb2c3');
  triangle(0, -238, 48, -150, 0, -96);
  fill(unlocked ? '#7756c7' : '#aab8c6');
  triangle(0, -238, 0, -96, -48, -150);
  fill(255, 255, 255, unlocked ? 220 : 130);
  triangle(-8, -218, 12, -166, -18, -150);

  fill('#17324f');
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(24);
  text(unlocked ? '水循環水晶' : '完成三站後開啟', 0, 28);
  pop();

  if (unlocked && !REDUCED_MOTION && frameCount % 7 === 0) {
    spawnSparkles(x + random(-58, 58), gy - random(70, 230) * scaleFactor, 1, random(['#8ed8ff', '#ffd166', '#cdbcf7']));
  }
}

function drawSpriteFrame(spriteImage, frame, frameWidth, frameHeight, x, y, drawWidth, drawHeight, flip = false) {
  push();
  translate(x, y);
  if (flip) scale(-1, 1);
  imageMode(CENTER);
  image(spriteImage, 0, 0, drawWidth, drawHeight, frame * frameWidth, 0, frameWidth, frameHeight);
  pop();
}

function drawPlayer() {
  const gy = groundY();
  const h = characterHeight();
  const w = h * 0.8;
  const x = player.x - game.cameraX;
  const y = gy - player.y - h / 2;
  const moving = player.moving && game.mode === 'playing';

  // 影子留在地面，跳躍時縮小，幫助判斷高度。
  push();
  noStroke();
  fill(23, 50, 79, clamp(90 - player.y * 0.28, 34, 90));
  ellipse(x, gy + 12, w * clamp(0.72 - player.y * 0.0015, 0.38, 0.72), 18);
  pop();

  if (moving) {
    const frame = Math.floor(player.walkCycle) % 6;
    drawSpriteFrame(heroWalkImage, frame, 160, 200, x, y, w, h, player.facing < 0);
  } else {
    const frame = Math.floor(millis() / 520) % 4;
    const bob = player.onGround ? sin(millis() * 0.004) * 2.2 : 0;
    drawSpriteFrame(heroStopImage, frame, 160, 200, x, y + bob, w, h, player.facing < 0);
  }

  // 小背包與水滴徽章，讓主角不只是範例素材原樣出現。
  push();
  translate(x - player.facing * w * 0.31, y + h * 0.1);
  rotate(player.facing * 0.08);
  noStroke();
  fill('#ffb340');
  rectMode(CENTER);
  rect(0, 0, w * 0.27, h * 0.3, 14);
  fill('#38b6c9');
  circle(0, -2, w * 0.16);
  pop();

  drawNamePlate(x, y - h * 0.58, '小小探險家', '#1677c8');
}

function drawQuestioner(questioner, index) {
  const gy = groundY();
  const h = characterHeight() * 0.96;
  const w = h * 0.8;
  const completed = game.completedQuestioners[index];
  const active = game.currentQuestioner === index && ['dialogue', 'question', 'feedback'].includes(game.mode);
  const x = questioner.x - game.cameraX + (completed ? 58 * characterScale() : 0);
  if (x < -180 || x > width + 180) return;
  const bob = sin(millis() * 0.003 + index * 1.7) * (active ? 6 : 3);
  const y = gy - h / 2 + bob;

  push();
  noStroke();
  fill(23, 50, 79, 72);
  ellipse(x, gy + 12, w * 0.68, 17);
  if (active) {
    fill(color(questioner.color).levels[0], color(questioner.color).levels[1], color(questioner.color).levels[2], 52);
    circle(x, y, h * 1.22 + sin(millis() * 0.006) * 8);
  }
  pop();

  // 依提問者上色，讓三位角色一眼可分辨。
  push();
  tint(questioner.tint);
  const frame = Math.floor(millis() / (active ? 260 : 620) + index) % 4;
  drawSpriteFrame(guardImage, frame, 160, 200, x, y, w, h, false);
  noTint();
  pop();

  drawQuestionerAccessory(questioner, x, y, w, h);
  drawNamePlate(x, y - h * 0.53, questioner.name, questioner.color);

  // 狀態圖示：未完成顯示驚嘆號，完成顯示勾勾。
  push();
  translate(x + w * 0.42, y - h * 0.38 + sin(millis() * 0.005 + index) * 4);
  noStroke();
  fill(completed ? '#37b889' : '#ffb340');
  circle(0, 0, 38 * characterScale());
  fill('#ffffff');
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(24 * characterScale());
  text(completed ? '✓' : '!', 0, 1);
  pop();

  if (!completed && game.mode === 'playing' && Math.abs(player.x - questioner.x) < 260) {
    drawSpeechBubble(x, y - h * 0.72, '靠近我，回答兩道題！');
  }
}

function drawQuestionerAccessory(questioner, x, y, w, h) {
  push();
  translate(x, y);
  noStroke();
  if (questioner.accessory === 'sun-hat') {
    fill('#ffd166');
    ellipse(0, -h * 0.25, w * 0.84, h * 0.14);
    arc(0, -h * 0.25, w * 0.52, h * 0.3, PI, TWO_PI);
    fill('#ff8a3d');
    rectMode(CENTER);
    rect(0, -h * 0.25, w * 0.52, h * 0.06, 8);
  } else if (questioner.accessory === 'glasses') {
    noFill();
    stroke('#17324f');
    strokeWeight(4);
    circle(-w * 0.14, -h * 0.03, w * 0.25);
    circle(w * 0.14, -h * 0.03, w * 0.25);
    line(-w * 0.02, -h * 0.03, w * 0.02, -h * 0.03);
    noStroke();
    fill('#cdbcf7');
    triangle(-w * 0.27, h * 0.24, w * 0.27, h * 0.24, 0, h * 0.43);
  } else {
    fill('#38b6c9');
    arc(0, -h * 0.17, w * 0.68, h * 0.42, PI, TWO_PI);
    fill('#1677c8');
    rectMode(CENTER);
    rect(0, h * 0.32, w * 0.58, h * 0.14, 16);
    fill('#ffffff');
    circle(-w * 0.15, h * 0.32, 8);
    circle(w * 0.14, h * 0.32, 8);
  }
  pop();
}

function drawNamePlate(x, y, label, accent) {
  push();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(clamp(13 * characterScale(), 11, 16));
  const plateWidth = textWidth(label) + 24;
  noStroke();
  fill(255, 253, 247, 225);
  rectMode(CENTER);
  rect(x, y, plateWidth, 30, 999);
  fill(accent);
  circle(x - plateWidth / 2 + 14, y, 9);
  fill('#17324f');
  text(label, x + 5, y + 1);
  pop();
}

function drawSpeechBubble(x, y, message) {
  push();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(clamp(15 * characterScale(), 12, 17));
  const bubbleWidth = textWidth(message) + 34;
  noStroke();
  fill(255, 253, 247, 238);
  rectMode(CENTER);
  rect(x, y, bubbleWidth, 42, 18);
  triangle(x - 10, y + 20, x + 12, y + 20, x, y + 38);
  fill('#17324f');
  text(message, x, y + 1);
  pop();
}

function drawHintCharacter() {
  if (!hintCharacter.active) return;
  const scaleFactor = characterScale() * (1 + hintCharacter.excitement * 0.12);
  const bob = sin(millis() * 0.006) * 8;
  const x = hintCharacter.x;
  const y = hintCharacter.y + bob;

  push();
  translate(x, y);
  scale(scaleFactor);
  noStroke();
  fill(142, 216, 255, 72);
  circle(0, 4, 150);
  fill('#ffffff');
  ellipse(0, 18, 142, 62);
  circle(-42, 2, 66);
  circle(0, -24, 88);
  circle(44, 4, 70);
  fill(222, 242, 255);
  ellipse(2, 34, 126, 36);

  // 朵朵的臉與腮紅。
  fill('#17324f');
  circle(-18, 2, 9);
  circle(20, 2, 9);
  noFill();
  stroke('#17324f');
  strokeWeight(4);
  arc(1, 10, 34, 24, 0.15, PI - 0.15);
  noStroke();
  fill(255, 158, 181, 170);
  ellipse(-38, 16, 24, 13);
  ellipse(42, 16, 24, 13);

  // 小手指向題目，強化「來幫忙」的感覺。
  stroke('#ffffff');
  strokeWeight(13);
  line(-52, 28, -82, 48);
  line(54, 28, 80, 8);
  pop();

  drawNamePlate(x, y - 78 * scaleFactor, '提示小幫手・朵朵', '#38b6c9');
}

function drawWeatherEffects() {
  const time = millis() * 0.001;

  // 第二站霧氣：半透明橢圓緩慢飄移。
  if (game.cameraX > 1050 && game.cameraX < 3300) {
    push();
    noStroke();
    for (let i = 0; i < 9; i += 1) {
      const x = ((i * 263 + time * (REDUCED_MOTION ? 0 : 18)) % (width + 360)) - 180;
      const y = height * (0.52 + (i % 3) * 0.1);
      fill(255, 255, 255, 42);
      ellipse(x, y, 300, 54);
    }
    pop();
  }

  // 第三站細雨；答錯時雨勢會在粒子系統中加強。
  if (game.cameraX > 2350) {
    push();
    stroke(120, 190, 235, 105);
    strokeWeight(2);
    const rainCount = REDUCED_MOTION ? 18 : 54;
    for (let i = 0; i < rainCount; i += 1) {
      const x = (i * 137 + (REDUCED_MOTION ? 0 : time * 90)) % (width + 80) - 40;
      const y = (i * 89 + (REDUCED_MOTION ? 0 : time * 360)) % height;
      line(x, y, x - 5, y + 22);
    }
    pop();
  }

  // 成功結局彩虹；失敗結局則以霧氣覆蓋水晶。
  if (game.mode === 'ending') {
    const success = game.correct >= PASS_CORRECT;
    if (success) {
      push();
      noFill();
      const colors = ['#ff6b5e', '#ffb340', '#ffd166', '#37b889', '#38b6c9', '#7756c7'];
      colors.forEach((rainbowColor, index) => {
        stroke(rainbowColor);
        strokeWeight(15);
        arc(width / 2, groundY() + 30, width * (0.92 - index * 0.055), height * (1.05 - index * 0.07), PI, TWO_PI);
      });
      pop();
    } else {
      push();
      noStroke();
      for (let i = 0; i < 12; i += 1) {
        fill(226, 235, 244, 54);
        ellipse((i * 173) % width, height * (0.42 + (i % 4) * 0.11), 360, 76);
      }
      pop();
    }
  }
}

function drawVignette() {
  const gradient = drawingContext.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.42,
    width / 2, height / 2, Math.max(width, height) * 0.78
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(7,31,57,0.16)');
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, width, height);
}

/* ============================================================
   十、暫停、說明與觸控
   ============================================================ */

function updateTouchVisibility() {
  const shouldShow = game.mode === 'playing' && window.matchMedia('(pointer: coarse)').matches;
  setVisible(dom.touchControls, shouldShow);
}

function pauseGame() {
  if (!['playing', 'dialogue', 'question', 'feedback'].includes(game.mode)) return;
  game.previousMode = game.mode;
  game.mode = 'paused';
  setVisible(dom.pause, true);
  setVisible(dom.touchControls, false);
  announce('遊戲已暫停。');
}

function resumeGame() {
  if (game.mode !== 'paused') return;
  game.mode = game.previousMode;
  setVisible(dom.pause, false);
  updateTouchVisibility();
  playSynth('click');
  announce('繼續遊戲。');
}

function openHelp() {
  if (['playing', 'dialogue', 'question', 'feedback'].includes(game.mode)) {
    game.helpReturnMode = game.mode;
    game.mode = 'paused';
  } else {
    game.helpReturnMode = null;
  }
  setVisible(dom.help, true);
  setVisible(dom.touchControls, false);
  playSynth('click');
}

function closeHelp() {
  setVisible(dom.help, false);
  if (game.helpReturnMode) {
    game.mode = game.helpReturnMode;
    game.helpReturnMode = null;
    updateTouchVisibility();
  }
  playSynth('click');
}

function bindTouchButton(button, property) {
  const start = (event) => {
    event.preventDefault();
    ensureAudioContext();
    touch[property] = true;
    button.classList.add('active');
    button.setPointerCapture?.(event.pointerId);
  };
  const end = (event) => {
    event.preventDefault();
    touch[property] = false;
    button.classList.remove('active');
  };
  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', end);
  button.addEventListener('pointercancel', end);
  button.addEventListener('lostpointercapture', () => {
    touch[property] = false;
    button.classList.remove('active');
  });
}

function bindEvents() {
  dom.start.addEventListener('click', () => {
    if (!game.ready) return;
    ensureAudioContext();
    playSynth('unlock');
    resetRun();
  });
  dom.how.addEventListener('click', openHelp);
  dom.helpButton.addEventListener('click', openHelp);
  $$('[data-close-help]').forEach((button) => button.addEventListener('click', closeHelp));

  dom.dialogueNext.addEventListener('click', advanceDialogue);
  dom.hintButton.addEventListener('click', summonHint);
  dom.continueButton.addEventListener('click', continueAfterFeedback);

  dom.pauseButton.addEventListener('click', pauseGame);
  dom.resume.addEventListener('click', resumeGame);
  dom.restartFromPause.addEventListener('click', () => {
    setVisible(dom.pause, false);
    resetRun();
  });
  dom.homeFromPause.addEventListener('click', goHome);
  dom.playAgain.addEventListener('click', resetRun);
  dom.home.addEventListener('click', goHome);

  dom.soundButton.addEventListener('click', () => {
    game.muted = !game.muted;
    localStorage.setItem('water-cycle-muted', String(game.muted));
    updateSoundButton();
    if (!game.muted) playSynth('click');
    showToast(game.muted ? '音效已關閉' : '音效已開啟');
  });

  bindTouchButton(dom.touchLeft, 'left');
  bindTouchButton(dom.touchRight, 'right');
  dom.touchJump.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    ensureAudioContext();
    dom.touchJump.classList.add('active');
    jump();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((eventName) => {
    dom.touchJump.addEventListener(eventName, () => dom.touchJump.classList.remove('active'));
  });

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('resize', updateTouchVisibility);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', ' '].includes(key)) event.preventDefault();
  ensureAudioContext();

  if (key === 'arrowleft' || key === 'a') keys.left = true;
  if (key === 'arrowright' || key === 'd') keys.right = true;
  if ((key === 'arrowup' || key === 'w' || key === ' ') && !event.repeat) {
    if (game.mode === 'playing') jump();
    else if (game.mode === 'dialogue' && key !== 'w') advanceDialogue();
  }

  if (game.mode === 'dialogue' && key === 'enter') advanceDialogue();
  if (game.mode === 'question') {
    if (key === 'h') summonHint();
    const answerIndex = ['1', '2', '3', '4'].indexOf(key);
    if (answerIndex >= 0) {
      const button = dom.answerList.querySelectorAll('.answer-button')[answerIndex];
      if (button && !button.disabled) button.click();
    }
    const letterIndex = ['a', 'b', 'c', 'd'].indexOf(key);
    if (letterIndex >= 0 && !keys.left && !keys.right) {
      const button = dom.answerList.querySelectorAll('.answer-button')[letterIndex];
      if (button && !button.disabled) button.click();
    }
  }
  if (game.mode === 'feedback' && key === 'enter') continueAfterFeedback();
  if (key === 'p' || key === 'escape') {
    if (!dom.help.classList.contains('hidden')) closeHelp();
    else if (game.mode === 'paused') resumeGame();
    else pauseGame();
  }
  if (key === 'm') dom.soundButton.click();
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft' || key === 'a') keys.left = false;
  if (key === 'arrowright' || key === 'd') keys.right = false;
}

/* ============================================================
   十一、計時器
   ============================================================ */

window.setInterval(() => {
  if (['playing', 'dialogue', 'question', 'feedback'].includes(game.mode)) {
    game.elapsedSeconds += 0.25;
  }
  if (game.mode === 'question') {
    game.questionSeconds += 0.25;
    dom.questionTimer.textContent = `⏱ ${Math.floor(game.questionSeconds)} 秒`;
  }
  if (!dom.hud.classList.contains('hidden')) updateHUD();
}, 250);

/* ============================================================
   十二、展示／測試模式
   使用 ?demo=question、?demo=hint、?demo=ending-success
   可快速檢查報告截圖需要的畫面；正常遊玩不會啟用。
   ============================================================ */

function maybeStartDemoMode() {
  const demo = new URLSearchParams(window.location.search).get('demo');
  if (!demo || !game.ready) return;

  if (demo === 'title') return;
  resetRun();

  if (demo === 'playing') {
    player.x = 760;
    game.cameraX = 360;
  } else if (demo === 'zone2') {
    player.x = 2050;
    game.currentZone = 1;
    game.cameraX = clamp(player.x - width * 0.38, 0, WORLD_WIDTH - width);
    dom.sceneCard.classList.add('hidden');
  } else if (demo === 'zone3') {
    player.x = 3450;
    game.currentZone = 2;
    game.cameraX = clamp(player.x - width * 0.38, 0, WORLD_WIDTH - width);
    dom.sceneCard.classList.add('hidden');
  } else if (demo === 'question' || demo === 'hint' || demo === 'feedback') {
    player.x = QUESTIONERS[0].x - 110;
    game.cameraX = clamp(player.x - width * 0.38, 0, WORLD_WIDTH - width);
    game.startedQuestioners[0] = true;
    game.currentQuestioner = 0;
    game.currentQuestionIndex = 0;
    showQuestion();
    if (demo === 'hint') {
      game.score = 120;
      summonHint();
    }
    if (demo === 'feedback') {
      const correctButton = [...dom.answerList.querySelectorAll('.answer-button')]
        .find((button) => button.dataset.letter === game.currentQuestion.answer);
      correctButton?.click();
    }
  } else if (demo === 'ending-success' || demo === 'ending-fail') {
    const success = demo === 'ending-success';
    game.correct = success ? 5 : 3;
    game.score = success ? 680 : 310;
    game.dropletsCollected = success ? 10 : 6;
    game.elapsedSeconds = success ? 184 : 226;
    game.stationCorrect = success ? [2, 2, 1] : [1, 1, 1];
    game.completedQuestioners = [true, true, true];
    game.results = game.selectedQuestions.flat().map((question, index) => {
      const isCorrect = success ? index !== 4 : index < 3;
      return {
        questioner: QUESTIONERS[Math.floor(index / 2)].name,
        category: question.category,
        question: question.text,
        selectedText: isCorrect ? question.options[question.answer] : Object.values(question.options).find((text) => text !== question.options[question.answer]),
        correctText: question.options[question.answer],
        isCorrect,
        explanation: question.explanation,
        hintLevel: index % 3 === 0 ? 1 : 0,
        seconds: 8 + index,
        earned: isCorrect ? 112 : 0
      };
    });
    player.x = PORTAL_X - 130;
    game.cameraX = clamp(player.x - width * 0.42, 0, WORLD_WIDTH - width);
    finishGame();
  }
}

/* ============================================================
   十三、p5.js 生命週期
   ============================================================ */

function preload() {
  backgroundImages = [
    loadImage('assets/images/bg_1.png'),
    loadImage('assets/images/bg_2.png'),
    loadImage('assets/images/bg_3.png')
  ];
  heroStopImage = loadImage('assets/images/hero_stop.png');
  heroWalkImage = loadImage('assets/images/hero_walk.png');
  guardImage = loadImage('assets/images/guard.png');
}

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-holder');
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
  textFont('"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif');
  frameRate(60);

  correctSound = new Audio('assets/sounds/correct.wav');
  wrongSound = new Audio('assets/sounds/wrong.wav');
  correctSound.preload = 'auto';
  wrongSound.preload = 'auto';

  droplets = DROPLET_POSITIONS.map((position, index) => ({ ...position, id: index, collected: false }));
  bindEvents();
  updateBestScoreLabel();
  updateSoundButton();
  updateHUD();
  loadQuestions();
}

function draw() {
  updateGame();
  drawWorld();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (hintCharacter.active) {
    hintCharacter.targetX = width * (width < 640 ? 0.78 : 0.86);
    hintCharacter.targetY = height * 0.22;
  }
  updateTouchVisibility();
}

// 讓自動測試能檢查遊戲狀態；不影響一般玩家操作。
window.WaterCycleGame = { game, player, QUESTIONERS, ZONES };
