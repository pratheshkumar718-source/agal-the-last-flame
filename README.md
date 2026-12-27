# AGAL – The Last Flame

> *"One flame. A thousand lights. One promise."*

A stylized multi-world 3D top-down adventure game built with **Three.js**, **WebGL**, and **Vite**, where carrying and protecting a fragile lantern flame restores light, warmth, and community across three storm-swept towns.

---

## 1. Project Overview

**AGAL – The Last Flame** is a 3D story-driven adventure where a supernatural **Wind Monster** sweeps across festival towns, extinguishing every lamp and plunging the streets into darkness. Carrying the last surviving lantern, your Flame Keeper must relight each town's oil lamps to gradually weaken the monster, unlock the **Great Sacred Agal** at the summit, and unleash the accumulated light of every restored lamp to defeat the tempest.

---

## 2. Playable Worlds & Future Destinations

### Three Playable Towns
1. **Emberfield – The Forgotten Flame**: A warm coastal village of palm groves, tiled-roof homes, chalk courtyard patterns, and stone shelters. Master movement, wind protection, hidden courtyard lamps, and the northern sequence gate.
2. **Frostvale – The Frozen Lights**: A snow-covered mountain town featuring alpine pines, snow-capped roofs, a frozen lake, heated stone shelters, falling snow flurries, faster cold-weather flame drain, frozen-bridge thawing crystals, and an Alpine Star sequence.
3. **Mistwood – The Hidden Glow**: A dense misty forest settlement with mossy cottages, wooden stream bridges, waterfalls, rain droplets, thick emerald mist that parts as lamps ignite, hidden stream lanterns, and a multi-stage Spirit Cascade puzzle.

### Upcoming Destinations (Locked – In Development)
- **Sunscar** – Desert of Embers *(IN DEVELOPMENT)*
- **Tidehaven** – Shores of Light *(IN DEVELOPMENT)*
- **Skyreach** – The Cloud Kingdom *(IN DEVELOPMENT)*
- **Ashencrest** – The Volcanic Frontier *(IN DEVELOPMENT)*

---

## 3. Light Coins Economy

Every milestone awards **Light Coins** once per achievement (persisted safely in `localStorage` without repeat farming):

| Milestone | Reward |
| --- | --- |
| Light a new lamp | **+10 Light Coins** |
| Discover a hidden lamp | **+25 Light Coins** |
| Complete a lamp-network puzzle | **+50 Light Coins** |
| Complete a town mission milestone | **+100 Light Coins** |
| Complete an entire town | **+200 Light Coins** |
| Complete a town's hidden relic challenge | **+50 Light Coins** |

---

## 4. Unlockable Characters & Cosmetics

All characters share identical gameplay abilities and use the unified player controller, with original rigged 3D GLB models and animations (`IDLE`, `WALK`, `RUN`, `PROTECT`, `LIGHT_LAMP`, `VICTORY`):

- **Arivan – The Flame Keeper** *(Free / Default)*: Youthful flame keeper in off-white garments and a deep-indigo shoulder cloth carrying a classic brass lantern.
- **Ilaveni – The Light Seeker** *(500 Light Coins)*: Agile explorer with long braided hair, a teal-and-turquoise layered outfit, an exploration satchel, and a domed brass lantern.
- **Kavin – The Guardian** *(1,000 Light Coins)*: Broad-shouldered protector in earth-brown attire, a forest-green shoulder cloth, leather belt & wrist wraps, and a reinforced guardian lantern.
- **Maravan – The Lamp Master** *(1,500 Light Coins)*: Wise elder artisan with silver-grey hair and beard, a burgundy shawl, a lamp-maker tool pouch, and a tiered masterwork lantern.

Optional cosmetic **Lantern Flame Styles** (*Classic Amber Flame*, *Frostlight Aura*, *Mistwood Jade Glow*) can also be unlocked and equipped in the **Character Collection** screen without affecting gameplay balance.

---

## 5. Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `W A S D` or Arrow Keys | Virtual Joystick |
| Sprint | Hold `Shift` | Hold `RUN` Button |
| Light Lamp / Talk / Beacon | `E` | `LIGHT` Button |
| Shield Flame | Hold `SPACE` | Hold `SHIELD` Button |
| Town Map | `M` | `MAP` Button |
| Pause / Back | `ESC` | `Pause` Button |

---

## 6. Technology Stack & Architecture

- **3D Engine**: Three.js (`^0.172.0`)
- **Build Tool**: Vite (`^6.0.7`)
- **Language**: JavaScript ES Modules, HTML5, CSS3
- **Audio**: Native Web Audio API procedural synthesis
- **Persistence**: Browser `localStorage` (v2 multi-town & profile save with v1 migration)
- **Testing**: `node --test` unit suite + Playwright Chromium desktop & 7-viewport mobile E2E

```text
agal-the-last-flame/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── public/assets/models/          # arivan.glb, ilaveni.glb, kavin.glb, maravan.glb
├── scripts/
│   ├── generate-characters-glb.mjs
│   ├── verify-and-screenshot.mjs
│   └── verify-mobile.mjs
├── src/
│   ├── core/                      # Game, GameState, Save, Audio, Input, Scene, Performance
│   ├── world/                     # WorldDefs, WorldBuilder (Emberfield, Frostvale, Mistwood)
│   ├── environment/               # HouseBuilder, Tree, Lamp, WindSystem, LightingSystem, Collision
│   ├── player/                    # CharacterRegistry, Arivan (loader), PlayerAnimation, PlayerController, FlameController
│   ├── gameplay/                  # EconomyManager, LampManager, PuzzleManager, ObjectiveManager, NPCManager, LevelManager
│   └── ui/                        # MainMenu, WorldMapUI, CharacterSelectUI, HUD, MapUI, Pause, Settings, Victory
├── styles/                        # main.css, menu.css, game-ui.css
└── tests/                         # game-logic.test.js, puzzle-system.test.js
```

---

## 7. Installation, Build & Deployment

```bash
npm install
npm run dev       # Local development server
npm test          # Run automated unit tests
npm run build     # Build production bundle into dist/
```

Push to `main` to deploy automatically via `.github/workflows/deploy.yml` to GitHub Pages.

---

## 8. Screenshots

| Main Menu | World Selection |
| --- | --- |
| ![Main Menu](docs/screenshots/01-main-menu.png) | ![World Selection](docs/screenshots/02-world-selection.png) |

| 3D Character Collection | Frostvale – The Frozen Lights |
| --- | --- |
| ![Character Collection](docs/screenshots/03-character-select.png) | ![Frostvale Gameplay](docs/screenshots/04-frostvale-gameplay.png) |

| Mistwood – The Hidden Glow | Town Victory & Rewards |
| --- | --- |
| ![Mistwood Gameplay](docs/screenshots/05-mistwood-gameplay.png) | ![Victory Screen](docs/screenshots/06-victory-screen.png) |

| Mobile Landscape HUD |
| --- |
| ![Mobile Landscape](docs/screenshots/07-mobile-viewport.png) |

---

## 9. License

Released under the [MIT License](LICENSE).
