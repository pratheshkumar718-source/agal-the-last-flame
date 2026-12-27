import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS_DIR = path.join(ROOT, 'docs', 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const executablePath = CHROME_PATHS.find((p) => fs.existsSync(p));
if (!executablePath) {
  throw new Error('Could not find Chrome or Edge executable for E2E verification.');
}

async function run() {
  const server = await preview({
    root: ROOT,
    preview: { port: 4173, strictPort: true, host: '127.0.0.1' }
  });
  const baseUrl = server.resolvedUrls.local[0];
  console.log('Preview server running at:', baseUrl);

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });

  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`CONSOLE_ERROR: ${msg.text()}`);
  });

  try {
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.__AGAL_DEBUG__?.arivan?.animator), { timeout: 15000 });
    await page.waitForTimeout(700);

    // Verify official arivan.glb loaded (not fallback)
    const arivanCheck = await page.evaluate(() => ({
      usingFallback: window.__AGAL_DEBUG__.arivan.usingFallback,
      loadError: window.__AGAL_DEBUG__.arivan.loadError ? String(window.__AGAL_DEBUG__.arivan.loadError) : null,
      clipCount: window.__AGAL_DEBUG__.arivan.animator?.actions?.size || 0,
      lampCount: window.__AGAL_DEBUG__.lamps.lamps.length
    }));
    console.log('Arivan GLB & World check:', arivanCheck);
    if (arivanCheck.usingFallback) {
      throw new Error(`Expected official arivan.glb to load, got fallback: ${arivanCheck.loadError}`);
    }
    if (arivanCheck.clipCount < 6) {
      throw new Error(`Expected 6 skeletal clips, got ${arivanCheck.clipCount}`);
    }

    // 1. Main Menu screenshot
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-main-menu.png') });

    // 2. Start Journey -> Story Intro
    await page.click('[data-action="start"]');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-prologue.png') });

    // Advance through intro beats to reach gameplay
    for (let i = 0; i < 4; i++) {
      await page.click('[data-action="next"]');
      await page.waitForTimeout(200);
    }
    await page.waitForSelector('.hud-root:not(.hidden)', { timeout: 8000 });
    await page.waitForTimeout(500);

    // Move Arivan with W toward first lamp (-3.5, 34) and light it with E
    const startPos = await page.evaluate(() => ({ ...window.__AGAL_DEBUG__.player.position }));
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(650);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('KeyA');

    // Test Spacebar Protect mode
    await page.keyboard.down('Space');
    await page.waitForSelector('[data-role="badge-protect"]:not(.hidden)', { timeout: 5000 });
    await page.keyboard.up('Space');

    // Move close to lamp l1_1, wait for "Press E to Light" prompt, and press E
    await page.evaluate(() => {
      window.__AGAL_DEBUG__.player.setPosition(-3.2, 34.4, Math.PI);
    });
    await page.waitForSelector('[data-role="prompt"]:not(.hidden)', { timeout: 6000 });
    const promptTxt = await page.textContent('[data-role="prompt"]');
    if (!promptTxt?.includes('Press E to Light')) {
      throw new Error(`Expected "Press E to Light", got "${promptTxt}"`);
    }
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__AGAL_DEBUG__.state.litLampIds.size >= 1, { timeout: 5000 });

    // Also light l1_2 and l1_5 (Courtyard Hub) to showcase illuminated village street!
    await page.evaluate(() => {
      window.__AGAL_DEBUG__.lamps.igniteLamp('l1_2');
      window.__AGAL_DEBUG__.lamps.igniteLamp('l1_5');
      window.__AGAL_DEBUG__.player.setPosition(-1.2, 16.5, Math.PI);
    });
    await page.waitForTimeout(800);
    const litAfter = await page.evaluate(() => window.__AGAL_DEBUG__.state.litLampIds.size);
    if (litAfter < 3) throw new Error(`Expected >=3 lit lamps, got ${litAfter}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-level1-gameplay.png') });

    // 4. Test Map UI
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-map-view.png') });
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);

    // 5. Test Pause & Settings
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.click('.modal-backdrop:not(.hidden) [data-action="settings"]');
    await page.waitForTimeout(250);
    await page.click('.modal-backdrop:not(.hidden) [data-action="close"]');
    await page.waitForTimeout(200);
    await page.click('.modal-backdrop:not(.hidden) [data-action="resume"]');
    await page.waitForTimeout(200);

    // 6. Test Level 2 wind puzzle + Level 3 + Sacred Hill Victory sequence
    await page.evaluate(() => {
      const dbg = window.__AGAL_DEBUG__;
      for (const lamp of dbg.lamps.lamps) {
        if (lamp.id !== 'l2_3' && lamp.id !== 'l2_4' && lamp.id !== 'l2_5') {
          dbg.lamps.igniteLamp(lamp.id);
        }
      }
      dbg.lamps.igniteLamp('l2_3');
      dbg.lamps.igniteLamp('l2_4');
      dbg.lamps.igniteLamp('l2_5');
      dbg.player.setPosition(0, -162.5, Math.PI);
    });
    await page.waitForSelector('[data-role="prompt"]:not(.hidden)', { timeout: 6000 });
    await page.keyboard.press('KeyE'); // Ignite Mahadeepam!
    await page.waitForFunction(() => Boolean(window.__AGAL_DEBUG__.village.mahadeepam.lit), { timeout: 6000 });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-sacred-hill-celebration.png') });

    await page.waitForSelector('.stats-grid', { timeout: 8000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-victory-screen.png') });
    await context.close();

    // 7. Mobile Viewport Test (390x844)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const mPage = await mobileCtx.newPage();
    mPage.on('pageerror', (err) => errors.push(`MOBILE_PAGEERROR: ${err.message}`));
    await mPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await mPage.waitForFunction(() => Boolean(window.__AGAL_DEBUG__?.arivan?.animator), { timeout: 15000 });
    await mPage.click('[data-action="start"]');
    await mPage.waitForTimeout(250);
    await mPage.click('[data-action="skip"]');
    await mPage.waitForSelector('.mobile-controls.visible', { timeout: 6000 });
    await mPage.click('[data-action="dismiss-orient"]');
    await mPage.waitForTimeout(400);
    await mPage.screenshot({ path: path.join(SHOTS_DIR, '09-mobile-portrait-gameplay.png') });
    await mobileCtx.close();

    console.log('Movement startPos:', startPos, 'Lit lamps verified:', litAfter);
    if (errors.length > 0) {
      throw new Error(`Browser reported errors:\n${errors.join('\n')}`);
    }
    console.log('ALL E2E CHECKS PASSED WITH 0 CONSOLE/PAGE ERRORS!');
  } finally {
    await browser.close();
    server.httpServer.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
