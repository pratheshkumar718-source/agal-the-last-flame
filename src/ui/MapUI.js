import { LEVEL_DEFS } from '../utils/Constants.js';

export class MapUI {
  constructor(root, { onClose }) {
    this.root = root;
    this.onClose = onClose;

    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in">
        <div class="modal-header">
          <h2>Village Map</h2>
          <button class="btn btn-ghost" data-action="close">Close (M)</button>
        </div>
        <div class="map-canvas-wrap">
          <canvas class="map-canvas" width="440" height="440" data-role="canvas"></canvas>
        </div>
        <div class="map-legend">
          <span><strong style="color:#69e08a;">&#9679;</strong> Arivan</span>
          <span><strong style="color:#ffb830;">&#9679;</strong> Lit Lamp</span>
          <span><strong style="color:#6b86d6;">&#9675;</strong> Unlit Lamp</span>
          <span><strong style="color:#444a6a;">&#9632;</strong> Locked Region</span>
        </div>
      </div>
    `;

    this.canvas = this.el.querySelector('[data-role="canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.el.querySelector('[data-action="close"]').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });
    this.root.appendChild(this.el);
  }

  render({ playerPos, lamps, unlockedLevelId, discoveredAreas, beaconPos, beaconLit }) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Map world X [-40..40], Z [46..-176] onto canvas
    const mapX = (wx) => ((wx + 40) / 80) * (w - 40) + 20;
    const mapY = (wz) => ((wz + 176) / 222) * (h - 40) + 20;

    ctx.fillStyle = '#0c1026';
    ctx.fillRect(0, 0, w, h);

    // Draw zone bands (top = Sacred Hill, bottom = Forgotten Street)
    for (const def of LEVEL_DEFS) {
      const yTop = mapY(def.bounds.minZ);
      const yBot = mapY(def.bounds.maxZ);
      const unlocked = def.id <= unlockedLevelId;
      const discovered = discoveredAreas.has(def.id);

      ctx.fillStyle = unlocked
        ? discovered
          ? 'rgba(46, 54, 98, 0.42)'
          : 'rgba(32, 38, 72, 0.35)'
        : 'rgba(18, 20, 38, 0.85)';
      ctx.fillRect(24, yTop, w - 48, yBot - yTop);
      ctx.strokeStyle = 'rgba(255, 198, 92, 0.18)';
      ctx.strokeRect(24, yTop, w - 48, yBot - yTop);

      ctx.fillStyle = unlocked ? '#d8cfb8' : '#6b708f';
      ctx.font = '12px sans-serif';
      ctx.fillText(unlocked ? def.name : `${def.name} (Locked)`, 32, yTop + 16);
    }

    // Central road guide
    ctx.strokeStyle = 'rgba(186, 154, 120, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(40));
    ctx.lineTo(mapX(0), mapY(-165));
    ctx.stroke();
    ctx.lineWidth = 1;

    // Lamps (only show in unlocked/discovered areas & revealed lamps so puzzles aren't spoiled!)
    for (const lamp of lamps) {
      if (lamp.levelId > unlockedLevelId || !lamp.revealed) continue;
      const lx = mapX(lamp.x);
      const ly = mapY(lamp.z);
      ctx.beginPath();
      ctx.arc(lx, ly, lamp.lit ? 4.5 : 3.5, 0, Math.PI * 2);
      if (lamp.lit) {
        ctx.fillStyle = '#ffb830';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#7f99eb';
        ctx.stroke();
      }
    }

    // Sacred Hill Beacon marker
    if (unlockedLevelId >= 4) {
      const bx = mapX(beaconPos.x);
      const by = mapY(beaconPos.z);
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fillStyle = beaconLit ? '#ffe066' : '#ff7b1c';
      ctx.fill();
    }

    // Arivan marker
    const px = mapX(playerPos.x);
    const py = mapY(playerPos.z);
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#69e08a';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  show(stateSnapshot) {
    this.render(stateSnapshot);
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
