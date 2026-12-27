# AGAL – The Last Flame

> *"One flame. A thousand lights. One promise."*  
> **அகல் – கடைசி சுடர்**

A stylized low-poly 3D top-down adventure game built with **Three.js**, **WebGL**, and **Vite**, inspired by the warmth and community spirit of **Karthigai Deepam** in Tamil Nadu, India.

---

## 1. Project Overview

**AGAL – The Last Flame** places the player in the role of **Arivan**, an 18-year-old village flame keeper entrusted with protecting the last surviving sacred flame after a sudden storm extinguishes every lamp in his village.

Core gameplay philosophy:

> **Darkness is the puzzle. Light is the player's tool.**  
> *"A single person can carry the flame, but an entire community creates the light."*

---

## 2. Festival Inspiration

The game draws cultural inspiration from **Karthigai Deepam**, one of the oldest festivals of Tamil Nadu, where families clean their courtyards, draw traditional **kolams**, and illuminate clay **Agal Vilakku** oil lamps along doorsteps, streets, and temple hills until darkness turns into a sea of warm golden light.

---

## 3. Storyline

1. **Prologue**: On the eve of Karthigai Deepam, a fierce storm sweeps across the village, extinguishing every Agal lamp. Arivan's grandfather shields one last flame inside a traditional brass lantern and hands it to Arivan:
   > *"A flame is never just a flame, Arivan. It carries hope. As long as one light remains, darkness has not won."*
2. **The Journey**: Arivan traverses the Forgotten Street, braves the Wind's Trial, uncovers the Hidden Village's ancient lamp networks, and climbs the Sacred Hill.
3. **Restoration**: Each lamp lit brightens homes, brings villagers back into the streets, and prepares the summit **Mahadeepam** beacon, transforming the darkened village into an illuminated celebration.

---

## 4. Gameplay

- **Movement & Collision**: Smooth top-down 3D navigation with obstacle collision against traditional Tamil houses, compound walls, trees, temple tank, and locked gates.
- **Flame Stability (0–100)**: Wind intensity drains flame stability when exposed. Standing inside stone shelters/mandapams or near lit lamps stabilizes and restores the flame. Critical stability triggers visual flickering, extra sparks, and HUD warnings; reaching `0` allows instant checkpoint restart.
- **Protective Mode (`SPACE`)**: Arivan crouches and shields his brass lantern, drastically reducing wind drain at the cost of slower movement.
- **Lamp Interaction (`E`)**: 30 interactive terracotta Agal Vilakku lamps across 4 progressive zones (`Press E to Light`). Lamps cannot be double-counted.
- **Dynamic Wind**: Periodic wind shifts and gusts affect flame drain, sway coconut and shade trees, and drive visible wind particle streaks and Web Audio wind howling.
- **Connected Lamp Network Puzzles**:
  - **Network 1 (Level 1)**: Lighting the Central Courtyard Hub lamp reveals twin hidden wing lamps to complete the street network.
  - **Network 2 (Level 2)**: Discover and ignite the three Wind-Stone symbol lamps in order (**Sun / Gold → Breeze / Cyan → Leaf / Emerald**) to dispel the northern storm barrier.
  - **Network 3 (Level 3)**: A three-stage cascade (Outer Shrines → Inner Grove → Bridge Keepers) that reveals hidden stepping stones and opens the ascent to the Sacred Hill.

---

## 5. Features

- Original rigged & skinned 3D protagonist (`public/assets/models/arivan.glb`) with 6 skeletal animations (`IDLE`, `WALK`, `RUN`, `PROTECT`, `LIGHT_LAMP`, `VICTORY`) loaded via `GLTFLoader` + `AnimationMixer`, plus procedural fallback support.
- Dynamic lantern `PointLight` and spark particles mounted directly to Arivan's `LanternMount` bone.
- Three progressive village levels plus the Sacred Hill Mahadeepam finale (30 interactive Agal lamps, 3 Brass Oil Relic collectibles, 3 interconnected lamp puzzles).
- Progressive village restoration: houses glow from within, ambient sky warms from midnight indigo to golden dusk, NPCs emerge, and 180 festive lights ignite at victory.
- Full procedural Web Audio synthesizer (ambient drone, pentatonic melody, wind howl, flame crackle, footsteps, lamp ignition, puzzle chime, and victory fanfare) with autoplay-safe user unlock.
- Interactive Village Map (`M`), Pause Menu (`ESC`), Settings (Master/Music/SFX sliders, Mute, Low/Medium/High quality, Camera sensitivity, Mobile Vibration toggle), and `localStorage` save/continue persistence.
- Responsive mobile touch controls with multi-touch Pointer Events (virtual joystick + `LIGHT`, `SHIELD`, `RUN`, and `MAP` buttons), landscape orientation suggestion prompt, haptic feedback, and device-aware quality scaling.

---

## 6. Character Information

