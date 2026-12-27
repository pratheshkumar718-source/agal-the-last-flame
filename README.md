# AGAL – The Last Flame

> *"One flame. A thousand lights. One promise."*

**[Play Live in Browser](https://pratheshkumar718-source.github.io/agal-the-last-flame/)** | **[GitHub Repository](https://github.com/pratheshkumar718-source/agal-the-last-flame)**

A stylized multi-world 3D top-down adventure game built with **Three.js**, **WebGL**, and **Vite**. Carrying and shielding the final surviving oil lantern, you restore light across storm-swept festival towns, weaken the grounded **Wind Monster** guarding each summit, and ignite the **Great Sacred Agal** to banish the storm and celebrate with every villager.

---

## 1. Project Overview & Storyline

On festival night, every street in the town glowed with golden oil lamps until the supernatural **Wind Monster** emerged from behind the **Great Sacred Agal** at the northern summit and blew a furious gale southward through every street. Lamps went dark, house windows faded, and villagers fled to shelter.

- **4-Scene 3D Opening Cinematic** *(skippable & replayable from the Main Menu via `Replay Intro`)*:
  1. Aerial sweep over the brightly lit village and celebrating townsfolk.
  2. The colossal grounded Wind Monster awakens directly behind the unlit Great Sacred Agal.
  3. Its town-wide wind gale tears southward through the streets, extinguishing lamps as villagers flee indoors.
  4. Grandfather shields the final surviving lantern, gazes toward the monster, and hands the flame to Arivan (`"Arivan, this is the last light remaining."` / `"I will bring the light back."`).
- **Continuous Boss Threat & Weakening**: The Wind Monster stays physically anchored on the stone boss dais behind each town's Great Sacred Agal, blowing directional wind, gusts, and debris across the entire map. Every ordinary Agal lamp you ignite sends a golden energy stream toward the monster, steadily reducing **Wind Monster Strength** from `100%` down to `15%`—making it unstable below `25%`, yet only lighting the Great Sacred Agal can destroy it.
- **4-Stage Dynamic World Restoration**: Progressing from *Darkness* (`0%`) through *First Spark* (`25%`), *Light Returns* (`50%`), *Hope Restored* (`75%`), and *The Beacon Awakens* (`100%`) warms house windows, reveals decorative lamps and path markers, and welcomes 3D villagers (elders, artisans, families, and children) back into the streets.
- **Final Boss Climax & 10-Second Town Celebration**:
  1. *The Final Threat* — At the summit, the Wind Monster unleashes one last gale while your Flame Keeper shields the lantern.
  2. *The Last Flame* — Restored town lamps channel golden energy streams into your raised lantern.
  3. *The Sacred Agal* — The central bowl and multi-tiered spouts ignite with a skyward pillar of golden light.
  4. *Darkness Shattered* — An expanding golden wave reverses and silences the wind while golden rings and `1,650` glowing particles disintegrate the Wind Monster.
  5. *The Light Has Returned* — Over the next 10 seconds, a golden wavefront spreads across the town, lighting houses, lamps, festival flames, and a starry night sky while children run joyfully through the streets and townsfolk clap, cheer, and admire the monument beneath **"THE LIGHT HAS RETURNED"** and the game's promise before opening the Victory Summary.

---

## 2. Playable Worlds & Future Destinations

### Three Playable Towns
1. **Emberfield – The Forgotten Flame**: Warm coastal village with tiled-roof homes, coconut palms, courtyard chalk patterns, stone shelters, a temple pond, connected wing-lamp puzzles, a 3-lamp sequence gate, Golden Embers, and the **Emberfield Grand Beacon**.
2. **Frostvale – The Frozen Lights**: Alpine snow town featuring pine ridges, snow-covered cabins, a frozen lake crossed via a thawed central bridge, heated braziers inside stone shelters, falling snowstorms with increased cold-weather drain, Frost Shards, and the **Frostvale Spire Beacon**.
3. **Mistwood – The Hidden Glow**: Mossy forest sanctuary with a glowing waterfall, teal stream, wooden bridge, rain & heavy emerald fog that clears as lamps ignite, stepping-stone spirit cascades, Forest Wisps, and the **Mistwood Sanctuary Beacon**.

### Upcoming Destinations (Locked – In Development)
- **Sunscar** – Desert of Embers *(IN DEVELOPMENT)*
- **Tidehaven** – Shores of Light *(IN DEVELOPMENT)*
- **Skyreach** – The Cloud Kingdom *(IN DEVELOPMENT)*
- **Ashencrest** – The Volcanic Frontier *(IN DEVELOPMENT)*

---

## 3. Light Coins Economy

Each milestone awards **Light Coins** once per town/achievement and persists safely via browser `localStorage` without duplicate farming or checkpoint exploits:

| Milestone | Reward |
| --- | --- |
| Light a new lamp | **+10 Light Coins** |
| Discover a hidden lamp | **+25 Light Coins** |
| Complete a lamp-network puzzle | **+50 Light Coins** |
| Complete a town mission milestone | **+100 Light Coins** |
| Complete an entire town | **+200 Light Coins** |
| Complete a town's hidden relic challenge | **+50 Light Coins** |

---

## 4. Playable Characters, NPCs & Cosmetics

All four playable characters use rigged 3D GLB models (`IDLE`, `WALK`, `RUN`, `PROTECT`, `LIGHT_LAMP`, `VICTORY` clips) with identical gameplay balance and a unified controller:

- **Arivan – The Flame Keeper** *(Free / Default)*: Youthful flame keeper in cream traditional garments and a deep-indigo shoulder cloth carrying a classic brass lantern.
- **Ilaveni – The Light Seeker** *(500 Light Coins)*: Agile explorer with long braided hair, a teal-and-turquoise layered outfit, an exploration satchel, and an ornate domed lantern.
- **Kavin – The Guardian** *(1,000 Light Coins)*: Broad-shouldered protector in earth-brown attire, a forest-green shoulder cloth, leather belt & wrist wraps, and a reinforced guardian lantern.
- **Maravan – The Lamp Master** *(1,500 Light Coins)*: Wise elder artisan with silver-grey hair and beard, a burgundy shawl, a lamp-maker tool pouch, and a tiered masterwork lantern.

Supporting cast includes **Grandfather (Elder Bran)** and distinct town residents (elders, adult men and women, artisans, and children) with bespoke idle, walking, talking, fleeing, sheltering, clapping, admiring, and joyful running animations, plus unlockable **Lantern Flame Styles** (*Classic Amber Flame*, *Frostlight Aura*, *Mistwood Jade Glow*).

---

## 5. Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `W A S D` or Arrow Keys | Virtual Joystick |
| Sprint | Hold `Shift` | Hold `RUN` Button |
| Light Lamp / Talk / Final Beacon | `E` | `LIGHT` Button |
| Shield Flame | Hold `SPACE` | Hold `SHIELD` Button |
| Town Map | `M` | `MAP` Button |
| Pause / Back | `ESC` | `Pause` Button |

Supports responsive portrait/landscape adaptation, multi-touch simultaneous movement + shielding + lighting, device-tier quality presets (`low`, `medium`, `high`), and optional haptic feedback.

---

## 6. Technology Stack & Architecture

- **3D Engine**: Three.js (`^0.172.0`)
- **Build Tool**: Vite (`^6.0.7`)
- **Language**: JavaScript ES Modules, HTML5, CSS3
- **Audio**: Native Web Audio API procedural synthesis (ambience, wind, flame crackle, coin chimes, monster roars, celebration chords)
- **Persistence**: Browser `localStorage` (v2 multi-town & profile save with safe v1 migration)
- **Testing**: `node --test` unit/integration suite + Playwright Chromium desktop & 7-viewport mobile E2E

```text
agal-the-last-flame/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD pipeline
├── public/assets/models/          # arivan.glb, ilaveni.glb, kavin.glb, maravan.glb
├── scripts/
│   ├── generate-characters-glb.mjs # Generates all 4 rigged GLB heroes
│   ├── verify-and-screenshot.mjs   # Full desktop E2E, cinematics & screenshot capture
│   └── verify-mobile.mjs           # 7-viewport responsive & multi-touch verification
├── src/
│   ├── core/                      # Game, GameState, SaveManager, AudioManager, InputManager, SceneManager, CinematicDirector, PerformanceManager
│   ├── world/                     # WorldDefs, WorldBuilder (Emberfield, Frostvale, Mistwood, Great Sacred Agal, Boss Dais, Stars)
│   ├── environment/               # WindMonster, WindSystem, HouseBuilder, Tree, Lamp, LightingSystem, CollisionSystem
│   ├── player/                    # CharacterRegistry, Arivan, PlayerAnimation, PlayerController, FlameController
│   ├── gameplay/                  # EconomyManager, LampManager, PuzzleManager, ObjectiveManager, NPCManager, TownRestorationManager, LevelManager, ScoreManager
│   └── ui/                        # MainMenu, StoryIntro, WorldMapUI, CharacterSelectUI, HUD, DialogueBox, MapUI, PauseMenu, SettingsMenu, VictoryScreen
├── styles/                        # main.css, menu.css, game-ui.css
└── tests/                         # game-logic.test.js, puzzle-system.test.js
```

---

## 7. Installation, Build & Deployment

```bash
npm install
npm run dev       # Local development server
npm test          # Run automated unit tests (8/8)
npm run build     # Build production bundle into dist/
```

Automated browser verification scripts (requires `vite build` first):

```bash
node scripts/verify-and-screenshot.mjs
node scripts/verify-mobile.mjs
```

Pushing to `main` automatically builds and deploys the site to GitHub Pages via `.github/workflows/deploy.yml`.

---

## 8. Screenshots

| Wind Monster Attack (Opening) | Grandfather & Last Flame |
| --- | --- |
| ![Opening Monster Attack](docs/screenshots/00-cinematic-monster-attack.png) | ![Opening Handover](docs/screenshots/00-cinematic-opening.png) |

| Main Menu | World Selection Map |
| --- | --- |
| ![Main Menu](docs/screenshots/01-main-menu.png) | ![World Selection](docs/screenshots/02-world-selection.png) |

| 3D Character Collection | Frostvale – The Frozen Lights |
| --- | --- |
| ![Character Collection](docs/screenshots/03-character-select.png) | ![Frostvale Gameplay](docs/screenshots/04-frostvale-gameplay.png) |

| Mistwood – The Hidden Glow | Final Boss Standoff |
| --- | --- |
| ![Mistwood Gameplay](docs/screenshots/05-mistwood-gameplay.png) | ![Final Boss Standoff](docs/screenshots/05b-final-boss-standoff.png) |

| Great Sacred Agal Climax | Town Celebration Aerial |
| --- | --- |
| ![Great Sacred Agal Climax](docs/screenshots/06a-climax-sacred-agal.png) | ![Town Celebration Aerial](docs/screenshots/06b-town-celebration-aerial.png) |

| Victory & Coin Rewards | Mobile Landscape HUD |
| --- | --- |
| ![Victory Screen](docs/screenshots/06-victory-screen.png) | ![Mobile Landscape](docs/screenshots/07-mobile-viewport.png) |

---

## 9. License

Released under the [MIT License](LICENSE).
