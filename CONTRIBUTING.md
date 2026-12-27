# Contributing to AGAL – The Last Flame

Thank you for your interest in contributing to **AGAL – The Last Flame**!

## Development Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Regenerate the official rigged Arivan 3D GLB model if you modify `scripts/generate-arivan-glb.mjs`:
   ```bash
   npm run generate:arivan
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Run unit tests and production build before submitting changes:
   ```bash
   npm test
   npm run build
   ```

## Guidelines

- Maintain modular separation between `core/`, `player/`, `environment/`, `gameplay/`, and `ui/`.
- Keep all assets original or permissively licensed (MIT / CC0) and document credits in `README.md`.
- Ensure changes work cleanly on both desktop and mobile viewports without console errors.
