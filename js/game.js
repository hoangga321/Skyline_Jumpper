// =====================================================
// Skyline Jumper (update + AUDIO + PLATFORM GAP FIX + BALLOON RESCUE + SCORE/RECORD + PARTICLES):
// - Enemy sprite: 3 frame ngang, có tỉ lệ crop chỉnh được
// - Token random (ghost / heal / boost / balloon) dùng ảnh PNG
// - Map vô hạn (spawn platform + token + enemy)
// - Rơi khỏi màn hình: nếu còn Balloon → rescue bằng khí cầu (có điều khiển trái/phải);
//   nếu hết Balloon → mất mạng (bỏ qua invincible).
// - Nhiều loại platform: static, moveH, moveV, bounce, fall
// - Độ khó tăng dần theo thời gian (số lượng enemy / loại platform)
// - 3 nhiệm vụ nhỏ (survive 30s, 10 token, 20 jumps)
// - AUDIO: BGM + SFX (jump, land, dead, token, menu, balloon, rescue) + volume slider
// - FIX: khoảng cách platform spawn thêm không quá xa, double jump luôn tới được
// - NEW: hệ thống Score + Best Score / Best Time (lưu localStorage, hiển thị trên HUD)
// - NEW (Step 11): Particle effect (token, land, bounce, death, balloon rescue) + screen shake nhẹ
// =====================================================

// ----- Canvas & Context -----
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ----- Game State -----
const GAME_STATE = {
  START: "START",
  PLAY: "PLAY",
  PAUSE: "PAUSE",
  GAME_OVER: "GAME_OVER",
};

let gameState = GAME_STATE.START;

// ----- Camera -----
let cameraX = 0;

// ----- Game variables -----
let lives = 3;
let startTime = null;

// Thống kê mỗi ván
let timeSurvived = 0;
let tokensCollected = 0; // tổng token trong 1 lượt chơi
let jumpsMade = 0;
let score = 0;        // điểm hiện tại
let finalScore = 0;   // điểm chốt khi GAME OVER

// Kỷ lục cá nhân (record)
let bestScore = 0;
let bestTime = 0;
let isNewRecord = false;

// Tick chung để animate token, enemy
let globalTick = 0;

// Độ khó (1.0 trở lên)
let difficultyLevel = 1;

// Khoảng cách xa nhất player đạt được (theo trục X) – dùng để tính score
let maxDistanceX = 0;

// ----- Invincibility (bất tử sau respawn / token ghost) -----
let isInvincible = false;
let invincibleFramesLeft = 0;
const INVINCIBLE_FRAMES = 180; // ~3s @60fps

// ----- Speed boost (token boost) -----
let speedBoostFramesLeft = 0;
const SPEED_BOOST_MULTIPLIER = 1.5;

// ----- Balloon Rescue -----
let balloonCharges = 0;
const BALLOON_MAX_CHARGES = 2;

let rescueState = false;
let rescueProgress = 0;
let rescueFrom = { x: 0, y: 0 };
let rescueTarget = { x: 0, y: 0 };
let rescueOffsetX = 0;

const RESCUE_SPEED = 0.03;       // tốc độ kéo lên (0..1)
const RESCUE_MOVE_SPEED = 4;     // tốc độ nghiêng khí cầu trái/phải
const RESCUE_MAX_OFFSET = 160;   // giới hạn lệch ngang

// ----- Challenges (nhiệm vụ nhỏ) -----
const challenges = {
  survive30: {
    key: "challenge.survive30",
    completed: false,
    check: () => timeSurvived >= 30,
  },
  tokens10: {
    key: "challenge.tokens10",
    completed: false,
    check: () => tokensCollected >= 10,
  },
  jumps20: {
    key: "challenge.jumps20",
    completed: false,
    check: () => jumpsMade >= 20,
  },
};

// =====================================================
// PARTICLES & SCREEN SHAKE (Step 11)
// =====================================================
let particles = [];
let screenShakeTime = 0;
let screenShakeStrength = 0;

function startScreenShake(frames, strength) {
  if (frames > screenShakeTime) {
    screenShakeTime = frames;
  }
  if (strength > screenShakeStrength) {
    screenShakeStrength = strength;
  }
}

function spawnParticles(x, y, opts) {
  opts = opts || {};
  const count = opts.count != null ? opts.count : 12;
  const spread = opts.spread != null ? opts.spread : Math.PI * 2;
  const baseAngle = opts.baseAngle != null ? opts.baseAngle : -Math.PI / 2;
  const speedMin = opts.speedMin != null ? opts.speedMin : 1;
  const speedMax = opts.speedMax != null ? opts.speedMax : 3;
  const lifeMin = opts.lifeMin != null ? opts.lifeMin : 20;
  const lifeMax = opts.lifeMax != null ? opts.lifeMax : 40;
  const sizeMin = opts.sizeMin != null ? opts.sizeMin : 2;
  const sizeMax = opts.sizeMax != null ? opts.sizeMax : 4;
  const gravity = opts.gravity != null ? opts.gravity : 0.08;
  const fade = opts.fade !== false;
  const color = opts.color || [255, 255, 255];

  for (let i = 0; i < count; i++) {
    const angle = baseAngle + (Math.random() - 0.5) * spread;
    const speed = randRange(speedMin, speedMax);
    const life = randInt(lifeMin, lifeMax);
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: life,
      maxLife: life,
      size: randRange(sizeMin, sizeMax),
      r: color[0],
      g: color[1],
      b: color[2],
      gravity: gravity,
      fade: fade,
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life--;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
  }
}

