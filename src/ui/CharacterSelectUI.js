import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CHARACTER_DEFS, COSMETIC_DEFS, getCharacterDef, getCosmeticDef } from '../player/CharacterRegistry.js';
import { ANIM_STATES } from '../utils/Constants.js';

/**
 * Full-screen interactive Character Collection & Selection overlay featuring
 * a dedicated 3D presentation stage, live idle/victory animations, floating sparks,
 * Light Coin unlocking, and optional Lantern Aura cosmetics.
 */
export class CharacterSelectUI {
  constructor(root, { onUnlock, onSelect, onCosmetic, onClose }) {
    this.root = root;
    this.onUnlock = onUnlock;
    this.onSelect = onSelect;
    this.onCosmetic = onCosmetic;
    this.onClose = onClose;

    this.focusedCharId = 'arivan';
    this.stateSnapshot = null;

    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden fade-in';
    this.el.innerHTML = `
      <div class="panel-card screen-shell char-shell">
        <div class="screen-topbar">
          <div>
            <div class="menu-kicker" style="margin-bottom:0.15rem;">Flame Keepers</div>
            <h2 class="screen-heading">Character Collection</h2>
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

        <div class="char-layout">
          <div class="char-stage-wrap">
            <canvas class="char-preview-canvas" data-role="preview-canvas"></canvas>
            <div class="char-stage-badge" data-role="status-badge">Unlocked</div>
            <div class="char-rotate-hint">Drag or watch live 3D preview</div>
          </div>

          <div class="char-info-col">
            <div class="char-roster" data-role="roster"></div>

            <div class="char-detail-card">
              <div class="char-detail-header">
                <div>
                  <div class="char-role" data-role="char-role"></div>
                  <h3 class="char-name" data-role="char-name"></h3>
                </div>
                <div class="char-cost-tag" data-role="char-cost">Free</div>
              </div>
              <p class="char-desc" data-role="char-desc"></p>
              <div class="char-traits" data-role="char-traits"></div>

              <div class="cosmetics-section">
                <div class="cosmetics-title">Lantern Flame Style (Cosmetic)</div>
                <div class="cosmetics-row" data-role="cosmetics"></div>
              </div>

              <div class="char-action-row">
                <button class="btn btn-primary" data-action="primary-cta" type="button">Select</button>
                <span class="char-feedback" data-role="feedback"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.coinEl = this.el.querySelector('[data-role="coin-balance"]');
    this.rosterEl = this.el.querySelector('[data-role="roster"]');
    this.statusBadge = this.el.querySelector('[data-role="status-badge"]');
    this.roleEl = this.el.querySelector('[data-role="char-role"]');
    this.nameEl = this.el.querySelector('[data-role="char-name"]');
    this.costEl = this.el.querySelector('[data-role="char-cost"]');
    this.descEl = this.el.querySelector('[data-role="char-desc"]');
    this.traitsEl = this.el.querySelector('[data-role="char-traits"]');
    this.cosmeticsEl = this.el.querySelector('[data-role="cosmetics"]');
    this.ctaBtn = this.el.querySelector('[data-action="primary-cta"]');
    this.feedbackEl = this.el.querySelector('[data-role="feedback"]');
    this.canvas = this.el.querySelector('[data-role="preview-canvas"]');

    this.el.querySelector('[data-action="back"]').addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });

    this.ctaBtn.addEventListener('click', () => this._handlePrimaryAction());

    this._initStage();
    this.root.appendChild(this.el);
  }

  _initStage() {
    this._loader = new GLTFLoader();
    this._modelCache = new Map();
    this._stageScene = new THREE.Scene();
    this._stageScene.background = new THREE.Color(0x0b1126);

    this._stageCam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    this._stageCam.position.set(0, 1.35, 3.65);
    this._stageCam.lookAt(0, 0.95, 0);

    this._renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
    this._renderer.outputColorSpace = THREE.SRGBColorSpace;
    this._renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

    const hemi = new THREE.HemisphereLight(0x8bb8ff, 0x1e1930, 0.9);
    const key = new THREE.DirectionalLight(0xffe1b0, 1.7);
    key.position.set(2.5, 4.0, 3.2);
    const rim = new THREE.DirectionalLight(0x6bb8ff, 0.9);
    rim.position.set(-2.5, 2.2, -2.5);
    this._lanternLight = new THREE.PointLight(0xffa938, 2.6, 5);
    this._lanternLight.position.set(-0.4, 1.1, 0.5);
    this._stageScene.add(hemi, key, rim, this._lanternLight);

    // Carved stone pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.85, 0.24, 24),
      new THREE.MeshStandardMaterial({ color: 0x2c3354, roughness: 0.75, metalness: 0.2 })
    );
    pedestal.position.y = -0.12;
    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.73, 0.025, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xe3b146, metalness: 0.7, roughness: 0.3 })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.01;
    this._stageScene.add(pedestal, goldRing);

    // Subtle rising golden embers
    const sparkCount = 28;
    const sparkPos = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i * 3] = (Math.random() - 0.5) * 1.6;
      sparkPos[i * 3 + 1] = Math.random() * 2.1;
      sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    this._sparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({ color: 0xffc65c, size: 0.045, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending })
    );
    this._stageScene.add(this._sparks);

    this._previewRoot = null;
    this._previewMixer = null;
    this._previewActions = new Map();
    this._dragYaw = 0.35;
    this._dragging = false;
    this._lastDragX = 0;
    this._raf = null;
    this._lastTick = performance.now();

    this.canvas.addEventListener('pointerdown', (e) => {
      this._dragging = true;
      this._lastDragX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      this._dragYaw += (e.clientX - this._lastDragX) * 0.012;
      this._lastDragX = e.clientX;
    });
    window.addEventListener('pointerup', () => {
      this._dragging = false;
    });
  }

  async _loadPreviewModel(charId) {
    const def = getCharacterDef(charId);
    const loadSeq = (this._loadSeq = (this._loadSeq || 0) + 1);

    try {
      const gltf = await this._loader.loadAsync(def.modelUrl);
      if (loadSeq !== this._loadSeq) return;

      if (this._previewRoot) this._stageScene.remove(this._previewRoot);
      this._previewRoot = gltf.scene;
      this._previewRoot.rotation.y = this._dragYaw;
      this._stageScene.add(this._previewRoot);

      this._previewMixer = new THREE.AnimationMixer(this._previewRoot);
      this._previewActions.clear();
      for (const clip of gltf.animations || []) {
        const act = this._previewMixer.clipAction(clip);
        this._previewActions.set(clip.name, act);
      }
      this._previewActions.get(ANIM_STATES.IDLE)?.play();
      this._applyPreviewCosmetic();
    } catch (err) {
      console.warn('[CharacterSelectUI] Preview load warning:', err);
    }
  }

  _applyPreviewCosmetic() {
    if (!this._previewRoot || !this.stateSnapshot) return;
    const cos = getCosmeticDef(this.stateSnapshot.selectedCosmeticId);
    this._lanternLight.color.setHex(cos.lightHex);
    this._sparks.material.color.setHex(cos.flameHex);
    this._previewRoot.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      if (child.name === 'LanternFlameOuter') {
        child.material.color.setHex(cos.flameHex);
        child.material.emissive.setHex(cos.flameHex);
      } else if (child.name === 'LanternBrass' && cos.brassHex !== null) {
        child.material.color.setHex(cos.brassHex);
      }
    });
  }

  _playVictoryFlourish() {
    const idle = this._previewActions.get(ANIM_STATES.IDLE);
    const vic = this._previewActions.get(ANIM_STATES.VICTORY);
    if (!vic) return;
    vic.reset().setLoop(THREE.LoopOnce, 1);
    vic.clampWhenFinished = false;
    vic.play();
    if (idle) idle.crossFadeTo(vic, 0.18, true);
    setTimeout(() => {
      if (idle && !this.el.classList.contains('hidden')) {
        idle.reset().play();
        vic.crossFadeTo(idle, 0.28, true);
      }
    }, 1500);
  }

  _startLoop() {
    if (this._raf) return;
    this._lastTick = performance.now();
    const step = (now) => {
      if (this.el.classList.contains('hidden')) {
        this._raf = null;
        return;
      }
      this._raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTick) / 1000));
      this._lastTick = now;

      const w = Math.max(200, this.canvas.clientWidth);
      const h = Math.max(200, this.canvas.clientHeight);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this._renderer.setSize(w, h, false);
        this._stageCam.aspect = w / h;
        this._stageCam.updateProjectionMatrix();
      }

      if (this._previewMixer) this._previewMixer.update(dt);
      if (this._previewRoot) {
        if (!this._dragging) this._dragYaw += dt * 0.32;
        this._previewRoot.rotation.y = this._dragYaw;
      }

      // Drift sparks upward
      const posAttr = this._sparks.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 0.42;
        if (y > 2.2) y = 0.05;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      this._renderer.render(this._stageScene, this._stageCam);
    };
    this._raf = requestAnimationFrame(step);
  }

  _handlePrimaryAction() {
    if (!this.stateSnapshot) return;
    const def = getCharacterDef(this.focusedCharId);
    const unlocked = this.stateSnapshot.unlockedCharacters.has(def.id);

    if (unlocked) {
      const ok = this.onSelect(def.id);
      if (ok) {
        this.feedbackEl.textContent = `${def.name} selected!`;
        this._playVictoryFlourish();
      }
    } else {
      const res = this.onUnlock(def.id);
      if (res.ok) {
        this.feedbackEl.textContent = `Unlocked & equipped ${def.name}!`;
        this._playVictoryFlourish();
      } else {
        this.feedbackEl.textContent = res.reason || 'Not enough Light Coins.';
      }
    }
  }

  update(snapshot) {
    this.stateSnapshot = snapshot;
    this.coinEl.textContent = String(snapshot.lightCoins);

    // Roster buttons
    this.rosterEl.innerHTML = '';
    for (const c of CHARACTER_DEFS) {
      const unlocked = snapshot.unlockedCharacters.has(c.id);
      const selected = snapshot.selectedCharacterId === c.id;
      const focused = this.focusedCharId === c.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `char-roster-btn ${focused ? 'focused' : ''} ${selected ? 'selected' : ''}`;
      btn.dataset.charId = c.id;
      btn.innerHTML = `
        <span class="char-swatch" style="background: linear-gradient(135deg, ${c.palette[0]}, ${c.palette[2]});"></span>
        <span class="char-roster-meta">
          <strong>${c.name}</strong>
          <small>${selected ? 'Equipped' : unlocked ? 'Unlocked' : `${c.cost} Coins`}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.focusedCharId = c.id;
        this.feedbackEl.textContent = '';
        this._loadPreviewModel(c.id);
        this.update(this.stateSnapshot);
      });
      this.rosterEl.appendChild(btn);
    }

    // Active character detail
    const def = getCharacterDef(this.focusedCharId);
    const unlocked = snapshot.unlockedCharacters.has(def.id);
    const equipped = snapshot.selectedCharacterId === def.id;

    this.roleEl.textContent = def.role;
    this.nameEl.textContent = def.name;
    this.descEl.textContent = def.description;
    this.costEl.textContent = unlocked ? 'Owned' : `${def.cost.toLocaleString()} Light Coins`;
    this.statusBadge.textContent = equipped ? 'Selected' : unlocked ? 'Unlocked' : `Locked • ${def.cost} Coins`;
    this.statusBadge.className = `char-stage-badge ${unlocked ? 'unlocked' : 'locked'}`;

    this.traitsEl.innerHTML = def.traits.map((t) => `<span class="trait-chip">${t}</span>`).join('');

    // Cosmetics row
    this.cosmeticsEl.innerHTML = '';
    for (const cos of COSMETIC_DEFS) {
      const owned = snapshot.unlockedCosmetics.has(cos.id);
      const active = snapshot.selectedCosmeticId === cos.id;
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = `cosmetic-chip ${active ? 'active' : ''}`;
      cBtn.dataset.cosmeticId = cos.id;
      cBtn.textContent = owned ? cos.name : `${cos.name} (${cos.cost})`;
      cBtn.addEventListener('click', () => {
        const res = this.onCosmetic(cos.id);
        if (!res.ok) {
          this.feedbackEl.textContent = res.reason || 'Not enough Light Coins.';
        } else {
          this.feedbackEl.textContent = `${cos.name} applied.`;
          this._applyPreviewCosmetic();
        }
      });
      this.cosmeticsEl.appendChild(cBtn);
    }

    if (equipped) {
      this.ctaBtn.textContent = 'Selected';
      this.ctaBtn.disabled = true;
    } else if (unlocked) {
      this.ctaBtn.textContent = `Select ${def.name}`;
      this.ctaBtn.disabled = false;
    } else {
      const canAfford = snapshot.lightCoins >= def.cost;
      this.ctaBtn.textContent = `Unlock (${def.cost} Coins)`;
      this.ctaBtn.disabled = !canAfford;
    }
    this._applyPreviewCosmetic();
  }

  show(snapshot) {
    this.focusedCharId = snapshot.selectedCharacterId || 'arivan';
    this.feedbackEl.textContent = '';
    this.el.classList.remove('hidden');
    this.update(snapshot);
    this._loadPreviewModel(this.focusedCharId);
    this._startLoop();
  }

  hide() {
    this.el.classList.add('hidden');
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
