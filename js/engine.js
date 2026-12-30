// LIMEN — 2.5D Surreal Perception & Trap Platformer Engine
(function () {
  const WW = window.WORLD_W; // 1200
  const WH = window.WORLD_H; // 700

  const canvas = document.getElementById("world-canvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const elHud = document.getElementById("hud");
  const elHudNum = document.getElementById("hud-num");
  const elHudTitle = document.getElementById("hud-title");
  const elHudSub = document.getElementById("hud-sub");
  const elDeathsCount = document.getElementById("deaths-count");
  const elDots = document.getElementById("threshold-dots");
  const elBtnPhase = document.getElementById("btn-phase");
  const elBtnReset = document.getElementById("btn-reset");
  const elBtnAudio = document.getElementById("btn-audio");
  const elWhisper = document.getElementById("hud-whisper");
  const elWhisperText = document.getElementById("whisper-text");
  const elChapterFlash = document.getElementById("chapter-flash");
  const elCfNum = document.getElementById("cf-num");
  const elCfTitle = document.getElementById("cf-title");
  const elCfQuote = document.getElementById("cf-quote");
  const elToast = document.getElementById("thought-toast");
  const elTitleScreen = document.getElementById("title-screen");
  const elTitleEpigraph = document.getElementById("title-epigraph");
  const elBtnEnter = document.getElementById("btn-enter");
  const elEndingScreen = document.getElementById("ending-screen");
  const elBtnReplay = document.getElementById("btn-replay");
  const elBtnEndingHome = document.getElementById("btn-ending-home");
  const elEndingChapters = document.getElementById("ending-chapters");

  // Viewport
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let baseScale = 1;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    canvas.style.width = vw + "px";
    canvas.style.height = vh + "px";
    baseScale = Math.min(vw / WW, vh / WH);
  }
  window.addEventListener("resize", resize);
  resize();

  // Global Game State
  let gameState = "title";
  let tIndex = 0;
  let level = null;
  let completed = new Set();
  let time = 0;
  let runStartAt = 0;
  let hitstop = 0;
  let stats = { shifts: 0, lies: 0, deaths: 0 };
  let unlockedMax = 0;
  try {
    const saved = parseInt(localStorage.getItem("limen_unlocked_max") || "0", 10);
    if (!Number.isNaN(saved)) unlockedMax = Math.max(0, Math.min(window.THRESHOLDS.length - 1, saved));
  } catch (e) {}

  function isGoalRevealed(g) {
    if (!g) return false;
    if (g.hiddenUntilSeam && !seamOpen) return false;
    if (g.revealOnFakeGoal && !level._realExitRevealed) return false;
    return true;
  }

  function syncTitleEnterLabel() {
    const span = elBtnEnter ? elBtnEnter.querySelector("span") : null;
    if (!span) return;
    span.textContent = unlockedMax > 0
      ? `CONTINUE · ${window.THRESHOLDS[unlockedMax].roman}`
      : "STEP THROUGH";
  }

  // Perception & Camera State
  let inverted = false;
  let gravDir = 1;
  let controlsSwapped = false;
  // Smooth Silksong Follow Camera
  let camX = WW / 2;
  let camY = WH / 2;
  let cameraRoll = 0;
  let targetRoll = 0;
  let cameraZoom = 1.1;
  let targetZoom = 1.1;
  let scaleMode = 0;
  let mirrorSide = "top";
  let blinkState = "a";
  let eyeOpen = 1;
  let eyeTargetOpen = 1;
  let chromaPulse = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let finaleCracked = false;
  let seamProgress = 0;
  let seamOpen = false;
  let moralTint = 0;
  let activeCheckpoint = null; // { x, y, world }
  let echoHistory = [];
  let echoGrace = 1.6;
  let flashTimerId = null;

  // FX
  let iris = { active: false, x: WW / 2, y: WH / 2, r: 0, maxR: 2100, color: "#141826", toDark: true, fromInvert: false };
  let crackShards = [];
  let motes = [];
  let particles = [];
  let ripples = [];
  let chunks = [];

  // Input
  const keys = new Set();
  let jumpBuffer = 0;
  let lastJumpHeld = false;

  // Detailed Hero Traveler State
  const player = {
    x: 110, y: 510, vx: 0, vy: 0,
    w: 24, h: 44,
    facing: 1,
    grounded: false,
    coyote: 0,
    squashX: 1, squashY: 1,
    stride: 0,
    blinkTimer: 2.2,
    blinking: false,
    shockTimer: 0,
    hasShard: false,
    scarf: []
  };

  function resetScarf() {
    player.scarf = [];
    for (let i = 0; i < 10; i++) {
      player.scarf.push({ x: player.x - i * 4.8 * player.facing, y: player.y - 4 });
    }
  }

  function initMotes() {
    motes = [];
    for (let i = 0; i < 78; i++) {
      motes.push({
        x: Math.random() * WW,
        y: Math.random() * WH,
        vx: (Math.random() - 0.5) * 16,
        vy: -5 - Math.random() * 14,
        r: 1 + Math.random() * 2.5,
        a: 0.14 + Math.random() * 0.34,
        layer: i % 3
      });
    }
  }

  function cloneLevel(def) {
    return JSON.parse(JSON.stringify(def));
  }

  let toastTimer = null;
  function showToast(text, duration = 2400) {
    if (!text) return;
    elToast.textContent = text;
    elToast.classList.remove("hidden");
    elToast.style.animation = "none";
    void elToast.offsetWidth;
    elToast.style.animation = "toastFloat 2.6s ease forwards";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add("hidden"), duration);
  }

  function dismissChapterFlash() {
    if (flashTimerId) { clearTimeout(flashTimerId); flashTimerId = null; }
    elChapterFlash.classList.add("hidden");
  }

  function flashChapter(lvl) {
    elCfNum.textContent = `THRESHOLD ${lvl.roman}`;
    elCfTitle.textContent = lvl.title;
    elCfQuote.textContent = lvl.quote;
    elChapterFlash.classList.toggle("light-ink", isLightBg());
    elChapterFlash.classList.remove("hidden");
    elChapterFlash.style.animation = "none";
    void elChapterFlash.offsetWidth;
    elChapterFlash.style.animation = "chapterFade 1.85s ease forwards";
    if (flashTimerId) clearTimeout(flashTimerId);
    flashTimerId = setTimeout(dismissChapterFlash, 1900);
  }

  function isLightBg() {
    if (!level) return false;
    if (level.mechanic === "invert") return !inverted;
    if (level.mechanic === "mirror") return mirrorSide === "top";
    if (level.mechanic === "scale") return scaleMode === 0;
    if (level.mechanic === "finale") return !finaleCracked;
    if (level.mechanic === "morality") return moralTint < 0.25;
    if (level.mechanic === "trap") return true;
    return false;
  }

  function syncHudTheme() {
    const light = isLightBg();
    elHud.classList.toggle("light-ink", light);
    elWhisper.classList.toggle("light-ink", light);
    elBtnPhase.classList.toggle("flipped", inverted || gravDir === -1 || mirrorSide === "bottom" || scaleMode === 1);
    elDeathsCount.textContent = String(stats.deaths);
  }

  function buildDots() {
    elDots.innerHTML = "";
    elEndingChapters.innerHTML = "";
    window.THRESHOLDS.forEach((t, i) => {
      const locked = i > unlockedMax;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "t-dot" + (i === tIndex ? " active" : completed.has(i) ? " done" : locked ? " locked" : "");
      b.title = locked
        ? `Locked — complete Threshold ${window.THRESHOLDS[Math.max(0, i - 1)].roman} first`
        : `${t.roman} · ${t.title}`;
      b.addEventListener("click", () => {
        b.blur();
        LimenAudio.unlock();
        if (i > unlockedMax) {
          showToast(`Complete Threshold ${window.THRESHOLDS[Math.max(0, i - 1)].roman} first.`, 1800);
          return;
        }
        if (gameState === "title") startGame(i);
        else {
          elEndingScreen.classList.add("hidden");
          gameState = "playing";
          loadThreshold(i);
        }
      });
      elDots.appendChild(b);

      const eb = document.createElement("button");
      eb.type = "button";
      eb.className = "ech-btn" + (locked ? " locked" : "");
      eb.textContent = `${t.roman}`;
      eb.title = locked
        ? `Locked — complete Threshold ${window.THRESHOLDS[Math.max(0, i - 1)].roman} first`
        : `${t.roman} · ${t.title}`;
      eb.addEventListener("click", () => {
        LimenAudio.unlock();
        if (i > unlockedMax) {
          showToast(`Complete Threshold ${window.THRESHOLDS[Math.max(0, i - 1)].roman} first.`, 1800);
          return;
        }
        elEndingScreen.classList.add("hidden");
        gameState = "playing";
        loadThreshold(i);
      });
      elEndingChapters.appendChild(eb);
    });
  }

  function resetDynamicLevelEntities() {
    // Store origins for moving platforms & restore crumbling tiles / traps
    for (const p of level.platforms) {
      if (p.origX === undefined) { p.origX = p.x; p.origY = p.y; }
      p.x = p.origX;
      p.y = p.origY;
      p.crumbleTimer = 0;
      p.crumbling = false;
      p.broken = false;
    }
    if (level.hazards) {
      for (const hz of level.hazards) {
        if (hz.popUp) {
          hz.triggered = false;
          hz.popAmt = 0;
          hz.retractTimer = 0;
        }
      }
    }
    if (level.fallingBlocks) {
      for (const fb of level.fallingBlocks) {
        if (fb.origX === undefined) { fb.origX = fb.x; fb.origY = fb.y; }
        fb.x = fb.origX;
        fb.y = fb.origY;
        fb.vy = 0;
        fb.falling = false;
        fb.landed = Boolean(fb.pushable);
        fb.gone = false;
      }
    }
  }

  function loadThreshold(idx, showFlash = true) {
    tIndex = idx;
    level = cloneLevel(window.THRESHOLDS[idx]);
    level._goalDodged = false;
    level._realExitRevealed = false;
    level._goalBaseX = level.goal.x;
    resetDynamicLevelEntities();

    inverted = false;
    gravDir = 1;
    controlsSwapped = false;
    cameraRoll = 0;
    targetRoll = 0;
    scaleMode = 0;
    cameraZoom = 1.12;
    targetZoom = 1.12;
    camX = level.spawn.x + 120;
    camY = level.spawn.y - 40;
    mirrorSide = "top";
    blinkState = "a";
    eyeOpen = 1;
    eyeTargetOpen = 1;
    finaleCracked = false;
    seamProgress = 0;
    seamOpen = false;
    moralTint = 0;
    activeCheckpoint = null;
    crackShards = [];
    particles = [];
    ripples = [];
    chunks = [];
    iris.active = false;
    chromaPulse = 0;

    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = false;
    player.coyote = 0;
    player.hasShard = false;
    player.squashX = 1;
    player.squashY = 1;
    player.shockTimer = 0;
    resetScarf();

    elHudNum.textContent = level.roman;
    elHudTitle.textContent = level.title;
    elHudSub.textContent = level.sub;
    elWhisperText.textContent = level.whisper;
    elBtnPhase.style.visibility = ["invert", "gravity", "mirror", "scale"].includes(level.mechanic) ? "visible" : "hidden";
    echoHistory = [];
    echoGrace = 1.6;

    LimenAudio.setMood(level.mood || "clarity");
    syncHudTheme();
    buildDots();
    if (showFlash) flashChapter(level);
  }

  function startGame(startIdx = 0) {
    LimenAudio.unlock();
    stats = { shifts: 0, lies: 0, deaths: 0 };
    completed.clear();
    runStartAt = performance.now();
    elTitleScreen.classList.add("hidden");
    elEndingScreen.classList.add("hidden");
    elHud.classList.remove("hidden");
    elWhisper.classList.remove("hidden");
    gameState = "playing";
    loadThreshold(startIdx, true);
  }

  function showEnding() {
    gameState = "ending";
    completed.add(window.THRESHOLDS.length - 1);
    LimenAudio.setMood("dawn");
    LimenAudio.dawnResolve();
    const sec = Math.max(1, Math.floor((performance.now() - runStartAt) / 1000));
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    document.getElementById("stat-shifts").textContent = String(stats.shifts);
    document.getElementById("stat-deaths").textContent = String(stats.deaths);
    document.getElementById("stat-lies").textContent = String(stats.lies);
    document.getElementById("stat-time").textContent = `${mm}:${ss}`;
    const prof = stats.deaths <= 2 ? "SEER OF THE UNSEEN"
      : stats.deaths >= 12 ? "FEARLESS STUBBORN SOUL"
        : stats.lies >= 3 ? "QUESTIONER OF SHADOWS"
          : "ARCHITECT OF PERCEPTION";
    document.getElementById("ending-profile").textContent = prof;
    elHud.classList.add("hidden");
    elWhisper.classList.add("hidden");
    elEndingScreen.classList.remove("hidden");
    buildDots();
  }

  // FX Helpers
  function triggerIris(color, toDark) {
    iris.active = true;
    iris.x = player.x;
    iris.y = player.y;
    iris.r = 12;
    iris.maxR = 2100;
    iris.color = color;
    iris.toDark = toDark;
    iris.fromInvert = !toDark;
  }

  function addRipple(x, y, color = "#e0a63b", maxR = 72) {
    ripples.push({ x, y, r: 6, maxR, alpha: 0.72, color });
  }

  function addBurst(x, y, color, count = 14, speed = 150, life = 0.65) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.8) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: 2 + Math.random() * 3.5,
        color,
        life: life * (0.65 + Math.random() * 0.55),
        maxLife: life
      });
    }
  }

  function addRockChunks(x, y, w, color, count = 14) {
    for (let i = 0; i < count; i++) {
      chunks.push({
        x: x + Math.random() * w,
        y: y + Math.random() * 14,
        vx: (Math.random() - 0.5) * 180,
        vy: -40 - Math.random() * 120,
        size: 6 + Math.random() * 10,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 8,
        color,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4
      });
    }
  }

  function triggerShake(mag = 6, dur = 0.22) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function spawnPorcelainCrack() {
    crackShards = [];
    for (let i = 0; i < 38; i++) {
      const x = Math.random() * WW;
      const y = Math.random() * WH;
      const ang = Math.atan2(y - WH / 2, x - WW / 2);
      const sp = 150 + Math.random() * 340;
      crackShards.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 40,
        rot: Math.random() * 6,
        vrot: (Math.random() - 0.5) * 6,
        size: 30 + Math.random() * 66,
        life: 1.5 + Math.random() * 0.8,
        maxLife: 2.2
      });
    }
  }

  // Perception Shift
  function triggerPerceptionShift() {
    if (gameState !== "playing" || !level) return;
    stats.shifts++;
    chromaPulse = 1.0;

    if (level.mechanic === "invert") {
      inverted = !inverted;
      LimenAudio.flip(inverted);
      LimenAudio.setMood(inverted ? "verity" : "clarity");
      triggerIris(inverted ? "#131726" : "#f2ede3", inverted);
      addRipple(player.x, player.y, inverted ? "#e0a63b" : "#5cc8c8", 145);
      addBurst(player.x, player.y, inverted ? "#e0a63b" : "#1d2228", 16, 170, 0.55);
      triggerShake(4.5, 0.16);
      nudgeOutOfSolid();
      syncHudTheme();
    } else if (level.mechanic === "gravity") {
      gravDir = -gravDir;
      targetRoll = gravDir === 1 ? 0 : Math.PI;
      player.vy *= 0.2;
      LimenAudio.gravityRoll();
      LimenAudio.setMood(gravDir === -1 ? "tension" : "verity");
      addRipple(player.x, player.y, "#e35d6a", 125);
      addBurst(player.x, player.y, "#f2ede3", 14, 150, 0.55);
      triggerShake(5, 0.18);
      if (gravDir === -1) showToast("Which way is down?", 2100);
      syncHudTheme();
    } else if (level.mechanic === "mirror") {
      const mY = level.mirrorY;
      mirrorSide = mirrorSide === "top" ? "bottom" : "top";
      gravDir = mirrorSide === "top" ? 1 : -1;
      const dist = Math.abs(player.y - mY);
      player.y = mirrorSide === "top" ? mY - Math.max(player.h * 0.6 + 6, dist) : mY + Math.max(player.h * 0.6 + 6, dist);
      player.vy = 0;
      LimenAudio.mirrorSplash();
      LimenAudio.setMood(mirrorSide === "top" ? "clarity" : "mirror");
      addRipple(player.x, mY, "#5cc8c8", 190);
      addBurst(player.x, mY, "#dffafa", 22, 190, 0.65);
      triggerShake(4.5, 0.15);
      syncHudTheme();
    } else if (level.mechanic === "scale") {
      scaleMode = scaleMode === 0 ? 1 : 0;
      targetZoom = scaleMode === 0 ? 1.12 : 0.72;
      LimenAudio.scaleZoom(scaleMode === 1);
      LimenAudio.setMood(scaleMode === 1 ? "verity" : "clarity");
      addRipple(player.x, player.y, "#e0a63b", 160);
      showToast(scaleMode === 1 ? "The canyon shrinks." : "The tunnel opens.", 2100);
      syncHudTheme();
    } else if (level.mechanic === "finale" && finaleCracked && !seamOpen) {
      openFinaleSeam();
    }
  }

  function platformHostsCheckpoint(p) {
    if (!level || !level.checkpoints) return false;
    for (const cp of level.checkpoints) {
      if (cp.x >= p.x - 4 && cp.x <= p.x + p.w + 4 && cp.y >= p.y - 60 && cp.y <= p.y + 8) {
        return true;
      }
    }
    return false;
  }

  function isPlatformSolid(p) {
    if (p.broken) return false;
    if (level.mechanic === "invert") {
      if (platformHostsCheckpoint(p)) return true; // Checkpoint blocks NEVER vanish on inversion!
      if (p.phase === "a") return !inverted;
      if (p.phase === "b") return inverted;
      return true;
    }
    if (level.mechanic === "mirror") return p.world === mirrorSide;
    if (level.mechanic === "blink") return p.blink ? p.blink === blinkState : true;
    return true;
  }

  // Fair inset spike hitbox so empty corner air never kills unfairly!
  function hazardHitbox(hz) {
    const amt = hz.popUp ? (hz.popAmt || 0) : 1;
    const insetX = Math.min(8, hz.w * 0.18);
    const bladeH = Math.max(4, hz.h * amt - 4);
    return {
      x: hz.x + insetX,
      y: hz.dir === "down" ? hz.y + 1 : hz.y + hz.h - bladeH,
      w: Math.max(6, hz.w - insetX * 2),
      h: bladeH
    };
  }

  function overlapPlayerRect(r) {
    const hw = player.w / 2;
    const hh = player.h / 2;
    return player.x + hw > r.x && player.x - hw < r.x + r.w && player.y + hh > r.y && player.y - hh < r.y + r.h;
  }

  function nudgeOutOfSolid() {
    for (const p of level.platforms) {
      if (!isPlatformSolid(p)) continue;
      if (overlapPlayerRect(p)) {
        if (player.y < p.y + p.h / 2) player.y = p.y - player.h / 2 - 1;
        else player.y = p.y + p.h + player.h / 2 + 1;
      }
    }
  }

  function openFinaleSeam() {
    if (seamOpen) return;
    seamOpen = true;
    stats.lies++;
    chromaPulse = 1.0;
    LimenAudio.dawnResolve();
    triggerShake(9, 0.35);
    addRipple(600, 440, "#fff2c6", 340);
    addBurst(600, 440, "#fff3d0", 36, 260, 1.0);
    showToast("See.", 2600);
  }

  function respawn(msg) {
    stats.deaths++;
    elDeathsCount.textContent = String(stats.deaths);
    if (msg) showToast(msg, 2100);
    LimenAudio.deathSnap();
    hitstop = 0.055;
    chromaPulse = 0.95;
    triggerShake(8.5, 0.25);
    addBurst(player.x, player.y, "#e35d6a", 22, 200, 0.65);
    player.shockTimer = 0.6;

    chunks = [];
    ripples = [];
    echoHistory = [];
    echoGrace = 1.6;
    // Reset dynamic traps & crumbling tiles so every try feels fair and crisp!
    resetDynamicLevelEntities();

    if (activeCheckpoint) {
      player.x = activeCheckpoint.x;
      player.y = activeCheckpoint.y;
      if (activeCheckpoint.world) {
        mirrorSide = activeCheckpoint.world;
        gravDir = mirrorSide === "top" ? 1 : -1;
      }
    } else {
      player.x = level.spawn.x;
      player.y = level.spawn.y;
      if (level.mechanic === "gravity") { gravDir = 1; targetRoll = 0; }
      if (level.mechanic === "mirror") { mirrorSide = "top"; gravDir = 1; }
      if (level.mechanic === "echo") controlsSwapped = false;
    }

    if (level.mechanic === "blink") blinkState = "a";
    player.vx = 0;
    player.vy = 0;
    resetScarf();
    syncHudTheme();
  }

  // =========================================================================
  // Update Simulation
  // =========================================================================
  function update(dt) {
    time += dt;

    if (gameState === "title" || gameState === "ending") {
      updateMotes(dt);
      return;
    }

    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      return;
    }

    // Smooth Silksong Follow Camera with facing look-ahead!
    const lookAhead = player.facing * 75;
    const desiredCamX = Math.max(260, Math.min(WW - 260, player.x + lookAhead));
    const desiredCamY = Math.max(210, Math.min(WH - 190, player.y - 36));
    camX += (desiredCamX - camX) * Math.min(1, dt * 4.2);
    camY += (desiredCamY - camY) * Math.min(1, dt * 3.8);

    cameraRoll += (targetRoll - cameraRoll) * Math.min(1, dt * 6.5);
    cameraZoom += (targetZoom - cameraZoom) * Math.min(1, dt * 5.2);
    eyeOpen += (eyeTargetOpen - eyeOpen) * Math.min(1, dt * 16);
    if (eyeTargetOpen === 0 && eyeOpen < 0.12) eyeTargetOpen = 1;
    if (chromaPulse > 0) chromaPulse = Math.max(0, chromaPulse - dt * 2.8);
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }
    if (iris.active) {
      // Punchy cinematic sweep: readable near the Traveler, then rushes to the edges!
      iris.r += dt * (860 + iris.r * 2.15);
      if (iris.r >= iris.maxR) iris.active = false;
    }

    updateMotes(dt);
    updateParticlesAndRipples(dt);
    updateChunksAndCrackShards(dt);

    if (gameState !== "playing" || !level) return;

    // Update Moving 2.5D Platforms
    for (const p of level.platforms) {
      if (p.moveX) {
        const prevX = p.x;
        p.x = p.origX + Math.sin(time * (p.moveSpeed || 1.5)) * p.moveX;
        const dx = p.x - prevX;
        if (player.grounded && overlapPlayerRect({ x: p.x, y: p.y - 4, w: p.w, h: p.h + 8 })) {
          player.x += dx;
        }
      }
      if (p.moveY) {
        const prevY = p.y;
        p.y = p.origY + Math.sin(time * (p.moveSpeed || 1.8)) * p.moveY;
        const dy = p.y - prevY;
        if (player.grounded && overlapPlayerRect({ x: p.x, y: p.y - 4, w: p.w, h: p.h + 8 })) {
          player.y += dy;
        }
      }
      // Crumbling tiles countdown!
      if (p.crumbling && !p.broken) {
        p.crumbleTimer += dt;
        if (Math.random() < 0.35) {
          chunks.push({
            x: p.x + Math.random() * p.w, y: p.y + p.h,
            vx: (Math.random() - 0.5) * 40, vy: 20 + Math.random() * 60,
            size: 3 + Math.random() * 4, rot: 0, vrot: 4,
            color: isLightBg() ? "#1f242c" : "#dfd7c8", life: 0.45, maxLife: 0.45
          });
        }
        if (p.crumbleTimer >= 0.38) {
          p.broken = true;
          LimenAudio.crumbleBreak();
          triggerShake(4.5, 0.16);
          addRockChunks(p.x, p.y, p.w, isLightBg() ? "#1f242c" : "#ebe5d8", 16);
        }
      }
    }

    // Player expressive blink & shock timers
    if (player.shockTimer > 0) player.shockTimer = Math.max(0, player.shockTimer - dt);
    player.blinkTimer -= dt;
    if (player.blinkTimer <= 0) {
      player.blinking = !player.blinking;
      player.blinkTimer = player.blinking ? 0.11 : (2.2 + Math.random() * 2.5);
    }

    // Squash & stretch elastic return
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

    // Input (Threshold VIII Echoes swaps A <-> D across the Mirror Veil!)
    let moveX = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;
    if (controlsSwapped) moveX = -moveX;

    const jumpHeld = keys.has("Space") || keys.has("KeyW") || keys.has("ArrowUp");
    if (jumpHeld && !lastJumpHeld) jumpBuffer = 0.13;
    lastJumpHeld = jumpHeld;
    if (jumpBuffer > 0) jumpBuffer = Math.max(0, jumpBuffer - dt);
    if (player.coyote > 0) player.coyote = Math.max(0, player.coyote - dt);

    const isMacro = level.mechanic === "scale" && scaleMode === 1;
    const runSpeed = isMacro ? 475 : 325;
    const gravity = isMacro ? 910 : 1480;
    const jumpPower = isMacro ? 695 : 625;

    const targetVx = moveX * runSpeed;
    player.vx += (targetVx - player.vx) * Math.min(1, dt * (player.grounded ? 18 : 11));
    if (Math.abs(moveX) > 0.1) player.facing = moveX > 0 ? 1 : -1;
    if (player.grounded && Math.abs(player.vx) > 25) player.stride += dt * Math.abs(player.vx) * 0.048;

    if (jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -jumpPower * gravDir;
      player.grounded = false;
      player.coyote = 0;
      jumpBuffer = 0;
      player.squashX = 0.72;
      player.squashY = 1.34;
      LimenAudio.jump();
      addRipple(player.x, player.y + (player.h / 2) * gravDir, "#f2ede3", 38);
      addBurst(player.x, player.y + (player.h / 2) * gravDir, "#f2ede3", 7, 95, 0.42);
      if (level.mechanic === "blink") {
        blinkState = blinkState === "a" ? "b" : "a";
        eyeTargetOpen = 0;
        chromaPulse = 0.55;
        LimenAudio.blinkSwap();
        triggerShake(3.5, 0.12);
      }
    }

    if (!jumpHeld && player.vy * gravDir < -180) {
      player.vy *= Math.pow(0.55, dt * 15);
    }

    player.vy += gravity * gravDir * dt;
    player.vy = Math.max(-940, Math.min(940, player.vy));

    // Move & Collide X
    player.x += player.vx * dt;
    player.x = Math.max(24, Math.min(WW - 24, player.x));
    for (const p of level.platforms) {
      if (!isPlatformSolid(p)) continue;
      if (overlapPlayerRect(p)) {
        if (player.vx > 0) player.x = p.x - player.w / 2;
        else if (player.vx < 0) player.x = p.x + p.w + player.w / 2;
        player.vx = 0;
      }
    }
    if (level.fallingBlocks) {
      for (const fb of level.fallingBlocks) {
        if (fb.gone || !overlapPlayerRect(fb)) continue;
        if (fb.landed && player.grounded && Math.abs(player.vx) > 5) {
          const pushDir = player.vx > 0 ? 1 : -1;
          const nextX = Math.max(28, Math.min(WW - fb.w - 28, fb.x + pushDir * 155 * dt));
          let blocked = false;
          for (const p of level.platforms) {
            if (!isPlatformSolid(p)) continue;
            if (nextX + fb.w > p.x && nextX < p.x + p.w && fb.y + fb.h > p.y + 4 && fb.y < p.y + p.h - 4) {
              blocked = true;
              break;
            }
          }
          if (!blocked) {
            for (const other of level.fallingBlocks) {
              if (other === fb || other.gone) continue;
              if (nextX + fb.w > other.x && nextX < other.x + other.w && fb.y + fb.h > other.y + 4 && fb.y < other.y + other.h - 4) {
                blocked = true;
                break;
              }
            }
          }
          if (!blocked) {
            fb.x = nextX;
            LimenAudio.boxSlide();
            if (Math.random() < 0.35) {
              addBurst(pushDir > 0 ? fb.x : fb.x + fb.w, fb.y + fb.h - 2, "#e0d5be", 1, 55, 0.28);
            }
          }
        }
        if (player.vx > 0) player.x = fb.x - player.w / 2;
        else if (player.vx < 0) player.x = fb.x + fb.w + player.w / 2;
        player.vx *= fb.landed ? 0.45 : 0;
      }
    }

    // Move & Collide Y
    const wasGrounded = player.grounded;
    const prevVy = player.vy;
    player.grounded = false;
    player.y += player.vy * dt;
    const solidBodies = [
      ...level.platforms.filter((p) => isPlatformSolid(p)),
      ...(level.fallingBlocks ? level.fallingBlocks.filter((fb) => fb.landed && !fb.gone) : [])
    ];
    for (const p of solidBodies) {
      if (overlapPlayerRect(p)) {
        if (player.vy * gravDir > 0) {
          if (gravDir === 1) player.y = p.y - player.h / 2;
          else player.y = p.y + p.h + player.h / 2;
          player.grounded = true;
          player.coyote = 0.12;
          if (!wasGrounded && Math.abs(prevVy) > 120) {
            const str = Math.min(1.4, Math.abs(prevVy) / 560);
            player.squashX = 1 + 0.3 * str;
            player.squashY = 1 - 0.26 * str;
            LimenAudio.land(str);
            addRipple(player.x, player.y + (player.h / 2) * gravDir, "#e0a63b", 46 * str);
            addBurst(player.x, player.y + (player.h / 2) * gravDir, "#f2ede3", 6, 85, 0.38);
          }
          if (p.fakeBridge) {
            p.broken = true;
            stats.lies++;
            LimenAudio.porcelainCrack();
            chromaPulse = 0.9;
            triggerShake(7.5, 0.26);
            addRockChunks(p.x, p.y, p.w, "#d9c291", 22);
            showToast("Which side was lying?", 2300);
          }
          if (p.crumble && !p.crumbling) {
            p.crumbling = true;
            LimenAudio.crumbleWarn();
            player.shockTimer = 0.4;
            triggerShake(2.5, 0.18);
          }
        } else {
          if (gravDir === 1) player.y = p.y + p.h + player.h / 2;
          else player.y = p.y - player.h / 2;
        }
        player.vy = 0;
      }
    }

    if (player.grounded && Math.abs(player.vx) > 45) {
      LimenAudio.step(level.mechanic === "mirror" && mirrorSide === "bottom");
    }

    if (player.y > WH + 140 || player.y < -140) {
      respawn(level.mechanic === "mirror" ? "The glass holds what the light hides." : "");
      return;
    }

    // Update Mirror Veil control swap (with subtle hysteresis band so holding A/D never buzz-flips!)
    if (level.swapVeilX !== undefined) {
      const wantSwap = controlsSwapped
        ? player.x >= level.swapVeilX - 12
        : player.x > level.swapVeilX + 12;
      if (wantSwap !== controlsSwapped) {
        controlsSwapped = wantSwap;
        LimenAudio.controlFlip();
        chromaPulse = 0.7;
        addRipple(level.swapVeilX, player.y, "#e35d6a", 120);
        showToast(controlsSwapped ? "Left and right traded places." : "Balance restored.", 2200);
      }
    }

    // Falling Monolith Traps & Pushable Climbing Boxes (swept solid-only collision!)
    if (level.fallingBlocks) {
      for (const fb of level.fallingBlocks) {
        if (fb.gone) continue;
        if (!fb.falling && !fb.landed && fb.triggerDist > 0 && Math.abs(player.x - fb.triggerX) < fb.triggerDist) {
          fb.falling = true;
          fb.vy = 60;
          LimenAudio.blockFall();
          player.shockTimer = 0.5;
        }
        if (fb.falling) {
          const prevBottom = fb.y + fb.h;
          fb.vy += 1750 * dt;
          fb.y += fb.vy * dt;
          const nextBottom = fb.y + fb.h;
          for (const p of level.platforms) {
            if (!isPlatformSolid(p)) continue;
            if (fb.x + fb.w > p.x + 2 && fb.x < p.x + p.w - 2 && prevBottom <= p.y + 12 && nextBottom >= p.y && fb.vy >= 0) {
              fb.y = p.y - fb.h;
              fb.vy = 0;
              fb.falling = false;
              fb.landed = true;
              LimenAudio.blockImpact();
              triggerShake(6.5, 0.24);
              addBurst(fb.x + fb.w / 2, fb.y + fb.h, "#d8cfbd", 16, 160, 0.5);
              break;
            }
          }
          if (fb.falling && fb.y < WH + 220 && overlapPlayerRect(fb)) {
            respawn("Look up next time.");
            return;
          }
          if (fb.falling && fb.y >= WH + 220) {
            fb.falling = false;
            fb.vy = 0;
            fb.gone = true;
          }
        } else if (fb.landed) {
          let supported = false;
          for (const p of level.platforms) {
            if (!isPlatformSolid(p)) continue;
            if (fb.x + fb.w > p.x + 4 && fb.x < p.x + p.w - 4 && Math.abs((fb.y + fb.h) - p.y) <= 6) {
              supported = true;
              break;
            }
          }
          if (!supported && fb.y < WH + 220) {
            fb.landed = false;
            fb.falling = true;
            fb.vy = 40;
          }
        }
      }
    }

    // Hazards (including Pop-Up Spring Spikes & Blinking Spikes!)
    if (level.hazards) {
      for (const hz of level.hazards) {
        if (hz.finaleOnly && !finaleCracked) continue;
        if (hz.world && hz.world !== mirrorSide) continue;
        if (hz.blink && hz.blink !== blinkState) continue;
        if (hz.popUp) {
          const cx = hz.x + hz.w / 2;
          const cy = hz.y + hz.h / 2;
          const dist = Math.hypot(player.x - cx, player.y - cy);
          if (!hz.triggered && dist < (hz.triggerDist || 90)) {
            hz.triggered = true;
            hz.retractTimer = 1.65;
            LimenAudio.spikePop();
            player.shockTimer = 0.45;
            addBurst(cx, cy, "#e35d6a", 8, 120, 0.35);
          } else if (hz.triggered) {
            hz.retractTimer = Math.max(0, (hz.retractTimer || 0) - dt);
            if (hz.retractTimer <= 0 && dist > (hz.triggerDist || 90) + 28) {
              hz.triggered = false;
            }
          }
          hz.popAmt += ((hz.triggered ? 1 : 0) - (hz.popAmt || 0)) * Math.min(1, dt * (hz.triggered ? 18 : 6));
          if (!hz.triggered || hz.popAmt < 0.45) continue;
        }
        if (overlapPlayerRect(hazardHitbox(hz))) {
          respawn(hz.popUp ? "A step too soon." : "Sharp lesson.");
          return;
        }
      }
    }

    // Checkpoints (stone braziers that ignite!)
    if (level.checkpoints) {
      for (const cp of level.checkpoints) {
        if (cp.lit) continue;
        if (cp.world && cp.world !== mirrorSide) continue;
        if (Math.hypot(player.x - cp.x, player.y - cp.y) < 42) {
          cp.lit = true;
          activeCheckpoint = { x: cp.x, y: cp.y - 10, world: cp.world };
          LimenAudio.checkpointLit();
          addRipple(cp.x, cp.y, "#e0a63b", 90);
          addBurst(cp.x, cp.y, "#ffe7a0", 16, 130, 0.65);
          showToast("Checkpoint lit.", 1400);
        }
      }
    }

    // Shards
    if (level.shards) {
      for (const sh of level.shards) {
        if (sh.taken) continue;
        if (level.mechanic === "invert" && sh.phase && ((sh.phase === "a" && inverted) || (sh.phase === "b" && !inverted))) continue;
        if (level.mechanic === "mirror" && sh.world && sh.world !== mirrorSide) continue;
        if (Math.hypot(player.x - sh.x, player.y - sh.y) < 36) {
          sh.taken = true;
          player.hasShard = true;
          LimenAudio.shardPickup();
          addRipple(sh.x, sh.y, "#e0a63b", 98);
          addBurst(sh.x, sh.y, "#ffe7a0", 22, 180, 0.72);
          showToast("Shard claimed — the arch opens.", 1900);
        }
      }
    }

    // Threshold IV Moral Zones
    if (level.mechanic === "morality" && level.moralZones) {
      let targetMoral = 0;
      for (const mz of level.moralZones) {
        if (player.x > mz.x && player.x < mz.x + mz.w && player.y > mz.y && player.y < mz.y + mz.h) {
          if (mz.kind === "lie") {
            targetMoral = -1;
            LimenAudio.setMood("tension");
          } else {
            targetMoral = 1;
            LimenAudio.heartbeat();
            LimenAudio.setMood("clarity");
          }
        }
      }
      moralTint += (targetMoral - moralTint) * Math.min(1, dt * 3.5);
    }

    // Delayed Echo Self (only starts stalking AFTER you actually move horizontally away from spawn!)
    if (level.hasEchoSelf) {
      const originX = activeCheckpoint ? activeCheckpoint.x : level.spawn.x;
      const movedAway = Math.abs(player.x - originX) > 28 || echoHistory.length > 0;
      if (movedAway) {
        if (echoGrace > 0) echoGrace = Math.max(0, echoGrace - dt);
        echoHistory.push({ x: player.x, y: player.y, facing: player.facing, t: time });
        while (echoHistory.length > 0 && time - echoHistory[0].t > 1.18) {
          echoHistory.shift();
        }
        if (echoGrace <= 0 && echoHistory.length > 6) {
          const gh = echoHistory[0];
          const ghostMoved = Math.abs(gh.x - originX) > 30;
          if (ghostMoved && time - gh.t >= 0.95 && Math.hypot(player.x - gh.x, player.y - gh.y) < 20) {
            respawn("Caught by your own past.");
            return;
          }
        }
      }
    }

    // Fake Goal (with Counter Rewind twist in Threshold XIX!)
    if (level.fakeGoal) {
      const fg = level.fakeGoal;
      const sameWorld = !fg.world || fg.world === mirrorSide;
      if (sameWorld && Math.hypot(player.x - fg.x, player.y - fg.y) < 42) {
        stats.lies++;
        if (level.twistCounter) {
          const firstReveal = !level._realExitRevealed;
          level._realExitRevealed = true;
          LimenAudio.twistGlitch();
          elHudNum.textContent = "I";
          chromaPulse = 1.0;
          triggerShake(9, 0.35);
          if (firstReveal) {
            addRipple(level.goal.x, level.goal.y, "#ffe7a0", 160);
            addBurst(level.goal.x, level.goal.y, "#ffe7a0", 26, 200, 0.9);
            elWhisperText.textContent = "THAT 'FINISH' WAS A LIE  ·  CHECK THE TOP RIGHT";
            showToast("Counter rewound. Look up — the real exit appeared.", 2800);
          } else {
            showToast("Counter rewound. That exit was a lie.", 2600);
          }
          setTimeout(() => { if (level && level.twistCounter) elHudNum.textContent = level.roman; }, 1800);
          player.x = level.spawn.x;
          player.y = level.spawn.y;
          player.vx = 0; player.vy = 0;
          resetScarf();
          return;
        }
        respawn(level.mechanic === "morality" ? "You only called it right because it shone." : "A polished cage is still a cage.");
        return;
      }
    }

    // Fleeing / Dodging Exit Arch (Trap Adventure 2!)
    if (level.goal && level.goal.dodgeToX && !level._goalDodged) {
      if (Math.hypot(player.x - level.goal.x, player.y - level.goal.y) < 92) {
        level._goalDodged = true;
        stats.lies++;
        LimenAudio.archDodge();
        addBurst(level.goal.x, level.goal.y, "#ffe7a0", 16, 160, 0.55);
        level.goal.x = level.goal.dodgeToX;
        addRipple(level.goal.x, level.goal.y, "#ffe7a0", 85);
        showToast("Not so fast.", 1800);
      }
    }

    // Threshold X Finale Choreography
    if (level.mechanic === "finale") {
      if (!finaleCracked && Math.hypot(player.x - level.wakeArch.x, player.y - level.wakeArch.y) < 64) {
        finaleCracked = true;
        stats.lies++;
        chromaPulse = 1.0;
        LimenAudio.porcelainCrack();
        LimenAudio.setMood("verity");
        spawnPorcelainCrack();
        triggerShake(11, 0.42);
        player.x = 600;
        player.y = 490;
        player.vx = 0;
        resetScarf();
        elBtnPhase.style.visibility = "visible";
        elWhisperText.textContent = "LOOK BETWEEN THE DOORS  ·  OR PRESS SHIFT / E";
        showToast("The room broke open.", 2500);
        syncHudTheme();
        return;
      }
      if (finaleCracked && !seamOpen) {
        if (Math.hypot(player.x - level.leftArch.x, player.y - level.leftArch.y) < 42) {
          stats.lies++;
          LimenAudio.lieSting();
          addBurst(level.leftArch.x, level.leftArch.y, "#e0a63b", 18, 160, 0.65);
          player.x = 600;
          seamProgress = Math.max(seamProgress, 0.55);
          showToast("Neither answer breaks the frame.", 2300);
        } else if (Math.hypot(player.x - level.rightArch.x, player.y - level.rightArch.y) < 42) {
          stats.lies++;
          LimenAudio.lieSting();
          addBurst(level.rightArch.x, level.rightArch.y, "#e35d6a", 18, 160, 0.65);
          player.x = 600;
          seamProgress = Math.max(seamProgress, 0.55);
          showToast("Stand between them.", 2300);
        } else if (Math.abs(player.x - 600) < 92 && Math.abs(player.vx) < 60) {
          seamProgress = Math.min(1, seamProgress + dt * 0.72);
          if (seamProgress >= 1) openFinaleSeam();
        }
      }
    }

    // Real Goal Arch
    const g = level.goal;
    const goalVisible = isGoalRevealed(g);
    const sameWorld = !g.world || g.world === mirrorSide;
    if (goalVisible && sameWorld && Math.hypot(player.x - g.x, player.y - g.y) < 44) {
      if (level.requiresShard && !player.hasShard) {
        showToast("Find the glowing Shard first.", 1800);
        player.vx = -player.facing * 200;
        return;
      }
      completeThreshold();
    }

    updateScarf(dt);
  }

  function completeThreshold() {
    completed.add(tIndex);
    if (tIndex + 1 < window.THRESHOLDS.length && tIndex + 1 > unlockedMax) {
      unlockedMax = tIndex + 1;
      try { localStorage.setItem("limen_unlocked_max", String(unlockedMax)); } catch (e) {}
    }
    syncTitleEnterLabel();
    addRipple(level.goal.x, level.goal.y, "#ffe7a0", 210);
    addBurst(level.goal.x, level.goal.y, "#ffe7a0", 30, 220, 0.9);
    if (tIndex >= window.THRESHOLDS.length - 1) {
      showEnding();
      return;
    }
    LimenAudio.thresholdClear();
    gameState = "transition";
    setTimeout(() => {
      gameState = "playing";
      loadThreshold(tIndex + 1, true);
    }, 680);
  }

  function updateScarf(dt) {
    if (!player.scarf.length) return;
    player.scarf[0].x = player.x - player.facing * 6;
    player.scarf[0].y = player.y - 6 * gravDir;
    for (let i = 1; i < player.scarf.length; i++) {
      const prev = player.scarf[i - 1];
      const cur = player.scarf[i];
      cur.x -= player.facing * 26 * dt;
      cur.y += (Math.sin(time * 6 + i * 0.65) * 24 + 16 * gravDir) * dt;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const rest = 5.4;
      if (d > rest) {
        cur.x = prev.x + (dx / d) * rest;
        cur.y = prev.y + (dy / d) * rest;
      }
    }
  }

  function updateMotes(dt) {
    for (const m of motes) {
      m.x += m.vx * dt * (0.6 + m.layer * 0.35);
      m.y += m.vy * dt * (0.6 + m.layer * 0.35);
      if (m.y < -12) m.y = WH + 12;
      if (m.x < -12) m.x = WW + 12;
      if (m.x > WW + 12) m.x = -12;
    }
  }

  function updateParticlesAndRipples(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 6) + 18 * dt;
      r.alpha -= dt * 1.15;
      if (r.alpha <= 0 || r.r >= r.maxR) ripples.splice(i, 1);
    }
  }

  function updateChunksAndCrackShards(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i];
      c.life -= dt;
      if (c.life <= 0) { chunks.splice(i, 1); continue; }
      c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 620 * dt; c.rot += c.vrot * dt;
    }
    for (let i = crackShards.length - 1; i >= 0; i--) {
      const s = crackShards[i];
      s.life -= dt;
      if (s.life <= 0) { crackShards.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 380 * dt; s.rot += s.vrot * dt;
    }
  }

  // =========================================================================
  // 2.5D RENDERING
  // =========================================================================
  function computeCameraFrame() {
    let sx = 0, sy = 0;
    if (shakeTime > 0) {
      sx = (Math.random() - 0.5) * shakeMag * 2;
      sy = (Math.random() - 0.5) * shakeMag * 2;
    }
    const swayX = Math.sin(time * 0.42) * 2.5;
    const swayY = Math.cos(time * 0.36) * 2;
    return {
      sx, sy, swayX, swayY,
      tx: vw / 2 + sx + swayX,
      ty: vh / 2 + sy + swayY,
      totalScale: baseScale * cameraZoom
    };
  }

  function renderWorldPass(cam) {
    const light = isLightBg();

    // Rich Sky Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, vh);
    if (gameState === "title") {
      bgGrad.addColorStop(0, "#0f1324");
      bgGrad.addColorStop(0.55, "#1f2438");
      bgGrad.addColorStop(1, "#352c2b");
    } else if (level && level.mechanic === "mirror") {
      bgGrad.addColorStop(0, "#efe8db");
      bgGrad.addColorStop(0.49, "#d6ccb8");
      bgGrad.addColorStop(0.51, "#121728");
      bgGrad.addColorStop(1, "#0a0d17");
    } else if (level && level.mechanic === "finale" && seamOpen) {
      bgGrad.addColorStop(0, "#171f36");
      bgGrad.addColorStop(1, "#f0c988");
    } else if (light) {
      bgGrad.addColorStop(0, "#f7f1e6");
      bgGrad.addColorStop(0.65, "#ebe1cf");
      bgGrad.addColorStop(1, "#d5c9b4");
    } else {
      bgGrad.addColorStop(0, "#0e1220");
      bgGrad.addColorStop(0.65, "#181e30");
      bgGrad.addColorStop(1, "#242230");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, vw, vh);

    if (level && level.mechanic === "morality" && Math.abs(moralTint) > 0.02) {
      ctx.fillStyle = moralTint < 0
        ? `rgba(215, 228, 255, ${-moralTint * 0.25})`
        : `rgba(224, 150, 58, ${moralTint * 0.16})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    ctx.save();
    ctx.translate(cam.tx, cam.ty);
    ctx.rotate(cameraRoll);
    ctx.scale(cam.totalScale, cam.totalScale);

    if (gameState === "title") {
      ctx.translate(-WW / 2, -WH / 2);
      renderSilksongParallax(false, 0, 0);
      renderTitleBackdrop();
      ctx.restore();
      return;
    }

    const parX = camX - WW / 2;
    const parY = camY - WH / 2;

    // Layers 0–4: Deep Silksong Multi-Layer Scrolling Parallax Backdrop
    renderSilksongParallax(light, parX, parY);

    // Layer 5: Gameplay Plane (1.0x)
    ctx.translate(-camX, -camY);

    if (level.mechanic === "mirror") renderMirrorLake();
    if (level.mechanic === "blink") renderSkyEye();
    if (level.mechanic === "morality") renderMoralSkyEye();
    if (level.swapVeilX !== undefined) renderMirrorVeil(level.swapVeilX);

    renderInscriptions(light);

    // Subtle track rails for moving 2D platforms
    for (const p of level.platforms) {
      if (p.moveX || p.moveY) {
        ctx.save();
        ctx.strokeStyle = light ? "rgba(23,26,32,0.18)" : "rgba(224,166,59,0.22)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        if (p.moveX) {
          ctx.moveTo(p.origX - p.moveX + p.w / 2, p.y + p.h / 2);
          ctx.lineTo(p.origX + p.moveX + p.w / 2, p.y + p.h / 2);
        } else {
          ctx.moveTo(p.x + p.w / 2, p.origY - p.moveY + p.h / 2);
          ctx.lineTo(p.x + p.w / 2, p.origY + p.moveY + p.h / 2);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const p of level.platforms) renderPlatform2D(p, light);

    // Delayed Echo Self spectral clone
    if (level.hasEchoSelf && echoHistory.length > 4) {
      const gh = echoHistory[0];
      if (time - gh.t >= 0.85) {
        const saved = { x: player.x, y: player.y, facing: player.facing, vx: player.vx, scarf: player.scarf, hasShard: player.hasShard };
        player.x = gh.x; player.y = gh.y; player.facing = gh.facing; player.vx = 0; player.scarf = []; player.hasShard = false;
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(time * 8) * 0.12;
        ctx.shadowColor = "#5cc8c8";
        ctx.shadowBlur = 14;
        renderWanderer(false, true);
        ctx.restore();
        player.x = saved.x; player.y = saved.y; player.facing = saved.facing; player.vx = saved.vx; player.scarf = saved.scarf; player.hasShard = saved.hasShard;
      }
    }

    if (level.fallingBlocks) {
      for (const fb of level.fallingBlocks) renderFallingBlock2D(fb, light);
    }

    if (level.hazards) {
      for (const hz of level.hazards) {
        if (hz.finaleOnly && !finaleCracked) continue;
        if (hz.world && hz.world !== mirrorSide) continue;
        if (hz.blink && hz.blink !== blinkState) continue;
        renderHazard2D(hz);
      }
    }

    if (level.checkpoints) {
      for (const cp of level.checkpoints) renderCheckpoint(cp, light);
    }

    if (level.mechanic === "finale") {
      renderFinaleArches();
    } else {
      if (level.fakeGoal) {
        renderArch2D(level.fakeGoal.x, level.fakeGoal.y, level.fakeGoal.label, true, level.fakeGoal.world === "bottom", level.fakeGoal.style);
      }
      if (isGoalRevealed(level.goal)) {
        renderArch2D(level.goal.x, level.goal.y, level.goal.label, false, level.goal.world === "bottom", level.goal.style);
      }
    }

    if (level.shards) {
      for (const sh of level.shards) {
        if (!sh.taken) renderShard(sh);
      }
    }

    if (level.mechanic === "mirror") {
      ctx.save();
      ctx.translate(0, level.mirrorY * 2);
      ctx.scale(1, -1);
      ctx.globalAlpha = 0.28;
      renderWanderer(light, true);
      ctx.restore();
    }

    renderHeroShadow(light);
    renderWanderer(light, false);

    for (const r of ripples) {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const m of motes) {
      ctx.save();
      ctx.fillStyle = light ? `rgba(23,26,32,${m.a * 0.45})` : `rgba(242,237,227,${m.a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const c of chunks) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.8);
      ctx.restore();
    }

    for (const s of crackShards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = "#f2ede3";
      ctx.strokeStyle = "#c9922c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -s.size * 0.5);
      ctx.lineTo(s.size * 0.48, s.size * 0.35);
      ctx.lineTo(-s.size * 0.42, s.size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Layer 6: Foreground Parallax Silhouettes & Sweeping Bokeh (Silksong 1.32x depth!)
    ctx.translate(camX, camY);
    renderSilksongForeground(light, parX, parY);

    ctx.restore();
  }

  function renderTitleScreenScene() {
    // Full-bleed live animated split-polarity indie title screen matching our cover art!
    // Left half = warm alabaster light world, Right half = deep midnight dark world,
    // divided top-to-bottom by a gently breathing sweeping golden arc right through 'M' & the Drifter!
    const sway = Math.sin(time * 0.45) * (vw * 0.008);
    const arcX = (y) => {
      const t = y / vh;
      return vw * (0.481 + 0.035 * t) - vw * 0.029 * Math.sin(Math.PI * t) + sway;
    };
    const floorY = Math.round(vh * 0.725);
    const unit = Math.min(vw / 1260, vh / 1000);
    const drifterY = floorY - 22 * (unit * 3.1);
    const drifterX = arcX(drifterY);

    const drawTitleHalf = (isLight) => {
      // Sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, vh);
      if (isLight) {
        bg.addColorStop(0, "#f7f1e6");
        bg.addColorStop(0.62, "#ebe1cf");
        bg.addColorStop(1, "#d5c9b4");
      } else {
        bg.addColorStop(0, "#0c101c");
        bg.addColorStop(0.62, "#161b2c");
        bg.addColorStop(1, "#201e2c");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Subtle breathing distant astrolabe rings centered on Drifter
      ctx.save();
      ctx.translate(drifterX, floorY - 190 * unit);
      ctx.strokeStyle = isLight ? "rgba(156,103,18,0.11)" : "rgba(224,166,59,0.16)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 260 * unit, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = isLight ? "rgba(156,103,18,0.07)" : "rgba(224,166,59,0.10)";
      ctx.beginPath(); ctx.arc(0, 0, 340 * unit, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Quiet far gothic spires & viaduct arches
      ctx.fillStyle = isLight ? "rgba(162,150,130,0.22)" : "rgba(22,28,46,0.68)";
      const spireSpan = Math.max(140, vw / 8);
      for (let sx = -spireSpan * 0.5; sx < vw + spireSpan; sx += spireSpan) {
        const h = (140 + (Math.round(sx) % 3) * 55) * unit;
        ctx.beginPath();
        ctx.moveTo(sx - spireSpan * 0.45, floorY);
        ctx.lineTo(sx, floorY - h - 220 * unit);
        ctx.lineTo(sx + spireSpan * 0.45, floorY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = isLight ? "rgba(128,118,104,0.16)" : "rgba(15,19,32,0.58)";
      const pilStep = Math.max(240, vw / 4.2);
      for (let px = pilStep * 0.25; px < vw + pilStep; px += pilStep) {
        ctx.fillRect(px - 18 * unit, 0, 36 * unit, floorY);
      }

      // Soft sweeping volumetric beam
      const beam = ctx.createLinearGradient(vw * 0.1, 0, vw * 0.85, vh);
      beam.addColorStop(0, isLight ? "rgba(255,246,214,0.34)" : "rgba(130,188,242,0.12)");
      beam.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(vw * 0.12, 0); ctx.lineTo(vw * 0.36, 0);
      ctx.lineTo(vw * 0.74, vh); ctx.lineTo(vw * 0.46, vh);
      ctx.closePath(); ctx.fill();

      // Subtle swaying hanging lanterns (kept cleanly clear of title!)
      const lants = [
        [vw * 0.12, vh * 0.41, 0],
        [vw * 0.32, vh * 0.36, vh * 0.29],
        [vw * 0.69, vh * 0.35, vh * 0.29],
        [vw * 0.89, vh * 0.39, 0]
      ];
      lants.forEach(([lx, ly, yTop], i) => {
        const sw = Math.sin(time * 0.95 + i * 1.9) * 6 * unit;
        ctx.strokeStyle = isLight ? "rgba(23,26,32,0.17)" : "rgba(200,190,175,0.2)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(lx, yTop); ctx.lineTo(lx + sw, ly - 9 * unit); ctx.stroke();
        const lg = ctx.createRadialGradient(lx + sw, ly, 2, lx + sw, ly, 86 * unit);
        lg.addColorStop(0, isLight ? "rgba(255,210,110,0.34)" : "rgba(255,204,96,0.34)");
        lg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lx + sw, ly, 86 * unit, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isLight ? "rgba(42,36,28,0.5)" : "rgba(255,232,165,0.9)";
        ctx.beginPath(); ctx.arc(lx + sw, ly, 5 * unit, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isLight ? "rgba(23,26,32,0.38)" : "rgba(20,22,30,0.65)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(lx + sw - 8 * unit, ly - 8 * unit, 16 * unit, 16 * unit);
      });

      // Smooth ZERO-clutter-lines slabs (inverted between halves!)
      const drawSmooth = (x, y, w, h, phase) => {
        const solid = phase === "both" || (phase === "a" && isLight) || (phase === "b" && !isLight);
        if (solid) {
          ctx.fillStyle = isLight ? "rgba(10,12,20,0.16)" : "rgba(0,0,0,0.42)";
          ctx.fillRect(x + 3, y + h, w - 4, 10 * unit);
          const sg = ctx.createLinearGradient(0, y, 0, y + h);
          if (isLight) { sg.addColorStop(0, "#222730"); sg.addColorStop(1, "#0e1117"); }
          else { sg.addColorStop(0, "#f4eee0"); sg.addColorStop(1, "#cec4b0"); }
          ctx.fillStyle = sg;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = isLight ? "rgba(255,246,224,0.38)" : "rgba(255,255,255,0.88)";
          ctx.fillRect(x, y, w, 3.5 * unit);
          ctx.strokeStyle = isLight ? "rgba(8,10,14,0.7)" : "rgba(224,180,96,0.52)";
          ctx.lineWidth = 1.4;
          ctx.strokeRect(x, y, w, h);
          if (h <= 46 * unit) {
            ctx.strokeStyle = isLight ? "rgba(24,28,36,0.22)" : "rgba(242,237,227,0.28)";
            ctx.lineWidth = 1.1;
            for (let vx = x + 36 * unit; vx < x + w - 20 * unit; vx += 56 * unit) {
              const vl = (20 + ((Math.round(vx) * 13) % 24)) * unit;
              const vsw = Math.sin(time * 2.0 + vx * 0.02) * 3.5 * unit;
              ctx.beginPath(); ctx.moveTo(vx, y + h); ctx.quadraticCurveTo(vx + vsw * 0.5, y + h + vl * 0.5, vx + vsw, y + h + vl); ctx.stroke();
            }
          }
        } else {
          ctx.strokeStyle = isLight ? "rgba(23,26,32,0.34)" : "rgba(242,237,227,0.36)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([7, 6]);
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
          ctx.setLineDash([]);
        }
      };

      // Unified bottom monolith floor (BLACK left, WHITE right!)
      drawSmooth(0, floorY, vw, vh - floorY, "both");
      // Floating asymmetric slabs
      drawSmooth(vw * 0.11, vh * 0.555, 190 * unit, 34 * unit, "a");
      drawSmooth(vw * 0.29, vh * 0.435, 145 * unit, 30 * unit, "b");
      drawSmooth(vw * 0.62, vh * 0.565, 175 * unit, 34 * unit, "b");
      drawSmooth(vw * 0.785, vh * 0.455, 195 * unit, 36 * unit, "both");

      // Subtle concentric pulsing shockwave ripples centered on the Drifter
      const rc = isLight ? "rgba(218,164,58," : "rgba(92,200,200,";
      for (let k = 0; k < 3; k++) {
        const prog = ((time * 0.28 + k * 0.33) % 1);
        const rr = (45 + prog * 210) * unit;
        ctx.strokeStyle = rc + ((1 - prog) * 0.36).toFixed(3) + ")";
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(drifterX, drifterY, rr, 0, Math.PI * 2); ctx.stroke();
      }

      // Floating glowing golden Shard & distant arched doorway on the right side
      const shx = vw * 0.62 + 87 * unit;
      const shy = vh * 0.565 - 52 * unit + Math.sin(time * 2.6) * 6 * unit;
      ctx.save();
      ctx.translate(shx, shy);
      ctx.rotate(time * 0.65);
      ctx.shadowColor = "#ffe7a0";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffe7a0";
      ctx.beginPath();
      ctx.moveTo(0, -16 * unit); ctx.lineTo(10 * unit, 0); ctx.lineTo(0, 16 * unit); ctx.lineTo(-10 * unit, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(0, -8 * unit); ctx.lineTo(4.5 * unit, 0); ctx.lineTo(0, 8 * unit); ctx.lineTo(-4.5 * unit, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      const dx = vw * 0.785 + 97 * unit;
      const dy = vh * 0.455 - 52 * unit;
      const ap = 0.78 + Math.sin(time * 2.4) * 0.22;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.shadowColor = "#ffe7a0";
      ctx.shadowBlur = 22 * ap;
      ctx.fillStyle = `rgba(255,235,175,${0.26 * ap})`;
      ctx.strokeStyle = isLight ? "#9c6712" : "#ffe7a0";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-26 * unit, 52 * unit); ctx.lineTo(-26 * unit, -12 * unit);
      ctx.arc(0, -12 * unit, 26 * unit, Math.PI, 0, false);
      ctx.lineTo(26 * unit, 52 * unit); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Drifting ambient motes
      for (const m of motes) {
        ctx.fillStyle = isLight ? `rgba(23,26,32,${m.a * 0.35})` : `rgba(242,237,227,${m.a * 0.85})`;
        ctx.beginPath();
        ctx.arc((m.x / WW) * vw, (m.y / WH) * (floorY - 12), m.r * unit * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live animated Drifter standing RIGHT on the sweeping golden arc!
      ctx.save();
      const dScale = unit * 3.1;
      const saved = { x: player.x, y: player.y, vx: player.vx, vy: player.vy, facing: player.facing, grounded: player.grounded, squashX: player.squashX, squashY: player.squashY, blinking: player.blinking, shockTimer: player.shockTimer, hasShard: player.hasShard, scarf: player.scarf };
      player.x = 0; player.y = 0; player.vx = 0; player.vy = 0; player.facing = 1;
      player.grounded = true; player.squashX = 1; player.squashY = 1; player.blinking = false; player.shockTimer = 0; player.hasShard = false;
      player.scarf = [];
      for (let i = 0; i < 10; i++) {
        player.scarf.push({
          x: -5 - i * 6.4,
          y: -10 + Math.sin(time * 3.4 + i * 0.65) * (1.2 + i * 0.55)
        });
      }
      ctx.translate(drifterX, drifterY);
      ctx.scale(dScale, dScale);
      const prevLight = inverted;
      inverted = !isLight; // ensure renderWanderer draws pure black on light, pure white on dark
      renderWanderer(isLight, false);
      inverted = prevLight;
      ctx.restore();
      Object.assign(player, saved);

      // Iconic wide-spaced Georgia serif LIMEN title rendered INSIDE each world so the arc splits 'M'!
      ctx.save();
      const fSize = Math.round(Math.min(vw * 0.105, vh * 0.145));
      ctx.font = `400 ${fSize}px Georgia, "Times New Roman", serif`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const word = "LIMEN";
      const track = fSize * 0.34;
      const widths = [...word].map((ch) => ctx.measureText(ch).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + track * (word.length - 1);
      let tx = vw / 2 - totalW / 2;
      const ty = vh * 0.145;
      ctx.fillStyle = isLight ? "#14171e" : "#f4eee2";
      [...word].forEach((ch, idx) => {
        ctx.fillText(ch, tx, ty);
        tx += widths[idx] + track;
      });
      // Thin crisp hairline + minimal subtitle below
      ctx.strokeStyle = isLight ? "rgba(20,23,30,0.52)" : "rgba(232,186,88,0.68)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(vw / 2 - fSize * 0.85, ty + fSize * 0.56); ctx.lineTo(vw / 2 + fSize * 0.85, ty + fSize * 0.56); ctx.stroke();
      ctx.textAlign = "center";
      ctx.font = `italic ${Math.max(12, Math.round(fSize * 0.19))}px Georgia, serif`;
      ctx.fillStyle = isLight ? "rgba(58,50,38,0.85)" : "rgba(232,212,170,0.86)";
      ctx.fillText("T H R E S H O L D   O F   P E R C E P T I O N", vw / 2, ty + fSize * 0.80);
      ctx.restore();
    };

    // 1. Render full light world on the left
    drawTitleHalf(true);

    // 2. Clip & render full dark world to the right of the sweeping curved arc!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(arcX(0), 0);
    for (let y = 0; y <= vh; y += 16) ctx.lineTo(arcX(y), y);
    ctx.lineTo(vw, vh);
    ctx.lineTo(vw, 0);
    ctx.closePath();
    ctx.clip();
    drawTitleHalf(false);
    ctx.restore();

    // 3. Crisp glowing golden sweeping arc line + trailing dashed hairline + subtle cyan/rose glint!
    ctx.save();
    const traceArc = (ox = 0) => {
      ctx.beginPath();
      ctx.moveTo(arcX(0) + ox, 0);
      for (let y = 0; y <= vh; y += 16) ctx.lineTo(arcX(y) + ox, y);
    };
    ctx.strokeStyle = "rgba(232,182,74,0.34)";
    ctx.lineWidth = 14;
    traceArc(); ctx.stroke();

    ctx.strokeStyle = "#eebe52";
    ctx.shadowColor = "#e6b44c";
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3.2;
    traceArc(); ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(244,238,226,0.58)";
    ctx.lineWidth = 1.3;
    ctx.setLineDash([10, 8]);
    traceArc(11 * unit); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(92,200,200,0.34)";
    ctx.lineWidth = 1.1;
    traceArc(-4); ctx.stroke();
    ctx.strokeStyle = "rgba(227,93,106,0.32)";
    traceArc(4); ctx.stroke();
    ctx.restore();
  }

  function renderEndingScreenScene() {
    // Full-bleed live animated dawn canvas matching the split-arc indie home screen!
    // The frame that divided LIMEN has parted wide open into pale morning light,
    // leaving a calm vertical golden horizon seam behind the Drifter on a smooth monolith slab.
    const floorY = Math.round(vh * 0.755);
    const unit = Math.min(vw / 1260, vh / 1000);
    const breathe = Math.sin(time * 0.55);
    const cx = vw * 0.5;
    const drifterY = floorY - 22 * (unit * 3.0);

    // 1. Open luminous dawn sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, "#f8f1e2");
    sky.addColorStop(0.55, "#ebe2d1");
    sky.addColorStop(1, "#cfd9da");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // 2. Central radiant dawn glow & soft diagonal morning light shafts
    const glow = ctx.createRadialGradient(cx, floorY - 120 * unit, 12, cx, floorY - 120 * unit, Math.max(vw, vh) * 0.46);
    glow.addColorStop(0, "rgba(255, 246, 214, 0.92)");
    glow.addColorStop(0.36, "rgba(244, 214, 146, 0.34)");
    glow.addColorStop(1, "rgba(244, 214, 146, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, vw, floorY);

    ctx.save();
    const beam = ctx.createLinearGradient(cx - 180 * unit, 0, cx + 220 * unit, floorY);
    beam.addColorStop(0, "rgba(255, 249, 224, 0.28)");
    beam.addColorStop(1, "rgba(255, 249, 224, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 150 * unit, 0);
    ctx.lineTo(cx + 150 * unit, 0);
    ctx.lineTo(cx + 390 * unit, floorY);
    ctx.lineTo(cx - 340 * unit, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Quiet distant astrolabe rings centered on the open horizon
    ctx.save();
    ctx.translate(cx, floorY - 165 * unit);
    const ringRot = time * 0.045;
    ctx.strokeStyle = "rgba(156, 108, 28, 0.14)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 235 * unit, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(156, 108, 28, 0.08)";
    ctx.beginPath(); ctx.arc(0, 0, 325 * unit, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(156, 108, 28, 0.24)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 235 * unit, ringRot - 0.5, ringRot + 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 235 * unit, ringRot + Math.PI - 0.5, ringRot + Math.PI + 0.5); ctx.stroke();
    ctx.restore();

    // 4. Soft distant misty spires & viaduct silhouettes (kept clear beneath the ledger!)
    ctx.fillStyle = "rgba(148, 146, 134, 0.16)";
    const spireSpan = Math.max(150, vw / 8);
    for (let sx = -spireSpan * 0.4; sx < vw + spireSpan; sx += spireSpan) {
      const h = (70 + (Math.round(sx) % 3) * 34) * unit;
      ctx.beginPath();
      ctx.moveTo(sx - spireSpan * 0.48, floorY);
      ctx.lineTo(sx, floorY - h - 125 * unit);
      ctx.lineTo(sx + spireSpan * 0.48, floorY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(122, 124, 122, 0.08)";
    const pilStep = Math.max(260, vw / 4.2);
    for (let px = pilStep * 0.2; px < vw + pilStep; px += pilStep) {
      ctx.fillRect(px - 15 * unit, 0, 30 * unit, floorY);
    }

    // 5. Gentle parted dark veil wings framing the far left & right edges (the broken frame slid open!)
    const wingBase = Math.max(28, vw * 0.052) + breathe * (vw * 0.004);
    const drawWing = (isLeft) => {
      ctx.save();
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(0, 0);
        ctx.lineTo(wingBase * 1.15, 0);
        ctx.quadraticCurveTo(wingBase * 0.42, floorY * 0.52, wingBase * 0.92, floorY);
        ctx.lineTo(0, floorY);
      } else {
        ctx.moveTo(vw, 0);
        ctx.lineTo(vw - wingBase * 1.15, 0);
        ctx.quadraticCurveTo(vw - wingBase * 0.42, floorY * 0.52, vw - wingBase * 0.92, floorY);
        ctx.lineTo(vw, floorY);
      }
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, 0, 0, floorY);
      wg.addColorStop(0, "rgba(16, 20, 30, 0.88)");
      wg.addColorStop(1, "rgba(24, 28, 40, 0.94)");
      ctx.fillStyle = wg;
      ctx.fill();

      // Delicate gold hairline marking the inner seam where the frame parted
      ctx.strokeStyle = "rgba(230, 184, 90, 0.80)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(wingBase * 1.15, 0);
        ctx.quadraticCurveTo(wingBase * 0.42, floorY * 0.52, wingBase * 0.92, floorY);
      } else {
        ctx.moveTo(vw - wingBase * 1.15, 0);
        ctx.quadraticCurveTo(vw - wingBase * 0.42, floorY * 0.52, vw - wingBase * 0.92, floorY);
      }
      ctx.stroke();
      ctx.restore();
    };
    drawWing(true);
    drawWing(false);

    // 6. Quiet open threshold doorway right behind the Drifter (empty glowing opening — no lock!)
    const archW = 72 * unit;
    const archH = 195 * unit;
    const archTopY = floorY - archH;
    const pulse = 0.86 + Math.sin(time * 1.6) * 0.14;
    ctx.save();
    const portalG = ctx.createLinearGradient(0, archTopY, 0, floorY);
    portalG.addColorStop(0, `rgba(255, 248, 220, ${0.72 * pulse})`);
    portalG.addColorStop(1, `rgba(255, 232, 166, ${0.26 * pulse})`);
    ctx.fillStyle = portalG;
    ctx.beginPath();
    ctx.moveTo(cx - archW, floorY);
    ctx.lineTo(cx - archW, archTopY + archW);
    ctx.arc(cx, archTopY + archW, archW, Math.PI, 0, false);
    ctx.lineTo(cx + archW, floorY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(186, 134, 42, 0.55)";
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 252, 240, 0.82)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - archW * 0.8, floorY);
    ctx.lineTo(cx - archW * 0.8, archTopY + archW);
    ctx.arc(cx, archTopY + archW, archW * 0.8, Math.PI, 0, false);
    ctx.lineTo(cx + archW * 0.8, floorY);
    ctx.stroke();
    ctx.restore();

    // 7. Gentle slow concentric dawn ripples behind the Drifter
    for (let k = 0; k < 3; k++) {
      const prog = (time * 0.2 + k * 0.33) % 1;
      const rr = (44 + prog * 230) * unit;
      ctx.strokeStyle = `rgba(196, 144, 48, ${((1 - prog) * 0.26).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, drifterY - 12 * unit, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8. Soft drifting golden & ink dust motes floating upward in morning light
    for (const m of motes) {
      ctx.fillStyle = m.layer === 0
        ? `rgba(218, 166, 62, ${m.a * 0.72})`
        : `rgba(255, 248, 224, ${m.a * 0.9})`;
      ctx.beginPath();
      ctx.arc((m.x / WW) * vw, (m.y / WH) * (floorY - 8), m.r * unit * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9. Smooth ZERO-clutter-line monolith floor spanning bottom (where HTML actions & I–XX index rest!)
    const fg = ctx.createLinearGradient(0, floorY, 0, vh);
    fg.addColorStop(0, "#1c212b");
    fg.addColorStop(1, "#0b0e14");
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY, vw, vh - floorY);
    ctx.fillStyle = "rgba(255, 242, 206, 0.45)";
    ctx.fillRect(0, floorY, vw, 2.2 * unit);
    const lipG = ctx.createLinearGradient(cx - archW * 1.6, 0, cx + archW * 1.6, 0);
    lipG.addColorStop(0, "rgba(230, 184, 90, 0)");
    lipG.addColorStop(0.5, "rgba(238, 198, 108, 0.72)");
    lipG.addColorStop(1, "rgba(230, 184, 90, 0)");
    ctx.fillStyle = lipG;
    ctx.fillRect(cx - archW * 1.6, floorY, archW * 3.2, 2.4 * unit);

    // Subtle grounded contact shadow beneath Drifter
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 2 * unit, 44 * unit, 7 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    // 10. Live calm Drifter standing right before the open dawn threshold!
    ctx.save();
    const dScale = unit * 3.0;
    const saved = { x: player.x, y: player.y, vx: player.vx, vy: player.vy, facing: player.facing, grounded: player.grounded, squashX: player.squashX, squashY: player.squashY, blinking: player.blinking, shockTimer: player.shockTimer, hasShard: player.hasShard, scarf: player.scarf };
    player.x = 0; player.y = 0; player.vx = 0; player.vy = 0; player.facing = 1;
    player.grounded = true; player.squashX = 1; player.squashY = 1; player.blinking = false; player.shockTimer = 0; player.hasShard = false;
    player.scarf = [];
    for (let i = 0; i < 10; i++) {
      player.scarf.push({
        x: -5 - i * 6.8,
        y: -10 + Math.sin(time * 2.6 + i * 0.58) * (1.0 + i * 0.48) - i * 0.35
      });
    }
    ctx.translate(cx, drifterY);
    ctx.scale(dScale, dScale);
    const prevInv = inverted;
    inverted = false;
    renderWanderer(true, false);
    inverted = prevInv;
    ctx.restore();
    Object.assign(player, saved);

    // 11. Iconic wide-spaced Georgia serif "AWAKE" drawn straight on canvas (mirroring title "LIMEN"!)
    ctx.save();
    const fSize = Math.round(Math.min(vw * 0.088, vh * 0.12));
    ctx.font = `400 ${fSize}px Georgia, "Times New Roman", serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const word = "AWAKE";
    const track = fSize * 0.36;
    const widths = [...word].map((ch) => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + track * (word.length - 1);
    let tx = cx - totalW / 2;
    const ty = vh * 0.135;
    ctx.fillStyle = "#14171e";
    [...word].forEach((ch, idx) => {
      ctx.fillText(ch, tx, ty);
      tx += widths[idx] + track;
    });

    // Crisp hairline divider + restrained poetic line
    ctx.strokeStyle = "rgba(156, 108, 28, 0.52)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - fSize * 0.9, ty + fSize * 0.56);
    ctx.lineTo(cx + fSize * 0.9, ty + fSize * 0.56);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = `italic ${Math.max(12, Math.round(fSize * 0.18))}px Georgia, serif`;
    ctx.fillStyle = "rgba(48, 42, 34, 0.84)";
    ctx.fillText("You stopped trusting the frame.", cx, ty + fSize * 0.82);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gameState === "title") {
      renderTitleScreenScene();
      return;
    }
    if (gameState === "ending") {
      renderEndingScreenScene();
      return;
    }
    const cam = computeCameraFrame();

    // True Expanding Circular Conversion Lens!
    // Outside the circle = old polarity (light or dark). Inside the circle = NEW polarity!
    if (iris.active && level && level.mechanic === "invert") {
      const targetInvert = inverted;
      const oldInvert = iris.fromInvert;
      try {
        inverted = oldInvert;
        renderWorldPass(cam);

        const dx = (iris.x - camX) * cam.totalScale;
        const dy = (iris.y - camY) * cam.totalScale;
        const cosR = Math.cos(cameraRoll);
        const sinR = Math.sin(cameraRoll);
        const scx = cam.tx + dx * cosR - dy * sinR;
        const scy = cam.ty + dx * sinR + dy * cosR;
        const sr = Math.max(1, iris.r * cam.totalScale);

        ctx.save();
        ctx.beginPath();
        ctx.arc(scx, scy, sr, 0, Math.PI * 2);
        ctx.clip();
        inverted = targetInvert;
        renderWorldPass(cam);
        ctx.restore();

        // Crisp luminous aperture ring marking the exact conversion edge!
        const edgeCol = iris.toDark ? "#e6b44c" : "#5cc8c8";
        ctx.save();
        // Soft inner bloom along the conversion border
        ctx.strokeStyle = iris.toDark ? "rgba(230,180,76,0.34)" : "rgba(92,200,200,0.36)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(scx, scy, sr, 0, Math.PI * 2);
        ctx.stroke();

        // Sharp main rim line
        ctx.strokeStyle = edgeCol;
        ctx.shadowColor = edgeCol;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(scx, scy, sr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Subtle delicate inner trailing ripple ring
        if (sr > 28) {
          ctx.strokeStyle = iris.toDark ? "rgba(242,237,227,0.45)" : "rgba(18,24,38,0.42)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([12, 10]);
          ctx.beginPath();
          ctx.arc(scx, scy, sr - 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      } finally {
        inverted = targetInvert;
      }
    } else {
      renderWorldPass(cam);
    }

    if (chromaPulse > 0.04) {
      ctx.save();
      ctx.globalAlpha = chromaPulse * 0.14;
      ctx.fillStyle = "#5cc8c8";
      ctx.fillRect(-9 * chromaPulse, 0, vw, vh);
      ctx.fillStyle = "#e35d6a";
      ctx.fillRect(9 * chromaPulse, 0, vw, vh);
      ctx.restore();
    }
  }

  // =========================================================================
  // SILKSONG-STYLE 7-LAYER MULTI-PLANE SCROLLING PARALLAX
  // =========================================================================
  function renderSilksongParallax(light, parX, parY) {
    ctx.save();

    // LAYER 0 (0.06x) — Distant Eclipse / Astrolabe Halo
    ctx.save();
    ctx.translate(-parX * 0.06, -parY * 0.05);
    const ex = 110;
    const ey = -110;
    const halo = ctx.createRadialGradient(ex, ey, 30, ex, ey, 320);
    halo.addColorStop(0, light ? "rgba(255,244,210,0.48)" : "rgba(224,166,59,0.22)");
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(ex, ey, 320, 0, Math.PI * 2); ctx.fill();

    ctx.rotate(time * 0.025);
    ctx.strokeStyle = light ? "rgba(156,103,18,0.14)" : "rgba(224,166,59,0.18)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ex, ey, 195, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([8, 16]);
    ctx.beginPath(); ctx.arc(ex, ey, 250, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // LAYER 1 (0.14x) — Far Gothic Cathedral Spires & Mountain Ridges
    ctx.save();
    ctx.translate(-parX * 0.14, -parY * 0.1);
    ctx.fillStyle = light ? "rgba(182,170,148,0.34)" : "rgba(22,28,46,0.58)";
    ctx.beginPath();
    ctx.moveTo(-2200, 620);
    const spires = [-1500, -1180, -860, -640, -420, -210, 40, 260, 480, 710, 920, 1220, 1520];
    spires.forEach((sx, i) => {
      const h = 150 + (i % 3) * 85;
      ctx.lineTo(sx - 55, 220);
      ctx.lineTo(sx, -h);
      ctx.lineTo(sx + 55, 220);
    });
    ctx.lineTo(2200, 620);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // LAYER 2 (0.28x) — Mid-Far Towering Arched Viaducts & Fluttering Silk Banners
    ctx.save();
    ctx.translate(-parX * 0.28, -parY * 0.18);
    ctx.fillStyle = light ? "rgba(128,118,104,0.22)" : "rgba(15,19,32,0.56)";
    for (let i = -3; i <= 3; i++) {
      const px = i * 310;
      // Tall ribbed cathedral pillar
      ctx.fillRect(px - 28, -460, 56, 940);
      // Pointed gothic arch connecting to next pillar
      ctx.beginPath();
      ctx.moveTo(px + 28, -110);
      ctx.quadraticCurveTo(px + 155, -240, px + 282, -110);
      ctx.lineTo(px + 282, -62);
      ctx.quadraticCurveTo(px + 155, -185, px + 28, -62);
      ctx.closePath();
      ctx.fill();

      // Hanging fluttering silk banner between arches!
      const sway = Math.sin(time * 1.4 + i * 1.3) * 14;
      ctx.save();
      ctx.fillStyle = light ? "rgba(176,66,78,0.18)" : "rgba(217,70,88,0.22)";
      ctx.beginPath();
      ctx.moveTo(px + 144, -145);
      ctx.lineTo(px + 166, -145);
      ctx.lineTo(px + 164 + sway, -12);
      ctx.lineTo(px + 155 + sway * 1.25, 18);
      ctx.lineTo(px + 146 + sway, -12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // LAYER 3 (0.48x) — Mid-Near Slender Columns & Warm Swaying Hanging Lanterns!
    ctx.save();
    ctx.translate(-parX * 0.48, -parY * 0.3);
    for (let i = -3; i <= 3; i++) {
      const lx = i * 265 + 100;
      const sway = Math.sin(time * 1.1 + i * 2.1) * 8;
      // Iron chain hanging from vault
      ctx.strokeStyle = light ? "rgba(23,26,32,0.18)" : "rgba(200,190,175,0.18)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx, -440);
      ctx.lineTo(lx + sway, -105);
      ctx.stroke();

      // Soft warm glowing lantern pool
      const ly = -96;
      const lg = ctx.createRadialGradient(lx + sway, ly, 4, lx + sway, ly, 125);
      lg.addColorStop(0, light ? "rgba(255,220,120,0.38)" : "rgba(255,204,96,0.36)");
      lg.addColorStop(1, "rgba(255,190,70,0)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx + sway, ly, 125, 0, Math.PI * 2); ctx.fill();

      // Lantern silhouette
      ctx.fillStyle = light ? "rgba(42,36,28,0.45)" : "rgba(255,232,165,0.85)";
      ctx.beginPath();
      ctx.arc(lx + sway, ly, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = light ? "rgba(23,26,32,0.35)" : "rgba(20,22,30,0.6)";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(lx + sway - 8, ly - 8, 16, 18);
    }

    // Sweeping soft diagonal volumetric sunbeams / moonbeams
    const beam = ctx.createLinearGradient(-460, -420, 420, 420);
    beam.addColorStop(0, light ? "rgba(255,246,214,0.36)" : "rgba(145,192,240,0.11)");
    beam.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-420, -460); ctx.lineTo(-100, -460);
    ctx.lineTo(420, 480); ctx.lineTo(60, 480);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // LAYER 4 (0.68x) — Near Gothic Arch Silhouettes & Drifting Mist Bands
    ctx.save();
    ctx.translate(-parX * 0.68, -parY * 0.48);
    ctx.fillStyle = light ? "rgba(50,48,44,0.10)" : "rgba(8,10,18,0.38)";
    for (let i = -3; i <= 3; i++) {
      const rx = i * 410;
      ctx.fillRect(rx - 14, -460, 28, 960);
    }
    const mist = ctx.createLinearGradient(0, 140, 0, 440);
    mist.addColorStop(0, "rgba(255,255,255,0)");
    mist.addColorStop(1, light ? "rgba(220,210,192,0.36)" : "rgba(12,16,30,0.52)");
    ctx.fillStyle = mist;
    ctx.fillRect(-2200, 140, 4400, 620);
    ctx.restore();

    ctx.restore();
  }

  // LAYER 6 (1.32x) — Silksong Foreground Silhouettes & Soft Drifting Bokeh
  function renderSilksongForeground(light, parX, parY) {
    ctx.save();
    ctx.translate(-parX * 1.32, -parY * 0.9);
    const fgCol = light ? "rgba(20,22,28,0.12)" : "rgba(4,6,12,0.52)";
    ctx.fillStyle = fgCol;
    // Framing edge silhouettes sweeping quickly across screen edges as you run!
    [-860, 860].forEach((fx) => {
      ctx.fillRect(fx - 38, -500, 76, 1000);
      ctx.beginPath();
      ctx.moveTo(fx, -240);
      ctx.quadraticCurveTo(fx * 0.72, -310, fx * 0.56, -480);
      ctx.lineTo(fx, -480);
      ctx.closePath();
      ctx.fill();
    });
    // Out-of-focus foreground pollen/silk motes drifting fast!
    for (let i = 0; i < 10; i++) {
      const bx = ((i * 210 + time * 18) % 1600) - 800;
      const by = Math.sin(time * 0.6 + i * 1.7) * 240;
      ctx.fillStyle = light ? "rgba(255,244,200,0.16)" : "rgba(255,232,168,0.12)";
      ctx.beginPath(); ctx.arc(bx, by, 7 + (i % 3) * 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function renderTitleBackdrop() {
    const cx = WW / 2;
    const cy = WH / 2;
    ctx.save();
    const rayGrad = ctx.createLinearGradient(0, 0, WW, WH);
    rayGrad.addColorStop(0, "rgba(224,166,59,0.14)");
    rayGrad.addColorStop(1, "rgba(92,200,200,0.02)");
    ctx.fillStyle = rayGrad;
    for (let i = 0; i < 4; i++) {
      const ox = i * 260 + Math.sin(time * 0.3 + i) * 30;
      ctx.beginPath();
      ctx.moveTo(ox, 0); ctx.lineTo(ox + 120, 0); ctx.lineTo(ox + 340, WH); ctx.lineTo(ox + 180, WH);
      ctx.closePath(); ctx.fill();
    }
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.08);
    ctx.strokeStyle = "rgba(242,237,227,0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 215, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(224,166,59,0.36)";
    ctx.setLineDash([8, 12]);
    ctx.beginPath(); ctx.arc(0, 0, 265, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(242,237,227,0.08)";
    ctx.beginPath(); ctx.arc(0, 0, 168, Math.PI / 2, Math.PI * 1.5); ctx.fill();
    ctx.restore();

    for (const m of motes) {
      ctx.fillStyle = `rgba(242,237,227,${m.a})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function renderPlatform2D(p, light) {
    if (p.broken) return;
    const solid = isPlatformSolid(p);
    ctx.save();

    if (p.crumbling) {
      ctx.translate((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 2.5);
    }

    if (solid) {
      // Crisp Silksong-style flat 2D sculpted stone slab!
      let bodyTop = light ? "#252a33" : "#f0e9da";
      let bodyBot = light ? "#11141a" : "#c7bca6";
      let rimCol = light ? "rgba(255,244,215,0.35)" : "rgba(255,255,255,0.72)";
      let inlayCol = light ? "rgba(224,166,59,0.28)" : "rgba(156,103,18,0.34)";

      if (p.fakeBridge) { bodyTop = "#dec58e"; bodyBot = "#ab9058"; rimCol = "#fff2d0"; }
      if (p.blink === "a") { bodyTop = "#ebb652"; bodyBot = "#b57d1f"; rimCol = "#fff0c4"; }
      if (p.blink === "b") { bodyTop = "#68cfcf"; bodyBot = "#318a8a"; rimCol = "#d4ffff"; }
      if (p.crumble) { inlayCol = "rgba(227,93,106,0.58)"; }

      // Subtle downward ambient occlusion shadow beneath ledge
      ctx.fillStyle = light ? "rgba(10,12,20,0.14)" : "rgba(0,0,0,0.35)";
      ctx.fillRect(p.x + 2, p.y + p.h, p.w - 4, 10);

      // Vertical stone gradient body
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, bodyTop);
      grad.addColorStop(1, bodyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Crisp sculpted cornice top rim (high gameplay readability!)
      ctx.fillStyle = rimCol;
      ctx.fillRect(p.x, p.y, p.w, 3.5);
      ctx.fillStyle = light ? "rgba(0,0,0,0.25)" : "rgba(23,26,32,0.22)";
      ctx.fillRect(p.x, p.y + 3.5, p.w, 2);

      // Subtle carved masonry joints
      ctx.strokeStyle = light ? "rgba(255,255,255,0.06)" : "rgba(23,26,32,0.09)";
      ctx.lineWidth = 1;
      for (let mx = p.x + 48; mx < p.x + p.w - 14; mx += 52) {
        ctx.beginPath(); ctx.moveTo(mx, p.y + 6); ctx.lineTo(mx, p.y + p.h - 4); ctx.stroke();
      }

      // Ornate border frame inlay
      ctx.strokeStyle = inlayCol;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(p.x + 5, p.y + 8, p.w - 10, Math.min(p.h - 14, 20));

      // Delicate hanging silk strands / vines underneath floating slabs!
      if (p.h <= 50 && !p.fakeBridge) {
        ctx.strokeStyle = light ? "rgba(23,26,32,0.22)" : "rgba(242,237,227,0.26)";
        ctx.lineWidth = 1.1;
        const count = Math.max(2, Math.floor(p.w / 62));
        for (let i = 1; i <= count; i++) {
          const vx = p.x + (p.w * i) / (count + 1);
          const vl = 14 + ((vx * 17) % 24);
          const vsway = Math.sin(time * 2.2 + i + p.x * 0.02) * 4;
          ctx.beginPath();
          ctx.moveTo(vx, p.y + p.h);
          ctx.quadraticCurveTo(vx + vsway * 0.5, p.y + p.h + vl * 0.5, vx + vsway, p.y + p.h + vl);
          ctx.stroke();
        }
      }

      // Hairline fracture veins on crumbling / fake bridges
      if (p.crumble || p.fakeBridge) {
        ctx.strokeStyle = p.crumbling ? "#ff6b7c" : light ? "rgba(242,237,227,0.45)" : "rgba(23,26,32,0.38)";
        ctx.lineWidth = p.crumbling ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x + p.w * 0.35, p.y);
        ctx.lineTo(p.x + p.w * 0.44, p.y + p.h * 0.5);
        ctx.lineTo(p.x + p.w * 0.36, p.y + p.h);
        ctx.moveTo(p.x + p.w * 0.65, p.y);
        ctx.lineTo(p.x + p.w * 0.58, p.y + p.h * 0.6);
        ctx.stroke();
      }
      if (p.fakeBridge && p.label) {
        ctx.fillStyle = "rgba(23,26,32,0.65)";
        ctx.font = "italic 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(p.label, p.x + p.w / 2, p.y + 25);
      }
    } else {
      // Crisp 2D dashed blueprint outline
      const col = p.blink === "a" ? "rgba(224,166,59,0.58)"
        : p.blink === "b" ? "rgba(92,200,200,0.6)"
          : light ? "rgba(23,26,32,0.32)" : "rgba(242,237,227,0.34)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function renderFallingBlock2D(fb, light) {
    if (fb.gone || fb.y >= WH + 160) return;
    if (!fb.landed && !fb.falling && fb.triggerDist > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(227,93,106,0.34)";
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fb.x + fb.w / 2, fb.y + fb.h);
      ctx.lineTo(fb.x + fb.w / 2, fb.stopY + fb.h);
      ctx.stroke();
      ctx.fillStyle = "rgba(227,93,106,0.18)";
      ctx.fillRect(fb.x, fb.stopY + fb.h - 5, fb.w, 6);
      ctx.restore();
    }
    ctx.save();
    const g = ctx.createLinearGradient(0, fb.y, 0, fb.y + fb.h);
    if (fb.landed) {
      // Warm carved brass-bound movable climbing stone crate!
      g.addColorStop(0, light ? "#453b2e" : "#c7b28b");
      g.addColorStop(1, light ? "#211c16" : "#7a6749");
    } else {
      g.addColorStop(0, light ? "#4a242b" : "#f06878");
      g.addColorStop(1, light ? "#261217" : "#a83344");
    }
    ctx.fillStyle = g;
    ctx.fillRect(fb.x, fb.y, fb.w, fb.h);
    // Crisp dark/gold structural cross brace & standing top rim
    ctx.strokeStyle = fb.landed ? "#f2c66d" : "#f2b138";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(fb.x + 1, fb.y + 1, fb.w - 2, fb.h - 2);
    ctx.strokeStyle = fb.landed ? "rgba(242,215,155,0.45)" : "rgba(242,177,56,0.4)";
    ctx.strokeRect(fb.x + 6, fb.y + 6, fb.w - 12, fb.h - 12);
    ctx.beginPath();
    ctx.moveTo(fb.x + 8, fb.y + 8); ctx.lineTo(fb.x + fb.w - 8, fb.y + fb.h - 8);
    ctx.moveTo(fb.x + fb.w - 8, fb.y + 8); ctx.lineTo(fb.x + 8, fb.y + fb.h - 8);
    ctx.stroke();
    if (fb.landed) {
      // Bright standing lip & tiny side push-chevron clue
      ctx.fillStyle = "#ffe5a3";
      ctx.fillRect(fb.x + 4, fb.y + 1, fb.w - 8, 3);
      ctx.fillStyle = "rgba(255,235,180,0.72)";
      ctx.fillRect(fb.x + 2, fb.y + fb.h * 0.45, 3, 7);
      ctx.fillRect(fb.x + fb.w - 5, fb.y + fb.h * 0.45, 3, 7);
    }
    ctx.restore();
  }

  function renderHazard2D(hz) {
    const amt = hz.popUp ? (hz.popAmt || 0) : 1;
    ctx.save();
    // Hairline metal slit plate even before pop-up (fair clue for observant players!)
    ctx.fillStyle = "rgba(227,93,106,0.35)";
    ctx.fillRect(hz.x, hz.dir === "down" ? hz.y : hz.y + hz.h - 3, hz.w, 3);
    if (amt < 0.08) { ctx.restore(); return; }

    const count = Math.max(2, Math.floor(hz.w / 16));
    const sw = hz.w / count;
    const hNow = hz.h * amt;
    for (let i = 0; i < count; i++) {
      const sx = hz.x + i * sw;
      const baseY = hz.dir === "down" ? hz.y : hz.y + hz.h;
      const tipY = hz.dir === "down" ? hz.y + hNow : hz.y + hz.h - hNow;
      ctx.fillStyle = "#b82e40";
      ctx.beginPath();
      ctx.moveTo(sx, baseY);
      ctx.lineTo(sx + sw / 2, tipY);
      ctx.lineTo(sx + sw, baseY);
      ctx.closePath();
      ctx.fill();
      // 2.5D specular sunlit ridge
      ctx.fillStyle = "#ff8594";
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.45, baseY);
      ctx.lineTo(sx + sw / 2, tipY);
      ctx.lineTo(sx + sw, baseY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function renderCheckpoint(cp, light) {
    ctx.save();
    ctx.translate(cp.x, cp.y);
    // Subtle gold anchor base confirming this block is permanent across inversions
    ctx.strokeStyle = "rgba(224,166,59,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-22, 38); ctx.lineTo(22, 38); ctx.stroke();
    // 2.5D stone pedestal
    ctx.fillStyle = light ? "#282e36" : "#cfc7b6";
    ctx.fillRect(-10, 12, 20, 26);
    ctx.fillStyle = light ? "#3d4552" : "#ede5d4";
    ctx.fillRect(-13, 8, 26, 6);
    if (cp.lit) {
      const f = Math.sin(time * 9) * 3;
      ctx.fillStyle = "#ffe28a";
      ctx.shadowColor = "#e0a63b";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(-7, 8);
      ctx.quadraticCurveTo(0, -14 + f, 7, 8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(180,180,190,0.4)";
      ctx.beginPath();
      ctx.arc(0, 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderMirrorVeil(vx) {
    ctx.save();
    const g = ctx.createLinearGradient(vx - 18, 0, vx + 18, 0);
    g.addColorStop(0, "rgba(227,93,106,0)");
    g.addColorStop(0.5, "rgba(227,93,106,0.42)");
    g.addColorStop(1, "rgba(227,93,106,0)");
    ctx.fillStyle = g;
    ctx.fillRect(vx - 18, 0, 36, WH);
    ctx.strokeStyle = "rgba(255,200,206,0.75)";
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(vx, 0); ctx.lineTo(vx, WH); ctx.stroke();
    ctx.restore();
  }

  function renderMirrorLake() {
    const my = level.mirrorY;
    ctx.save();
    ctx.fillStyle = "#0e1322";
    ctx.fillRect(-400, my, WW + 800, WH + 400);
    ctx.strokeStyle = "rgba(92,200,200,0.8)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#5cc8c8";
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(-400, my); ctx.lineTo(WW + 400, my); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(220,250,250,0.09)";
    for (let i = 0; i < 7; i++) {
      const y = my + 24 + i * 38;
      const shift = Math.sin(time * 1.6 + i) * 28;
      ctx.beginPath(); ctx.moveTo(120 + shift, y); ctx.lineTo(WW - 120 + shift, y); ctx.stroke();
    }
    ctx.restore();
  }

  function renderSkyEye() {
    const cx = WW / 2;
    const cy = 155;
    const openH = Math.max(2, 54 * eyeOpen);
    ctx.save();
    ctx.strokeStyle = "rgba(242,237,227,0.45)";
    ctx.lineWidth = 2.5;
    ctx.fillStyle = "rgba(242,237,227,0.06)";
    ctx.beginPath(); ctx.ellipse(cx, cy, 134, openH, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (eyeOpen > 0.25) {
      const dx = player.x - cx, dy = player.y - cy;
      const a = Math.atan2(dy, dx);
      const px = cx + Math.cos(a) * Math.min(36, Math.hypot(dx, dy) * 0.08);
      const py = cy + Math.sin(a) * Math.min(18, openH * 0.45);
      ctx.fillStyle = blinkState === "a" ? "#e0a63b" : "#5cc8c8";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(px, py, 24 * Math.min(1, eyeOpen), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#101321";
      ctx.beginPath(); ctx.arc(px, py, 10 * Math.min(1, eyeOpen), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function renderMoralSkyEye() {
    const cx = 690, cy = 120;
    ctx.save();
    ctx.strokeStyle = "rgba(156,103,18,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 78, 30, 0, 0, Math.PI * 2); ctx.stroke();
    const dx = player.x - cx, dy = player.y - cy;
    const a = Math.atan2(dy, dx);
    ctx.fillStyle = "#c98b1e";
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 8, 12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function renderInscriptions(light) {
    if (!level.inscriptions) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ins of level.inscriptions) {
      if (ins.finaleOnly && !finaleCracked) continue;
      if (ins.phase === "a" && inverted) continue;
      if (ins.phase === "b" && !inverted) continue;
      ctx.save();
      ctx.translate(ins.x, ins.y);
      if (Math.abs(cameraRoll) > Math.PI * 0.5) ctx.rotate(Math.PI);
      ctx.font = `italic ${ins.size || 18}px Georgia, serif`;
      if (ins.deceptive) ctx.fillStyle = "rgba(176,115,16,0.85)";
      else if (ins.truthHint) ctx.fillStyle = "rgba(184,48,66,0.72)";
      else ctx.fillStyle = light ? "rgba(23,26,32,0.38)" : "rgba(242,237,227,0.42)";
      ctx.fillText(ins.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function renderArch2D(x, y, label, isFake, upsideDown = false, style = "") {
    ctx.save();
    ctx.translate(x, y);
    if (upsideDown) ctx.scale(1, -1);

    const onLight = !upsideDown && isLightBg();
    const pulse = 0.74 + Math.sin(time * 2.8) * 0.26;
    const locked = level.requiresShard && !player.hasShard && !isFake;

    let strokeCol = onLight ? "#9c6712" : "#ffe7a0";
    let fillCol = onLight ? `rgba(214,152,42,${0.22 * pulse})` : `rgba(255,235,175,${0.28 * pulse})`;
    let labelCol = onLight ? "#6e4608" : "#ffe7a0";

    if (style === "crimson") {
      strokeCol = onLight ? "#b83042" : "#ff6b7c";
      fillCol = onLight ? `rgba(200,56,74,${0.22 * pulse})` : `rgba(227,93,106,${0.28 * pulse})`;
      labelCol = onLight ? "#941e2e" : "#ff8796";
    } else if (style === "seam") {
      strokeCol = "#181d26";
      fillCol = `rgba(255,248,224,${0.55 * pulse})`;
      labelCol = "#181d26";
    } else if (isFake) {
      strokeCol = onLight ? "#b37b16" : "#e0a63b";
      fillCol = onLight ? `rgba(224,166,59,${0.2 * pulse})` : `rgba(224,166,59,${0.22 * pulse})`;
      labelCol = onLight ? "#7a5108" : "#e0a63b";
    } else if (locked) {
      strokeCol = onLight ? "#5b6470" : "#8d95a3";
      fillCol = onLight ? "rgba(90,100,114,0.14)" : "rgba(140,148,162,0.12)";
      labelCol = onLight ? "#444b55" : "#9aa3b2";
    }

    ctx.shadowColor = strokeCol;
    ctx.shadowBlur = locked ? 6 : 24 * pulse;
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, 52); ctx.lineTo(-26, -12);
    ctx.arc(0, -12, 26, Math.PI, 0, false);
    ctx.lineTo(26, 52); ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (!locked) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = onLight ? "rgba(255,255,255,0.55)" : "rgba(255,250,235,0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-18, 52); ctx.lineTo(-18, -10);
      ctx.arc(0, -10, 18, Math.PI, 0, false);
      ctx.lineTo(18, 52); ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = labelCol;
    ctx.font = "700 10.5px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    if (upsideDown) ctx.scale(1, -1);
    ctx.fillText(label || "", 0, upsideDown ? 58 : -50);
    ctx.restore();
  }

  function renderFinaleArches() {
    if (!finaleCracked) {
      renderArch2D(level.wakeArch.x, level.wakeArch.y, level.wakeArch.label, false);
      return;
    }
    renderArch2D(level.leftArch.x, level.leftArch.y, level.leftArch.label, true);
    renderArch2D(level.rightArch.x, level.rightArch.y, level.rightArch.label, true);

    const seamW = seamOpen ? 72 : Math.max(2, seamProgress * 48);
    if (seamProgress > 0.02 || seamOpen) {
      ctx.save();
      const grad = ctx.createLinearGradient(600 - seamW, 0, 600 + seamW, 0);
      grad.addColorStop(0, "rgba(255,244,208,0)");
      grad.addColorStop(0.5, "rgba(255,248,224,0.92)");
      grad.addColorStop(1, "rgba(255,244,208,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(600 - seamW, 0, seamW * 2, WH);
      ctx.restore();
    }
    if (seamOpen) renderArch2D(level.goal.x, level.goal.y, level.goal.label, false, false, level.goal.style);
  }

  function renderShard(sh) {
    const bob = Math.sin(time * 3.4 + sh.x) * 6;
    ctx.save();
    ctx.translate(sh.x, sh.y + bob);
    ctx.rotate(time * 0.8);
    ctx.shadowColor = "#ffe7a0";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#ffe7a0";
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(9, 0); ctx.lineTo(0, 14); ctx.lineTo(-9, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(4, 0); ctx.lineTo(0, 7); ctx.lineTo(-4, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function renderHeroShadow(light) {
    // Raycast straight down (or up) to nearest solid slab for grounded 2.5D depth!
    let bestDist = 180;
    let sy = player.y + (player.h / 2) * gravDir;
    for (const p of level.platforms) {
      if (!isPlatformSolid(p)) continue;
      if (player.x >= p.x && player.x <= p.x + p.w) {
        if (gravDir === 1 && p.y >= player.y + player.h / 2 - 4) {
          const d = p.y - (player.y + player.h / 2);
          if (d < bestDist) { bestDist = d; sy = p.y + 1; }
        } else if (gravDir === -1 && p.y + p.h <= player.y - player.h / 2 + 4) {
          const d = (player.y - player.h / 2) - (p.y + p.h);
          if (d < bestDist) { bestDist = d; sy = p.y + p.h - 1; }
        }
      }
    }
    if (bestDist < 175) {
      const k = 1 - bestDist / 180;
      ctx.save();
      ctx.fillStyle = light ? `rgba(10,12,20,${0.28 * k})` : `rgba(0,0,0,${0.48 * k})`;
      ctx.beginPath();
      ctx.ellipse(player.x + 2, sy, 16 * k + 4, 4.5 * k + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Nonchalant, Dangerous Indie Protagonist ("The Drifter")
  // Tall lean silhouette, popped high coat collar, sharp split trench coat-tails,
  // sleek low-angled wide-brim hat casting shadow over a single razor-calm glowing eye-slit,
  // slender straight sword carried casually low behind the thigh, and flowing crimson-gold scarf!
  function renderWanderer(light, isReflection) {
    const f = player.facing;
    const speed = Math.abs(player.vx);
    const isMoving = speed > 18;
    const runFrac = Math.min(1, speed / 300);

    // 1. Long Sleek Crimson-Gold Trailing Scarf (effortless single ribbon)
    if (player.scarf.length > 2) {
      ctx.save();
      const n = player.scarf.length;
      const topPts = [];
      const botPts = [];
      for (let i = 0; i < n; i++) {
        const pt = player.scarf[i];
        const t = i / (n - 1);
        const hw = Math.max(0.55, 3.6 * (1 - t * 0.78));
        topPts.push({ x: pt.x, y: pt.y - hw });
        botPts.push({ x: pt.x, y: pt.y + hw });
      }
      ctx.fillStyle = isReflection ? "rgba(88,214,220,0.48)" : "#b8293b";
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isReflection ? "rgba(182,250,255,0.72)" : "#e6b450";
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(topPts[i].x, topPts[i].y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    // Subtle effortless breathing at idle; sleek low glide bob while sprinting
    const bob = player.grounded
      ? (isMoving ? -Math.abs(Math.sin(player.stride)) * 2.0 * runFrac : Math.sin(time * 2.0) * 0.45)
      : 0;
    ctx.translate(player.x, player.y + bob);
    ctx.scale(player.squashX, player.squashY * gravDir);
    // Slight cool lean back at idle; calm forward predator lean when moving!
    const lean = player.grounded
      ? (isMoving ? f * (0.04 + 0.14 * runFrac) : -f * 0.03)
      : Math.max(-0.2, Math.min(0.2, player.vx * 0.00045));
    ctx.rotate(lean * gravDir);

    // Normal (light bg): ALL BLACK obsidian Drifter.
    // Inverted (dark bg): ALL WHITE alabaster Drifter.
    const coatMain = isReflection ? "#36a4ab" : light ? "#11141b" : "#f2ece0";
    const coatShade = isReflection ? "#1a5961" : light ? "#07090d" : "#cbc2b0";
    const hatMain = isReflection ? "#143e45" : light ? "#0f1218" : "#f4efe4";
    const headCol = isReflection ? "#143e45" : light ? "#141820" : "#e3dac8";
    const legFront = isReflection ? "#287982" : light ? "#11141b" : "#f0e9db";
    const legBack = isReflection ? "#143e45" : light ? "#090b10" : "#d0c7b5";
    const bootFront = isReflection ? "#1e5e66" : light ? "#0d1016" : "#f5f0e6";
    const rim = isReflection ? "#a8f7fc" : light ? "#4a5263" : "#ffffff";
    const trim = isReflection ? "#b2f9fc" : controlsSwapped ? "#e35d6a" : "#e6b44c";
    const steel = isReflection ? "#c6fbff" : light ? "#141820" : "#f8f4ec";
    const steelSpine = isReflection ? "#236b73" : light ? "#5e6778" : "#b5ab98";
    const eyeCol = isReflection ? "#d4fcff" : player.shockTimer > 0 ? "#ff6473" : controlsSwapped ? "#ff5c72" : "#ffdc78";

    const trail = Math.max(-16, Math.min(16, -player.vx * 0.042));
    const billow = Math.sin(time * 3.8) * (0.8 + runFrac * 1.4);

    // 2. Long Slender Straight Sword carried CASUALLY LOW behind the thigh!
    // (Unmistakably nonchalant & dangerous — never cluttering the head!)
    ctx.save();
    const bladeAng = !player.grounded
      ? -0.32 * f
      : (isMoving ? -0.10 * runFrac * f : 0.18 * f);
    ctx.translate(-f * 2.5, 4.0);
    ctx.rotate(bladeAng);
    // Razor steel blade trailing effortlessly backward-low
    ctx.strokeStyle = steel;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-f * 30, 3.2);
    ctx.stroke();
    // Subtle spine line for crisp contrast on both skies!
    ctx.strokeStyle = steelSpine;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -1.0);
    ctx.lineTo(-f * 30, 2.2);
    ctx.stroke();
    // Minimal clean tsuba crossguard & wrapped hilt
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, 3.5);
    ctx.stroke();
    ctx.strokeStyle = headCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(f * 0.5, 0);
    ctx.lineTo(f * 6.5, -0.8);
    ctx.stroke();
    ctx.restore();

    // 3. Long Lean Legs & Sleek Slightly-Heeled Boots (effortless predatory stride!)
    const drawLeg = (phase, isFront) => {
      const hipX = isFront ? f * 1.4 : -f * 1.8;
      const hipY = 5.0;
      let kx, ky, fx, fy;
      if (!player.grounded) {
        const rising = player.vy * gravDir < 0;
        kx = hipX + f * (isFront ? (rising ? 4.8 : 2.0) : -2.2);
        ky = hipY + (isFront ? 6.5 : 8.0);
        fx = kx + f * (isFront ? -2.2 : -4.2);
        fy = hipY + (isFront ? (rising ? 13.0 : 15.2) : 16.0);
      } else if (isMoving) {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        const amp = 4.6 + 6.8 * runFrac;
        const lift = Math.max(0, c) * (2.6 + 3.0 * runFrac);
        fx = hipX + s * amp;
        fy = 21.8 - lift;
        kx = hipX + (fx - hipX) * 0.56 + f * (1.8 + Math.max(0, s) * 1.8) * (0.5 + 0.5 * runFrac);
        ky = (hipY + fy) * 0.5 - lift * 0.25;
      } else {
        // Cool relaxed wide-ish idle stance
        fx = hipX + (isFront ? f * 3.8 : -f * 3.2);
        fy = 21.8;
        kx = (hipX + fx) * 0.5 + f * 0.6;
        ky = 13.4;
      }

      ctx.strokeStyle = isFront ? legFront : legBack;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();

      // Subtle dark contour only on dark-mode white legs? No — dark background makes pure white pop cleanly!
      if (light && !isReflection) {
        ctx.strokeStyle = "rgba(0,0,0,0.4)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }

      // Sharp low boot profile
      ctx.fillStyle = isFront ? bootFront : legBack;
      ctx.beginPath();
      ctx.moveTo(fx - f * 2.0, fy - 1.4);
      ctx.lineTo(fx + f * 4.8, fy + 0.2);
      ctx.lineTo(fx + f * 4.2, fy + 1.2);
      ctx.lineTo(fx - f * 2.0, fy + 1.2);
      ctx.closePath();
      ctx.fill();
    };

    // Back leg
    drawLeg(player.stride + Math.PI, false);

    // 4. Windswept Back Trench Coat-Tail (sweeps long & sleek behind velocity!)
    ctx.fillStyle = coatShade;
    ctx.beginPath();
    ctx.moveTo(-f * 3.5, -10.0);
    ctx.quadraticCurveTo(-f * 15 + trail * 0.65, 2.0, -f * 18.5 + trail + billow, 15.8);
    ctx.lineTo(-f * 8.5 + trail * 0.5, 11.2);
    ctx.lineTo(-f * 1.5, 14.0);
    ctx.lineTo(f * 3.0, -9.0);
    ctx.closePath();
    ctx.fill();

    // Front leg cleanly visible through open coat split!
    drawLeg(player.stride, true);

    // 5. Tailored High-Collared Coat Body & Sharp Asymmetric Front Drape
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.moveTo(-f * 6.5, -10.5);       // sleek back shoulder
    ctx.lineTo(f * 6.8, -10.5);        // sharp forward shoulder line
    ctx.lineTo(f * 8.2, 1.5);          // crisp front coat flank
    ctx.lineTo(f * 5.2, 11.8);         // clean pointed front coat tip
    ctx.lineTo(f * 0.5, 5.2);          // high open slit showcasing legs!
    ctx.lineTo(-f * 11.5 + trail * 0.72 + billow * 0.6, 13.8);
    ctx.quadraticCurveTo(-f * 12.0 + trail * 0.35, 1.0, -f * 6.5, -10.5);
    ctx.closePath();
    ctx.fill();

    // Subtle tailored gold lapel/hem line
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-f * 11.5 + trail * 0.72 + billow * 0.6, 13.8);
    ctx.lineTo(f * 0.5, 5.2);
    ctx.lineTo(f * 5.2, 11.8);
    ctx.stroke();

    // Subtle pale rim edge along front coat shoulder
    ctx.strokeStyle = rim;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-f * 6.5, -10.5);
    ctx.lineTo(f * 6.8, -10.5);
    ctx.lineTo(f * 8.2, 1.5);
    ctx.stroke();

    // 6. Popped Upturned High Coat Collar (hides lower face — pure effortless cool!)
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.moveTo(-f * 7.8, -8.5);
    ctx.lineTo(-f * 9.8, -17.5);       // sharp tall rear collar wing
    ctx.lineTo(-f * 1.0, -14.8);
    ctx.lineTo(f * 7.8, -16.8);        // front collar tip framing chin
    ctx.lineTo(f * 6.8, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-f * 9.8, -17.5);
    ctx.lineTo(-f * 1.0, -14.8);
    ctx.lineTo(f * 7.8, -16.8);
    ctx.stroke();

    // 7. Shadowed Head & Razor-Sleek Low-Tilted Ronin/Noir Hat Brim (true exact polarity flip!)
    ctx.fillStyle = headCol;
    ctx.beginPath();
    ctx.ellipse(f * 0.5, -19.5, 5.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Low angled flat-crown traveler/ronin hat (all-black on light bg; all-white on dark bg!)
    const hatTilt = f * 0.08 + (isMoving ? f * 0.05 : 0);
    ctx.save();
    ctx.translate(f * 0.5, -22.2);
    ctx.rotate(hatTilt);
    // Crisp razor wide brim
    ctx.fillStyle = hatMain;
    ctx.beginPath();
    ctx.moveTo(-f * 14.5, 1.4);        // long swept back brim edge
    ctx.lineTo(f * 12.8, 2.2);         // sharp angled low front brim shadowing eyes!
    ctx.lineTo(f * 9.8, 0.2);
    ctx.lineTo(-f * 12.8, -0.6);
    ctx.closePath();
    ctx.fill();
    // Sleek low flat-top crown
    ctx.beginPath();
    ctx.moveTo(-f * 7.2, 0.0);
    ctx.lineTo(-f * 5.2, -5.2);
    ctx.lineTo(f * 5.0, -4.8);
    ctx.lineTo(f * 6.8, 0.4);
    ctx.closePath();
    ctx.fill();
    // Subtle single hat band matching crimson/gold motif
    ctx.strokeStyle = isReflection ? "#8cf0f8" : "#c9384a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-f * 6.9, -0.6);
    ctx.lineTo(f * 6.5, -0.2);
    ctx.stroke();
    // Crisp thin rim highlight along hat top
    ctx.strokeStyle = isReflection ? "#b2f9fc" : light ? "rgba(255,255,255,0.22)" : "#ffffff";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-f * 14.5, 1.4);
    ctx.lineTo(-f * 5.2, -5.2);
    ctx.lineTo(f * 5.0, -4.8);
    ctx.stroke();
    ctx.restore();

    // 8. Cold Half-Lidded Razor Eye-Slit peeking calmly beneath the hat brim!
    if (!player.blinking) {
      const eh = player.shockTimer > 0 ? 1.8 : 0.95;
      ctx.fillStyle = eyeCol;
      ctx.shadowColor = eyeCol;
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(f * 1.4, -18.8);
      ctx.lineTo(f * 6.6, -19.2 - eh * 0.45);
      ctx.lineTo(f * 6.4, -18.4 + eh * 0.55);
      ctx.lineTo(f * 1.4, -18.1 + eh * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 9. Soft Orbiting Golden Shard Relic when carrying a Shard
    if (player.hasShard && !isReflection) {
      const ox = Math.cos(time * 2.8) * 24;
      const oy = -15 + Math.sin(time * 2.8) * 7;
      ctx.fillStyle = "#ffe8a3";
      ctx.shadowColor = "#ffe082";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 5); ctx.lineTo(ox + 2.8, oy); ctx.lineTo(ox, oy + 5); ctx.lineTo(ox - 2.8, oy);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    LimenAudio.unlock();
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (gameState === "title" && (e.code === "Enter" || e.code === "Space")) { startGame(unlockedMax); return; }
    if (gameState === "playing") {
      if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "Space", "KeyW", "ArrowUp", "ShiftLeft", "ShiftRight", "KeyE"].includes(e.code)) {
        dismissChapterFlash();
      }
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyE") triggerPerceptionShift();
      else if (e.code === "KeyR") loadThreshold(tIndex, false);
      else if (e.code === "KeyM") {
        const m = LimenAudio.toggleMute();
        elBtnAudio.classList.toggle("muted", m);
      }
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());

  elBtnEnter.addEventListener("click", () => startGame(unlockedMax));
  elBtnReplay.addEventListener("click", () => {
    unlockedMax = 0;
    try { localStorage.setItem("limen_unlocked_max", "0"); } catch (e) {}
    syncTitleEnterLabel();
    startGame(0);
  });
  if (elBtnEndingHome) {
    elBtnEndingHome.addEventListener("click", () => {
      elBtnEndingHome.blur();
      LimenAudio.unlock();
      elEndingScreen.classList.add("hidden");
      elHud.classList.add("hidden");
      elWhisper.classList.add("hidden");
      elTitleScreen.classList.remove("hidden");
      syncTitleEnterLabel();
      gameState = "title";
    });
  }
  elBtnPhase.addEventListener("click", () => { elBtnPhase.blur(); LimenAudio.unlock(); triggerPerceptionShift(); });
  elBtnReset.addEventListener("click", () => { elBtnReset.blur(); LimenAudio.unlock(); if (gameState === "playing") loadThreshold(tIndex, false); });
  elBtnAudio.addEventListener("click", () => {
    elBtnAudio.blur();
    LimenAudio.unlock();
    const m = LimenAudio.toggleMute();
    elBtnAudio.classList.toggle("muted", m);
  });

  initMotes();
  buildDots();
  syncTitleEnterLabel();
  requestAnimationFrame(loop);
})();