function drawParticles() {
  if (particles.length === 0) return;

  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const sx = p.x - cameraX;
    const sy = p.y;

    if (sx < -10 || sx > canvas.width + 10 || sy < -10 || sy > canvas.height + 10) {
      continue;
    }

    const alpha = p.fade ? p.life / p.maxLife : 1;
    const a = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = "rgba(" + p.r + "," + p.g + "," + p.b + "," + a + ")";
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =====================================================
// AUDIO MANAGER (có volume)
// =====================================================
const AUDIO_STORAGE_KEYS = {
  musicEnabled: "skyline_audio_music_enabled",
  sfxEnabled: "skyline_audio_sfx_enabled",
  musicVolume: "skyline_audio_music_volume",
  sfxVolume: "skyline_audio_sfx_volume",
};

const RECORD_STORAGE_KEYS = {
  bestScore: "skyline_best_score",
  bestTime: "skyline_best_time",
};

const audioManager = {
  initialized: false,
  bgm: null,
  sfx: {},

  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.6, // 0..1
  sfxVolume: 0.8,   // 0..1

  init() {
    if (this.initialized) return;
    this.initialized = true;

    // Đọc setting âm thanh từ localStorage
    try {
      const me = localStorage.getItem(AUDIO_STORAGE_KEYS.musicEnabled);
      const se = localStorage.getItem(AUDIO_STORAGE_KEYS.sfxEnabled);
      const mv = localStorage.getItem(AUDIO_STORAGE_KEYS.musicVolume);
      const sv = localStorage.getItem(AUDIO_STORAGE_KEYS.sfxVolume);

      if (me !== null) this.musicEnabled = me === "1";
      if (se !== null) this.sfxEnabled = se === "1";
      if (mv !== null) this.musicVolume = Math.min(1, Math.max(0, parseFloat(mv)));
      if (sv !== null) this.sfxVolume = Math.min(1, Math.max(0, parseFloat(sv)));
    } catch (e) {
      console.warn("Audio localStorage error:", e);
    }

    // Đọc record từ localStorage
    loadRecords();

    // Nhạc nền
    this.bgm = new Audio("audio/bgm_loop.mp3");
    this.bgm.loop = true;
    this.bgm._baseVolume = 0.5;
    this.applyMusicVolume();

    // Helper tạo SFX
    const makeSfx = (src, baseVol = 1.0) => {
      const a = new Audio(src);
      a._baseVolume = baseVol;
      a.volume = baseVol * this.sfxVolume;
      return a;
    };

    // SFX
    this.sfx.jump       = makeSfx("audio/sfx_jump.mp3", 0.8);
    this.sfx.land       = makeSfx("audio/sfx_land.mp3", 0.5);
    this.sfx.dead       = makeSfx("audio/sfx_dead.mp3", 0.9);
    this.sfx.tokenGhost = makeSfx("audio/sfx_token_ghost.mp3", 0.8);
    this.sfx.tokenHeal  = makeSfx("audio/sfx_token_heal.mp3", 0.8);
    this.sfx.tokenBoost = makeSfx("audio/sfx_token_boost.mp3", 0.8);
    this.sfx.tokenBalloon = makeSfx("audio/sfx_token_balloon.mp3", 0.9);
    this.sfx.rescue     = makeSfx("audio/sfx_rescue.mp3", 0.9);
    this.sfx.menu       = makeSfx("audio/sfx_menu.mp3", 0.7);
  },

  ensureInit() {
    if (!this.initialized) {
      this.init();
    }
  },

  applyMusicVolume() {
    if (!this.bgm) return;
    const base = this.bgm._baseVolume || 1;
    this.bgm.volume = base * this.musicVolume;
  },

  applySfxVolume() {
    Object.values(this.sfx).forEach((a) => {
      if (!a) return;
      const base = a._baseVolume || 1;
      a.volume = base * this.sfxVolume;
    });
  },

  setMusicVolume(v) {
    this.ensureInit();
    this.musicVolume = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEYS.musicVolume,
        String(this.musicVolume)
      );
    } catch (e) {}
    this.applyMusicVolume();
  },

  getMusicVolume() {
    return this.musicVolume;
  },

  setSfxVolume(v) {
    this.ensureInit();
    this.sfxVolume = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEYS.sfxVolume,
        String(this.sfxVolume)
      );
    } catch (e) {}
    this.applySfxVolume();
  },

  getSfxVolume() {
    return this.sfxVolume;
  },

  setMusicEnabled(flag) {
    this.ensureInit();
    this.musicEnabled = !!flag;
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEYS.musicEnabled,
        this.musicEnabled ? "1" : "0"
      );
    } catch (e) {}

    if (!this.musicEnabled) {
      this.stopBGM();
    } else {
      this.playBGM();
    }
  },

  setSfxEnabled(flag) {
    this.ensureInit();
    this.sfxEnabled = !!flag;
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEYS.sfxEnabled,
        this.sfxEnabled ? "1" : "0"
      );
    } catch (e) {}
  },

  playBGM() {
    this.ensureInit();
    if (!this.musicEnabled || !this.bgm) return;
    if (this.bgm.paused) {
      this.bgm.currentTime = 0;
      this.bgm.play().catch(() => {});
    }
  },

  stopBGM() {
    if (this.bgm) {
      this.bgm.pause();
    }
  },

  playSfx(name) {
    this.ensureInit();
    if (!this.sfxEnabled) return;
    const snd = this.sfx[name];
    if (!snd) return;
    try {
      const clone = snd.cloneNode();
      clone._baseVolume = snd._baseVolume;
      const base = clone._baseVolume || 1;
      clone.volume = base * this.sfxVolume;
      clone.play().catch(() => {});
    } catch (e) {
      console.warn("SFX error:", name, e);
    }
  },
};

audioManager.init();

// =====================================================
// SCORE & RECORD (localStorage)
// =====================================================
function computeScore() {
  // Điểm chính dựa trên khoảng cách (không còn cộng theo thời gian khi đứng yên)
  const distancePoints = Math.floor(maxDistanceX);   // 1 pixel ~ 1 điểm
  const tokenPoints    = tokensCollected * 50;
  const jumpPoints     = jumpsMade * 5;
  return distancePoints + tokenPoints + jumpPoints;
}

function loadRecords() {
  try {
    const bs = localStorage.getItem(RECORD_STORAGE_KEYS.bestScore);
    const bt = localStorage.getItem(RECORD_STORAGE_KEYS.bestTime);
    bestScore = bs ? Math.max(0, parseInt(bs, 10) || 0) : 0;
    bestTime  = bt ? Math.max(0, parseInt(bt, 10) || 0) : 0;
  } catch (e) {
    bestScore = 0;
    bestTime = 0;
  }
}

function saveRecords() {
  try {
    localStorage.setItem(RECORD_STORAGE_KEYS.bestScore, String(bestScore));
    localStorage.setItem(RECORD_STORAGE_KEYS.bestTime, String(bestTime));
  } catch (e) {}
}

// ----- Platforms (world coordinates) -----
// type: "static" | "moveH" | "moveV" | "bounce" | "fall"
const platforms = [
  // 0: static rộng, dễ đứng
  { x: 80, y: 460, width: 240, height: 20, type: "static" },

  // 1: platform di chuyển ngang
  {
    x: 420, y: 400, width: 180, height: 20,
    type: "moveH",
    baseX: 420, range: 120, speed: 1.2, dir: 1
  },

  // 2: static – có enemy ở trên
  { x: 720, y: 360, width: 200, height: 20, type: "static" },

  // 3: bounce – bật cao
  {
    x: 1100, y: 320, width: 160, height: 20,
    type: "bounce",
    bouncePower: -16
  },

  // 4: di chuyển lên xuống
  {
    x: 1450, y: 420, width: 220, height: 20,
    type: "moveV",
    baseY: 420, range: 60, speed: 1.0, dir: 1
  },

  // 5: static – có enemy ở trên
  { x: 1800, y: 380, width: 160, height: 20, type: "static" },

  // 6: falling platform (có baseY để reset)
  {
    x: 2100, y: 340, width: 200, height: 20,
    type: "fall",
    baseY: 340,
    fallDelayFrames: 45,
    fallTimer: 0,
    isFalling: false,
    fallSpeed: 0
  },

  // 7, 8: static để nối sang map vô hạn
  { x: 2450, y: 300, width: 180, height: 20, type: "static" },
  { x: 2800, y: 360, width: 160, height: 20, type: "static" },
];

let maxPlatformRight =
  platforms[platforms.length - 1].x +
  platforms[platforms.length - 1].width;

let lastSafePlatformIndex = 0;

// ----- Player (logic vật lý) -----
const PLAYER_BASE_SPEED = 4;

const player = {
  x: 0,
  y: 0,
  width: 40,   // hitbox va chạm
  height: 50,
  vx: 0,
  vy: 0,
  jumpPower: -11,
  gravity: 0.6,
  grounded: false,
  jumpCount: 0,
  maxJumps: 2,
  animRunFrame: 0,
  animRunTimer: 0,
};

