import Phaser from 'phaser';
import './style.css';
import { GAME_HEIGHT, GAME_WIDTH, GRAVITY } from './constants';
import { FlappyScene } from './scenes/FlappyScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#38bdf8',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: GRAVITY },
      debug: false,
    },
  },
  scene: [FlappyScene],
};

new Phaser.Game(config);
