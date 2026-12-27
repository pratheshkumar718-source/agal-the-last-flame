import { GAME_TITLE } from '../utils/Constants.js';
import { formatTime } from '../utils/Helpers.js';

export class VictoryScreen {
  constructor(root, { onPlayAgain, onMainMenu }) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in" style="text-align:center;">
        <div class="menu-kicker">Journey Completed</div>
        <h2 style="font-family:var(--font-display); color:var(--gold-bright); font-size:1.85rem; margin:0.2rem 0 0.6rem;">
          ${GAME_TITLE}
        </h2>
        <p style="font-style:italic; color:#ffe6b3; line-height:1.55; margin:0 0 0.8rem;">
          "I carried the last flame. But it was the light of everyone that brought our village back."
        </p>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="label">Lamps Illuminated</div>
            <div class="val" data-role="lamps">0 / 0</div>
          </div>
          <div class="stat-card">
            <div class="label">Completion Time</div>
            <div class="val" data-role="time">00:00</div>
          </div>
          <div class="stat-card">
            <div class="label">Relics Discovered</div>
            <div class="val" data-role="relics">0 / 3</div>
          </div>
          <div class="stat-card">
            <div class="label">Final Score</div>
            <div class="val" data-role="score">0</div>
          </div>
        </div>

        <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
          <button class="btn btn-primary" data-action="again">Play Again</button>
          <button class="btn btn-ghost" data-action="menu">Main Menu</button>
        </div>
      </div>
    `;

    this.el.querySelector('[data-action="again"]').addEventListener('click', onPlayAgain);
    this.el.querySelector('[data-action="menu"]').addEventListener('click', onMainMenu);
    this.root.appendChild(this.el);
  }

  show({ litLamps, totalLamps, elapsedSeconds, collectibles, totalCollectibles, score }) {
    this.el.querySelector('[data-role="lamps"]').textContent = `${litLamps} / ${totalLamps}`;
    this.el.querySelector('[data-role="time"]').textContent = formatTime(elapsedSeconds);
    this.el.querySelector('[data-role="relics"]').textContent = `${collectibles} / ${totalCollectibles}`;
    this.el.querySelector('[data-role="score"]').textContent = String(score);
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}

export class ExtinguishedOverlay {
  constructor(root, { onRestartCheckpoint, onMainMenu }) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in" style="max-width:420px; text-align:center;">
        <h2 style="font-family:var(--font-display); color:#ff867c; margin-top:0;">The Flame Faded</h2>
        <p style="color:var(--text-primary); line-height:1.55;">
          The storm wind overwhelmed Arivan's lantern. Shield your flame with <strong>SPACE</strong>
          and rest beneath stone shelters to keep it burning!
        </p>
        <div class="menu-actions" style="margin-top:1.2rem;">
          <button class="btn btn-primary" data-action="retry">Restart from Checkpoint</button>
          <button class="btn btn-ghost" data-action="menu">Main Menu</button>
        </div>
      </div>
    `;
    this.el.querySelector('[data-action="retry"]').addEventListener('click', onRestartCheckpoint);
    this.el.querySelector('[data-action="menu"]').addEventListener('click', onMainMenu);
    this.root.appendChild(this.el);
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