// ----- Player Animation -----
const RUN_FRAME_COUNT  = 4; // skin1_run: 4 frame ngang
const JUMP_FRAME_COUNT = 2; // skin1_jump: 2 frame ngang

// Kích thước VẼ ra canvas (thu nhỏ)
const SPRITE_DRAW_W = 64;
const SPRITE_DRAW_H = 64;

// Tỉ lệ & anchor để crop chiều cao frame (run & jump khác nhau)
const RUN_CROP_RATIO  = 0.5;
const JUMP_CROP_RATIO = 0.55;

// 0.5 = giữa, 1.0 = sát đáy
const RUN_CROP_ANCHOR  = 0.5;
const JUMP_CROP_ANCHOR = 0.75;

// Thời gian giữ 1 frame chạy
const RUN_FRAME_DURATION = 8;

// ----- Enemy (có sprite) -----
const ENEMY_FRAME_COUNT    = 3;
const ENEMY_FRAME_DURATION = 10;

const ENEMY_CROP_RATIO  = 0.7;
const ENEMY_CROP_ANCHOR = 0.65;
const ENEMY_DRAW_W      = 56;
const ENEMY_DRAW_H      = 56;

let enemies = [
  {
    width: 40,
    height: 40,
    platformIndex: 2,
    x: platforms[2].x + 20,
    y: platforms[2].y - 40,
    vx: 1.4,
    color: "#f97373",
    spriteId: "ufo",
    animFrame: 0,
    animTimer: 0,
  },
  {
    width: 40,
    height: 40,
    platformIndex: 5,
    x: platforms[5].x + 10,
    y: platforms[5].y - 40,
    vx: -1.6,
    color: "#facc15",
    spriteId: "ufo",
    animFrame: 0,
    animTimer: 0,
  },
];

// Sprite enemy
const enemySprites = {
  ufo: {
    img: new Image(),
  },
};
enemySprites.ufo.img.src = "img/enemy_ufo.png";

// ----- Token (thay coin) -----
const TOKEN_TYPES = ["ghost", "heal", "boost", "balloon"];
let tokens = [];
let tokenStats = {
  ghost: 0,
  heal: 0,
  boost: 0,
  balloon: 0,
};

// =====================================================
// ẢNH NỀN BẦU TRỜI + MÂY (PARALLAX)
// =====================================================
const bgBack  = new Image();
const bgMid   = new Image();
const bgFront = new Image();

bgBack.src  = "img/bg_back.png";
bgMid.src   = "img/bg_mid.png";
bgFront.src = "img/bg_front.png";

let parallaxOffsetX = 0;

// =====================================================
// SPRITE SHEET PLAYER MẶC ĐỊNH (skin1_run + skin1_jump)
// =====================================================
const playerRunImg  = new Image();
const playerJumpImg = new Image();

playerRunImg.src  = "img/skin1_run.png";
playerJumpImg.src = "img/skin1_jump.png";

// =====================================================
// TOKEN SPRITE IMAGES (dùng ảnh PNG bên ngoài)
// =====================================================
const tokenImages = {
  ghost: new Image(),
  heal: new Image(),
  boost: new Image(),
  balloon: new Image(),
};

// Đổi đường dẫn nếu bạn đặt tên file khác
tokenImages.ghost.src   = "img/token_ghost.png";
tokenImages.heal.src    = "img/token_heal.png";
tokenImages.boost.src   = "img/token_boost.png";
tokenImages.balloon.src = "img/token_balloon.png";

