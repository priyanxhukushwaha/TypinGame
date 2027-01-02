<div align="center">

<img src="favicon.svg" alt="KeyRush Logo" width="76" height="76" />

# KeyRush

### Precision Typing Trainer Built for Speed, Flow, and Mastery

A fast, zero-dependency typing platform that blends focused speed drills, arcade combat, real-world coding practice, and keystroke telemetry into a single distraction-free workspace.

![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-00d4ff?style=flat-square&labelColor=0d0f13)
![Offline Ready](https://img.shields.io/badge/Offline-100%25%20Ready-2d9a7f?style=flat-square&labelColor=0d0f13)
![Modes](https://img.shields.io/badge/Modes-5-38bdf8?style=flat-square&labelColor=0d0f13)
![Languages](https://img.shields.io/badge/Code%20Languages-7-b67d2a?style=flat-square&labelColor=0d0f13)

<br />

<img src="assets/screenshots/home-sprint.jpg" alt="KeyRush Home Sprint Mode with Adaptive Chrome Navigation" width="100%" />

</div>

---

## Why KeyRush?

Most typing sites feel either sterile or bloated. **KeyRush** treats typing practice like a modern craft product — combining tactile visuals, instant feedback, and measurable skill progression with **zero accounts, zero trackers, and zero build steps**.

| Principle | What It Means for You |
| :--- | :--- |
| **Instant Launch** | Open in any browser and start typing on the very first keypress — works completely offline. |
| **Focused Flow** | Subtle focus dimming, crisp tabular metrics, and a calm surface keep your eyes on the next word. |
| **Real Progression** | Every session feeds your XP, rank, Personal Best ghost trace, daily word goal, and per-key heatmap. |
| **Built for Developers** | Train muscle memory on brackets, operators, and real syntax across 7 programming languages. |

---

## Product Tour

### 1. Home — Sprint Race
Timed (`15s`–`120s`) and word-count (`15`–`100`) typing sprints designed for pure speed and rhythm.
- **Ghost Racer:** Race against your own Personal Best trace or calibrated bots (`35`–`110 WPM`).
- **Combo Multipliers:** Build momentum with `x1`–`x8` streaks and instant score tracking.
- **Settings Drawer:** Tune duration, word count, weak-key drills, and on-screen guide keyboard without cluttering the stage.

---

### 2. Game — Fire Key (Arcade Wave Defense)
Turn accuracy into reflex under pressure. Clear descending targets before they breach your perimeter.

<p align="center">
  <img src="assets/screenshots/game-fire-key.png" alt="KeyRush Fire Key Arcade Wave Defense Mode" width="100%" />
</p>

- **Difficulty Presets:** Switch cleanly between **Chill**, **Normal**, and **Hyper** waves.
- **Custom Word Pools:** Drill standard **Words**, **Code**, or your own **Weak Keys**.
- **Power-Up Targets:** Hit special meteors for **2x XP** (gold), **Slow** (cyan), and **+1 Shield** (heal).
- **Live Feedback:** Animated lock-on trails, tracer projectiles, wave progression, and shield pips.

---

### 3. Developer Mode — Code Typing Lab
Bridge the gap between typing English prose and shipping production code.

<p align="center">
  <img src="assets/screenshots/developer-mode.jpg" alt="KeyRush Developer Mode with JavaScript Syntax Keys" width="100%" />
</p>

- **7 Languages:** *JavaScript*, *Python*, *Java*, *C++*, *HTML*, *CSS*, and *SQL*.
- **Two Practice Modes:**
  - **Syntax Keys:** High-frequency tokens, operators, and punctuation paired with a live focus-symbol strip.
  - **Real Code:** Multi-line idiomatic snippets for realistic coding cadence.
- **Flexible Sessions:** Choose `30s`, `60s`, or `120s` runs directly from the aligned segmented control bar.

---

### 4. Boss Raid
High-intensity typing battles against three escalating bosses: **Syntax Slime**, **Lag Golem**, and **Glitch Dragon**.
- Real-time HP bars and attack-charge timers reward sustained WPM.
- Streaks of **3+** unleash critical strikes for bonus damage.

---

### 5. Skill Lab — Analytics & Telemetry
A built-in diagnostic dashboard powered entirely by local run data.
- Lifetime KPIs, XP/level curve, and daily word-goal tracking.
- Weakest & slowest key identification with an interactive **per-key accuracy & speed heatmap**.
- **12 unlockable achievements** and full recent run history.

---

## Design & Audio Craft

- **Dual Themes:** Switch between **Smoky White** (light) and **Obsidian** (dark chrome) with a synchronized circular View Transition reveal.
- **Adaptive Chrome Navigation:** Collapsing pill navbar smoothly expands on hover or tap and auto-fits the active mode label with balanced spacing.
- **Tactile Segmented Controls:** Left-aligned control tracks keep secondary options calm so active selections and primary actions stand out immediately.
- **Mechanical Audio & Mistake Escalation:** Synthesized Web Audio key-switch sound engine (Mechanical, Soft, Off) paired with escalating voice feedback (`voice-1.mp3`–`voice-4.mp3`) and an automatic cooldown stop after excessive mistakes (`voice-5.mp3`).
- **Locally Bundled Typography:** Ships with the full **Ubuntu** font family offline — no external font CDNs required.

---

## Quick Start

No installs, no bundlers, no backend.

**Option 1 — Open directly**
Double-click `index.html` in any modern browser.

**Option 2 — Run a local static server**
```bash
python -m http.server 4173 --bind 127.0.0.1
```
Then open `http://127.0.0.1:4173`.

---

## Project Structure

```text
TypinGame/
├── index.html                  # Semantic layout for all 5 modes, modal & settings drawer
├── styles.css                  # Smoky White & Obsidian themes, chrome UI & responsive rules
├── favicon.svg                 # KeyRush obsidian-chrome keycap favicon
├── js/
│   ├── data.js                 # Word pools, quotes, 7 code languages, bosses & achievements
│   ├── audio.js                # Web Audio switch synth + mistake voice escalation
│   ├── storage.js              # localStorage profile, XP, PB ghost trace & key telemetry
│   ├── charts.js               # HiDPI Canvas WPM/error chart & particle FX
│   ├── keyboard.js             # On-screen guide keyboard & accuracy/speed heatmap
│   └── app.js                  # Mode engines, UI orchestration & adaptive nav controller
└── assets/
    ├── fonts/ubuntu/           # Locally bundled Ubuntu font family (+ UFL.txt)
    ├── screenshots/            # Product screenshots used in this README
    └── voice/                  # Local MP3 mistake-feedback clips (voice-1..5)
```

---

## Privacy & Tech Stack

- **Stack:** Vanilla HTML5, CSS3, ES6+ JavaScript, Canvas API, Web Audio API.
- **Storage:** All profiles, stats, personal bests, and preferences stay strictly in your browser's `localStorage`.
- **Zero Runtime Dependencies:** Fast cold start and full offline resilience.

---

## License

The bundled **Ubuntu** font family is distributed under the terms of [`assets/fonts/ubuntu/UFL.txt`](assets/fonts/ubuntu/UFL.txt).


## Author - @Priyanxhu Kushwaha