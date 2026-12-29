# LIMEN — Threshold of Perception

![LIMEN — Threshold of Perception](cover.png)

A surreal 2D perception and trap platformer built around the theme **"Unreliable Mechanic."**

> *"Nothing looks the same twice."*

**Play live:** https://r4j1kk.github.io/limen/

## Play
- **Controls:** `A` / `D` (or Arrow keys) Move · `Space` / `W` Jump · `Shift` / `E` Shift Perception · `R` Reset · `M` Mute
- **Mechanics:**
  - **Circular Inversion Lens** — An expanding aperture literally converts light into dark and dark into light, flipping solidity and even the Drifter himself.
  - **Gravity Roll (`180°`)**, **Mirror Lake Reflection**, **Moral Deception**, **Jump-Blink Sky Eye**, **Perspective Scale Zoom**, **Mirror Veil (`A ↔ D` Swap)**, **Pushable & Climbable Boxes**, **Echo Self**, **Counter-Rewind Twist**, and **20 Handcrafted Thresholds (`I`–`XX`)**.
  - **Strict Sequential Progression** — Thresholds unlock strictly in order (saved locally in `localStorage`).

## Structure
- `index.html` — Game shell & minimal floating gallery HUD
- `style.css` — Gallery styling, 35mm grain, HUD & ending screen
- `js/sound.js` — Procedural Web Audio soundscape & reactive foley
- `js/thresholds.js` — 20 unique handcrafted thresholds (`I`–`XX`)
- `js/engine.js` — Physics, pushable boxes, Echo Self, circular iris clipping renderer, and the Drifter

## Local Run
Serve the directory with any static HTTP server:
```bash
python -m http.server 8743
```
Then visit `http://127.0.0.1:8743/`.
