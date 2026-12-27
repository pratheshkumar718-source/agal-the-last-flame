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
if (!executablePath) throw new Error('Chrome/Edge executable not found.');

const VIEWPORTS = [
  { name: 'portrait-360x800', width: 360, height: 800, portrait: true },
  { name: 'portrait-390x844', width: 390, height: 844, portrait: true },
  { name: 'portrait-412x915', width: 412, height: 915, portrait: true },
  { name: 'portrait-430x932', width: 430, height: 932, portrait: true },
  { name: 'landscape-667x375', width: 667, height: 375, portrait: false },
  { name: 'landscape-844x390', width: 844, height: 390, portrait: false },
  { name: 'landscape-915x412', width: 915, height: 412, portrait: false }
];

function rectsOverlap(a, b, pad = 2) {
  return !(
    a.right - pad <= b.left ||
    a.left + pad >= b.right ||
    a.bottom - pad <= b.top ||
    a.top + pad >= b.bottom
  );
}

async function assertLayoutClean(page, vp) {
  const layout = await page.evaluate(() => {
    const sw = document.documentElement.scrollWidth;
    const iw = window.innerWidth;
    const ih = window.innerHeight;
    const canvasRect = document.getElementById('game-canvas').getBoundingClientRect();

    const getVisibleRect = (sel) => {
      const el = document.querySelector(sel);
      if (!el || el.offsetParent === null) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };

    const buttons = [
      '[data-action="pause"]',
      '[data-action="touch-map"]',
      '[data-action="touch-run"]',
      '[data-action="touch-protect"]',
      '[data-action="touch-interact"]'
    ].map((sel) => ({ sel, rect: getVisibleRect(sel) }));

    return {
      sw,
      iw,
      ih,
      canvasW: Math.round(canvasRect.width),
      canvasH: Math.round(canvasRect.height),
      joy: getVisibleRect('[data-role="joystick"]'),
      actions: getVisibleRect('.mobile-action-cluster'),
      hudTop: getVisibleRect('.hud-top'),
      buttons
    };
  });

  if (layout.sw > layout.iw) {
    throw new Error(`[${vp.name}] Horizontal overflow: scrollWidth=${layout.sw} > innerWidth=${layout.iw}`);
  }
  if (Math.abs(layout.canvasW - vp.width) > 2 || Math.abs(layout.canvasH - vp.height) > 2) {
    throw new Error(`[${vp.name}] Canvas mismatch: ${layout.canvasW}x${layout.canvasH} vs ${vp.width}x${vp.height}`);
  }
  if (!layout.joy || !layout.actions) {
    throw new Error(`[${vp.name}] Missing mobile joystick or action cluster`);
  }
  if (rectsOverlap(layout.joy, layout.actions)) {
    throw new Error(`[${vp.name}] Joystick overlaps action buttons`);
  }
  if (layout.hudTop && (rectsOverlap(layout.hudTop, layout.joy) || rectsOverlap(layout.hudTop, layout.actions))) {
    throw new Error(`[${vp.name}] Top HUD overlaps bottom controls`);
  }

  for (const b of layout.buttons) {
    if (!b.rect) throw new Error(`[${vp.name}] Button not visible: ${b.sel}`);
    if (b.rect.left < -1 || b.rect.top < -1 || b.rect.right > vp.width + 1 || b.rect.bottom > vp.height + 1) {
      throw new Error(`[${vp.name}] Button clipped outside viewport: ${b.sel} ${JSON.stringify(b.rect)}`);
    }
  }
}