// ----- Input -----
const keys = {};

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;

  if (e.code === "Space") {
    if (gameState === GAME_STATE.START) {
      startGame();
    } else if (gameState === GAME_STATE.GAME_OVER) {
      restartGame();
    }
  }

  if (e.code === "KeyP") {
    togglePause();
  }

  if (
    gameState === GAME_STATE.PLAY &&
    (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp")
  ) {
    attemptJump();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// Helper i18n (fallback nếu i18n chưa load)
function tt(key) {
  return (window.i18n && typeof window.i18n.t === "function")
    ? window.i18n.t(key)
    : key;
}

// ----- Helpers đặt player lên platform -----
function placePlayerOnPlatform(pIndex) {
  const pf = platforms[pIndex];
  player.x = pf.x + pf.width / 2 - player.width / 2;
  player.y = pf.y - player.height;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.jumpCount = 0;
  lastSafePlatformIndex = pIndex;

  player.animRunFrame = 0;
  player.animRunTimer = 0;

  updateCamera();
}

function resetAllEnemies() {
  enemies = [
    {
      width: 40,
      height: 40,
      platformIndex: 2,
      x: platforms[2].x + 20,
      y: platforms[2].y - 40,
      vx: 1.4,
      color: "#f97373",
      spriteId: "ufo",
      animFrame: 0,
      animTimer: 0,
    },
    {
      width: 40,
      height: 40,
      platformIndex: 5,
      x: platforms[5].x + 10,
      y: platforms[5].y - 40,
      vx: -1.6,
      color: "#facc15",
      spriteId: "ufo",
      animFrame: 0,
      animTimer: 0,
    },
  ];
}

// ----- Random helper -----
function randRange(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(randRange(min, max + 1));
}

// ----- Camera -----
function updateCamera() {
  const target = player.x - canvas.width / 2;
  cameraX = Math.max(0, target);
  parallaxOffsetX = cameraX;
}

// ----- Token -----
function makeTokenOnPlatform(pIndex, offsetX, type) {
  const pf = platforms[pIndex];
  const size = 18;
  return {
    width: size,
    height: size,
    x: pf.x + offsetX,
    y: pf.y - size - 4,
    platformIndex: pIndex,
    bobPhase: Math.random() * Math.PI * 2,
    type,
  };
}

function maybeSpawnTokenOnPlatform(pIndex) {
  const pf = platforms[pIndex];
  if (!pf) return;

  if (Math.random() < 0.55) {
    const offsetX = 20 + Math.random() * Math.max(10, pf.width - 40);
    const type =
      TOKEN_TYPES[Math.floor(Math.random() * TOKEN_TYPES.length)];
    tokens.push(makeTokenOnPlatform(pIndex, offsetX, type));
  }
}

function resetTokens() {
  tokens = [];
  tokensCollected = 0;
  tokenStats.ghost = 0;
  tokenStats.heal = 0;
  tokenStats.boost = 0;
  tokenStats.balloon = 0;
  balloonCharges = 0;

  const limit = Math.min(platforms.length, 9);
  for (let i = 0; i < limit; i++) {
    maybeSpawnTokenOnPlatform(i);
  }
}

function updateTokens() {
  for (let i = tokens.length - 1; i >= 0; i--) {
    const token = tokens[i];
    if (isCollidingRect(player, token)) {
      tokensCollected++;
      tokenStats[token.type] =
        (tokenStats[token.type] || 0) + 1;
      applyTokenEffect(token);
      tokens.splice(i, 1);
    }
  }
}

function applyTokenEffect(token) {
  const centerX = token.x + token.width / 2;
  const centerY = token.y + token.height / 2;

  // Particle màu theo loại token
  let particleColor = [250, 204, 21]; // default vàng
  if (token.type === "ghost")   particleColor = [34, 211, 238];
  if (token.type === "heal")    particleColor = [74, 222, 128];
  if (token.type === "boost")   particleColor = [249, 115, 22];
  if (token.type === "balloon") particleColor = [96, 165, 250];

  spawnParticles(centerX, centerY, {
    count: 14,
    speedMin: 1,
    speedMax: 3.2,
    lifeMin: 22,
    lifeMax: 40,
    sizeMin: 2,
    sizeMax: 4,
    gravity: 0.05,
    baseAngle: -Math.PI / 2,
    spread: Math.PI * 2,
    color: particleColor,
  });

  switch (token.type) {
    case "ghost":
      audioManager.playSfx("tokenGhost");
      isInvincible = true;
      invincibleFramesLeft = INVINCIBLE_FRAMES;
      break;
    case "heal":
      audioManager.playSfx("tokenHeal");
      if (lives < 5) lives++;
      break;
    case "boost":
      audioManager.playSfx("tokenBoost");
      speedBoostFramesLeft = 240; // ~4s
      break;
    case "balloon":
      audioManager.playSfx("tokenBalloon");
      balloonCharges = Math.min(
        BALLOON_MAX_CHARGES,
        balloonCharges + 1
      );
      break;
    default:
      break;
  }
}

// ----- Enemy spawn trên platform mới -----
function maybeSpawnEnemyOnPlatform(pIndex) {
  const pf = platforms[pIndex];
  if (!pf) return;
  if (pIndex < 3) return;

  // ~30% cơ hội sinh enemy, tăng nhẹ theo độ khó
  const baseChance = 0.25 + (difficultyLevel - 1) * 0.03;
  if (Math.random() < baseChance) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = randRange(1.2, 1.8) * dir * (1 + (difficultyLevel - 1) * 0.2);

    enemies.push({
      width: 40,
      height: 40,
      platformIndex: pIndex,
      x: pf.x + pf.width / 2 - 20,
      y: pf.y - 40,
      vx: speed,
      color: "#fb923c",
      spriteId: "ufo",
      animFrame: 0,
      animTimer: 0,
    });
  }
}

// ----- Cập nhật platform động / rơi -----
function updatePlatforms() {
  for (const pf of platforms) {
    if (pf.type === "moveH") {
      pf.x += pf.speed * pf.dir;
      if (pf.x < pf.baseX - pf.range) {
        pf.x = pf.baseX - pf.range;
        pf.dir *= -1;
      } else if (pf.x > pf.baseX + pf.range) {
        pf.x = pf.baseX + pf.range;
        pf.dir *= -1;
      }
    } else if (pf.type === "moveV") {
      pf.y += pf.speed * pf.dir;
      if (pf.y < pf.baseY - pf.range) {
        pf.y = pf.baseY - pf.range;
        pf.dir *= -1;
      } else if (pf.y > pf.baseY + pf.range) {
        pf.y = pf.baseY + pf.range;
        pf.dir *= -1;
      }
    } else if (pf.type === "fall") {
      if (pf.fallTimer > 0) {
        pf.fallTimer--;
        if (pf.fallTimer <= 0) {
          pf.isFalling = true;
        }
      }
      if (pf.isFalling) {
        pf.fallSpeed += 0.4;
        pf.y += pf.fallSpeed;
      }
    }
  }
}

// ----- Reset fall platform khi respawn/restart -----
function resetFallingPlatforms() {
  for (const pf of platforms) {
    if (pf.type === "fall") {
      if (typeof pf.baseY === "number") {
        pf.y = pf.baseY;
      }
      pf.fallTimer = 0;
      pf.isFalling = false;
      pf.fallSpeed = 0;
    }
  }
}

// ----- Sinh thêm platform phía trước (map vô hạn) -----
// FIX: giới hạn gap để double jump vẫn tới
function ensurePlatformsAhead() {
  const needAhead = cameraX + canvas.width * 2;

  while (maxPlatformRight < needAhead) {
    const last = platforms[platforms.length - 1];

    const gapMin = 120;
    const gapMax = 220;
    const gap = randRange(gapMin, gapMax);

    const width = randRange(120, 260);
    let y = last.y + randRange(-80, 80);
    y = Math.max(260, Math.min(480, y));

    const newX = last.x + last.width + gap;

    // Loại platform – khó hơn chủ yếu bằng loại, không phải khoảng cách
    let type = "static";
    const r = Math.random();
    const moveChance = 0.22 + (difficultyLevel - 1) * 0.05;
    const fallChance = 0.12 + (difficultyLevel - 1) * 0.05;

    if (r < moveChance) type = "moveH";
    else if (r < moveChance + 0.16) type = "moveV";
    else if (r < moveChance + 0.16 + 0.16) type = "bounce";
    else if (r < moveChance + 0.16 + 0.16 + fallChance) type = "fall";

    const newPlatform = {
      x: newX,
      y,
      width,
      height: 20,
      type,
    };

    if (type === "moveH") {
      newPlatform.baseX = newX;
      newPlatform.range = randRange(80, 150);
      newPlatform.speed = randRange(0.8, 1.6);
      newPlatform.dir = Math.random() < 0.5 ? -1 : 1;
    } else if (type === "moveV") {
      newPlatform.baseY = y;
      newPlatform.range = randRange(40, 80);
      newPlatform.speed = randRange(0.7, 1.3);
      newPlatform.dir = Math.random() < 0.5 ? -1 : 1;
    } else if (type === "bounce") {
      newPlatform.bouncePower = randRange(-18, -14);
    } else if (type === "fall") {
      newPlatform.baseY = y;
      newPlatform.fallDelayFrames = randInt(35, 60);
      newPlatform.fallTimer = 0;
      newPlatform.isFalling = false;
      newPlatform.fallSpeed = 0;
    }

    platforms.push(newPlatform);
    maxPlatformRight = newX + width;

    const newIndex = platforms.length - 1;
    maybeSpawnTokenOnPlatform(newIndex);
    maybeSpawnEnemyOnPlatform(newIndex);
  }
}

// ----- State -----
function startGame() {
  gameState = GAME_STATE.PLAY;
  lives = 3;
  startTime = Date.now();

  timeSurvived = 0;
  tokensCollected = 0;
  jumpsMade = 0;
  score = 0;
  finalScore = 0;
  isNewRecord = false;

  globalTick = 0;
  difficultyLevel = 1;
  maxDistanceX = 0;

  particles = [];
  screenShakeTime = 0;
  screenShakeStrength = 0;

  Object.values(challenges).forEach((c) => (c.completed = false));

  lastSafePlatformIndex = 0;
  resetFallingPlatforms();
  placePlayerOnPlatform(0);
  maxDistanceX = player.x;
  resetAllEnemies();
  resetTokens();

  isInvincible = false;
  invincibleFramesLeft = 0;
  speedBoostFramesLeft = 0;

  rescueState = false;
  rescueProgress = 0;
  rescueOffsetX = 0;

  audioManager.playBGM();
}

function gameOver() {
  if (gameState === GAME_STATE.GAME_OVER) return;

  finalScore = computeScore();
  score = finalScore;

  isNewRecord = false;
  if (timeSurvived > bestTime) {
    bestTime = timeSurvived;
  }
  if (finalScore > bestScore) {
    bestScore = finalScore;
    isNewRecord = true;
  }

  saveRecords();

  gameState = GAME_STATE.GAME_OVER;
}

function restartGame() {
  lives = 3;
  startTime = Date.now();

  timeSurvived = 0;
  tokensCollected = 0;
  jumpsMade = 0;
  score = 0;
  finalScore = 0;
  isNewRecord = false;

  globalTick = 0;
  difficultyLevel = 1;
  maxDistanceX = 0;

  particles = [];
  screenShakeTime = 0;
  screenShakeStrength = 0;

  Object.values(challenges).forEach((c) => (c.completed = false));

  lastSafePlatformIndex = 0;
  resetFallingPlatforms();
  placePlayerOnPlatform(0);
  maxDistanceX = player.x;
  resetAllEnemies();
  resetTokens();

  isInvincible = false;
  invincibleFramesLeft = 0;
  speedBoostFramesLeft = 0;

  rescueState = false;
  rescueProgress = 0;
  rescueOffsetX = 0;

  gameState = GAME_STATE.PLAY;

  audioManager.playBGM();
}

// Pause / Resume
function togglePause() {
  if (gameState === GAME_STATE.PLAY) {
    gameState = GAME_STATE.PAUSE;
  } else if (gameState === GAME_STATE.PAUSE) {
    gameState = GAME_STATE.PLAY;
  }
}

// ----- Mất mạng & respawn -----
// ignoreInvincible = true => bỏ qua trạng thái bất tử (dùng cho rơi khỏi màn hình)
function handlePlayerDeath(options = {}) {
  const { ignoreInvincible = false } = options;

  if (!ignoreInvincible && (isInvincible || gameState !== GAME_STATE.PLAY)) {
    return;
  }

  // Particle nổ + screen shake
  spawnParticles(
    player.x + player.width / 2,
    player.y + player.height / 2,
    {
      count: 20,
      speedMin: 1.5,
      speedMax: 4,
      lifeMin: 26,
      lifeMax: 46,
      sizeMin: 2.5,
      sizeMax: 4.5,
      gravity: 0.2,
      spread: Math.PI * 2,
      baseAngle: 0,
      color: [248, 113, 113],
    }
  );
  startScreenShake(14, 4);

  audioManager.playSfx("dead");

  rescueState = false;
  rescueProgress = 0;
  rescueOffsetX = 0;

  lives--;
  if (lives <= 0) {
    gameOver();
    return;
  }

  let respawnIndex = lastSafePlatformIndex;
  if (respawnIndex > 0) {
    respawnIndex = respawnIndex - 1;
  }

  resetFallingPlatforms();
  placePlayerOnPlatform(respawnIndex);

  isInvincible = true;
  invincibleFramesLeft = INVINCIBLE_FRAMES;
}

// ----- Nhảy (double jump) -----
function attemptJump() {
  if (player.jumpCount < player.maxJumps && !rescueState) {
    player.vy = player.jumpPower;
    player.grounded = false;
    player.jumpCount++;
    jumpsMade++;

    audioManager.playSfx("jump");
  }
}

// ----- Helper: lerp -----
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ----- Balloon Rescue -----
function startRescueByBalloon() {
  if (balloonCharges <= 0) return;

  balloonCharges--;
  rescueState = true;
  rescueProgress = 0;
  rescueOffsetX = 0;

  rescueFrom.x = player.x;
  rescueFrom.y = player.y;

  let targetIndex = lastSafePlatformIndex;
  if (targetIndex < 0 || targetIndex >= platforms.length) {
    targetIndex = 0;
  }
  const pf = platforms[targetIndex];

  rescueTarget.x = pf.x + pf.width / 2 - player.width / 2;
  rescueTarget.y = pf.y - player.height;

  isInvincible = true;
  invincibleFramesLeft = INVINCIBLE_FRAMES;

  // Particle mây nhẹ khi kéo balloon
  spawnParticles(
    player.x + player.width / 2,
    player.y,
    {
      count: 14,
      speedMin: 0.6,
      speedMax: 1.8,
      lifeMin: 24,
      lifeMax: 42,
      sizeMin: 2,
      sizeMax: 4,
      gravity: -0.02,
      baseAngle: -Math.PI / 2,
      spread: Math.PI / 1.2,
      color: [148, 163, 184],
    }
  );

  audioManager.playSfx("rescue");
}

function updateRescue() {
  let controlDir = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) controlDir -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) controlDir += 1;

  rescueOffsetX += controlDir * RESCUE_MOVE_SPEED;
  if (rescueOffsetX > RESCUE_MAX_OFFSET) rescueOffsetX = RESCUE_MAX_OFFSET;
  if (rescueOffsetX < -RESCUE_MAX_OFFSET) rescueOffsetX = -RESCUE_MAX_OFFSET;

  rescueProgress += RESCUE_SPEED;
  if (rescueProgress > 1) rescueProgress = 1;

  const t = rescueProgress;
  const eased = 1 - (1 - t) * (1 - t);

  const baseX = lerp(rescueFrom.x, rescueTarget.x, eased);
  const baseY = lerp(rescueFrom.y, rescueTarget.y, eased);

  player.x = baseX + rescueOffsetX;
  player.y = baseY;

  if (player.x > maxDistanceX) {
    maxDistanceX = player.x;
  }

  player.vx = 0;
  player.vy = 0;
  player.grounded = false;

  updateCamera();

  if (rescueProgress >= 1) {
    finishRescue();
  }
}

