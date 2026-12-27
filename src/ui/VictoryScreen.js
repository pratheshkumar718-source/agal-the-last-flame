import { formatTime } from '../utils/Helpers.js';

export class VictoryScreen {
  constructor(root, { onNextTown, onWorldMap, onPlayAgain, onMainMenu }) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in" style="text-align:center;">
        <div class="menu-kicker" data-role="kicker">Town Restored</div>
        <h2 data-role="title" style="font-family:var(--font-display); color:var(--gold-bright); font-size:1.75rem; margin:0.2rem 0 0.35rem;">
          Town Illuminated
        </h2>
        <div style="font-size:0.86rem; font-weight:700; letter-spacing:0.12em; color:#8cecc7; margin-bottom:0.45rem;">
          THE WIND HAS FALLEN. THE LIGHT HAS RETURNED.
        </div>
        <p style="font-style:italic; color:#ffe6b3; line-height:1.5; margin:0 0 0.85rem;">
          "ONE FLAME. A THOUSAND LIGHTS. ONE PROMISE."
        </p>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="label">Coins Earned</div>
            <div class="val" data-role="coins-earned">+0</div>
          </div>
          <div class="stat-card">
            <div class="label">Total Light Coins</div>
            <div class="val" data-role="coins-total">0</div>
          </div>
          <div class="stat-card">
            <div class="label">Lamps Illuminated</div>
            <div class="val" data-role="lamps">0 / 0</div>
          </div>
          <div class="stat-card">
            <div class="label">Puzzles Completed</div>
            <div class="val" data-role="puzzles">0 / 2</div>
          </div>
          <div class="stat-card">
            <div class="label">Restoration Achieved</div>
            <div class="val" data-role="restoration">100%</div>
          </div>
          <div class="stat-card">
            <div class="label">Completion Time</div>
            <div class="val" data-role="time">00:00</div>
          </div>
          <div class="stat-card">
            <div class="label">Hidden Relics</div>
            <div class="val" data-role="relics">0 / 3</div>
          </div>
        </div>

        <div class="victory-achievements" data-role="achievements"></div>

        <div style="display:flex; gap:0.65rem; justify-content:center; flex-wrap:wrap; margin-top:1rem;">
          <button class="btn btn-primary" data-action="next-town" type="button">Next Town</button>
          <button class="btn" data-action="world-map" type="button">World Map</button>
          <button class="btn btn-ghost" data-action="again" type="button">Replay</button>
          <button class="btn btn-ghost" data-action="menu" type="button">Main Menu</button>
        </div>
      </div>
    `;

    this.nextBtn = this.el.querySelector('[data-action="next-town"]');
    this.nextBtn.addEventListener('click', onNextTown);
    this.el.querySelector('[data-action="world-map"]').addEventListener('click', onWorldMap);
    this.el.querySelector('[data-action="again"]').addEventListener('click', onPlayAgain);
    this.el.querySelector('[data-action="menu"]').addEventListener('click', onMainMenu);
    this.root.appendChild(this.el);
  }

  show({
    townName,
    townSubtitle,
    coinsEarned,
    totalCoins,
    litLamps,
    totalLamps,
    puzzlesSolved,
    totalPuzzles,
    restorationPercent = 100,
    elapsedSeconds,
    collectibles,
    totalCollectibles,
    achievements = [],
    nextTownName = null
  }) {
    this.el.querySelector('[data-role="kicker"]').textContent = `${townName} Restored`;
    this.el.querySelector('[data-role="title"]').textContent = `${townName} – ${townSubtitle}`;
    this.el.querySelector('[data-role="coins-earned"]').textContent = `+${coinsEarned}`;
    this.el.querySelector('[data-role="coins-total"]').textContent = String(totalCoins);
    this.el.querySelector('[data-role="lamps"]').textContent = `${litLamps} / ${totalLamps}`;
    this.el.querySelector('[data-role="puzzles"]').textContent = `${puzzlesSolved} / ${totalPuzzles}`;
    this.el.querySelector('[data-role="restoration"]').textContent = `${restorationPercent}%`;
    this.el.querySelector('[data-role="time"]').textContent = formatTime(elapsedSeconds);
    this.el.querySelector('[data-role="relics"]').textContent = `${collectibles} / ${totalCollectibles}`;

    const achEl = this.el.querySelector('[data-role="achievements"]');
    achEl.innerHTML = achievements
      .map((a) => `<span class="trait-chip">${a}</span>`)
      .join('');

    if (nextTownName) {
      this.nextBtn.textContent = `Continue to ${nextTownName}`;
      this.nextBtn.classList.remove('hidden');
    } else {
      this.nextBtn.classList.add('hidden');
    }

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
          The storm wind overwhelmed your lantern. Hold <strong>SPACE</strong> or <strong>SHIELD</strong>
          and rest beneath stone shelters to keep the flame alive.
        </p>
        <div class="menu-actions" style="margin-top:1.2rem;">
          <button class="btn btn-primary" data-action="retry" type="button">Restart from Checkpoint</button>
          <button class="btn btn-ghost" data-action="menu" type="button">Main Menu</button>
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
