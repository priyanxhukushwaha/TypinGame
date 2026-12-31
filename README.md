# TypinGame (KeyRush)

A fast, zero-dependency, gamified typing speed trainer built with vanilla HTML, CSS, and JavaScript. Designed to make daily typing practice fun while measurably boosting speed and accuracy.

## Features

- **Home (Sprint Test):** Timed (`15s`–`120s`) or word-count (`15`–`100`) typing sprints with a live ghost racer (Personal Best ghost or bots from `35`–`110 WPM`), combo multipliers (`x1`–`x8`), live keyboard guide, and dynamic weak-key drills tucked neatly inside the right settings drawer.
- **Game (Falling Meteors):** Arcade wave defense where typing locks onto descending words with an animated dotted bullet trail, tracer projectiles on every keypress, glossy bubble targets, and special Gold (`2x`), Ice (slow), and Heal (`+1` shield) meteors.
- **Boss Raid:** Turn up your WPM to battle 3 escalating bosses (*Syntax Slime*, *Lag Golem*, *Glitch Dragon*) with HP bars, attack-charge timers, and critical strikes on streaks of 3+.
- **Developer Mode:** Practice coding syntax and real snippets across **7 languages** (*JavaScript*, *Python*, *Java*, *C++*, *HTML*, *CSS*, *SQL*) with custom *Language* and *Time* dropdowns and focus-symbol strips.
- **Skill Lab:** Lifetime KPIs, daily word-goal progress, weakest/slowest key diagnostics, live keyboard accuracy & speed heatmap, 12 unlockable achievements, and recent run history.
- **Custom Mistake Voice Escalation:** Escalating audio feedback across mistakes (`voice-1` through `voice-4`) and auto-stop with `voice-5` beyond 15 mistakes (*"Kya be , kitni galti karega, tham ja."*).
- **Two Polished Themes + Transitions:** *Smoky White* (light) and *Obsidian* (dark chrome) with a synchronized circular View Transition reveal, adaptive collapsing pill navbar, glossy chrome buttons, and locally bundled **Ubuntu** fonts.
- **100% Offline Ready:** Uses classic script tags, `localStorage` persistence, synthesized Web Audio effects, local MP3 voice clips, and bundled `Ubuntu` font files. No build step or backend required.

## Run Locally

Open `index.html` directly in your browser, **or** serve the folder with Python:

```bash
python -m http.server 4173 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:4173`.

## Project Structure

```text
├── index.html          # Semantic layout for all 5 modes, results modal, and settings sidebar
├── styles.css          # Smoky White & Obsidian themes, chrome buttons, adaptive nav pill, animations
├── js/
│   ├── data.js         # Word lists, quotes, code languages, bosses, ranks, and achievements
│   ├── audio.js        # Web Audio switch synth + custom mistake voice escalation
│   ├── storage.js      # localStorage profile, XP/levels, PB ghost trace, and key telemetry
│   ├── charts.js       # HiDPI Canvas WPM/error chart and particle bursts
│   ├── keyboard.js     # On-screen guide keyboard and live accuracy/latency heatmap
│   └── app.js          # Core engines for Home, Game, Boss Raid, Skill Lab, and Developer modes
├── fonts/ubuntu/       # Local Ubuntu font family (Ubuntu Font Licence included in UFL.txt)
└── voice/              # Mistake escalation voice clips (voice-1.mp3 .. voice-5.mp3)
```

## License

The bundled Ubuntu font files are distributed under the included `fonts/ubuntu/UFL.txt` license.
