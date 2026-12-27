import { formatTime, isPortraitMode, isTouchDevice } from '../utils/Helpers.js';

export class HUD {
  constructor(root, inputManager, { onPause, onMap }) {
    this.root = root;
    this.input = inputManager;
    this.onPause = onPause;
    this.onMap = onMap;
    this._portraitDismissed = false;

    this.el = document.createElement('div');
    this.el.className = 'hud-root hidden';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-cluster hud-stats-cluster">
          <div class="hud-pill flame-meter-box">
            <div class="flame-meter-head">
              <span>Flame</span>
              <strong data-role="flame-pct">100%</strong>
            </div>
            <div class="flame-bar-track">
              <div class="flame-bar-fill" data-role="flame-fill"></div>
            </div>
          </div>
          <div class="hud-pill hud-compact-stat">
            <div class="hud-stat-label">Lamps</div>
            <div class="hud-stat-value" data-role="lamps-count">0 / 14</div>
          </div>
          <div class="hud-pill restoration-meter-box">
            <div class="flame-meter-head">
              <span data-role="restoration-stage">Darkness</span>
              <strong data-role="restoration-pct">0%</strong>
            </div>
            <div class="flame-bar-track">
              <div class="restoration-bar-fill" data-role="restoration-fill"></div>
            </div>
            <div class="hud-sub-label">Town Light Restoration</div>
          </div>
          <div class="hud-pill monster-meter-box">
            <div class="flame-meter-head">
              <span>Wind Monster</span>
              <strong data-role="monster-pct">100%</strong>
            </div>
            <div class="flame-bar-track">
              <div class="monster-bar-fill" data-role="monster-fill"></div>
            </div>
            <div class="hud-sub-label">Strength</div>
          </div>
          <div class="hud-pill hud-compact-stat hud-coin-stat">
            <div class="hud-stat-label">Light Coins</div>
            <div class="hud-stat-value" data-role="coin-count">0</div>
          </div>
          <div class="hud-pill hud-compact-stat">
            <div class="hud-stat-label">Time</div>
            <div class="hud-stat-value" data-role="timer">00:00</div>
          </div>
        </div>

        <div class="hud-pill objective-banner">
          <div class="objective-level" data-role="obj-title">Emberfield</div>
          <div class="objective-text" data-role="obj-detail">Light the oil lamps</div>
        </div>

        <div class="hud-cluster hud-right-cluster">
          <div class="hud-pill wind-box">
            <div class="wind-compass">
              <span class="wind-arrow" data-role="wind-arrow">&#10148;</span>
            </div>
            <div>
              <div class="hud-stat-label">Weather</div>
              <div class="wind-label-text" data-role="wind-label">Calm</div>
            </div>
          </div>
          <button class="hud-icon-btn hud-map-desktop" data-action="map" type="button">Map (M)</button>
          <button class="hud-icon-btn" data-action="pause" type="button">Pause</button>
        </div>
      </div>

      <div class="hud-center-alerts">
        <div class="hud-badges-row">
          <span class="status-badge protected hidden" data-role="badge-protect">Shielding Flame</span>
          <span class="status-badge sheltered hidden" data-role="badge-shelter">Sheltered Area</span>
          <span class="status-badge warning hidden" data-role="badge-critical">Flame Critical! Seek Shelter or Shield</span>
        </div>
        <div class="interact-prompt hidden" data-role="prompt">Press E to Light</div>
      </div>

      <div class="mobile-controls" data-role="mobile-controls">
        <div class="joystick-zone" data-role="joystick" aria-label="Movement Joystick">
          <div class="joystick-ring"></div>
          <div class="joystick-knob" data-role="joystick-knob"></div>
        </div>

        <div class="mobile-action-cluster">
          <div class="mobile-secondary-row">
            <button class="touch-action-btn touch-btn-sm" data-action="touch-map" type="button" aria-label="Open Map">
              <span>MAP</span>
            </button>
            <button class="touch-action-btn touch-btn-sm" data-action="touch-run" type="button" aria-label="Hold to Run">
              <span>RUN</span>
            </button>
          </div>
          <div class="mobile-primary-row">
            <button class="touch-action-btn touch-btn-protect" data-action="touch-protect" type="button" aria-label="Shield Flame">
              <span class="btn-icon">&#9672;</span>
              <span>SHIELD</span>
            </button>
            <button class="touch-action-btn touch-btn-interact" data-action="touch-interact" type="button" aria-label="Light Lamp or Talk">
              <span class="btn-icon">&#10022;</span>
              <span>LIGHT</span>
            </button>
          </div>
        </div>
      </div>
    `;

    this.orientOverlay = document.createElement('div');
    this.orientOverlay.className = 'orientation-banner hidden fade-in';
    this.orientOverlay.innerHTML = `
      <div class="panel-card orientation-card">
        <div class="rotate-phone-anim" aria-hidden="true">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
            <rect x="14" y="6" width="20" height="36" rx="4" stroke="#ffd97d" stroke-width="2.5" fill="rgba(255,198,92,0.12)"/>
            <circle cx="24" cy="37" r="1.8" fill="#ffd97d"/>
          </svg>
        </div>
        <div class="orientation-title">Best Played in Landscape</div>
        <p class="orientation-desc">
          Rotate your phone sideways for a wider view of the town and comfortable two-thumb controls.
        </p>
        <button class="btn btn-ghost orientation-dismiss" data-action="dismiss-orient" type="button">
          Continue in Portrait
        </button>
      </div>
    `;

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-banner hidden fade-in';
    this.coinToastEl = document.createElement('div');
    this.coinToastEl.className = 'coin-toast hidden fade-in';
    this.restorationBannerEl = document.createElement('div');
    this.restorationBannerEl.className = 'restoration-banner hidden fade-in';

    this.root.appendChild(this.toastEl);
    this.root.appendChild(this.coinToastEl);
    this.root.appendChild(this.restorationBannerEl);
    this.root.appendChild(this.el);
    this.root.appendChild(this.orientOverlay);

    this.flamePct = this.el.querySelector('[data-role="flame-pct"]');
    this.flameFill = this.el.querySelector('[data-role="flame-fill"]');
    this.lampsCount = this.el.querySelector('[data-role="lamps-count"]');
    this.restorationStageEl = this.el.querySelector('[data-role="restoration-stage"]');
    this.restorationPctEl = this.el.querySelector('[data-role="restoration-pct"]');
    this.restorationFillEl = this.el.querySelector('[data-role="restoration-fill"]');
    this.monsterPctEl = this.el.querySelector('[data-role="monster-pct"]');
    this.monsterFillEl = this.el.querySelector('[data-role="monster-fill"]');
    this.coinCount = this.el.querySelector('[data-role="coin-count"]');
    this.timerEl = this.el.querySelector('[data-role="timer"]');
    this.objTitle = this.el.querySelector('[data-role="obj-title"]');
    this.objDetail = this.el.querySelector('[data-role="obj-detail"]');
    this.windArrow = this.el.querySelector('[data-role="wind-arrow"]');
    this.windLabel = this.el.querySelector('[data-role="wind-label"]');
    this.badgeProtect = this.el.querySelector('[data-role="badge-protect"]');
    this.badgeShelter = this.el.querySelector('[data-role="badge-shelter"]');
    this.badgeCritical = this.el.querySelector('[data-role="badge-critical"]');
    this.promptEl = this.el.querySelector('[data-role="prompt"]');
    this.mobileControls = this.el.querySelector('[data-role="mobile-controls"]');
    this.interactBtn = this.el.querySelector('[data-action="touch-interact"]');

    this.el.querySelector('[data-action="map"]').addEventListener('click', () => this.onMap());
    this.el.querySelector('[data-action="pause"]').addEventListener('click', () => this.onPause());
    this.orientOverlay
      .querySelector('[data-action="dismiss-orient"]')
      .addEventListener('click', () => {
        this._portraitDismissed = true;
        this.orientOverlay.classList.add('hidden');
      });

    this._toastTimer = null;
    this._coinToastTimer = null;
    this._restorationTimer = null;
    this._setupMobileControls();
    this._onViewportChange = () => this.updateMobileVisibility();
    window.addEventListener('resize', this._onViewportChange);
    window.addEventListener('orientationchange', this._onViewportChange);
    this.updateMobileVisibility();
  }

  updateMobileVisibility() {
    const touch = isTouchDevice();
    this.mobileControls.classList.toggle('visible', touch);
    const hudVisible = !this.el.classList.contains('hidden');
    if (touch && isPortraitMode() && hudVisible && !this._portraitDismissed) {
      this.orientOverlay.classList.remove('hidden');
    } else {
      this.orientOverlay.classList.add('hidden');
    }
  }

  _setupMobileControls() {
    const joy = this.el.querySelector('[data-role="joystick"]');
    const knob = this.el.querySelector('[data-role="joystick-knob"]');
    const protectBtn = this.el.querySelector('[data-action="touch-protect"]');
    const runBtn = this.el.querySelector('[data-action="touch-run"]');
    const interactBtn = this.interactBtn;
    const mapBtn = this.el.querySelector('[data-action="touch-map"]');

    this.mobileControls.addEventListener('contextmenu', (e) => e.preventDefault());

    let activePointerId = null;

    const updateJoystick = (clientX, clientY) => {
      const rect = joy.getBoundingClientRect();
      const maxRadius = Math.max(28, rect.width * 0.34);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.input.setMobileVector(dx / maxRadius, dy / maxRadius);
    };

    const resetJoystick = () => {
      activePointerId = null;
      knob.style.transform = 'translate(-50%, -50%)';
      joy.classList.remove('active');
      this.input.setMobileVector(0, 0);
    };

    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      joy.classList.add('active');
      updateJoystick(e.clientX, e.clientY);
      try {
        joy.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore if synthetic
      }
    });

    joy.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      e.preventDefault();
      updateJoystick(e.clientX, e.clientY);
    });

    const onJoyEnd = (e) => {
      if (e.pointerId !== activePointerId) return;
      try {
        joy.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
      resetJoystick();
    };
    joy.addEventListener('pointerup', onJoyEnd);
    joy.addEventListener('pointercancel', onJoyEnd);
    joy.addEventListener('lostpointercapture', () => resetJoystick());

    const bindHoldButton = (btn, setter) => {
      const activeIds = new Set();
      const sync = () => {
        const active = activeIds.size > 0;
        setter(active);
        btn.classList.toggle('active', active);
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        activeIds.add(e.pointerId);
        sync();
        try {
          btn.setPointerCapture?.(e.pointerId);
        } catch {
          // ignore
        }
      });
      const release = (e) => {
        if (!activeIds.has(e.pointerId)) return;
        activeIds.delete(e.pointerId);
        sync();
        try {
          btn.releasePointerCapture?.(e.pointerId);
        } catch {
          // ignore
        }
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
    };

    bindHoldButton(protectBtn, (on) => this.input.setMobileProtect(on));
    bindHoldButton(runBtn, (on) => this.input.setMobileSprint(on));

    interactBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      interactBtn.classList.add('active');
      this.input.triggerInteract();
    });
    const clearInteractAnim = () => interactBtn.classList.remove('active');
    interactBtn.addEventListener('pointerup', clearInteractAnim);
    interactBtn.addEventListener('pointercancel', clearInteractAnim);

    mapBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onMap();
    });
  }

  showToast(message, durationMs = 3600) {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, durationMs);
  }

  showCoinToast(amount, reason) {
    if (this._coinToastTimer) clearTimeout(this._coinToastTimer);
    this.coinToastEl.innerHTML = `<span class="coin-orb">&#10022;</span> +${amount} LIGHT COINS &bull; ${reason}`;
    this.coinToastEl.classList.remove('hidden');
    this._coinToastTimer = setTimeout(() => {
      this.coinToastEl.classList.add('hidden');
    }, 2600);
  }

