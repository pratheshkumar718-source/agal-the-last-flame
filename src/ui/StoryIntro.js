import { GAME_TITLE } from '../utils/Constants.js';

/**
 * UI overlay for the 3D Cinematic Opening Experience:
 * black fade-in/out curtain, synchronized subtitle bar, Skip Introduction button,
 * and closing promise card ("ONE FLAME. A THOUSAND LIGHTS. ONE PROMISE.").
 */
export class StoryIntro {
  constructor(root, { onComplete }) {
    this.root = root;
    this.onComplete = onComplete;

    this.el = document.createElement('div');
    this.el.className = 'intro-overlay hidden';
    this.el.innerHTML = `
      <div class="intro-fade-curtain" data-role="curtain"></div>
      <button class="btn btn-ghost intro-skip" data-action="skip" type="button">Skip Introduction</button>

      <div class="panel-card dialogue-box intro-subtitle-bar" data-role="sub-box">
        <div class="dialogue-speaker" data-role="speaker"></div>
        <p class="dialogue-text" data-role="text" style="margin-bottom:0;"></p>
      </div>

      <div class="intro-title-card hidden fade-in" data-role="title-card">
        <h1 data-role="title-heading">${GAME_TITLE}</h1>
        <p data-role="title-sub">ONE FLAME. A THOUSAND LIGHTS. ONE PROMISE.</p>
      </div>
    `;

    this.curtain = this.el.querySelector('[data-role="curtain"]');
    this.subBox = this.el.querySelector('[data-role="sub-box"]');
    this.speakerEl = this.el.querySelector('[data-role="speaker"]');
    this.textEl = this.el.querySelector('[data-role="text"]');
    this.titleCard = this.el.querySelector('[data-role="title-card"]');
    this.titleHeadingEl = this.el.querySelector('[data-role="title-heading"]');
    this.titleSubEl = this.el.querySelector('[data-role="title-sub"]');

    this.el.querySelector('[data-action="skip"]').addEventListener('click', () => this.finish());
    this.root.appendChild(this.el);
  }

  start() {
    this.titleCard.classList.add('hidden');
    this.titleCard.classList.remove('victory-banner');
    this.subBox.classList.remove('hidden');
    this.curtain.style.opacity = '1';
    this.el.classList.remove('hidden');
  }

  updateShot({ speaker, subtitle, fadeOpacity, showTitle, titleHeading, titleSub, victoryBanner }) {
    this.curtain.style.opacity = String(Math.max(0, Math.min(1, fadeOpacity ?? 0)));

    if (showTitle) {
      this.subBox.classList.add('hidden');
      this.titleCard.classList.toggle('victory-banner', Boolean(victoryBanner));
      this.titleHeadingEl.textContent = titleHeading || GAME_TITLE;
      if (titleSub === null || titleSub === '') {
        this.titleSubEl.textContent = '';
        this.titleSubEl.classList.add('hidden');
      } else {
        this.titleSubEl.textContent = titleSub || 'ONE FLAME. A THOUSAND LIGHTS. ONE PROMISE.';
        this.titleSubEl.classList.remove('hidden');
      }
      this.titleCard.classList.remove('hidden');
    } else {
      this.titleCard.classList.remove('victory-banner');
      this.titleCard.classList.add('hidden');
      if (subtitle) {
        this.subBox.classList.remove('hidden');
        this.speakerEl.textContent = speaker || '';
        this.speakerEl.classList.toggle('hidden', !speaker);
        this.textEl.textContent = subtitle;
      } else {
        this.subBox.classList.add('hidden');
      }
    }
  }

  finish() {
    this.el.classList.add('hidden');
    this.onComplete?.();
  }

  isVisible() {
    return !this.el.classList.contains('hidden');
  }
}