function findSafePlatformIndexUnderPlayer() {
  let bestIndex = -1;
  let bestY = Infinity;
  const pxCenter = player.x + player.width / 2;

  for (let i = 0; i < platforms.length; i++) {
    const pf = platforms[i];
    if (pxCenter >= pf.x && pxCenter <= pf.x + pf.width) {
      if (pf.y >= player.y && pf.y < bestY) {
        bestY = pf.y;
        bestIndex = i;
      }
    }
  }

  if (bestIndex === -1) {
    return lastSafePlatformIndex;
  }
  return bestIndex;
}

function finishRescue() {
  rescueState = false;
  rescueProgress = 0;
  rescueOffsetX = 0;

  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  player.jumpCount = 0;

  const idx = findSafePlatformIndexUnderPlayer();
  lastSafePlatformIndex = idx;

  isInvincible = true;
  invincibleFramesLeft = 60;

  // Hạ cánh mềm với bụi nhỏ
  spawnParticles(
    player.x + player.width / 2,
    player.y + player.height,
    {
      count: 10,
      speedMin: 0.7,
      speedMax: 1.8,
      lifeMin: 16,
      lifeMax: 28,
      sizeMin: 1.5,
      sizeMax: 3,
      gravity: 0.25,
      baseAngle: Math.PI / 2,
      spread: Math.PI / 1.5,
      color: [148, 163, 184],
    }
  );
}

// ----- Game Loop -----
function gameLoop() {
  update();
  render();
  requestAnimationFrame(gameLoop);
}

// Độ khó theo thời gian sống
function updateDifficulty() {
  const level = 1 + Math.min(timeSurvived / 30, 3);
  difficultyLevel = level;
}

// Nhiệm vụ
function updateChallenges() {
  for (const key in challenges) {
    const ch = challenges[key];
    if (!ch.completed && ch.check()) {
      ch.completed = true;
    }
  }
}

