import { GAME_TAGLINE, GAME_TITLE } from '../utils/Constants.js';

export class MainMenu {
  constructor(root, { onStart, onContinue, onSettings, hasSave }) {
    this.root = root;
    this.onStart = onStart;
    this.onContinue = onContinue;
    this.onSettings = onSettings;

    this.el = document.createElement('div');
    this.el.className = 'menu-overlay fade-in';
    this.el.innerHTML = `
      <div class="panel-card menu-card">
        <div class="menu-crest" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 32 32">
            <path d="M16 3 C21 10, 23 15, 20 21 C18 24, 14 24, 12 21 C9 15, 11 10, 16 3 Z" fill="#ff9e22"/>
            <path d="M16 9 C18 14, 19 17, 17 20 C16 21, 15 21, 15 20 C13 17, 14 14, 16 9 Z" fill="#fff3b8"/>
          </svg>
        </div>
        <div class="menu-kicker">Karthigai Deepam Adventure</div>
        <h1 class="menu-title">${GAME_TITLE}</h1>
        <p class="menu-subtitle">"${GAME_TAGLINE}"</p>
        <p class="menu-tamil">அகல் – கடைசி சுடர்</p>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="start">Start Journey</button>
          <button class="btn" data-action="continue" ${hasSave ? '' : 'disabled'}>Continue Journey</button>
          <button class="btn" data-action="settings">Settings</button>
          <button class="btn btn-ghost" data-action="credits">Credits</button>
        </div>
        <p class="menu-footer-note">
          WASD / Arrows to Move &bull; E to Light / Talk &bull; Hold SPACE to Shield Flame
        </p>
      </div>
      <div class="modal-backdrop hidden" data-role="credits-modal">
        <div class="panel-card modal-box fade-in">
          <div class="modal-header">
            <h2>Credits &amp; Cultural Inspiration</h2>
            <button class="btn btn-ghost" data-action="close-credits">Close</button>
          </div>
          <p style="line-height:1.6; color: var(--text-primary); margin-top:0;">
            <strong>AGAL – The Last Flame</strong> is an original indie 3D adventure inspired by the
            warmth, community spirit, and glowing clay lamps of <strong>Karthigai Deepam</strong> in Tamil Nadu, India.
          </p>
          <ul style="line-height:1.7; color: var(--text-muted); padding-left:1.2rem;">
            <li>3D Rendering &amp; Custom Character Rigging: Three.js &amp; WebGL</li>
            <li>Build Tooling: Vite &amp; ES Modules</li>
            <li>Original Procedural Audio: Web Audio API Synthesis</li>
            <li>Original 3D Protagonist: Arivan (அறிவன்) rigged GLB model</li>
          </ul>
          <p style="font-size:0.86rem; color: var(--gold-bright); margin-bottom:0;">
            "A single person can carry the flame, but an entire community creates the light."
          </p>
        </div>
      </div>
    `;

    this.continueBtn = this.el.querySelector('[data-action="continue"]');
    this.creditsModal = this.el.querySelector('[data-role="credits-modal"]');

    this.el.querySelector('[data-action="start"]').addEventListener('click', () => this.onStart());
    this.continueBtn.addEventListener('click', () => this.onContinue());
    this.el.querySelector('[data-action="settings"]').addEventListener('click', () => this.onSettings());
    this.el.querySelector('[data-action="credits"]').addEventListener('click', () => {
      this.creditsModal.classList.remove('hidden');
    });
    this.el.querySelector('[data-action="close-credits"]').addEventListener('click', () => {
      this.creditsModal.classList.add('hidden');
    });

    this.root.appendChild(this.el);
  }

  setHasSave(hasSave) {
    this.continueBtn.disabled = !hasSave;
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.creditsModal.classList.add('hidden');
    this.el.classList.add('hidden');
  }
}
