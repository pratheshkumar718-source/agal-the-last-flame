export class DialogueBox {
  constructor(root, { onNextSound, onClose }) {
    this.root = root;
    this.onNextSound = onNextSound;
    this.onClose = onClose;
    this.lines = [];
    this.speaker = '';
    this.index = 0;

    this.el = document.createElement('div');
    this.el.className = 'panel-card dialogue-box hidden fade-in';
    this.el.innerHTML = `
      <div class="dialogue-speaker" data-role="speaker"></div>
      <p class="dialogue-text" data-role="text"></p>
      <div class="dialogue-footer">
        <span data-role="counter"></span>
        <button class="btn btn-primary" data-action="advance">Next (E / Enter)</button>
      </div>
    `;

    this.speakerEl = this.el.querySelector('[data-role="speaker"]');
    this.textEl = this.el.querySelector('[data-role="text"]');
    this.counterEl = this.el.querySelector('[data-role="counter"]');
    this.el.querySelector('[data-action="advance"]').addEventListener('click', () => this.advance());
    this.root.appendChild(this.el);
  }

  open(speaker, lines) {
    this.speaker = speaker;
    this.lines = lines;
    this.index = 0;
    this._render();
    this.el.classList.remove('hidden');
  }

  _render() {
    this.speakerEl.textContent = this.speaker;
    this.textEl.textContent = this.lines[this.index] || '';
    this.counterEl.textContent = `${this.index + 1} / ${this.lines.length}`;
  }

  advance() {
    if (!this.isOpen()) return;
    this.onNextSound?.();
    this.index++;
    if (this.index < this.lines.length) {
      this._render();
    } else {
      this.close();
    }
  }

  close() {
    this.el.classList.add('hidden');
    this.onClose?.();
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }
}