function update() {
  if (gameState === GAME_STATE.START || gameState === GAME_STATE.PAUSE) {
    return;
  }

  if (gameState === GAME_STATE.PLAY) {
    globalTick++;

    updateInvincibility();
    if (speedBoostFramesLeft > 0) {
      speedBoostFramesLeft--;
    }

    updatePlatforms();
    updatePlayer();
    ensurePlatformsAhead();
    updateEnemies();
    updateTokens();
    updateParticles();

    if (startTime) {
      const now = Date.now();
      timeSurvived = Math.floor((now - startTime) / 1000);
    }

    score = computeScore();

    updateDifficulty();
    updateChallenges();

    if (screenShakeTime > 0) {
      screenShakeTime--;
      if (screenShakeTime < 0) screenShakeTime = 0;
    }

    if (lives <= 0) {
      gameOver();
    }
  }
}

// ----- Bất tử -----
function updateInvincibility() {
  if (isInvincible) {
    invincibleFramesLeft--;
    if (invincibleFramesLeft <= 0) {
      isInvincible = false;
      invincibleFramesLeft = 0;
    }
  }
}

// ----- Player -----
function updatePlayer() {
  if (rescueState) {
    updateRescue();
    return;
  }

  let moveDir = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) moveDir -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) moveDir += 1;

  const speedMultiplier =
    speedBoostFramesLeft > 0 ? SPEED_BOOST_MULTIPLIER : 1.0;
  const currentSpeed = PLAYER_BASE_SPEED * speedMultiplier;

  player.vx = moveDir * currentSpeed;

  const prevY = player.y;
  const prevBottom = prevY + player.height;

  player.vy += player.gravity;

  player.x += player.vx;
  player.y += player.vy;

  if (player.x < 0) player.x = 0;

  let onPlatform = false;
  const currBottom = player.y + player.height;

  for (let i = 0; i < platforms.length; i++) {
    const pf = platforms[i];

    const crossedFromAbove =
      prevBottom <= pf.y && currBottom >= pf.y;

    const horizontalOverlap =
      player.x + player.width > pf.x && player.x < pf.x + pf.width;

    if (crossedFromAbove && horizontalOverlap && player.vy >= 0) {
      if (pf.type === "bounce") {
        player.y = pf.y - player.height;
        player.vy = pf.bouncePower || -16;
        player.grounded = false;
        player.jumpCount = 1;
        onPlatform = false;

        // Particle bounce xanh lá
        spawnParticles(
          player.x + player.width / 2,
          pf.y,
          {
            count: 10,
            speedMin: 1,
            speedMax: 3,
            lifeMin: 18,
            lifeMax: 30,
            sizeMin: 2,
            sizeMax: 4,
            gravity: 0.28,
            baseAngle: Math.PI / 2,
            spread: Math.PI / 1.4,
            color: [34, 197, 94],
          }
        );

        audioManager.playSfx("land");
      } else {
        player.y = pf.y - player.height;
        player.vy = 0;
        player.grounded = true;
        player.jumpCount = 0;
        onPlatform = true;
        lastSafePlatformIndex = i;

        // Particle bụi đáp đất
        spawnParticles(
          player.x + player.width / 2,
          pf.y,
          {
            count: 8,
            speedMin: 0.6,
            speedMax: 2,
            lifeMin: 14,
            lifeMax: 26,
            sizeMin: 1.5,
            sizeMax: 3,
            gravity: 0.25,
            baseAngle: Math.PI / 2,
            spread: Math.PI / 1.2,
            color: [148, 163, 184],
          }
        );

        audioManager.playSfx("land");

        if (pf.type === "fall" && !pf.isFalling && pf.fallTimer === 0) {
          pf.fallTimer = pf.fallDelayFrames || 45;
        }
      }
      break;
    }
  }

  if (!onPlatform) {
    player.grounded = false;
  }

  // Cập nhật khoảng cách xa nhất
  if (player.x > maxDistanceX) {
    maxDistanceX = player.x;
  }

  // Rơi khỏi màn hình:
  // - Nếu còn Balloon → rescue bằng khí cầu
  // - Nếu hết Balloon → mất mạng (bỏ qua invincible)
  if (player.y > canvas.height) {
    if (balloonCharges > 0) {
      startRescueByBalloon();
    } else {
      handlePlayerDeath({ ignoreInvincible: true });
    }
    return;
  }

  updateCamera();
  updatePlayerRunAnimation();
}

// Cập nhật frame chạy
function updatePlayerRunAnimation() {
  if (!player.grounded) return;

  const movingHorizontally = Math.abs(player.vx) > 0.1;
  if (movingHorizontally) {
    player.animRunTimer++;
    if (player.animRunTimer >= RUN_FRAME_DURATION) {
      player.animRunTimer = 0;
      player.animRunFrame =
        (player.animRunFrame + 1) % RUN_FRAME_COUNT;
    }
  } else {
    player.animRunFrame = 0;
    player.animRunTimer = 0;
  }
}

// ----- Enemy -----
function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    const pf = platforms[enemy.platformIndex];

    if (!pf) {
      enemies.splice(i, 1);
      continue;
    }

    enemy.x += enemy.vx;

    if (enemy.x < pf.x) {
      enemy.x = pf.x;
      enemy.vx *= -1;
    }
    if (enemy.x + enemy.width > pf.x + pf.width) {
      enemy.x = pf.x + pf.width - enemy.width;
      enemy.vx *= -1;
    }

    enemy.animTimer++;
    if (enemy.animTimer >= ENEMY_FRAME_DURATION) {
      enemy.animTimer = 0;
      enemy.animFrame =
        (enemy.animFrame + 1) % ENEMY_FRAME_COUNT;
    }

    if (enemy.x + enemy.width < cameraX - 300) {
      enemies.splice(i, 1);
      continue;
    }

    if (!isInvincible && isCollidingRect(player, enemy) && !rescueState) {
      handlePlayerDeath();
      break;
    }
  }
}

// ----- Va chạm AABB -----
function isCollidingRect(a, b) {
  return !(
    a.x + a.width < b.x ||
    a.x > b.x + b.width ||
    a.y + a.height < b.y ||
    a.y > b.y + b.height
  );
}

// =====================================================
// VẼ GAME
// =====================================================
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (gameState === GAME_STATE.START) {
    drawStartScreen();
  } else if (
    gameState === GAME_STATE.PLAY ||
    gameState === GAME_STATE.PAUSE
  ) {
    drawPlayScreen();
    if (gameState === GAME_STATE.PAUSE) {
      drawPauseOverlay();
    }
  } else if (gameState === GAME_STATE.GAME_OVER) {
    drawGameOverScreen();
  }
}

// Background parallax
function drawParallaxBackground() {
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawParallaxLayer(bgBack,  parallaxOffsetX * 0.2);
  drawParallaxLayer(bgMid,   parallaxOffsetX * 0.5);
  drawParallaxLayer(bgFront, parallaxOffsetX * 0.8);
}

function drawParallaxLayer(img, offsetX) {
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const imgW = img.width;
  const imgH = img.height;

  let x = -((offsetX % imgW) + imgW) % imgW;

  while (x < canvas.width) {
    ctx.drawImage(
      img,
      0,
      0,
      imgW,
      imgH,
      x,
      0,
      imgW,
      canvas.height
    );
    x += imgW;
  }
}