- **Arivan (அறிவன்)**: 18-year-old village flame keeper wearing an off-white veshti with gold border, deep indigo shoulder cloth (*angavastram*), waist cord, thread bracelet, barefoot appearance, and traditional brass lantern.
- **Grandfather (Thatha)**: Gives Arivan the final flame and guides his first steps.
- **Velan the Potter**: Introduces the clay Agal lamps and courtyard puzzle clue.
- **Paati (Village Elder)**: Shares the Wind-Stone sequence clue in Level 2.
- **Kavin (Village Child)**: Hints at hidden Brass Oil Relics and the three-stage grove network.
- **Meenakshi & Senthil**: Villagers who emerge as the village lights are restored.

---

## 7. Levels

1. **Level 1: The Forgotten Street** — Learn movement, lighting 10 Agal lamps, shelters, and Network 1 courtyard puzzle.
2. **Level 2: The Wind's Trial** — Brave strong gusts across open courtyards, use Protective Mode (`SPACE`), and solve the Wind-Stone sequence puzzle.
3. **Level 3: The Hidden Village** — Explore the ancient quarter, gather 3 Brass Oil Relics, and awaken the 3-stage lamp network.
4. **Final Sequence: The Sacred Hill** — Ascend the stepped stone climb under gale winds and ignite the **Mahadeepam** beacon.

---

## 8. Technology Stack

- **3D Engine**: [Three.js](https://threejs.org/) (`^0.172.0`)
- **Build Tool**: [Vite](https://vite.dev/) (`^6.0.7`)
- **Language**: JavaScript ES Modules, HTML5, CSS3
- **Audio**: Native Web Audio API (procedural synthesis)
- **Persistence**: Browser `localStorage`
- **Testing**: Node built-in test runner (`node --test`) + Playwright Chromium E2E verification (`playwright-core`)

---

## 9. Architecture

```text
agal-the-last-flame/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── public/
│   ├── assets/models/arivan.glb   # Official rigged & animated Arivan GLB
│   └── favicon.svg
├── scripts/
│   ├── generate-arivan-glb.mjs    # Reproducible Three.js GLB rig & clip generator
│   └── verify-and-screenshot.mjs  # Headless browser E2E & screenshot suite
├── src/
│   ├── main.js
│   ├── core/                      # Game loop, GameState, Save, Audio, Input, Scene, Performance
│   ├── player/                    # Arivan GLB loader, PlayerAnimation, PlayerController, FlameController
│   ├── environment/               # VillageBuilder, HouseBuilder, Tree, Lamp, Wind, Lighting, Collision
│   ├── gameplay/                  # LampManager, PuzzleManager, LevelManager, ObjectiveManager, NPCs, Score
│   ├── ui/                        # MainMenu, StoryIntro, HUD, DialogueBox, Pause, Settings, Map, Victory
│   └── utils/                     # Constants, EventBus, Helpers
├── styles/                        # main.css, menu.css, game-ui.css
└── tests/                         # Automated unit tests (game-logic & puzzle-system)
```

---

## 10. Installation

```bash
npm install
npm run dev
```

Open the local Vite URL (default `http://localhost:5173`) in a modern browser.

---

## 11. Build & Test

```bash
# Run unit tests
npm test

# Build production bundle into dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## 12. Deployment

This repository includes a preconfigured GitHub Actions workflow at `.github/workflows/deploy.yml` and relative subpath-safe Vite config (`base: './'`).

To deploy on GitHub Pages:
1. Push the repository to GitHub (`main` or `master` branch).
2. In the GitHub repository settings, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Each push automatically runs `npm ci`, `npm test`, `npm run build`, and deploys `./dist` to GitHub Pages.

---

## 13. Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `W A S D` or Arrow Keys | Virtual Joystick |
| Sprint | Hold `Shift` | Hold `RUN` Button |
| Light Lamp / Talk / Beacon | `E` | `LIGHT` Button |
| Protect Flame | Hold `SPACE` | Hold `SHIELD` Button |
| Village Map | `M` | `MAP` Button |
| Pause / Back | `ESC` | `Pause` Button |

---

## 14. Screenshots

| Main Menu | Story Prologue |
| --- | --- |
| ![Main Menu](docs/screenshots/01-main-menu.png) | ![Story Prologue](docs/screenshots/02-prologue.png) |

| Level 1 Courtyard Gameplay | Village Map |
| --- | --- |
| ![Level 1 Gameplay](docs/screenshots/03-level1-gameplay.png) | ![Village Map](docs/screenshots/04-map-view.png) |

| Sacred Hill Celebration | Victory Screen |
| --- | --- |
| ![Sacred Hill Celebration](docs/screenshots/05-sacred-hill-celebration.png) | ![Victory Screen](docs/screenshots/06-victory-screen.png) |

| Mobile Responsive Viewport |
| --- |
| ![Mobile Viewport](docs/screenshots/07-mobile-viewport.png) |

---

## 15. Credits

- **Game Design, 3D Village, Character Rigging, Audio & Code**: Original work created for *AGAL – The Last Flame* (MIT License).
- **3D Rendering**: Three.js (MIT License).
- **Build System**: Vite (MIT License).

---

## 16. License

Released under the [MIT License](LICENSE).

---

## 17. Acknowledgements

Inspired by the timeless Tamil cultural tradition of **Karthigai Deepam** — celebrating hope, community, and light overcoming darkness.