async function run() {
  const server = await preview({
    root: ROOT,
    preview: { port: 4174, strictPort: true, host: '127.0.0.1' }
  });
  const baseUrl = server.resolvedUrls.local[0];
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });

  const errors = [];

  try {
    // 1. Test all 7 mobile viewports for layout, orientation prompt, menus, and canvas resize
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: true,
        isMobile: true
      });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(`[${vp.name}] PAGEERROR: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`[${vp.name}] CONSOLE: ${m.text()}`);
      });

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => Boolean(window.__AGAL_DEBUG__?.arivan?.animator), { timeout: 15000 });

      // Check Start Menu fits without clipping
      const startBox = await page.locator('[data-action="start"]').boundingBox();
      if (!startBox || startBox.y + startBox.height > vp.height + 2) {
        throw new Error(`[${vp.name}] Start button clipped on Main Menu`);
      }

      await page.click('[data-action="start"]');
      await page.waitForTimeout(200);
      await page.click('[data-action="skip"]');
      await page.waitForSelector('.hud-root:not(.hidden)', { timeout: 8000 });

      if (vp.portrait) {
        await page.waitForSelector('.orientation-banner:not(.hidden)', { timeout: 4000 });
        if (vp.name === 'portrait-390x844') {
          await page.waitForTimeout(400);
          await page.screenshot({ path: path.join(SHOTS_DIR, '08-mobile-portrait-rotate.png') });
        }
        await page.click('[data-action="dismiss-orient"]');
        await page.waitForSelector('.orientation-banner', { state: 'hidden', timeout: 4000 });
      } else {
        const orientHidden = await page.locator('.orientation-banner').evaluate((el) => el.classList.contains('hidden'));
        if (!orientHidden) throw new Error(`[${vp.name}] Orientation prompt should be hidden in landscape`);
      }

      await assertLayoutClean(page, vp);

      if (vp.name === 'landscape-844x390') {
        await page.screenshot({ path: path.join(SHOTS_DIR, '07-mobile-viewport.png') });
      }

      // Check Pause + Settings (including Vibration toggle) fit cleanly
      await page.click('[data-action="pause"]');
      await page.waitForTimeout(150);
      await page.click('.modal-backdrop:not(.hidden) [data-action="settings"]');
      await page.waitForSelector('#set-vibrate', { timeout: 4000 });
      await page.click('.modal-backdrop:not(.hidden) [data-action="close"]');
      await page.click('.modal-backdrop:not(.hidden) [data-action="resume"]');

      await ctx.close();
      console.log(`PASS viewport ${vp.name}`);
    }

    // 2. Test dynamic orientation change + multi-touch joystick + Shield + Run + Light interaction
    const playCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const pPage = await playCtx.newPage();
    pPage.on('pageerror', (e) => errors.push(`[gameplay] PAGEERROR: ${e.message}`));

    await pPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await pPage.waitForFunction(() => Boolean(window.__AGAL_DEBUG__?.arivan?.animator), { timeout: 15000 });
    await pPage.click('[data-action="start"]');
    await pPage.waitForTimeout(150);
    await pPage.click('[data-action="skip"]');
    await pPage.waitForSelector('.hud-root:not(.hidden)', { timeout: 8000 });

    // Simulate rotating phone from portrait 390x844 -> landscape 844x390
    await pPage.setViewportSize({ width: 844, height: 390 });
    await pPage.waitForTimeout(300);
    const orientAutoHid = await pPage.locator('.orientation-banner').evaluate((el) => el.classList.contains('hidden'));
    if (!orientAutoHid) throw new Error('Orientation banner did not auto-hide after rotating to landscape');

    // Test multi-touch: pointerdown on joystick + pointerdown on SHIELD + drag joystick + release
    const joyRect = await pPage.locator('[data-role="joystick"]').boundingBox();
    const shieldRect = await pPage.locator('[data-action="touch-protect"]').boundingBox();
    const startZ = await pPage.evaluate(() => window.__AGAL_DEBUG__.player.position.z);

    await pPage.evaluate(
      ({ jx, jy, sx, sy }) => {
        const joy = document.querySelector('[data-role="joystick"]');
        const shield = document.querySelector('[data-action="touch-protect"]');
        joy.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: jx, clientY: jy, bubbles: true }));
        joy.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: jx - 20, clientY: jy - 34, bubbles: true }));
        shield.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, clientX: sx, clientY: sy, bubbles: true }));
      },
      {
        jx: joyRect.x + joyRect.width / 2,
        jy: joyRect.y + joyRect.height / 2,
        sx: shieldRect.x + shieldRect.width / 2,
        sy: shieldRect.y + shieldRect.height / 2
      }
    );

    await pPage.waitForTimeout(450);
    const midState = await pPage.evaluate(() => ({
      z: window.__AGAL_DEBUG__.player.position.z,
      protecting: window.__AGAL_DEBUG__.state.isProtecting
    }));
    if (midState.z >= startZ - 0.1) throw new Error(`Joystick movement failed: startZ=${startZ}, midZ=${midState.z}`);
    if (!midState.protecting) throw new Error('Simultaneous SHIELD touch failed while moving joystick');

    // Release joystick & shield, confirm movement stops immediately
    await pPage.evaluate(() => {
      const joy = document.querySelector('[data-role="joystick"]');
      const shield = document.querySelector('[data-action="touch-protect"]');
      joy.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
      shield.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, bubbles: true }));
    });
    await pPage.waitForTimeout(150);
    const stoppedVector = await pPage.evaluate(() => window.__AGAL_DEBUG__.player.input.getMoveVector());
    if (stoppedVector.magnitude !== 0) throw new Error('Joystick did not reset to 0 on release');

    // Position near lamp l1_1, confirm LIGHT button glows available, and tap LIGHT to ignite
    await pPage.evaluate(() => window.__AGAL_DEBUG__.player.setPosition(-3.2, 34.4, Math.PI));
    await pPage.waitForSelector('[data-action="touch-interact"].available', { timeout: 4000 });
    await pPage.evaluate(() => {
      const btn = document.querySelector('[data-action="touch-interact"]');
      btn.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, bubbles: true }));
      btn.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, bubbles: true }));
    });
    await pPage.waitForFunction(() => window.__AGAL_DEBUG__.state.litLampIds.size >= 1, { timeout: 4000 });

    // Open mobile Map via touch MAP button
    await pPage.evaluate(() => {
      document.querySelector('[data-action="touch-map"]').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 4, bubbles: true }));
    });
    await pPage.waitForSelector('.map-canvas', { timeout: 4000 });

    await playCtx.close();
    console.log('PASS multi-touch joystick + shield + light + map + orientation resize');

    if (errors.length > 0) {
      throw new Error(`Mobile E2E errors:\n${errors.join('\n')}`);
    }
    console.log('ALL 7 MOBILE VIEWPORTS & MULTI-TOUCH CHECKS PASSED WITH 0 ERRORS!');
  } finally {
    await browser.close();
    server.httpServer.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
