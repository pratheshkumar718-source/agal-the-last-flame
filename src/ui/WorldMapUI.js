import { LOCKED_TOWNS, PLAYABLE_TOWNS, getTownDef } from '../world/WorldDefs.js';
import { formatTime } from '../utils/Helpers.js';

/**
 * Interactive adventure-style World Selection Screen displaying:
 * - Stylized illustrated map of Emberfield, Frostvale, Mistwood, and 4 IN DEVELOPMENT destinations
 * - Town previews with completion %, best time, objectives, rewards, and PLAY action
 * - Dedicated IN DEVELOPMENT destination preview modal with Back button
 */
export class WorldMapUI {
  constructor(root, { onPlayTown, onClose }) {
    this.root = root;
    this.onPlayTown = onPlayTown;
    this.onClose = onClose;

    this.selectedTownId = 'emberfield';
    this.snapshot = null;

    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden fade-in';
    this.el.innerHTML = `
      <div class="panel-card screen-shell world-shell">
        <div class="screen-topbar">
          <div>
            <div class="menu-kicker" style="margin-bottom:0.15rem;">Realm Atlas</div>
            <h2 class="screen-heading">World Selection</h2>
          </div>
          <div class="topbar-right">
            <div class="coin-pill" title="Light Coins">
              <span class="coin-orb">&#10022;</span>
              <span data-role="coin-balance">0</span>
              <span class="coin-unit">Light Coins</span>
            </div>
            <button class="btn btn-ghost" data-action="back" type="button">Back</button>
          </div>
        </div>

        <div class="world-layout">
          <div class="world-map-stage">
            <svg class="world-routes-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <radialGradient id="mapGlowWarm" cx="25%" cy="70%" r="40%">
                  <stop offset="0%" stop-color="rgba(255,176,48,0.22)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
                </radialGradient>
                <radialGradient id="mapGlowIce" cx="50%" cy="32%" r="38%">
                  <stop offset="0%" stop-color="rgba(124,212,255,0.22)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
                </radialGradient>
                <radialGradient id="mapGlowMist" cx="76%" cy="58%" r="38%">
                  <stop offset="0%" stop-color="rgba(93,226,184,0.20)"/>
                  <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
                </radialGradient>
              </defs>
              <rect x="0" y="0" width="100" height="100" fill="url(#mapGlowWarm)" />
              <rect x="0" y="0" width="100" height="100" fill="url(#mapGlowIce)" />
              <rect x="0" y="0" width="100" height="100" fill="url(#mapGlowMist)" />
              <!-- Playable main adventure routes -->
              <path d="M24 70 Q34 52 50 34 T74 58" fill="none" stroke="rgba(255, 206, 108, 0.55)" stroke-width="0.9" stroke-dasharray="2.2 1.6"/>
              <!-- Future frontier dashed trails -->
              <path d="M24 70 L42 80 M50 34 L16 36 M50 34 L70 20 M74 58 L86 80" fill="none" stroke="rgba(160, 175, 215, 0.25)" stroke-width="0.6" stroke-dasharray="1.5 1.8"/>
            </svg>
            <div class="world-nodes-layer" data-role="nodes-layer"></div>
          </div>

          <div class="world-preview-panel" data-role="preview-panel">
            <div class="world-preview-header">
              <span class="world-climate-tag" data-role="climate"></span>
              <span class="world-completion-pill" data-role="completion">0%</span>
            </div>
            <h3 class="world-preview-title" data-role="title"></h3>
            <div class="world-preview-sub" data-role="subtitle"></div>
            <p class="world-preview-desc" data-role="desc"></p>

            <div class="world-meta-grid">
              <div class="world-meta-box">
                <span class="label">Best Time</span>
                <strong data-role="best-time">--:--</strong>
              </div>
              <div class="world-meta-box">
                <span class="label">Town Reward</span>
                <strong>+200 Coins</strong>
              </div>
            </div>

            <div class="world-objectives">
              <div class="world-obj-head">Objectives</div>
              <ul data-role="objectives"></ul>
            </div>

            <div class="world-play-actions">
              <button class="btn btn-primary" data-action="play-town" type="button">PLAY</button>
              <button class="btn btn-ghost hidden" data-action="replay-town" type="button">Replay Fresh</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Locked Destination Preview Modal -->
      <div class="modal-backdrop hidden" data-role="locked-modal">
        <div class="panel-card modal-box locked-town-card fade-in">
          <div class="locked-pill">IN DEVELOPMENT</div>
          <h2 data-role="locked-name" style="font-family:var(--font-display); color:var(--gold-bright); margin:0.5rem 0 0.2rem;"></h2>
          <div data-role="locked-sub" style="color:var(--text-muted); font-size:0.9rem; margin-bottom:0.85rem;"></div>
          <div class="locked-art-band" data-role="locked-band"></div>
          <p data-role="locked-desc" style="color:var(--text-primary); line-height:1.55; margin:0.9rem 0 1.25rem;"></p>
          <button class="btn btn-primary" data-action="locked-back" type="button">Back</button>
        </div>
      </div>
    `;

    this.coinEl = this.el.querySelector('[data-role="coin-balance"]');
    this.nodesLayer = this.el.querySelector('[data-role="nodes-layer"]');
    this.climateEl = this.el.querySelector('[data-role="climate"]');
    this.completionEl = this.el.querySelector('[data-role="completion"]');
    this.titleEl = this.el.querySelector('[data-role="title"]');
    this.subEl = this.el.querySelector('[data-role="subtitle"]');
    this.descEl = this.el.querySelector('[data-role="desc"]');
    this.bestTimeEl = this.el.querySelector('[data-role="best-time"]');
    this.objectivesEl = this.el.querySelector('[data-role="objectives"]');
    this.playBtn = this.el.querySelector('[data-action="play-town"]');
    this.replayBtn = this.el.querySelector('[data-action="replay-town"]');

    this.lockedModal = this.el.querySelector('[data-role="locked-modal"]');
    this.lockedName = this.el.querySelector('[data-role="locked-name"]');
    this.lockedSub = this.el.querySelector('[data-role="locked-sub"]');
    this.lockedBand = this.el.querySelector('[data-role="locked-band"]');
    this.lockedDesc = this.el.querySelector('[data-role="locked-desc"]');

    this.el.querySelector('[data-action="back"]').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });
    this.playBtn.addEventListener('click', () => {
      this.hide();
      this.onPlayTown(this.selectedTownId, false);
    });
    this.replayBtn.addEventListener('click', () => {
      this.hide();
      this.onPlayTown(this.selectedTownId, true);
    });
    this.el.querySelector('[data-action="locked-back"]').addEventListener('click', () => {
      this.lockedModal.classList.add('hidden');
    });

    this.root.appendChild(this.el);
  }

  _openLockedPreview(town) {
    this.lockedName.textContent = `${town.name} – ${town.subtitle}`;
    this.lockedSub.textContent = town.climate;
    this.lockedDesc.textContent = town.description;
    this.lockedBand.style.background = `linear-gradient(135deg, rgba(16,20,42,0.9), ${town.accentColor}44)`;
    this.lockedBand.style.borderColor = `${town.accentColor}88`;
    this.lockedModal.classList.remove('hidden');
  }

  _renderNodes() {
    this.nodesLayer.innerHTML = '';

    for (const town of PLAYABLE_TOWNS) {
      const pct = this.snapshot.getTownCompletionPercent(town.id);
      const selected = this.selectedTownId === town.id;
      const completed = this.snapshot.completedTowns.has(town.id);

      const node = document.createElement('button');
      node.type = 'button';
      node.className = `map-town-node playable ${selected ? 'selected' : ''} ${completed ? 'completed' : ''}`;
      node.dataset.townId = town.id;
      node.style.left = `${town.mapPos.x * 100}%`;
      node.style.top = `${town.mapPos.y * 100}%`;
      node.style.setProperty('--node-accent', town.accentColor);
      node.innerHTML = `
        <span class="node-beacon"></span>
        <span class="node-card-label">
          <strong>${town.name}</strong>
          <small>${completed ? 'Restored' : `${pct}%`}</small>
        </span>
      `;
      node.addEventListener('click', () => {
        this.selectedTownId = town.id;
        this.update(this.snapshot);
      });
      this.nodesLayer.appendChild(node);
    }

    for (const locked of LOCKED_TOWNS) {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'map-town-node locked';
      node.dataset.lockedTownId = locked.id;
      node.style.left = `${locked.mapPos.x * 100}%`;
      node.style.top = `${locked.mapPos.y * 100}%`;
      node.style.setProperty('--node-accent', locked.accentColor);
      node.innerHTML = `
        <span class="node-lock-icon">&#128274;</span>
        <span class="node-card-label">
          <strong>${locked.name}</strong>
          <small>IN DEVELOPMENT</small>
        </span>
      `;
      node.addEventListener('click', () => this._openLockedPreview(locked));
      this.nodesLayer.appendChild(node);
    }
  }

  _renderPreview() {
    const town = getTownDef(this.selectedTownId);
    const prog = this.snapshot.townProgress[town.id];
    const pct = this.snapshot.getTownCompletionPercent(town.id);
    const hasProgress = Boolean((prog?.litLampIds?.length || 0) > 0 && !prog?.completed);

    this.climateEl.textContent = town.climate;
    this.climateEl.style.borderColor = `${town.accentColor}66`;
    this.climateEl.style.color = town.accentColor;

    this.completionEl.textContent = pct === 100 ? '100% Restored' : `${pct}% Complete`;
    this.titleEl.textContent = town.name;
    this.subEl.textContent = town.subtitle;
    this.descEl.textContent = town.description;
    this.bestTimeEl.textContent =
      typeof prog?.bestTimeSeconds === 'number' ? formatTime(prog.bestTimeSeconds) : '--:--';

    this.objectivesEl.innerHTML = town.objectivesSummary.map((o) => `<li>${o}</li>`).join('');

    this.playBtn.textContent = hasProgress ? `Continue ${town.name}` : `Play ${town.name}`;
    this.replayBtn.classList.toggle('hidden', !hasProgress && !prog?.completed);
  }

  update(snapshot) {
    this.snapshot = snapshot;
    this.coinEl.textContent = String(snapshot.lightCoins);
    this._renderNodes();
    this._renderPreview();
  }

  show(snapshot) {
    this.selectedTownId = snapshot.currentTownId || 'emberfield';
    this.lockedModal.classList.add('hidden');
    this.update(snapshot);
    this.el.classList.remove('hidden');
  }

  hide() {
    this.lockedModal.classList.add('hidden');
    this.el.classList.add('hidden');
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
