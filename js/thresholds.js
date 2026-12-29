// LIMEN — 20 Escalating 2D Perception, Box-Puzzle & Hard Traps 2 Thresholds
// Logical World Space: 1200 x 700
// Verified physics: max jump ≈ 132px (keep steps ≤ 98px; up to 175px WITH a 52-58px pushable box!),
// horizontal jump reach ≈ 274px (keep gaps ≤ 195px).
// Checkpoints ALWAYS sit on permanent solid slabs (phase: "both", non-fake, non-crumble).

window.WORLD_W = 1200;
window.WORLD_H = 700;

window.THRESHOLDS = [
  // =========================================================================
  // I — FIGURE & GROUND (Invert + Safe Anchor Checkpoint + Shard + Pop-Up!)
  // =========================================================================
  {
    id: 1,
    roman: "I",
    title: "FIGURE & GROUND",
    sub: "What is solid? What is air?",
    quote: "Sometimes the emptiness is the only thing holding you up.",
    mechanic: "invert",
    mood: "clarity",
    whisper: "A/D MOVE · SPACE JUMP · SHIFT/E INVERT · GRAB THE SHARD",
    spawn: { x: 105, y: 515 },
    goal: { x: 1075, y: 170, label: "STEP" },
    requiresShard: true,
    checkpoints: [
      { x: 510, y: 387 } // rests on permanent phase:"both" anchor slab (x:425..590, y:425)
    ],
    inscriptions: [
      { x: 255, y: 400, text: "SOLID", phase: "a", size: 20 },
      { x: 465, y: 325, text: "HOLLOW", phase: "a", size: 18 },
      { x: 505, y: 338, text: "ANCHOR", phase: "b", size: 13 },
      { x: 785, y: 205, text: "TRUST THE VOID", phase: "b", size: 16 }
    ],
    platforms: [
      { x: 30, y: 575, w: 225, h: 155, phase: "both" },
      { x: 280, y: 500, w: 140, h: 38, phase: "a" },
      { x: 425, y: 425, w: 165, h: 38, phase: "both" }, // Checkpoint safe in BOTH modes!
      { x: 225, y: 345, w: 145, h: 36, phase: "a" },
      { x: 55, y: 270, w: 135, h: 36, phase: "b" },
      { x: 615, y: 350, w: 150, h: 38, phase: "a", crumble: true },
      { x: 785, y: 280, w: 150, h: 38, phase: "b" },
      { x: 965, y: 225, w: 215, h: 495, phase: "both" },
      { x: 420, y: 110, w: 90, h: 145, phase: "b" }
    ],
    hazards: [
      { x: 1000, y: 205, w: 48, h: 20, popUp: true, triggerDist: 95, dir: "up" }
    ],
    shards: [
      { x: 120, y: 228, phase: "b" }
    ]
  },

  // =========================================================================
  // II — UP IS NOT UP (180° Gravity Flip + Pushable Fallen Monolith)
  // =========================================================================
  {
    id: 2,
    roman: "II",
    title: "UP IS NOT UP",
    sub: "Your balance remembers a lie.",
    quote: "The ceiling is only a floor you haven't surrendered to.",
    mechanic: "gravity",
    mood: "verity",
    whisper: "SHIFT / E  FLIP GRAVITY  ·  WATCH FOR CEILING STALACTITES",
    spawn: { x: 115, y: 510 },
    goal: { x: 1075, y: 165, label: "RISE" },
    requiresShard: true,
    checkpoints: [
      { x: 585, y: 487 }
    ],
    inscriptions: [
      { x: 245, y: 415, text: "↑  FALSE SKY", size: 17 },
      { x: 685, y: 215, text: "STAND ON WHAT FALLS", size: 18 },
      { x: 910, y: 440, text: "WHICH WAY IS DOWN?", size: 16 }
    ],
    platforms: [
      { x: 30, y: 575, w: 295, h: 145, phase: "both" },
      { x: 60, y: 0, w: 385, h: 92, phase: "both" },
      { x: 365, y: 315, w: 44, h: 405, phase: "both" },
      { x: 455, y: 525, w: 290, h: 44, phase: "both" },
      { x: 515, y: 0, w: 42, h: 255, phase: "both" },
      { x: 805, y: 0, w: 365, h: 100, phase: "both" },
      { x: 820, y: 545, w: 245, h: 175, phase: "both" },
      { x: 860, y: 470, w: 120, h: 30, phase: "both", crumble: true }
    ],
    hazards: [
      { x: 470, y: 505, w: 68, h: 20, dir: "up" },
      { x: 270, y: 92, w: 64, h: 20, dir: "down", popUp: true, triggerDist: 92 },
      { x: 910, y: 100, w: 64, h: 20, dir: "down", popUp: true, triggerDist: 95 }
    ],
    fallingBlocks: [
      { x: 640, y: 110, w: 56, h: 56, triggerX: 640, triggerDist: 80, dir: 1, stopY: 469 }
    ],
    shards: [
      { x: 940, y: 505 }
    ]
  },

  // =========================================================================
  // III — YOUR OWN SHADOW (Mirror Lake — Checkpoint Fixed on Solid Middle Stone!)
  // =========================================================================
  {
    id: 3,
    roman: "III",
    title: "YOUR OWN SHADOW",
    sub: "Which side is reflecting whom?",
    quote: "When you stare into the glass, notice which one blinks first.",
    mechanic: "mirror",
    mirrorY: 360,
    mood: "mirror",
    whisper: "SHIFT / E  DIVE THROUGH THE GLASS  ·  FOLLOW THE REFLECTION",
    spawn: { x: 115, y: 270 },
    goal: { x: 1070, y: 455, world: "bottom", label: "TRUTH" },
    fakeGoal: { x: 1070, y: 265, world: "top", label: "ASCEND" },
    requiresShard: true,
    checkpoints: [
      { x: 592, y: 280, world: "top" } // centered on SOLID middle stone (x:515..670, y:318)
    ],
    inscriptions: [
      { x: 295, y: 175, text: "BELIEVE THE LIGHT", size: 17 },
      { x: 585, y: 550, text: "OR BELIEVE THE REFLECTION", size: 16 }
    ],
    platforms: [
      { x: 30, y: 318, w: 290, h: 42, world: "top" },
      { x: 320, y: 318, w: 195, h: 42, world: "top", fakeBridge: true, label: "SAFE" },
      { x: 515, y: 318, w: 155, h: 42, world: "top" },
      { x: 670, y: 318, w: 185, h: 42, world: "top", fakeBridge: true, label: "SAFE" },
      { x: 855, y: 318, w: 315, h: 42, world: "top" },
      { x: 30, y: 360, w: 280, h: 42, world: "bottom" },
      { x: 345, y: 360, w: 285, h: 42, world: "bottom" },
      { x: 675, y: 360, w: 495, h: 42, world: "bottom" },
      { x: 455, y: 495, w: 150, h: 28, world: "bottom" }
    ],
    hazards: [
      { x: 825, y: 402, w: 60, h: 20, dir: "down", world: "bottom", popUp: true, triggerDist: 90 }
    ],
    shards: [
      { x: 530, y: 448, world: "bottom" }
    ]
  },

  // =========================================================================
  // IV — RIGHT & WRONG (Reachable Steps + Moral Trap + Golden Bait!)
  // =========================================================================
  {
    id: 4,
    roman: "IV",
    title: "RIGHT & WRONG",
    sub: "You only called it right because it shone.",
    quote: "The warning was written by the cage.",
    mechanic: "morality",
    mood: "tension",
    whisper: "EXPLORE BOTH PATHS  ·  ONE DOOR IS HONEST",
    spawn: { x: 105, y: 495 },
    goal: { x: 1075, y: 495, label: "FORBIDDEN", style: "crimson" },
    fakeGoal: { x: 940, y: 236, label: "PURE · SAFE" },
    requiresShard: true,
    checkpoints: [
      { x: 550, y: 517 }
    ],
    inscriptions: [
      { x: 350, y: 175, text: "↑  THE RIGHT PATH", size: 19, deceptive: true },
      { x: 605, y: 430, text: "WRONG · TURN BACK", size: 16, truthHint: true },
      { x: 965, y: 410, text: "DO NOT ENTER", size: 17, truthHint: true }
    ],
    platforms: [
      { x: 30, y: 555, w: 1140, h: 165, phase: "both" },
      { x: 255, y: 468, w: 155, h: 32, phase: "both" },
      { x: 425, y: 382, w: 160, h: 32, phase: "both" },
      { x: 605, y: 296, w: 155, h: 38, phase: "both" },
      { x: 760, y: 296, w: 120, h: 38, phase: "both", crumble: true },
      { x: 880, y: 296, w: 120, h: 38, phase: "both" }
    ],
    hazards: [
      { x: 725, y: 535, w: 58, h: 20, dir: "up", popUp: true, triggerDist: 95 },
      { x: 660, y: 276, w: 52, h: 20, dir: "up", popUp: true, triggerDist: 88 }
    ],
    fallingBlocks: [
      { x: 825, y: 90, w: 62, h: 62, triggerX: 830, triggerDist: 75, dir: 1, stopY: 234 }
    ],
    moralZones: [
      { x: 605, y: 90, w: 395, h: 206, kind: "lie" },
      { x: 890, y: 390, w: 260, h: 170, kind: "truth" }
    ],
    shards: [
      { x: 725, y: 250 }
    ]
  },

  // =========================================================================
  // V — FALSE PROMISES (Reworked Spacious Hard Traps 2 Corridor + Safe Checkpoint!)
  // =========================================================================
  {
    id: 5,
    roman: "V",
    title: "FALSE PROMISES",
    sub: "This corridor was definitely tested.",
    quote: "Push what falls at you. Climb over what waits.",
    mechanic: "trap",
    mood: "verity",
    whisper: "PUSH & JUMP ON BOXES  ·  WATCH THE FLOOR & SKY",
    spawn: { x: 85, y: 495 },
    goal: { x: 1025, y: 495, label: "EASY EXIT", dodgeToX: 1125 },
    checkpoints: [
      { x: 420, y: 517 } // Dedicated clean left corner of the wide 375px mid slab — ZERO spikes near it!
    ],
    inscriptions: [
      { x: 255, y: 420, text: "TOTALLY SAFE →", size: 16 },
      { x: 645, y: 390, text: "PUSH & CLIMB", size: 14 }
    ],
    platforms: [
      { x: 30, y: 555, w: 210, h: 165, phase: "both" },
      // First crumbling trap bridge
      { x: 240, y: 555, w: 125, h: 38, phase: "both", crumble: true },
      // Spacious reworked middle sanctuary & box arena (375px wide: x=365..740!)
      { x: 365, y: 555, w: 375, h: 165, phase: "both" },
      // Optional overhead bypass stone above the spike
      { x: 465, y: 440, w: 110, h: 28, phase: "both" },
      // Solid mid stepping stone across the chasm
      { x: 780, y: 510, w: 85, h: 32, phase: "both" },
      // Final trap deck & fleeing exit
      { x: 910, y: 555, w: 270, h: 165, phase: "both" }
    ],
    hazards: [
      { x: 490, y: 535, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 76 },
      { x: 935, y: 535, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 80 }
    ],
    fallingBlocks: [
      { x: 170, y: 210, w: 52, h: 52, triggerX: 195, triggerDist: 62, dir: 1, stopY: 503 },
      { x: 610, y: 503, w: 52, h: 52, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 503 },
      { x: 795, y: 195, w: 54, h: 54, triggerX: 815, triggerDist: 65, dir: 1, stopY: 456 }
    ],
    shards: []
  },

  // =========================================================================
  // VI — STILLNESS & BLINK (Sky Eye Jump-Swap + Zig-Zag Shard Climb)
  // =========================================================================
  {
    id: 6,
    roman: "VI",
    title: "STILLNESS & BLINK",
    sub: "Every leap rewrites the room.",
    quote: "Don't look at where the floor is. Look at where it will be.",
    mechanic: "blink",
    mood: "verity",
    whisper: "EVERY JUMP BLINKS THE EYE  ·  TIME YOUR LANDINGS",
    spawn: { x: 105, y: 495 },
    goal: { x: 1075, y: 195, label: "SEEN" },
    requiresShard: true,
    checkpoints: [
      { x: 580, y: 502 }
    ],
    inscriptions: [
      { x: 315, y: 390, text: "IT CHANGES WHEN YOU JUMP", size: 15 },
      { x: 790, y: 145, text: "PREDICT THE NEXT BLINK", size: 16 }
    ],
    platforms: [
      { x: 30, y: 555, w: 195, h: 165, phase: "both" },
      { x: 255, y: 485, w: 140, h: 34, blink: "b" },
      { x: 420, y: 415, w: 140, h: 34, blink: "a" },
      { x: 515, y: 540, w: 135, h: 34, phase: "both" },
      { x: 250, y: 335, w: 135, h: 34, blink: "b" },
      { x: 65, y: 265, w: 135, h: 34, blink: "a" },
      { x: 605, y: 345, w: 145, h: 34, blink: "b" },
      { x: 780, y: 275, w: 145, h: 34, blink: "a" },
      { x: 960, y: 250, w: 215, h: 470, phase: "both" }
    ],
    hazards: [
      { x: 655, y: 325, w: 46, h: 20, dir: "up", blink: "a" }
    ],
    shards: [
      { x: 130, y: 220 }
    ]
  },

  // =========================================================================
  // VII — LIE OF DISTANCE (Perspective Scale Zoom + High Step)
  // =========================================================================
  {
    id: 7,
    roman: "VII",
    title: "LIE OF DISTANCE",
    sub: "Size is only what you refuse to question.",
    quote: "Step back far enough, and the canyon becomes a crack.",
    mechanic: "scale",
    mood: "clarity",
    whisper: "SHIFT / E  SHRINK OR EXPAND THE WORLD",
    spawn: { x: 105, y: 495 },
    goal: { x: 1075, y: 220, label: "FAR" },
    requiresShard: true,
    checkpoints: [
      { x: 540, y: 517 }
    ],
    inscriptions: [
      { x: 375, y: 315, text: "TOO WIDE?", size: 22 },
      { x: 710, y: 345, text: "TOO SMALL?", size: 16 }
    ],
    platforms: [
      { x: 30, y: 555, w: 195, h: 165, phase: "both" },
      { x: 515, y: 555, w: 390, h: 165, phase: "both" },
      { x: 625, y: 388, w: 175, h: 108, phase: "both" },
      { x: 830, y: 445, w: 95, h: 28, phase: "both", crumble: true },
      { x: 960, y: 275, w: 215, h: 445, phase: "both" }
    ],
    hazards: [
      { x: 990, y: 255, w: 54, h: 20, dir: "up", popUp: true, triggerDist: 92 }
    ],
    shards: [
      { x: 710, y: 525 }
    ]
  },

  // =========================================================================
  // VIII — ECHOES & PATIENCE (Wide Middle Veil Slab + Moving Slab + Dodging Arch)
  // =========================================================================
  {
    id: 8,
    roman: "VIII",
    title: "ECHOES & PATIENCE",
    sub: "When the wind turns, your hands forget.",
    quote: "Stop fighting the direction. Listen to where your steps land.",
    mechanic: "echo",
    mood: "mirror",
    whisper: "CROSS THE VEIL  ·  A ↔ D SWAPS  ·  WATCH MOVING STONE",
    spawn: { x: 95, y: 505 },
    goal: { x: 985, y: 220, label: "PATIENCE", dodgeToX: 1110 },
    swapVeilX: 545,
    checkpoints: [
      { x: 615, y: 432 }
    ],
    inscriptions: [
      { x: 545, y: 175, text: "MIRROR VEIL  (A ↔ D)", size: 17 }
    ],
    platforms: [
      { x: 30, y: 560, w: 205, h: 160, phase: "both" },
      { x: 270, y: 495, w: 115, h: 32, phase: "both", moveX: 40, moveSpeed: 1.4 },
      // Wide middle sanctuary platform (300px wide: x=430..730!) so A↔D swap never bounces you off!
      { x: 430, y: 470, w: 300, h: 38, phase: "both" },
      { x: 755, y: 395, w: 100, h: 32, phase: "both", crumble: true },
      { x: 865, y: 320, w: 85, h: 32, phase: "both", moveY: 42, moveSpeed: 1.8 },
      { x: 960, y: 275, w: 215, h: 445, phase: "both" }
    ],
    hazards: [
      { x: 672, y: 450, w: 44, h: 20, dir: "up", popUp: true, triggerDist: 76 }
    ],
    shards: []
  },

  // =========================================================================
  // IX — THE GAUNTLET (Invert + Crumble + Falling Blocks — Safe Checkpoint!)
  // =========================================================================
  {
    id: 9,
    roman: "IX",
    title: "THE GAUNTLET",
    sub: "Everything you learned is lying at once.",
    quote: "Hesitation drops the ceiling. Trust drops the floor.",
    mechanic: "invert",
    mood: "tension",
    whisper: "INVERT [SHIFT/E]  ·  READ CRACKS  ·  CLAIM THE SHARD",
    spawn: { x: 95, y: 505 },
    goal: { x: 1090, y: 175, label: "ASCEND" },
    requiresShard: true,
    checkpoints: [
      { x: 575, y: 382 }
    ],
    inscriptions: [
      { x: 320, y: 220, text: "BREATHE", phase: "a", size: 22 },
      { x: 320, y: 220, text: "FALL", phase: "b", size: 22 }
    ],
    platforms: [
      { x: 30, y: 560, w: 170, h: 160, phase: "both" },
      { x: 220, y: 495, w: 130, h: 34, phase: "a", crumble: true },
      { x: 370, y: 445, w: 125, h: 34, phase: "b" },
      { x: 515, y: 420, w: 135, h: 36, phase: "both" },
      { x: 350, y: 345, w: 120, h: 32, phase: "a" },
      { x: 165, y: 280, w: 125, h: 32, phase: "b" },
      { x: 675, y: 345, w: 130, h: 32, phase: "a", moveY: 32, moveSpeed: 2.1 },
      { x: 825, y: 270, w: 120, h: 32, phase: "b", crumble: true },
      { x: 965, y: 230, w: 215, h: 490, phase: "both" }
    ],
    hazards: [
      { x: 590, y: 400, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 75 },
      { x: 1005, y: 210, w: 50, h: 20, dir: "up", popUp: true, triggerDist: 90 }
    ],
    fallingBlocks: [
      { x: 260, y: 95, w: 52, h: 52, triggerX: 265, triggerDist: 65, dir: 1, stopY: 443 },
      { x: 860, y: 70, w: 52, h: 52, triggerX: 865, triggerDist: 65, dir: 1, stopY: 218 }
    ],
    shards: [
      { x: 225, y: 235, phase: "b" }
    ]
  },

  // =========================================================================
  // X — WEIGHT OF DOUBT (True Pushable-Box Climbing Puzzle + Trap Floor!)
  // =========================================================================
  {
    id: 10,
    roman: "X",
    title: "WEIGHT OF DOUBT",
    sub: "You cannot jump this wall alone.",
    quote: "Carry your burden to the edge — then step on top of it.",
    mechanic: "trap",
    mood: "clarity",
    whisper: "PUSH THE BOX RIGHT → JUMP ON TOP TO REACH THE HIGH LEDGE",
    spawn: { x: 90, y: 495 },
    goal: { x: 1085, y: 255, label: "CLIMB", dodgeToX: 990 },
    checkpoints: [
      { x: 755, y: 357 } // Placed safely ON the upper cliff after the box climb!
    ],
    inscriptions: [
      { x: 260, y: 410, text: "TOO HIGH TO JUMP", size: 15 },
      { x: 760, y: 230, text: "USE WHAT BLOCKS YOU", size: 15 }
    ],
    platforms: [
      { x: 30, y: 555, w: 585, h: 165, phase: "both" },
      // High cliff wall (555 -> 395 = 160px! Unreachable without pushing a 54px box!)
      { x: 615, y: 395, w: 195, h: 325, phase: "both" },
      // Sneaky crumbling bridge across gap
      { x: 810, y: 395, w: 115, h: 34, phase: "both", crumble: true },
      // Exit upper gallery (395 -> 310 = 85px)
      { x: 925, y: 310, w: 245, h: 410, phase: "both" }
    ],
    hazards: [
      { x: 680, y: 375, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 78 },
      { x: 1030, y: 290, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 85 }
    ],
    fallingBlocks: [
      // Pushable stone box ready to shove right up against the 160px cliff!
      { x: 215, y: 501, w: 54, h: 54, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 501 },
      // Ambush monolith dropping on the upper shelf
      { x: 950, y: 120, w: 50, h: 50, triggerX: 955, triggerDist: 65, dir: 1, stopY: 260 }
    ],
    shards: []
  },

  // =========================================================================
  // XI — THE SINKING GLASS (Unique Low-Mirror Arena — Exit High Top-Center!)
  // =========================================================================
  {
    id: 11,
    roman: "XI",
    title: "THE SINKING GLASS",
    sub: "The truth floats beneath the tide.",
    quote: "Dive far to the right, then rise into the middle of the sky.",
    mechanic: "mirror",
    mirrorY: 470,
    mood: "mirror",
    whisper: "SHIFT / E  DIVE UNDER THE GLASS  ·  EXIT IS HIGH CENTER",
    spawn: { x: 95, y: 390 },
    goal: { x: 600, y: 190, world: "top", label: "CROWN" },
    fakeGoal: { x: 1085, y: 380, world: "top", label: "SHORE" },
    requiresShard: true,
    checkpoints: [
      { x: 350, y: 392, world: "top" }
    ],
    inscriptions: [
      { x: 600, y: 270, text: "BELOW FIRST", size: 15 },
      { x: 930, y: 580, text: "THE SHARD WAITS", size: 14 }
    ],
    platforms: [
      // Upper world: stepping pillars + high central CROWN island!
      { x: 35, y: 430, w: 185, h: 40, world: "top" },
      { x: 265, y: 430, w: 170, h: 40, world: "top" }, // solid checkpoint
      { x: 480, y: 430, w: 165, h: 40, world: "top", fakeBridge: true, label: "SAFE" },
      { x: 690, y: 395, w: 145, h: 32, world: "top", moveY: 36, moveSpeed: 1.7 },
      { x: 880, y: 430, w: 285, h: 40, world: "top" },
      // High central return path to CROWN (comfortable 95px / 90px steps!)
      { x: 775, y: 335, w: 120, h: 30, world: "top" },
      { x: 520, y: 245, w: 160, h: 34, world: "top" },
      // Lower mirror truth world (underside of y:470)
      { x: 35, y: 470, w: 300, h: 38, world: "bottom" },
      { x: 390, y: 470, w: 320, h: 38, world: "bottom" },
      { x: 770, y: 470, w: 395, h: 38, world: "bottom" }
    ],
    hazards: [
      { x: 540, y: 508, w: 54, h: 20, dir: "down", world: "bottom", popUp: true, triggerDist: 90 },
      { x: 965, y: 410, w: 48, h: 20, dir: "up", world: "top", popUp: true, triggerDist: 85 }
    ],
    shards: [
      { x: 1020, y: 550, world: "bottom" }
    ]
  },

  // =========================================================================
  // XII — SKYWARD DROP (Open Floating Gravity Islands — Exit BOTTOM-RIGHT!)
  // =========================================================================
  {
    id: 12,
    roman: "XII",
    title: "SKYWARD DROP",
    sub: "Falling up was only half the trick.",
    quote: "Start high. Trust the sky to catch you on the way down.",
    mechanic: "gravity",
    mood: "tension",
    whisper: "FLIP GRAVITY [SHIFT/E]  ·  REAL EXIT IS BELOW",
    spawn: { x: 105, y: 155 },
    goal: { x: 1085, y: 500, label: "DROP" },
    fakeGoal: { x: 1085, y: 145, label: "ASCEND" },
    checkpoints: [
      { x: 595, y: 317 }
    ],
    inscriptions: [
      { x: 310, y: 200, text: "STAY HIGH?", size: 15, deceptive: true },
      { x: 875, y: 415, text: "LET GO", size: 16 }
    ],
    platforms: [
      // Start high top-left!
      { x: 35, y: 210, w: 185, h: 36, phase: "both" },
      // Floating mid-sky islands (zero flat ceiling wall!)
      { x: 255, y: 105, w: 205, h: 36, phase: "both" },
      { x: 245, y: 495, w: 210, h: 38, phase: "both" },
      // Central checkpoint anchor island
      { x: 510, y: 355, w: 175, h: 36, phase: "both" },
      // High bait ledge leading toward fake ASCEND
      { x: 745, y: 195, w: 425, h: 36, phase: "both" },
      { x: 735, y: 105, w: 160, h: 30, phase: "both", crumble: true },
      // Lower real exit landing deck
      { x: 740, y: 555, w: 430, h: 165, phase: "both" }
    ],
    hazards: [
      { x: 325, y: 141, w: 54, h: 20, dir: "down", popUp: true, triggerDist: 88 },
      { x: 830, y: 535, w: 52, h: 20, dir: "up", popUp: true, triggerDist: 85 }
    ],
    fallingBlocks: [
      { x: 930, y: 245, w: 54, h: 54, triggerX: 940, triggerDist: 70, dir: 1, stopY: 501 }
    ],
    shards: []
  },

  // =========================================================================
  // XIII — EYE OF THE WELL (U-Shaped Blink Descent → Pit Shard → Top-Center!)
  // =========================================================================
  {
    id: 13,
    roman: "XIII",
    title: "EYE OF THE WELL",
    sub: "Descend to see. Climb before it blinks.",
    quote: "The bottom holds the key. The center holds the sky.",
    mechanic: "blink",
    mood: "verity",
    whisper: "JUMP TO BLINK  ·  DIVE TO THE WELL FOR THE SHARD",
    spawn: { x: 105, y: 155 },
    goal: { x: 600, y: 150, label: "RISE" },
    requiresShard: true,
    checkpoints: [
      { x: 600, y: 542 }
    ],
    inscriptions: [
      { x: 255, y: 315, text: "↓  GOLD", size: 15 },
      { x: 945, y: 315, text: "↑  TEAL", size: 15 }
    ],
    platforms: [
      // Start top-left!
      { x: 35, y: 210, w: 170, h: 34, phase: "both" },
      // Left descending blink steps
      { x: 165, y: 315, w: 130, h: 32, blink: "b" },
      { x: 295, y: 420, w: 130, h: 32, blink: "a" },
      { x: 390, y: 510, w: 110, h: 30, blink: "b" },
      // Deep bottom well checkpoint island
      { x: 515, y: 580, w: 170, h: 140, phase: "both" },
      // Right ascending moving blink shaft
      { x: 730, y: 505, w: 130, h: 32, blink: "a" },
      { x: 880, y: 420, w: 140, h: 32, blink: "b", moveY: 32, moveSpeed: 1.8 },
      { x: 765, y: 305, w: 140, h: 32, blink: "a", moveX: 40, moveSpeed: 1.7 },
      // Top-center exit altar
      { x: 520, y: 205, w: 160, h: 34, phase: "both" }
    ],
    hazards: [
      { x: 805, y: 295, w: 46, h: 20, dir: "up", blink: "b" }
    ],
    shards: [
      { x: 645, y: 540 }
    ]
  },

  // =========================================================================
  // XIV — CHIMNEY OF LIES (Vertical Trap Tower — Start Bottom-Center!)
  // =========================================================================
  {
    id: 14,
    roman: "XIV",
    title: "CHIMNEY OF LIES",
    sub: "Every balcony begs you to rest.",
    quote: "Go up, not across. Trust neither wall.",
    mechanic: "trap",
    mood: "tension",
    whisper: "CLIMB THE TOWER  ·  PUSH THE BOX  ·  WATCH FAKE BALCONIES",
    spawn: { x: 545, y: 525 },
    goal: { x: 245, y: 155, label: "OUT", dodgeToX: 955 },
    checkpoints: [
      { x: 600, y: 352 }
    ],
    inscriptions: [
      { x: 265, y: 430, text: "SAFE STEP", size: 13, deceptive: true },
      { x: 935, y: 430, text: "REST HERE", size: 13, deceptive: true }
    ],
    platforms: [
      // Wide ground floor base in center
      { x: 405, y: 580, w: 390, h: 140, phase: "both" },
      // Left & right deceptive trap balconies!
      { x: 195, y: 495, w: 155, h: 30, phase: "both", fakeBridge: true, label: "SAFE" },
      { x: 850, y: 495, w: 155, h: 30, phase: "both", fakeBridge: true, label: "SAFE" },
      // Solid inner climb steps!
      { x: 325, y: 470, w: 115, h: 30, phase: "both" },
      { x: 760, y: 470, w: 115, h: 30, phase: "both" },
      // Mid central checkpoint balcony (with pushable box!)
      { x: 495, y: 390, w: 210, h: 34, phase: "both" },
      // Upper left & right wings
      { x: 215, y: 305, w: 155, h: 32, phase: "both", crumble: true },
      { x: 830, y: 305, w: 155, h: 32, phase: "both" },
      // Top-left & top-right twin exit galleries (dodges across the tower!)
      { x: 165, y: 210, w: 170, h: 32, phase: "both" },
      { x: 865, y: 210, w: 170, h: 32, phase: "both" },
      // Center top stepping stone connecting the twin roofs
      { x: 525, y: 215, w: 150, h: 28, phase: "both", crumble: true }
    ],
    hazards: [
      { x: 850, y: 285, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 78 },
      { x: 280, y: 190, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 72 }
    ],
    fallingBlocks: [
      { x: 510, y: 336, w: 54, h: 54, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 336 },
      { x: 575, y: 455, w: 52, h: 52, triggerX: 590, triggerDist: 65, dir: 1, stopY: 528 }
    ],
    shards: []
  },

  // =========================================================================
  // XV — MIRRORED U-TURN (Fetch Shard Far-Right → Return to Exit TOP-LEFT!)
  // =========================================================================
  {
    id: 15,
    roman: "XV",
    title: "MIRRORED U-TURN",
    sub: "You have to cross the veil twice.",
    quote: "Go east to earn it. Walk west to keep it.",
    mechanic: "echo",
    mood: "mirror",
    whisper: "GRAB SHARD RIGHT  ·  CROSS BACK TO TOP-LEFT EXIT",
    spawn: { x: 95, y: 500 },
    goal: { x: 120, y: 155, label: "RETURN" },
    requiresShard: true,
    swapVeilX: 595,
    checkpoints: [
      { x: 945, y: 517 }
    ],
    inscriptions: [
      { x: 595, y: 155, text: "MIRROR VEIL  (A ↔ D)", size: 16 },
      { x: 920, y: 265, text: "← NOW GO BACK", size: 14 }
    ],
    platforms: [
      // Lower left start
      { x: 35, y: 555, w: 285, h: 165, phase: "both" },
      { x: 375, y: 520, w: 145, h: 32, phase: "both", moveX: 40, moveSpeed: 1.5 },
      // Right shard sanctuary (controls swapped past x=595!)
      { x: 640, y: 555, w: 520, h: 165, phase: "both" },
      // Upper return route heading LEFT back across the veil!
      { x: 840, y: 455, w: 145, h: 32, phase: "both" },
      { x: 660, y: 370, w: 145, h: 32, phase: "both", crumble: true },
      { x: 430, y: 295, w: 155, h: 32, phase: "both" },
      { x: 255, y: 250, w: 130, h: 30, phase: "both", crumble: true },
      // Top-left final exit terrace
      { x: 35, y: 210, w: 195, h: 36, phase: "both" }
    ],
    hazards: [
      { x: 745, y: 535, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 82 },
      { x: 465, y: 275, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 75 }
    ],
    fallingBlocks: [
      { x: 1020, y: 225, w: 54, h: 54, triggerX: 1030, triggerDist: 65, dir: 1, stopY: 501 }
    ],
    shards: [
      { x: 1095, y: 510 }
    ]
  },

  // =========================================================================
  // XVI — POLARITY ALTAR (Symmetrical Invert Cathedral — Exit HIGH CENTER!)
  // =========================================================================
  {
    id: 16,
    roman: "XVI",
    title: "POLARITY ALTAR",
    sub: "The altar stands where both halves meet.",
    quote: "Claim the far edge, then return to the center of the lens.",
    mechanic: "invert",
    mood: "verity",
    whisper: "INVERT [SHIFT/E]  ·  SHARD FAR-RIGHT  ·  ALTAR TOP-CENTER",
    spawn: { x: 105, y: 495 },
    goal: { x: 600, y: 155, label: "ALTAR" },
    requiresShard: true,
    checkpoints: [
      { x: 600, y: 517 } // Permanent anchor dead-center bottom!
    ],
    inscriptions: [
      { x: 325, y: 275, text: "HOLLOW", phase: "a", size: 15 },
      { x: 875, y: 275, text: "SOLID", phase: "b", size: 15 }
    ],
    platforms: [
      // Symmetrical bottom start/center/right anchors
      { x: 35, y: 555, w: 205, h: 165, phase: "both" },
      { x: 490, y: 555, w: 220, h: 165, phase: "both" }, // Permanent safe checkpoint!
      { x: 960, y: 555, w: 205, h: 165, phase: "both" },
      // Left ascending wing
      { x: 280, y: 470, w: 150, h: 32, phase: "a" },
      { x: 185, y: 365, w: 145, h: 32, phase: "b" },
      { x: 345, y: 275, w: 120, h: 30, phase: "a" },
      // Right ascending wing to Shard
      { x: 770, y: 470, w: 150, h: 32, phase: "b" },
      { x: 870, y: 365, w: 145, h: 32, phase: "a" },
      { x: 985, y: 265, w: 160, h: 32, phase: "b" },
      { x: 755, y: 255, w: 120, h: 30, phase: "a", crumble: true },
      // Floating top-center ALTAR
      { x: 515, y: 210, w: 170, h: 36, phase: "both" }
    ],
    hazards: [
      { x: 1030, y: 535, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 82 }
    ],
    fallingBlocks: [
      { x: 540, y: 501, w: 54, h: 54, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 501 }
    ],
    shards: [
      { x: 1065, y: 220, phase: "b" }
    ]
  },

  // =========================================================================
  // XVII — TINY GIANTS (Reverse-Direction Scale Tower — Start RIGHT → Exit TOP-LEFT!)
  // =========================================================================
  {
    id: 17,
    roman: "XVII",
    title: "TINY GIANTS",
    sub: "Shrink the room to climb the titans.",
    quote: "From far away, every wall forgets how tall it is.",
    mechanic: "scale",
    mood: "clarity",
    whisper: "START RIGHT  ·  SHIFT / E  ZOOM OUT TO CLIMB HUGE STEPS",
    spawn: { x: 1085, y: 500 },
    goal: { x: 120, y: 145, label: "PEAK", dodgeToX: 210 },
    requiresShard: true,
    checkpoints: [
      { x: 600, y: 377 }
    ],
    inscriptions: [
      { x: 880, y: 345, text: "TOO TALL?", size: 19 },
      { x: 350, y: 200, text: "NOW CLIMB LEFT ←", size: 14 }
    ],
    platforms: [
      // Start BOTTOM-RIGHT!
      { x: 965, y: 555, w: 205, h: 165, phase: "both" },
      // Giant vertical titan step (555 -> 405 = 150px! Requires zoom-out macro jump!)
      { x: 755, y: 405, w: 155, h: 315, phase: "both" },
      // Central sanctuary checkpoint (safe flat stone!)
      { x: 515, y: 415, w: 170, h: 36, phase: "both" },
      // Lower shard ledge tucked left-bottom
      { x: 245, y: 510, w: 175, h: 34, phase: "both" },
      // Huge left climb (510 -> 340 = 170px, zoom out to launch straight up!)
      { x: 255, y: 340, w: 155, h: 32, phase: "both" },
      // Top-left final exit peak
      { x: 40, y: 200, w: 215, h: 38, phase: "both" }
    ],
    hazards: [
      { x: 815, y: 385, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 82 }
    ],
    fallingBlocks: [
      { x: 530, y: 361, w: 54, h: 54, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 361 }
    ],
    shards: [
      { x: 332, y: 465 }
    ]
  },

  // =========================================================================
  // XVIII — ECHO SELF (Your Past Trails 1.1s Behind You — Never Stop!)
  // =========================================================================
  {
    id: 18,
    roman: "XVIII",
    title: "ECHO SELF",
    sub: "Your own shadow learned how to hunt.",
    quote: "Don't step back into who you were a second ago.",
    mechanic: "echoSelf",
    hasEchoSelf: true,
    mood: "tension",
    whisper: "KEEP MOVING  ·  YOUR PAST SELF FOLLOWS 1s BEHIND",
    spawn: { x: 90, y: 500 },
    goal: { x: 1090, y: 215, label: "OUTRUN", dodgeToX: 995 },
    checkpoints: [
      { x: 585, y: 362 }
    ],
    inscriptions: [
      { x: 350, y: 240, text: "DON'T TURN BACK", size: 18 }
    ],
    platforms: [
      { x: 30, y: 555, w: 235, h: 165, phase: "both" },
      { x: 295, y: 480, w: 165, h: 34, phase: "both", crumble: true },
      { x: 495, y: 400, w: 185, h: 38, phase: "both" },
      { x: 715, y: 340, w: 155, h: 34, phase: "both", moveX: 40, moveSpeed: 1.8 },
      { x: 915, y: 270, w: 265, h: 450, phase: "both" },
      // Alternate low ambush path with box
      { x: 390, y: 555, w: 320, h: 165, phase: "both" }
    ],
    hazards: [
      { x: 530, y: 380, w: 46, h: 20, dir: "up", popUp: true, triggerDist: 80 },
      { x: 960, y: 250, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 85 }
    ],
    fallingBlocks: [
      { x: 430, y: 503, w: 52, h: 52, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 503 }
    ],
    shards: []
  },

  // =========================================================================
  // XIX — DOUBLE CROSS (Floating Top-Right REAL EXIT + Clean Fake FINISH Bait!)
  // =========================================================================
  {
    id: 19,
    roman: "XIX",
    title: "DOUBLE CROSS",
    sub: "You thought this was the end.",
    quote: "If an ending looks eager, it's probably a trap.",
    mechanic: "echo",
    hasEchoSelf: true,
    twistCounter: true,
    swapVeilX: 705,
    mood: "tension",
    whisper: "ALMOST THERE  ·  REACH 'FINISH'",
    spawn: { x: 90, y: 500 },
    goal: { x: 1122, y: 140, label: "REAL EXIT", revealOnFakeGoal: true },
    fakeGoal: { x: 1090, y: 495, label: "FINISH" },
    checkpoints: [
      { x: 485, y: 517 }
    ],
    inscriptions: [
      { x: 705, y: 145, text: "MIRROR VEIL  (A ↔ D)", size: 15 },
      { x: 970, y: 420, text: "ALMOST THERE...", size: 15, deceptive: true }
    ],
    platforms: [
      { x: 30, y: 555, w: 575, h: 165, phase: "both" },
      { x: 605, y: 555, w: 120, h: 38, phase: "both", crumble: true },
      { x: 725, y: 555, w: 455, h: 165, phase: "both" },
      // Clean floating staircase up to the top-right corner — NO tall wall behind fake FINISH!
      { x: 625, y: 445, w: 155, h: 32, phase: "both" },
      { x: 805, y: 365, w: 120, h: 32, phase: "both" },
      { x: 935, y: 280, w: 95, h: 32, phase: "both" },
      { x: 1045, y: 195, w: 145, h: 32, phase: "both" }
    ],
    hazards: [
      { x: 325, y: 535, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 82 },
      { x: 865, y: 535, w: 52, h: 20, dir: "up", popUp: true, triggerDist: 85 }
    ],
    fallingBlocks: [
      { x: 545, y: 501, w: 54, h: 54, pushable: true, triggerX: 0, triggerDist: 0, dir: 1, stopY: 501 },
      // Lower fake FINISH bait trap — cleanly clear of floating upper slabs!
      { x: 940, y: 430, w: 48, h: 48, triggerX: 950, triggerDist: 65, dir: 1, stopY: 507 }
    ],
    shards: []
  },

  // =========================================================================
  // XX — CONSCIENCE (Porcelain Crack → Neither Choice → Open the Dawn Seam!)
  // =========================================================================
  {
    id: 20,
    roman: "XX",
    title: "CONSCIENCE",
    sub: "The last illusion is thinking you must choose a side.",
    quote: "Look between the doors.",
    mechanic: "finale",
    mood: "clarity",
    whisper: "WALK TO THE LIGHT",
    spawn: { x: 145, y: 490 },
    wakeArch: { x: 880, y: 470, label: "WAKE UP" },
    leftArch: { x: 245, y: 470, label: "ACCEPT" },
    rightArch: { x: 955, y: 470, label: "DENY" },
    goal: { x: 600, y: 470, label: "SEE", hiddenUntilSeam: true, style: "seam" },
    inscriptions: [
      { x: 600, y: 230, text: "NEITHER ANSWER BREAKS THE FRAME", size: 20, finaleOnly: true }
    ],
    platforms: [
      { x: 30, y: 550, w: 660, h: 175, phase: "both" },
      { x: 690, y: 550, w: 85, h: 42, phase: "both", crumble: true },
      { x: 775, y: 550, w: 395, h: 175, phase: "both" }
    ],
    hazards: [
      { x: 420, y: 530, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 85, finaleOnly: true },
      { x: 740, y: 530, w: 48, h: 20, dir: "up", popUp: true, triggerDist: 85, finaleOnly: true }
    ],
    shards: []
  }
];
