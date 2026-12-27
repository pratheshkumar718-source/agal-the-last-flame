export class PauseMenu {
  constructor(root, { onResume, onRestartCheckpoint, onSettings, onMainMenu }) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop hidden';
    this.el.innerHTML = `
      <div class="panel-card modal-box fade-in" style="max-width:400px; text-align:center;">
        <div class="modal-header" style="justify-content:center;">
          <h2>Journey Paused</h2>
        </div>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="resume">Resume</button>
          <button class="btn" data-action="checkpoint">Restart Checkpoint</button>
          <button class="btn" data-action="settings">Settings</button>
          <button class="btn btn-ghost" data-action="menu">Main Menu</button>
        </div>
      </div>
    `;

    this.el.querySelector('[data-action="resume"]').addEventListener('click', onResume);
    this.el.querySelector('[data-action="checkpoint"]').addEventListener('click', onRestartCheckpoint);
    this.el.querySelector('[data-action="settings"]').addEventListener('click', onSettings);
    this.el.querySelector('[data-action="menu"]').addEventListener('click', onMainMenu);
    this.root.appendChild(this.el);
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
