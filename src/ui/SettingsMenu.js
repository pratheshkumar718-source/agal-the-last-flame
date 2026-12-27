export class SettingsMenu {
  constructor(root, settings, { onChange, onResetProgress, onClose }) {
    this.root = root;
    this.settings = settings;
    this.onChange = onChange;
    this.onResetProgress = onResetProgress;
    this.onClose = onClose;

    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in">
        <div class="modal-header">
          <h2>Settings &amp; Controls</h2>
          <button class="btn btn-ghost" data-action="close" type="button">Done</button>
        </div>

        <div class="setting-row">
          <label for="set-master">Master Volume</label>
          <input id="set-master" type="range" min="0" max="1" step="0.05" value="${settings.masterVolume}" />
        </div>
        <div class="setting-row">
          <label for="set-music">Music Volume</label>
          <input id="set-music" type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}" />
        </div>
        <div class="setting-row">
          <label for="set-sfx">Sound Effects Volume</label>
          <input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${settings.sfxVolume}" />
        </div>
        <div class="setting-row">
          <label for="set-mute">Mute Audio</label>
          <input id="set-mute" type="checkbox" ${settings.muted ? 'checked' : ''} />
        </div>
        <div class="setting-row">
          <label for="set-quality">Graphics Quality</label>
          <select id="set-quality">
            <option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Low (Battery Saver)</option>
            <option value="medium" ${settings.quality === 'medium' ? 'selected' : ''}>Medium (Balanced)</option>
            <option value="high" ${settings.quality === 'high' ? 'selected' : ''}>High (Full Shadows)</option>
          </select>
        </div>
        <div class="setting-row">
          <label for="set-cam">Camera Responsiveness</label>
          <input id="set-cam" type="range" min="0.5" max="1.6" step="0.1" value="${settings.cameraSensitivity}" />
        </div>
        <div class="setting-row">
          <label for="set-vibrate">Mobile Vibration Feedback</label>
          <input id="set-vibrate" type="checkbox" ${settings.vibration !== false ? 'checked' : ''} />
        </div>
        <div class="setting-row">
          <label for="set-contrast">High-Contrast HUD (Accessibility)</label>
          <input id="set-contrast" type="checkbox" ${settings.highContrastHUD ? 'checked' : ''} />
        </div>

        <div class="controls-grid">
          <div class="control-chip"><span>Move</span><kbd>WASD / Arrows</kbd></div>
          <div class="control-chip"><span>Sprint</span><kbd>Shift</kbd></div>
          <div class="control-chip"><span>Light / Talk</span><kbd>E</kbd></div>
          <div class="control-chip"><span>Shield Flame</span><kbd>SPACE</kbd></div>
          <div class="control-chip"><span>Town Map</span><kbd>M</kbd></div>
          <div class="control-chip"><span>Pause</span><kbd>ESC</kbd></div>
        </div>

        <div style="margin-top:1.1rem; display:flex; justify-content:space-between; align-items:center; gap:0.75rem;">
          <button class="btn btn-ghost" data-action="reset-save" type="button" style="border-color: rgba(255,105,97,0.45); color:#ffb3ad;">
            Reset Saved Progress
          </button>
          <span data-role="reset-msg" style="font-size:0.82rem; color: var(--gold-bright);"></span>
        </div>
      </div>
    `;

    const bindRange = (id, key) => {
      const input = this.el.querySelector(id);
      input.addEventListener('input', () => {
        this.settings[key] = parseFloat(input.value);
        this.onChange({ ...this.settings });
      });
    };

    bindRange('#set-master', 'masterVolume');
    bindRange('#set-music', 'musicVolume');
    bindRange('#set-sfx', 'sfxVolume');
    bindRange('#set-cam', 'cameraSensitivity');

    this.el.querySelector('#set-mute').addEventListener('change', (e) => {
      this.settings.muted = e.target.checked;
      this.onChange({ ...this.settings });
    });

    this.el.querySelector('#set-quality').addEventListener('change', (e) => {
      this.settings.quality = e.target.value;
      this.onChange({ ...this.settings });
    });

    this.el.querySelector('#set-vibrate').addEventListener('change', (e) => {
      this.settings.vibration = e.target.checked;
      this.onChange({ ...this.settings });
    });

    this.el.querySelector('#set-contrast').addEventListener('change', (e) => {
      this.settings.highContrastHUD = e.target.checked;
      this.onChange({ ...this.settings });
    });

    this.el.querySelector('[data-action="reset-save"]').addEventListener('click', () => {
      this.onResetProgress();
      this.el.querySelector('[data-role="reset-msg"]').textContent = 'Progress cleared.';
    });

    this.el.querySelector('[data-action="close"]').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });

    this.root.appendChild(this.el);
  }

  show() {
    this.el.querySelector('[data-role="reset-msg"]').textContent = '';
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
