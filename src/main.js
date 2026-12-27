import '../styles/main.css';
import '../styles/menu.css';
import '../styles/game-ui.css';
import { Game } from './core/Game.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');

const game = new Game(canvas, uiRoot);
game.init().catch((err) => {
  console.error('Failed to initialize AGAL – The Last Flame:', err);
});
