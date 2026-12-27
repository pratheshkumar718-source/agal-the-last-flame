import { getTownDef } from '../world/WorldDefs.js';

export class MapUI {
  constructor(root, { onClose }) {
    this.root = root;
    this.onClose = onClose;

    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in">
        <div class="modal-header">
          <h2 data-role="map-title">Town Map</h2>
          <button class="btn btn-ghost" data-action="close" type="button">Close (M)</button>
        </div>
        <div class="map-canvas-wrap">
          <canvas class="map-canvas" width="440" height="440" data-role="canvas"></canvas>
        </div>
        <div class="map-legend">
          <span><strong style="color:#69e08a;">&#9679;</strong> Hero</span>
          <span><strong style="color:#ffb830;">&#9679;</strong> Lit Lamp</span>
          <span><strong style="color:#6b86d6;">&#9675;</strong> Unlit Lamp</span>
          <span><strong style="color:#ff7b1c;">&#9679;</strong> Summit Beacon</span>
        </div>
      </div>
    `;

    this.titleEl = this.el.querySelector('[data-role="map-title"]');
    this.canvas = this.el.querySelector('[data-role="canvas"]');
    this.ctx = this.canvas.getContext('2d');
    this.el.querySelector('[data-action="close"]').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });
    this.root.appendChild(this.el);
  }

  render({ townId, playerPos, lamps, beaconPos, beaconLit }) {
    const town = getTownDef(townId);
    this.titleEl.textContent = `${town.name} Map`;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const b = town.bounds;
    const spanX = b.maxX - b.minX;
    const spanZ = b.maxZ - b.minZ;
    const mapX = (wx) => ((wx - b.minX) / spanX) * (w - 48) + 24;
    const mapY = (wz) => ((wz - b.minZ) / spanZ) * (h - 48) + 24;

    ctx.fillStyle = '#0c1026';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 198, 92, 0.25)';
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Central path guide
    ctx.strokeStyle = 'rgba(186, 154, 120, 0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(b.maxZ - 4));
    ctx.lineTo(mapX(0), mapY(b.minZ + 6));
    ctx.stroke();
    ctx.lineWidth = 1;

    // Revealed lamps
    for (const lamp of lamps) {
      if (!lamp.revealed) continue;
      const lx = mapX(lamp.x);
      const ly = mapY(lamp.z);
      ctx.beginPath();
      ctx.arc(lx, ly, lamp.lit ? 5 : 4, 0, Math.PI * 2);
      if (lamp.lit) {
        ctx.fillStyle = '#ffb830';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#7f99eb';
        ctx.stroke();
      }
    }

    // Grand Beacon
    if (beaconPos) {
      const bx = mapX(beaconPos.x);
      const by = mapY(beaconPos.z);
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = beaconLit ? '#ffe066' : '#ff7b1c';
      ctx.fill();
    }

    // Player marker
    const px = mapX(playerPos.x);
    const py = mapY(playerPos.z);
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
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
