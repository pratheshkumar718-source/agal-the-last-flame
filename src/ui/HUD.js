import { formatTime, isTouchDevice } from '../utils/Helpers.js';

export class HUD {
  constructor(root, inputManager, { onPause, onMap }) {
    this.root = root;
    this.input = inputManager;
    this.onPause = onPause;
    this.onMap = onMap;

    this.el = document.createElement('div');
    this.el.className = 'hud-root hidden';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-cluster">
          <div class="hud-pill flame-meter-box">
            <div class="flame-meter-head">
              <span>Flame Stability</span>
              <strong data-role="flame-pct">100%</strong>
            </div>
            <div class="flame-bar-track">
              <div class="flame-bar-fill" data-role="flame-fill"></div>
            </div>
          </div>
          <div class="hud-pill">
            <div class="hud-stat-label">Agal Lamps</div>
            <div class="hud-stat-value" data-role="lamps-count">0 / 30</div>
          </div>
          <div class="hud-pill">
            <div class="hud-stat-label">Time</div>
            <div class="hud-stat-value" data-role="timer">00:00</div>
          </div>
        </div>

        <div class="hud-pill objective-banner">
          <div class="objective-level" data-role="obj-title">Level 1</div>
          <div class="objective-text" data-role="obj-detail">Light the Agal lamps</div>
        </div>

        <div class="hud-cluster">
          <div class="hud-pill wind-box">
            <div class="wind-compass">
              <span class="wind-arrow" data-role="wind-arrow">&#10148;</span>
            </div>
            <div>
              <div class="hud-stat-label">Wind</div>
              <div style="font-size:0.86rem; font-weight:600;" data-role="wind-label">Calm</div>
            </div>
          </div>
          <button class="hud-icon-btn" data-action="map">Map (M)</button>
          <button class="hud-icon-btn" data-action="pause">Pause</button>
        </div>
      </div>

      <div class="hud-center-alerts">
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
          <span class="status-badge protected hidden" data-role="badge-protect">Shielding Flame (SPACE)</span>
          <span class="status-badge sheltered hidden" data-role="badge-shelter">Sheltered Area</span>
          <span class="status-badge warning hidden" data-role="badge-critical">Flame Critical! Seek Shelter or Hold SPACE</span>
        </div>
        <div class="interact-prompt hidden" data-role="prompt">Press E to Light</div>
      </div>

      <div class="mobile-controls" data-role="mobile-controls">
        <div class="joystick-zone" data-role="joystick">
          <div class="joystick-knob" data-role="joystick-knob"></div>
        </div>
        <div class="mobile-action-group">
          <button class="touch-action-btn" data-action="touch-protect">SHIELD</button>
          <button class="touch-action-btn" data-action="touch-interact">LIGHT</button>
        </div>
      </div>
    `;

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-banner hidden fade-in';
    this.root.appendChild(this.toastEl);
    this.root.appendChild(this.el);

    this.flamePct = this.el.querySelector('[data-role="flame-pct"]');
    this.flameFill = this.el.querySelector('[data-role="flame-fill"]');
    this.lampsCount = this.el.querySelector('[data-role="lamps-count"]');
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

    this.el.querySelector('[data-action="map"]').addEventListener('click', () => this.onMap());
    this.el.querySelector('[data-action="pause"]').addEventListener('click', () => this.onPause());

    this._toastTimer = null;
    this._setupMobileControls();
    this.updateMobileVisibility();
    window.addEventListener('resize', () => this.updateMobileVisibility());
  }

  updateMobileVisibility() {
    this.mobileControls.classList.toggle('visible', isTouchDevice());
  }

  _setupMobileControls() {
    const joy = this.el.querySelector('[data-role="joystick"]');
    const knob = this.el.querySelector('[data-role="joystick-knob"]');
    const protectBtn = this.el.querySelector('[data-action="touch-protect"]');
    const interactBtn = this.el.querySelector('[data-action="touch-interact"]');

    let activeTouchId = null;
    const maxRadius = 38;

    const handleMove = (clientX, clientY) => {
      const rect = joy.getBoundingClientRect();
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

    const resetJoy = () => {
      activeTouchId = null;
      knob.style.transform = 'translate(-50%, -50%)';
      this.input.setMobileVector(0, 0);
    };

    joy.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      handleMove(t.clientX, t.clientY);
    });

    joy.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          handleMove(t.clientX, t.clientY);
        }
      }
    });

    joy.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) resetJoy();
      }
    });
    joy.addEventListener('touchcancel', resetJoy);

    const setProtect = (on) => {
      this.input.setMobileProtect(on);
      protectBtn.classList.toggle('active', on);
    };
    protectBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      setProtect(true);
    });
    protectBtn.addEventListener('touchend', () => setProtect(false));
    protectBtn.addEventListener('touchcancel', () => setProtect(false));
    protectBtn.addEventListener('mousedown', () => setProtect(true));
    protectBtn.addEventListener('mouseup', () => setProtect(false));
    protectBtn.addEventListener('mouseleave', () => setProtect(false));

    interactBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.input.triggerInteract();
    });
    interactBtn.addEventListener('click', () => this.input.triggerInteract());
  }

  showToast(message, durationMs = 3600) {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, durationMs);
  }

  update({
    flameStability,
    litLamps,
    totalLamps,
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
    } else {
      this.promptEl.classList.add('hidden');
    }
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
    this.promptEl.classList.add('hidden');
  }
}
