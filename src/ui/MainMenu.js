import { GAME_TAGLINE, GAME_TITLE } from '../utils/Constants.js';

export class MainMenu {
  constructor(root, { onStartAdventure, onWorldMap, onCharacters, onReplayIntro, onSettings }) {
    this.root = root;
    this.onStartAdventure = onStartAdventure;
    this.onWorldMap = onWorldMap;
    this.onCharacters = onCharacters;
    this.onReplayIntro = onReplayIntro;
    this.onSettings = onSettings;

    this.el = document.createElement('div');
    this.el.className = 'menu-overlay fade-in';
    this.el.innerHTML = `
      <div class="panel-card menu-card">
        <div class="menu-top-bar">
          <div class="coin-pill" title="Light Coins">
            <span class="coin-orb">&#10022;</span>
            <span data-role="coin-balance">0</span>
            <span class="coin-unit">Light Coins</span>
          </div>
          <div class="active-hero-pill" data-role="hero-pill">Arivan</div>
        </div>

        <div class="menu-crest" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 32 32">
            <path d="M16 3 C21 10, 23 15, 20 21 C18 24, 14 24, 12 21 C9 15, 11 10, 16 3 Z" fill="#ff9e22"/>
            <path d="M16 9 C18 14, 19 17, 17 20 C16 21, 15 21, 15 20 C13 17, 14 14, 16 9 Z" fill="#fff3b8"/>
          </svg>
        </div>
        <div class="menu-kicker">Festival of Lights Adventure</div>
        <h1 class="menu-title">${GAME_TITLE}</h1>
        <p class="menu-subtitle">"${GAME_TAGLINE}"</p>
        <p class="menu-world-note">Three Worlds &bull; Four Flame Keepers &bull; Endless Warmth</p>

        <div class="menu-actions">
          <button class="btn btn-primary" data-action="start" type="button">Start Adventure</button>
          <button class="btn" data-action="world-map" type="button">World Map</button>
          <button class="btn" data-action="characters" type="button">Characters</button>
          <button class="btn" data-action="settings" type="button">Settings</button>
          <div class="menu-subactions">
            <button class="btn btn-ghost" data-action="replay-intro" type="button">Replay Intro</button>
            <button class="btn btn-ghost" data-action="credits" type="button">Credits</button>
          </div>
        </div>
        <p class="menu-footer-note">
          WASD / Arrows to Move &bull; E to Light / Talk &bull; Hold SPACE to Shield Flame
        </p>
      </div>

      <div class="modal-backdrop hidden" data-role="credits-modal">
        <div class="panel-card modal-box fade-in">
          <div class="modal-header">
            <h2>Credits &amp; Adventure Guide</h2>
            <button class="btn btn-ghost" data-action="close-credits" type="button">Close</button>
          </div>
          <p style="line-height:1.6; color: var(--text-primary); margin-top:0;">
            <strong>AGAL – The Last Flame</strong> is a multi-world 3D top-down adventure where carrying
            a fragile lantern flame restores light, warmth, and community across storm-swept lands.
          </p>
          <ul style="line-height:1.7; color: var(--text-muted); padding-left:1.2rem;">
            <li>Playable Towns: Emberfield, Frostvale, and Mistwood</li>
            <li>Unlockable Flame Keepers: Arivan, Ilaveni, Kavin, and Maravan</li>
            <li>3D Engine &amp; Character Rigging: Three.js &amp; WebGL</li>
            <li>Procedural Sound &amp; Music: Web Audio API</li>
          </ul>
          <p style="font-size:0.86rem; color: var(--gold-bright); margin-bottom:0;">
            "A single person can carry the flame, but an entire community creates the light."
          </p>
        </div>
      </div>
    `;

    this.startBtn = this.el.querySelector('[data-action="start"]');
    this.coinEl = this.el.querySelector('[data-role="coin-balance"]');
    this.heroPill = this.el.querySelector('[data-role="hero-pill"]');
    this.creditsModal = this.el.querySelector('[data-role="credits-modal"]');

    this.startBtn.addEventListener('click', () => this.onStartAdventure());
    this.el.querySelector('[data-action="world-map"]').addEventListener('click', () => this.onWorldMap());
    this.el.querySelector('[data-action="characters"]').addEventListener('click', () => this.onCharacters());
    this.el.querySelector('[data-action="replay-intro"]').addEventListener('click', () => this.onReplayIntro());
    this.el.querySelector('[data-action="settings"]').addEventListener('click', () => this.onSettings());
    this.el.querySelector('[data-action="credits"]').addEventListener('click', () => {
      this.creditsModal.classList.remove('hidden');
    });
    this.el.querySelector('[data-action="close-credits"]').addEventListener('click', () => {
      this.creditsModal.classList.add('hidden');
    });

    this.root.appendChild(this.el);
  }

  updateSummary({ hasSave, lightCoins, heroName }) {
    this.startBtn.textContent = hasSave ? 'Continue Adventure' : 'Start Adventure';
    this.coinEl.textContent = String(lightCoins ?? 0);
    this.heroPill.textContent = heroName || 'Arivan';
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.creditsModal.classList.add('hidden');
    this.el.classList.add('hidden');
  }
}
