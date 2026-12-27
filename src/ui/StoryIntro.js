import { GAME_TAGLINE, GAME_TITLE } from '../utils/Constants.js';

const INTRO_BEATS = [
  {
    speaker: 'Storyteller',
    text: 'On the eve of Karthigai Deepam, the ancient Tamil village prepared its clay Agal lamps, kolams, and courtyards.'
  },
  {
    speaker: 'Storyteller',
    text: 'Suddenly, a fierce storm swept across the hills. Every lamp went out — plunging every home into darkness.'
  },
  {
    speaker: 'Grandfather (Thatha)',
    text: 'Arivan! My hands shielded this final sacred flame from the gale. Take this brass lantern.'
  },
  {
    speaker: 'Grandfather (Thatha)',
    text: '"A flame is never just a flame, Arivan. It carries hope. As long as one light remains, darkness has not won."'
  }
];

export class StoryIntro {
  constructor(root, { onComplete, onAdvanceSound }) {
    this.root = root;
    this.onComplete = onComplete;
    this.onAdvanceSound = onAdvanceSound;
    this.stepIndex = 0;
    this.titleShown = false;
    this._titleTimer = null;

    this.el = document.createElement('div');
    this.el.className = 'intro-overlay hidden';
    this.el.innerHTML = `
      <button class="btn btn-ghost intro-skip" data-action="skip">Skip Intro</button>
      <div class="panel-card dialogue-box fade-in" data-role="beat-box">
        <div class="dialogue-speaker" data-role="speaker"></div>
        <p class="dialogue-text" data-role="text"></p>
        <div class="dialogue-footer">
          <span data-role="progress"></span>
          <button class="btn btn-primary" data-action="next">Continue</button>
        </div>
      </div>
      <div class="intro-title-card hidden fade-in" data-role="title-card">
        <h1>${GAME_TITLE}</h1>
        <p>${GAME_TAGLINE}</p>
      </div>
    `;

    this.beatBox = this.el.querySelector('[data-role="beat-box"]');
    this.speakerEl = this.el.querySelector('[data-role="speaker"]');
    this.textEl = this.el.querySelector('[data-role="text"]');
    this.progressEl = this.el.querySelector('[data-role="progress"]');
    this.titleCard = this.el.querySelector('[data-role="title-card"]');

    this.el.querySelector('[data-action="next"]').addEventListener('click', () => this.next());
    this.el.querySelector('[data-action="skip"]').addEventListener('click', () => this.finish());

    this.root.appendChild(this.el);
  }

  start() {
    this.stepIndex = 0;
    this.titleShown = false;
    if (this._titleTimer) clearTimeout(this._titleTimer);
    this.titleCard.classList.add('hidden');
    this.beatBox.classList.remove('hidden');
    this.el.classList.remove('hidden');
    this._renderBeat();
  }

  _renderBeat() {
    const beat = INTRO_BEATS[this.stepIndex];
    this.speakerEl.textContent = beat.speaker;
    this.textEl.textContent = beat.text;
    this.progressEl.textContent = `${this.stepIndex + 1} / ${INTRO_BEATS.length}`;
  }

  next() {
    if (this.titleShown) {
      this.finish();
      return;
    }
    this.onAdvanceSound?.();
    this.stepIndex++;
    if (this.stepIndex < INTRO_BEATS.length) {
      this._renderBeat();
    } else {
      this.titleShown = true;
      this.beatBox.classList.add('hidden');
      this.titleCard.classList.remove('hidden');
      this._titleTimer = setTimeout(() => this.finish(), 2300);
    }
  }

  finish() {
    if (this._titleTimer) clearTimeout(this._titleTimer);
    this.el.classList.add('hidden');
    this.onComplete();
  }

  isVisible() {
    return !this.el.classList.contains('hidden');
  }
}