// Vẽ platform
function drawPlatform(pf) {
  const sx = pf.x - cameraX;
  if (sx + pf.width < 0 || sx > canvas.width) return;

  ctx.save();

  if (pf.type === "static") {
    ctx.fillStyle = "#4b5563";
  } else if (pf.type === "moveH") {
    ctx.fillStyle = "#0ea5e9";
  } else if (pf.type === "moveV") {
    ctx.fillStyle = "#a855f7";
  } else if (pf.type === "bounce") {
    ctx.fillStyle = "#22c55e";
  } else if (pf.type === "fall") {
    ctx.fillStyle = "#f97316";
  } else {
    ctx.fillStyle = "#4b5563";
  }

  ctx.fillRect(sx, pf.y, pf.width, pf.height);

  if (pf.type === "fall") {
    ctx.strokeStyle = "#1f2937";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + pf.width * 0.2, pf.y);
    ctx.lineTo(sx + pf.width * 0.3, pf.y + pf.height);
    ctx.moveTo(sx + pf.width * 0.5, pf.y);
    ctx.lineTo(sx + pf.width * 0.6, pf.y + pf.height);
    ctx.stroke();
  }

  ctx.restore();
}

// --- VẼ TOKEN BẰNG ẢNH PNG ---
function drawTokenSprite(token) {
  const img = tokenImages[token.type];
  const sx = token.x - cameraX;
  if (sx + token.width < 0 || sx > canvas.width) return;

  const bobY = Math.sin(globalTick * 0.12 + token.bobPhase) * 4;

  const drawSize = 32;
  const dx = sx + token.width / 2 - drawSize / 2;
  const dy = token.y + token.height / 2 - drawSize / 2 + bobY;

  ctx.save();

  const cx = dx + drawSize / 2;
  const cy = dy + drawSize / 2;
  const glowR = drawSize * 0.8;

  let glowColor = "rgba(250,204,21,0.85)";
  if (token.type === "ghost")   glowColor = "rgba(34,211,238,0.85)";
  if (token.type === "heal")    glowColor = "rgba(74,222,128,0.85)";
  if (token.type === "boost")   glowColor = "rgba(249,115,22,0.85)";
  if (token.type === "balloon") glowColor = "rgba(96,165,250,0.85)";

  const grad = ctx.createRadialGradient(
    cx, cy, glowR * 0.2,
    cx, cy, glowR
  );
  grad.addColorStop(0, glowColor);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (!img || !img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy, drawSize * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.drawImage(img, dx, dy, drawSize, drawSize);
  ctx.restore();
}

// Start screen
function drawStartScreen() {
  drawParallaxBackground();

  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#e5e7eb";
  ctx.font = "36px Segoe UI";
  ctx.textAlign = "center";

  ctx.fillText(
    tt("canvas.start.title"),
    canvas.width / 2,
    canvas.height / 2 - 60
  );

  ctx.font = "18px Segoe UI";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(
    tt("canvas.start.pressSpace"),
    canvas.width / 2,
    canvas.height / 2 - 20
  );
  ctx.fillText(
    tt("canvas.start.controls"),
    canvas.width / 2,
    canvas.height / 2 + 10
  );

  // Hiển thị Best Time & Best Score
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "16px Segoe UI";
  ctx.fillText(
    `${tt("canvas.record.bestTime")}: ${bestTime}s`,
    canvas.width / 2,
    canvas.height / 2 + 50
  );
  ctx.fillText(
    `${tt("canvas.record.bestScore")}: ${bestScore}`,
    canvas.width / 2,
    canvas.height / 2 + 75
  );
}

// Play screen (có screen shake cho world, HUD đứng yên)
function drawPlayScreen() {
  ctx.save();

  let shakeX = 0;
  let shakeY = 0;
  if (screenShakeTime > 0 && screenShakeStrength > 0) {
    shakeX = (Math.random() * 2 - 1) * screenShakeStrength;
    shakeY = (Math.random() * 2 - 1) * screenShakeStrength;
  }
  ctx.translate(shakeX, shakeY);

  drawParallaxBackground();

  for (const pf of platforms) {
    drawPlatform(pf);
  }

  for (const token of tokens) {
    drawTokenSprite(token);
  }

  for (const enemy of enemies) {
    drawEnemySprite(enemy);
  }

  drawParticles();
  drawPlayerSprite();
  drawDangerZoneOverlay();

  if (rescueState) {
    drawRescueBalloon();
  }

  ctx.restore();

  drawPlayHud();
}

// HUD khi đang chơi (có Best Score / Best Time)
function drawPlayHud() {
  ctx.fillStyle = "#e5e7eb";
  ctx.font = "16px Segoe UI";
  ctx.textAlign = "left";
  ctx.fillText(`${tt("canvas.hud.time")}: ${timeSurvived}s`, 20, 30);
  ctx.fillText(`${tt("canvas.hud.coins")}: ${tokensCollected}`, 20, 55);
  ctx.fillText(`${tt("canvas.hud.score")}: ${score}`, 20, 80);
  ctx.fillText(`${tt("canvas.hud.jumps")}: ${jumpsMade}`, 20, 105);
  ctx.fillText(`${tt("canvas.hud.lives")}: ${lives}`, 20, 130);
  ctx.fillText(`${tt("canvas.hud.balloon")}: ${balloonCharges}`, 20, 155);

  ctx.fillText(`${tt("canvas.record.bestScore")}: ${bestScore}`, 20, 180);
  ctx.fillText(`${tt("canvas.record.bestTime")}: ${bestTime}s`, 20, 205);

  let nextHudY = 230;

  if (isInvincible) {
    ctx.fillStyle = "#22c55e";
    ctx.font = "14px Segoe UI";
    ctx.fillText(tt("canvas.hud.invincible"), 20, nextHudY);
    nextHudY += 20;
  }

  if (speedBoostFramesLeft > 0) {
    ctx.fillStyle = "#f97316";
    ctx.font = "14px Segoe UI";
    ctx.fillText("Speed Boost!", 20, nextHudY);
    nextHudY += 20;
  }

  // HUD Challenge bên phải
  ctx.textAlign = "right";
  ctx.font = "14px Segoe UI";
  const chList = Object.values(challenges);
  chList.forEach((ch, idx) => {
    const mark = ch.completed ? "✔" : "□";
    ctx.fillStyle = ch.completed ? "#4ade80" : "#e5e7eb";
    ctx.fillText(
      `[${mark}] ${tt(ch.key)}`,
      canvas.width - 20,
      30 + idx * 22
    );
  });
}

// Overlay báo “vùng nguy hiểm” gần đáy màn hình
function drawDangerZoneOverlay() {
  const bottom = player.y + player.height;
  const safeLimitY = canvas.height - 120;

  if (bottom <= safeLimitY) return;

  const warningHeight = canvas.height - safeLimitY;
  const over = Math.min(warningHeight, Math.max(0, bottom - safeLimitY));
  const intensity = over / warningHeight; // 0..1

  const h = 80;
  const topY = canvas.height - h;

  ctx.save();
  const grad = ctx.createLinearGradient(0, topY, 0, canvas.height);
  grad.addColorStop(0, "rgba(248,113,113," + (0.12 * intensity) + ")");
  grad.addColorStop(1, "rgba(248,113,113," + (0.32 * intensity) + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, canvas.width, h);

  // Icon ⚠ ở giữa, đậm dần khi gần chết
  ctx.fillStyle = "rgba(248,250,252," + (0.4 + 0.4 * intensity) + ")";
  ctx.font = "24px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText("⚠", canvas.width / 2, topY + 32);

  ctx.restore();
}

// Enemy sprite
function drawEnemySprite(enemy) {
  const spriteInfo = enemySprites[enemy.spriteId];
  const img = spriteInfo ? spriteInfo.img : null;

  const screenX = enemy.x - cameraX;
  if (screenX + enemy.width < 0 || screenX > canvas.width) return;

  if (!img || !img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = enemy.color;
    ctx.fillRect(screenX, enemy.y, enemy.width, enemy.height);
    return;
  }

  const frameW = img.naturalWidth / ENEMY_FRAME_COUNT;
  const fullH  = img.naturalHeight;

  const srcW = frameW;
  const srcH = fullH * ENEMY_CROP_RATIO;
  const syBase = fullH * ENEMY_CROP_ANCHOR - srcH / 2;

  const sx = enemy.animFrame * srcW;
  const sy = syBase;

  const dx = screenX + enemy.width / 2 - ENEMY_DRAW_W / 2;
  const dy = enemy.y + enemy.height / 2 - ENEMY_DRAW_H / 2;

  ctx.save();
  ctx.drawImage(
    img,
    sx,
    sy,
    srcW,
    srcH,
    dx,
    dy,
    ENEMY_DRAW_W,
    ENEMY_DRAW_H
  );
  ctx.restore();
}

// Player sprite
function drawPlayerSprite() {
  const runImg  = playerRunImg;
  const jumpImg = playerJumpImg;

  if (
    !runImg ||
    !runImg.complete ||
    runImg.naturalWidth === 0 ||
    !jumpImg ||
    !jumpImg.complete ||
    jumpImg.naturalWidth === 0
  ) {
    return;
  }

  let imgToUse;
  let frameIndex;

  if (!player.grounded) {
    imgToUse = jumpImg;
    frameIndex = player.vy < 0 ? 0 : 1;
  } else {
    imgToUse = runImg;
    const movingHorizontally = Math.abs(player.vx) > 0.1;
    frameIndex = movingHorizontally ? player.animRunFrame : 0;
  }

  if (imgToUse === runImg) {
    frameIndex = Math.max(0, Math.min(RUN_FRAME_COUNT - 1, frameIndex));
  } else {
    frameIndex = Math.max(0, Math.min(JUMP_FRAME_COUNT - 1, frameIndex));
  }

  const runFrameW  = runImg.naturalWidth  / RUN_FRAME_COUNT;
  const runFullH   = runImg.naturalHeight;
  const jumpFrameW = jumpImg.naturalWidth / JUMP_FRAME_COUNT;
  const jumpFullH  = jumpImg.naturalHeight;

  let srcFrameW, srcFrameH, syBase;

  if (imgToUse === runImg) {
    srcFrameW = runFrameW;
    srcFrameH = runFullH * RUN_CROP_RATIO;
    syBase    = runFullH * RUN_CROP_ANCHOR - srcFrameH / 2;
  } else {
    srcFrameW = jumpFrameW;
    srcFrameH = jumpFullH * JUMP_CROP_RATIO;
    syBase    = jumpFullH * JUMP_CROP_ANCHOR - srcFrameH;
  }

  const sx = frameIndex * srcFrameW;
  const sy = syBase;

  const screenX = player.x - cameraX;
  const drawX = screenX - (SPRITE_DRAW_W - player.width) / 2;
  const drawY = player.y + player.height - SPRITE_DRAW_H;

  ctx.save();
  if (isInvincible && invincibleFramesLeft % 20 < 10) {
    ctx.globalAlpha = 0.7;
  } else {
    ctx.globalAlpha = 1.0;
  }

  ctx.drawImage(
    imgToUse,
    sx,
    sy,
    srcFrameW,
    srcFrameH,
    drawX,
    drawY,
    SPRITE_DRAW_W,
    SPRITE_DRAW_H
  );

  ctx.restore();
}

// Vẽ khí cầu trong lúc rescue
function drawRescueBalloon() {
  const screenX = player.x - cameraX + player.width / 2;
  const screenY = player.y - 40;

  ctx.save();

  const grad = ctx.createRadialGradient(
    screenX,
    screenY,
    5,
    screenX,
    screenY,
    30
  );
  grad.addColorStop(0, "rgba(96,165,250,0.9)");
  grad.addColorStop(1, "rgba(37,99,235,0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(screenX, screenY, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#60a5fa";
  ctx.beginPath();
  ctx.ellipse(screenX, screenY, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(screenX, screenY + 16);
  ctx.lineTo(screenX, player.y + player.height / 2);
  ctx.stroke();

  ctx.restore();
}

// Pause overlay
function drawPauseOverlay() {
  ctx.fillStyle = "rgba(15,23,42,0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#facc15";
  ctx.font = "32px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2 - 10);

  ctx.fillStyle = "#e5e7eb";
  ctx.font = "16px Segoe UI";
  ctx.fillText(
    "Press P to Resume",
    canvas.width / 2,
    canvas.height / 2 + 20
  );
}

// Game over
function drawGameOverScreen() {
  drawParallaxBackground();

  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f97373";
  ctx.font = "36px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText(
    tt("canvas.gameOver.title"),
    canvas.width / 2,
    canvas.height / 2 - 60
  );

  ctx.fillStyle = "#e5e7eb";
  ctx.font = "18px Segoe UI";
  ctx.fillText(
    `${tt("canvas.hud.time")}: ${timeSurvived}s`,
    canvas.width / 2,
    canvas.height / 2 - 10
  );
  ctx.fillText(
    `${tt("canvas.hud.coins")}: ${tokensCollected}`,
    canvas.width / 2,
    canvas.height / 2 + 20
  );
  ctx.fillText(
    `${tt("canvas.hud.score")}: ${finalScore}`,
    canvas.width / 2,
    canvas.height / 2 + 50
  );
  ctx.fillText(
    `${tt("canvas.record.bestTime")}: ${bestTime}s`,
    canvas.width / 2,
    canvas.height / 2 + 80
  );
  ctx.fillText(
    `${tt("canvas.record.bestScore")}: ${bestScore}`,
    canvas.width / 2,
    canvas.height / 2 + 110
  );

  if (isNewRecord) {
    ctx.fillStyle = "#facc15";
    ctx.font = "20px Segoe UI";
    ctx.fillText(
      tt("canvas.record.newRecord"),
      canvas.width / 2,
      canvas.height / 2 + 140
    );
  }

  ctx.fillStyle = "#9ca3af";
  ctx.font = "18px Segoe UI";
  ctx.fillText(
    tt("canvas.gameOver.pressSpace"),
    canvas.width / 2,
    canvas.height / 2 + 180
  );
}


// ----- API cho panel.js -----
window.gameAPI = {
  togglePause,
  isPaused: () => gameState === GAME_STATE.PAUSE,

  // volume
  setMusicVolume: (v) => audioManager.setMusicVolume(v),
  getMusicVolume: () => audioManager.getMusicVolume(),
  setSfxVolume: (v) => audioManager.setSfxVolume(v),
  getSfxVolume: () => audioManager.getSfxVolume(),

  // click sound UI
  playMenuClick: () => audioManager.playSfx("menu"),
};

// ----- Start loop -----
gameLoop();
