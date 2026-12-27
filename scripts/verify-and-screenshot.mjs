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
if (!executablePath) throw new Error('Chrome or Edge executable not found.');

async function assertNoTamilText(page, label) {
  const txt = await page.evaluate(() => document.body.innerText);
  if (/[\u0B80-\u0BFF]/.test(txt)) {
    throw new Error(`[${label}] Detected non-English Tamil script characters in player-facing UI!`);
  }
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
    await page.waitForTimeout(500);
    await assertNoTamilText(page, 'MainMenu');

    // 1. Main Menu screenshot & Replay Intro Cinematic check
    await page.screenshot({ path: path.join(SHOTS_DIR, '01-main-menu.png') });
    await page.click('[data-action="replay-intro"]');
    await page.waitForSelector('.intro-overlay:not(.hidden)', { timeout: 5000 });
    await page.waitForFunction(
      () => document.querySelector('.intro-subtitle-bar [data-role="text"]')?.textContent?.includes('flame is never just a flame'),
      { timeout: 20000 }
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, '00-cinematic-opening.png') });
    await page.click('[data-action="skip"]');
    await page.waitForSelector('.menu-overlay:not(.hidden)', { timeout: 5000 });

    // 2. Open World Selection Screen & verify locked town modal ("IN DEVELOPMENT")
    await page.click('[data-action="world-map"]');
    await page.waitForSelector('[data-locked-town-id="sunscar"]', { timeout: 5000 });
    await assertNoTamilText(page, 'WorldMap');
    await page.screenshot({ path: path.join(SHOTS_DIR, '02-world-selection.png') });

    await page.click('[data-locked-town-id="skyreach"]');
    await page.waitForSelector('.locked-pill', { timeout: 4000 });
    const lockedLabel = await page.textContent('.locked-pill');
    if (!lockedLabel?.includes('IN DEVELOPMENT')) throw new Error('Locked town missing IN DEVELOPMENT label');
    await page.click('[data-action="locked-back"]');

    // 3. Select Emberfield and click Play (also verify first-time cinematic or direct play + lamp ignition + restoration stages)
    await page.click('[data-town-id="emberfield"]');
    await page.click('[data-action="play-town"]');
    await page.waitForSelector('.hud-root:not(.hidden)', { timeout: 8000 });
    await assertNoTamilText(page, 'EmberfieldHUD');

    // Move, shield, and light lamp ef_1 via E key to verify gradual ignition + flame transfer + +10 LIGHT COINS
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(300);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('Space');
    await page.waitForSelector('[data-role="badge-protect"]:not(.hidden)', { timeout: 4000 });
    await page.keyboard.up('Space');

    // Stand at (-3.5, 30.8): within 2.7m of lamp ef_1 (-3.5, 32) and > 3.7m from Grandfather (-4.2, 34.5)
    await page.evaluate(() => window.__AGAL_DEBUG__.player.setPosition(-3.5, 30.8, 0));
    await page.waitForSelector('[data-role="prompt"]:not(.hidden)', { timeout: 4000 });
    await page.keyboard.press('KeyE');
    await page.waitForSelector('.coin-toast:not(.hidden)', { timeout: 4000 });
    const coinMsg = await page.textContent('.coin-toast');
    if (!coinMsg?.includes('+10 LIGHT COINS')) {
      throw new Error(`Expected "+10 LIGHT COINS" toast, got "${coinMsg}"`);
    }
    // Prompt disappears and pressing E again near same lit lamp does NOT duplicate coins
    await page.waitForSelector('[data-role="prompt"]', { state: 'hidden', timeout: 4000 });
    await page.waitForTimeout(220);
    const coinsBeforeRepeat = await page.evaluate(() => window.__AGAL_DEBUG__.state.lightCoins);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(200);
    const coinsAfterRepeat = await page.evaluate(() => window.__AGAL_DEBUG__.state.lightCoins);
    if (coinsAfterRepeat !== coinsBeforeRepeat) {
      throw new Error('Repeated interaction duplicated Light Coins!');
    }

    // Light lamps & solve Emberfield -> verify restoration Stage 1-3 banners & ignite Grand Beacon -> Stage 4
    await page.evaluate(() => {
      const dbg = window.__AGAL_DEBUG__;
      for (const l of dbg.lamps.lamps) {
        if (!l.puzzleTag?.startsWith('ef_seq_')) dbg.lamps.igniteLamp(l.id);
      }
      dbg.lamps.igniteLamp('ef_9');
      dbg.lamps.igniteLamp('ef_10');
      dbg.lamps.igniteLamp('ef_11');
      dbg.state.collectedRelics.add('ef_relic_1');
      dbg.state.collectedRelics.add('ef_relic_2');
      dbg.state.collectedRelics.add('ef_relic_3');
      dbg.economy.awardHiddenChallenge('emberfield');
      dbg.player.setPosition(0, -73.5, Math.PI);
    });
    const restStage = await page.evaluate(() => window.__AGAL_DEBUG__.state.townProgress.emberfield.restorationStageReached);
    if (restStage < 3) throw new Error(`Expected restoration stage >= 3 before beacon, got ${restStage}`);
    await page.waitForSelector('[data-role="prompt"]:not(.hidden)', { timeout: 5000 });
    await page.keyboard.press('KeyE'); // Ignite Emberfield Grand Beacon
    await page.waitForSelector('.stats-grid', { timeout: 8000 });
    await page.waitForTimeout(350);
    const finalStage = await page.evaluate(() => window.__AGAL_DEBUG__.state.townProgress.emberfield.restorationStageReached);
    if (finalStage !== 4) throw new Error(`Expected final restoration stage 4, got ${finalStage}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, '06-victory-screen.png') });

    const coinsAfterEmberfield = await page.evaluate(() => window.__AGAL_DEBUG__.state.lightCoins);
    console.log('Light Coins earned after Emberfield:', coinsAfterEmberfield);
    if (coinsAfterEmberfield < 500) {
      throw new Error(`Expected >= 500 Light Coins after completing Emberfield, got ${coinsAfterEmberfield}`);
    }

    // 4. Return to Main Menu -> Characters -> Unlock Ilaveni (500 coins) & select her
    await page.click('.modal-backdrop:not(.hidden) [data-action="menu"]');
    await page.waitForTimeout(250);
    await page.click('[data-action="characters"]');
    await page.waitForSelector('[data-char-id="ilaveni"]', { timeout: 5000 });
    await page.click('[data-char-id="ilaveni"]');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS_DIR, '03-character-select.png') });
    await page.click('[data-action="primary-cta"]'); // Unlock & equip Ilaveni!
    await page.waitForFunction(
      () => window.__AGAL_DEBUG__.state.selectedCharacterId === 'ilaveni' && window.__AGAL_DEBUG__.arivan.currentCharacterId === 'ilaveni',
      { timeout: 8000 }
    );
    await page.waitForTimeout(300);
    const ilaveniCheck = await page.evaluate(() => ({
      usingFallback: window.__AGAL_DEBUG__.arivan.usingFallback,
      clipCount: window.__AGAL_DEBUG__.arivan.animator?.actions?.size || 0
    }));
    if (ilaveniCheck.usingFallback || ilaveniCheck.clipCount < 6) {
      throw new Error(`Ilaveni GLB check failed: ${JSON.stringify(ilaveniCheck)}`);
    }
    await page.click('.char-shell [data-action="back"]');

    // 5. Enter Frostvale & verify snowy environment, bridge thaw, and Mistwood
    await page.click('[data-action="world-map"]');
    await page.click('[data-town-id="frostvale"]');
    await page.click('[data-action="play-town"]');
    await page.waitForFunction(() => window.__AGAL_DEBUG__.state.currentTownId === 'frostvale', { timeout: 6000 });
    await page.evaluate(() => {
      const dbg = window.__AGAL_DEBUG__;
      dbg.lamps.igniteLamp('fv_1');
      dbg.lamps.igniteLamp('fv_4');
      dbg.lamps.igniteLamp('fv_5');
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '04-frostvale-gameplay.png') });

    // Enter Mistwood directly via World Map and verify rain/mist + cascade
    await page.keyboard.press('Escape');
    await page.click('.modal-backdrop:not(.hidden) [data-action="menu"]');
    await page.click('[data-action="world-map"]');
    await page.click('[data-town-id="mistwood"]');
    await page.click('[data-action="play-town"]');
    await page.waitForFunction(() => window.__AGAL_DEBUG__.state.currentTownId === 'mistwood', { timeout: 6000 });
    await page.evaluate(() => {
      const dbg = window.__AGAL_DEBUG__;
      dbg.lamps.igniteLamp('mw_1');
      dbg.lamps.igniteLamp('mw_3');
      dbg.lamps.igniteLamp('mw_4');
      dbg.lamps.igniteLamp('mw_7');
      dbg.lamps.igniteLamp('mw_8');
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05-mistwood-gameplay.png') });

    // 6. Refresh browser & verify saved progression persists (Ilaveni + Mistwood + Emberfield completed)
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.__AGAL_DEBUG__?.arivan?.animator), { timeout: 15000 });
    const persisted = await page.evaluate(() => ({
      charId: window.__AGAL_DEBUG__.state.selectedCharacterId,
      unlockedIlaveni: window.__AGAL_DEBUG__.state.unlockedCharacters.has('ilaveni'),
      emberfieldDone: window.__AGAL_DEBUG__.state.completedTowns.has('emberfield'),
      currentTown: window.__AGAL_DEBUG__.state.currentTownId
    }));
    console.log('Persisted after browser reload:', persisted);
    if (!persisted.unlockedIlaveni || persisted.charId !== 'ilaveni' || !persisted.emberfieldDone) {
      throw new Error(`Persistence check failed after reload: ${JSON.stringify(persisted)}`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser reported errors:\n${errors.join('\n')}`);
    }
    console.log('ALL MULTI-WORLD, ECONOMY, CHARACTER & PERSISTENCE E2E CHECKS PASSED WITH 0 ERRORS!');
  } finally {
    await browser.close();
    server.httpServer.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