  showRestorationBanner(stageName, message) {
    if (this._restorationTimer) clearTimeout(this._restorationTimer);
    this.restorationBannerEl.innerHTML = `
      <div class="restoration-banner-stage">${stageName}</div>
      <div class="restoration-banner-msg">${message}</div>
    `;
    this.restorationBannerEl.classList.remove('hidden');
    this._restorationTimer = setTimeout(() => {
      this.restorationBannerEl.classList.add('hidden');
    }, 3800);
  }

  setHighContrast(enabled) {
    this.el.classList.toggle('high-contrast', Boolean(enabled));
  }

  update({
    flameStability,
    litLamps,
    totalLamps,
    restorationPercent = 0,
    restorationStageName = 'Darkness',
    monsterStrength = 100,
    lightCoins,
    elapsedSeconds,
    objective,
    windAngle,
    windLabel,
    isProtecting,
    isSheltered,
    promptText
  }) {
    const pct = Math.round(flameStability);
    this.flamePct.textContent = `${pct}%`;
    this.flameFill.style.width = `${pct}%`;
    this.flameFill.classList.toggle('critical', pct <= 25);

    this.lampsCount.textContent = `${litLamps} / ${totalLamps}`;
    this.restorationStageEl.textContent = restorationStageName;
    this.restorationPctEl.textContent = `${restorationPercent}%`;
    this.restorationFillEl.style.width = `${restorationPercent}%`;
    this.monsterPctEl.textContent = `${Math.round(monsterStrength)}%`;
    this.monsterFillEl.style.width = `${Math.round(monsterStrength)}%`;
    this.coinCount.textContent = String(lightCoins ?? 0);
    this.timerEl.textContent = formatTime(elapsedSeconds);
    this.objTitle.textContent = objective.title;
    this.objDetail.textContent = objective.detail;

    const deg = (windAngle * 180) / Math.PI;
    this.windArrow.style.transform = `rotate(${deg}deg)`;
    this.windLabel.textContent = windLabel;

    this.badgeProtect.classList.toggle('hidden', !isProtecting);
    this.badgeShelter.classList.toggle('hidden', !isSheltered);
    this.badgeCritical.classList.toggle('hidden', pct > 25);

    if (promptText) {
      this.promptEl.textContent = promptText;
      this.promptEl.classList.remove('hidden');
      this.interactBtn.classList.add('available');
    } else {
      this.promptEl.classList.add('hidden');
      this.interactBtn.classList.remove('available');
    }
  }

  show() {
    this.el.classList.remove('hidden');
    this.updateMobileVisibility();
  }

  hide() {
    this.el.classList.add('hidden');
    this.promptEl.classList.add('hidden');
    this.orientOverlay.classList.add('hidden');
    this.coinToastEl.classList.add('hidden');
    this.restorationBannerEl.classList.add('hidden');
    this.input.resetAll();
  }
}
