import Phaser from 'phaser';
import {
  BIRD_HEIGHT,
  BIRD_WIDTH,
  GAME_WIDTH,
  GROUND_HEIGHT,
  PIPE_BODY_WIDTH,
  PIPE_CAP_HEIGHT,
  PIPE_CAP_WIDTH,
  PIPE_TEXTURE_HEIGHT,
  PLAYABLE_HEIGHT,
  TEX,
} from './constants';

type BirdPose = 'up' | 'mid' | 'down' | 'hit';

function withGraphics(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 });
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

function drawBirdFrame(g: Phaser.GameObjects.Graphics, pose: BirdPose): void {
  const cx = 23;
  const cy = 18;

  // Tail feathers
  g.fillStyle(0xd97706, 1);
  g.fillRoundedRect(2, cy - 6, 11, 6, 3);
  g.fillRoundedRect(3, cy, 10, 6, 3);
  g.lineStyle(2, 0x3b1f0b, 1);
  g.strokeRoundedRect(2, cy - 6, 11, 6, 3);
  g.strokeRoundedRect(3, cy, 10, 6, 3);

  // Body base
  g.fillStyle(0xfbbf24, 1);
  g.fillEllipse(cx, cy, 32, 27);

  // Top highlight & warm belly shading
  g.fillStyle(0xfde047, 0.75);
  g.fillEllipse(cx - 1, cy - 6, 23, 10);
  g.fillStyle(0xfef9c3, 1);
  g.fillEllipse(cx - 1, cy + 5, 22, 13);

  // Subtle rosy cheek
  g.fillStyle(0xfb7185, 0.45);
  g.fillCircle(cx + 4, cy + 3, 4);

  // Body outline
  g.lineStyle(2.5, 0x3b1f0b, 1);
  g.strokeEllipse(cx, cy, 32, 27);

  // Eye socket
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx + 8, cy - 4, 7);
  g.lineStyle(2, 0x3b1f0b, 1);
  g.strokeCircle(cx + 8, cy - 4, 7);

  if (pose === 'hit') {
    // Dizzy "X" eye on crash
    g.lineStyle(2.2, 0x111827, 1);
    g.lineBetween(cx + 5, cy - 7, cx + 11, cy - 1);
    g.lineBetween(cx + 11, cy - 7, cx + 5, cy - 1);
  } else {
    // Crisp pupil + specular glint
    g.fillStyle(0x111827, 1);
    g.fillCircle(cx + 10, cy - 4, 2.9);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx + 11, cy - 5.3, 1.2);
  }

  // Two-piece beak with highlight
  g.fillStyle(0xf97316, 1);
  g.fillRoundedRect(cx + 11, cy - 1.5, 13, 6, 3);
  g.fillStyle(0xfdba74, 0.6);
  g.fillRoundedRect(cx + 13, cy - 0.5, 8, 2, 1);
  g.lineStyle(2, 0x3b1f0b, 1);
  g.strokeRoundedRect(cx + 11, cy - 1.5, 13, 6, 3);

  g.fillStyle(0xea580c, 1);
  g.fillRoundedRect(cx + 11, cy + 4, 11, 5, 2.5);
  g.lineStyle(2, 0x3b1f0b, 1);
  g.strokeRoundedRect(cx + 11, cy + 4, 11, 5, 2.5);

  // Wing pose
  const wingOffsetY = pose === 'up' ? -5 : pose === 'down' ? 6 : 1;
  const wingH = pose === 'mid' ? 10 : 12;
  g.fillStyle(0xfefce8, 1);
  g.fillEllipse(cx - 5, cy + wingOffsetY, 16, wingH);
  g.fillStyle(0xfde68a, 0.7);
  g.fillEllipse(cx - 5, cy + wingOffsetY + 2, 11, wingH - 5);
  g.lineStyle(2, 0x3b1f0b, 1);
  g.strokeEllipse(cx - 5, cy + wingOffsetY, 16, wingH);
}

function drawPipe(g: Phaser.GameObjects.Graphics, capAtBottom: boolean): void {
  const totalW = PIPE_CAP_WIDTH;
  const totalH = PIPE_TEXTURE_HEIGHT;
  const bodyX = (totalW - PIPE_BODY_WIDTH) / 2;
  const capY = capAtBottom ? totalH - PIPE_CAP_HEIGHT : 0;
  const bodyY = capAtBottom ? 0 : PIPE_CAP_HEIGHT - 2;
  const bodyH = totalH - PIPE_CAP_HEIGHT + 2;

  // Main cylindrical body
  g.fillStyle(0x4ade80, 1);
  g.fillRect(bodyX, bodyY, PIPE_BODY_WIDTH, bodyH);

  // Specular highlights (left) and deep shadows (right)
  g.fillStyle(0x86efac, 0.95);
  g.fillRect(bodyX + 5, bodyY, 10, bodyH);
  g.fillStyle(0xdcfce7, 0.85);
  g.fillRect(bodyX + 9, bodyY, 4, bodyH);
  g.fillStyle(0x22c55e, 1);
  g.fillRect(bodyX + PIPE_BODY_WIDTH - 22, bodyY, 13, bodyH);
  g.fillStyle(0x16a34a, 1);
  g.fillRect(bodyX + PIPE_BODY_WIDTH - 10, bodyY, 10, bodyH);

  // Contact shadow cast by the cap onto the shaft
  const shadowY = capAtBottom ? capY - 7 : capY + PIPE_CAP_HEIGHT - 1;
  g.fillStyle(0x052e16, 0.22);
  g.fillRect(bodyX + 2, shadowY, PIPE_BODY_WIDTH - 4, 7);

  // Shaft border
  g.lineStyle(2.5, 0x14532d, 1);
  g.strokeRect(bodyX + 1, bodyY, PIPE_BODY_WIDTH - 2, bodyH);

  // Pipe cap / collar
  g.fillStyle(0x4ade80, 1);
  g.fillRoundedRect(1, capY + 1, totalW - 2, PIPE_CAP_HEIGHT - 2, 5);

  g.fillStyle(0x86efac, 0.95);
  g.fillRect(7, capY + 3, 12, PIPE_CAP_HEIGHT - 6);
  g.fillStyle(0xdcfce7, 0.85);
  g.fillRect(11, capY + 3, 4, PIPE_CAP_HEIGHT - 6);
  g.fillStyle(0x22c55e, 1);
  g.fillRect(totalW - 23, capY + 3, 13, PIPE_CAP_HEIGHT - 6);
  g.fillStyle(0x16a34a, 1);
  g.fillRect(totalW - 11, capY + 3, 8, PIPE_CAP_HEIGHT - 6);

  // Cap top & bottom bevel lines
  g.fillStyle(0xbbf7d0, 0.7);
  g.fillRect(5, capY + 3, totalW - 10, 2);
  g.fillStyle(0x14532d, 0.3);
  g.fillRect(5, capY + PIPE_CAP_HEIGHT - 5, totalW - 10, 2);

  // Cap outline
  g.lineStyle(2.5, 0x14532d, 1);
  g.strokeRoundedRect(1, capY + 1, totalW - 2, PIPE_CAP_HEIGHT - 2, 5);
}

function drawRestartButton(
  g: Phaser.GameObjects.Graphics,
  fillTop: number,
  fillMain: number,
  lipColor: number,
): void {
  const w = 196;
  const h = 58;
  // Drop shadow
  g.fillStyle(0x0f172a, 0.28);
  g.fillRoundedRect(3, 7, w - 6, h - 7, 15);
  // Bottom 3D lip
  g.fillStyle(lipColor, 1);
  g.fillRoundedRect(2, 6, w - 4, h - 9, 14);
  // Main button face
  g.fillStyle(fillMain, 1);
  g.fillRoundedRect(2, 2, w - 4, h - 11, 14);
  // Top gloss highlight
  g.fillStyle(fillTop, 0.55);
  g.fillRoundedRect(10, 6, w - 20, 14, 7);
  // Crisp outline
  g.lineStyle(3, 0x451a03, 1);
  g.strokeRoundedRect(2, 2, w - 4, h - 7, 14);
}

function drawSoundButton(g: Phaser.GameObjects.Graphics, muted: boolean): void {
  const size = 40;
  // Shadow + button pill
  g.fillStyle(0x0f172a, 0.28);
  g.fillRoundedRect(2, 4, size - 4, size - 4, 11);
  g.fillStyle(0xfef3c7, 0.96);
  g.fillRoundedRect(2, 2, size - 4, size - 5, 11);
  g.lineStyle(2.5, 0x451a03, 1);
  g.strokeRoundedRect(2, 2, size - 4, size - 5, 11);

  // Speaker cone
  g.fillStyle(0x451a03, 1);
  g.fillRect(10, 15, 5, 9);
  g.fillTriangle(14, 15, 21, 10, 21, 29);
  g.fillTriangle(14, 24, 14, 15, 21, 29);

  if (muted) {
    g.lineStyle(2.6, 0xdc2626, 1);
    g.lineBetween(24, 14, 31, 25);
    g.lineBetween(31, 14, 24, 25);
  } else {
    g.lineStyle(2.2, 0x451a03, 1);
    g.beginPath();
    g.arc(22, 19.5, 4.5, -0.75, 0.75);
    g.strokePath();
    g.beginPath();
    g.arc(22, 19.5, 8, -0.75, 0.75);
    g.strokePath();
  }
}

function drawMedal(
  g: Phaser.GameObjects.Graphics,
  outer: number,
  inner: number,
  highlight: number,
  ribbon: number,
): void {
  const r = 27;
  // Mini ribbon accent at top
  g.fillStyle(ribbon, 1);
  g.fillRect(r - 7, 1, 14, 10);
  g.lineStyle(2, 0x451a03, 1);
  g.strokeRect(r - 7, 1, 14, 10);

  // Medal disc
  const cy = r + 3;
  g.fillStyle(outer, 1);
  g.fillCircle(r, cy, 22);
  g.fillStyle(inner, 1);
  g.fillCircle(r, cy, 16);
  g.fillStyle(highlight, 0.85);
  g.fillCircle(r - 5, cy - 5, 5.5);

  // Center star emblem
  g.fillStyle(highlight, 0.9);
  g.fillTriangle(r, cy - 7, r - 5, cy + 5, r + 5, cy + 5);
  g.fillTriangle(r, cy + 7, r - 5, cy - 3, r + 5, cy - 3);

  g.lineStyle(2.5, 0x451a03, 1);
  g.strokeCircle(r, cy, 22);
}

/** Generates every texture used in the game procedurally via Graphics.generateTexture. */
export function generateAllTextures(scene: Phaser.Scene): void {
  // 1. Atmospheric multi-stop day sky
  withGraphics(scene, TEX.SKY, GAME_WIDTH, PLAYABLE_HEIGHT, (g) => {
    g.fillLinearGradient(0, 0, 0, PLAYABLE_HEIGHT, [
      { color: 0x0284c7, offset: 0 },
      { color: 0x38bdf8, offset: 0.48 },
      { color: 0xbae6fd, offset: 0.85 },
      { color: 0xfef3c7, offset: 1 },
    ]);
    g.fillRect(0, 0, GAME_WIDTH, PLAYABLE_HEIGHT);
  });

  // 2. Soft sun glow
  withGraphics(scene, TEX.SUN, 140, 140, (g) => {
    g.fillStyle(0xfef08a, 0.14);
    g.fillCircle(70, 70, 68);
    g.fillStyle(0xfef08a, 0.25);
    g.fillCircle(70, 70, 48);
    g.fillStyle(0xfef9c3, 0.88);
    g.fillCircle(70, 70, 28);
  });

  // 3. Far & near cloud layers
  withGraphics(scene, TEX.CLOUD_FAR, 160, 60, (g) => {
    g.fillStyle(0xffffff, 0.55);
    g.fillCircle(36, 36, 18);
    g.fillCircle(66, 28, 22);
    g.fillCircle(98, 32, 19);
    g.fillCircle(122, 39, 14);
    g.fillRoundedRect(26, 35, 106, 18, 9);
  });

  withGraphics(scene, TEX.CLOUD_NEAR, 160, 72, (g) => {
    // Soft underside shadow
    g.fillStyle(0xdbeafe, 0.9);
    g.fillRoundedRect(22, 42, 112, 22, 11);
    // Bright puffy top
    g.fillStyle(0xffffff, 0.96);
    g.fillCircle(36, 40, 20);
    g.fillCircle(66, 28, 26);
    g.fillCircle(98, 34, 22);
    g.fillCircle(122, 44, 16);
    g.fillRoundedRect(24, 38, 108, 20, 10);
  });

  // 4. Distant city skyline (tileable 210px)
  withGraphics(scene, TEX.CITY, 210, 130, (g) => {
    const buildings = [
      { x: 2, w: 30, h: 72 },
      { x: 35, w: 26, h: 98 },
      { x: 64, w: 36, h: 64 },
      { x: 103, w: 30, h: 112 },
      { x: 136, w: 34, h: 82 },
      { x: 173, w: 33, h: 92 },
    ];
    for (const b of buildings) {
      g.fillStyle(0x7dd3fc, 0.55);
      g.fillRect(b.x, 130 - b.h, b.w, b.h);
      g.fillStyle(0xbae6fd, 0.45);
      g.fillRect(b.x, 130 - b.h, 5, b.h);
      g.fillStyle(0xf0f9ff, 0.65);
      for (let wy = 130 - b.h + 10; wy < 118; wy += 12) {
        for (let wx = b.x + 6; wx < b.x + b.w - 6; wx += 9) {
          g.fillRect(wx, wy, 4, 6);
        }
      }
    }
  });

  // 5. Midground rolling hills (tileable 210px)
  withGraphics(scene, TEX.HILLS, 210, 72, (g) => {
    g.fillStyle(0x86efac, 0.72);
    g.fillCircle(44, 66, 52);
    g.fillCircle(122, 62, 58);
    g.fillCircle(186, 68, 46);
    g.fillRect(0, 50, 210, 22);
  });

  // 6. Foreground bushes (tileable 140px)
  withGraphics(scene, TEX.BUSH, 140, 52, (g) => {
    g.fillStyle(0x4ade80, 1);
    g.fillCircle(24, 36, 22);
    g.fillCircle(58, 28, 26);
    g.fillCircle(94, 33, 24);
    g.fillCircle(124, 37, 20);
    g.fillRect(0, 34, 140, 18);

    g.fillStyle(0x22c55e, 0.55);
    g.fillCircle(24, 43, 18);
    g.fillCircle(58, 38, 22);
    g.fillCircle(94, 41, 20);
    g.fillCircle(124, 45, 16);
  });

  // 7. Ground tile (tileable 48px)
  withGraphics(scene, TEX.GROUND, 48, GROUND_HEIGHT, (g) => {
    g.fillStyle(0xded895, 1);
    g.fillRect(0, 22, 48, GROUND_HEIGHT - 22);
    g.fillStyle(0xd5cd80, 1);
    g.fillRect(0, 22, 48, 8);
    // Textured pebbles
    g.fillStyle(0xc4b967, 1);
    g.fillRoundedRect(6, 40, 11, 6, 3);
    g.fillRoundedRect(28, 58, 13, 7, 3);
    g.fillRoundedRect(12, 76, 9, 5, 2.5);
    g.fillCircle(38, 38, 3);
    // Grass top strip
    g.fillStyle(0x73bf2e, 1);
    g.fillRect(0, 0, 48, 20);
    // Crisp chevron stripes
    g.fillStyle(0x9ce659, 1);
    g.fillTriangle(0, 20, 16, 0, 28, 0);
    g.fillTriangle(0, 20, 28, 0, 12, 20);
    g.fillTriangle(24, 20, 40, 0, 48, 0);
    g.fillTriangle(24, 20, 48, 0, 36, 20);
    // Top & bottom grass borders
    g.fillStyle(0x365314, 1);
    g.fillRect(0, 0, 48, 3);
    g.fillStyle(0x4d7c0f, 1);
    g.fillRect(0, 19, 48, 3);
  });

  // 8. Bird animation frames + crash pose
  withGraphics(scene, TEX.BIRD_UP, BIRD_WIDTH, BIRD_HEIGHT, (g) => drawBirdFrame(g, 'up'));
  withGraphics(scene, TEX.BIRD_MID, BIRD_WIDTH, BIRD_HEIGHT, (g) => drawBirdFrame(g, 'mid'));
  withGraphics(scene, TEX.BIRD_DOWN, BIRD_WIDTH, BIRD_HEIGHT, (g) => drawBirdFrame(g, 'down'));
  withGraphics(scene, TEX.BIRD_HIT, BIRD_WIDTH, BIRD_HEIGHT, (g) => drawBirdFrame(g, 'hit'));

  // 9. Top & bottom pipes
  withGraphics(scene, TEX.PIPE_TOP, PIPE_CAP_WIDTH, PIPE_TEXTURE_HEIGHT, (g) => drawPipe(g, true));
  withGraphics(scene, TEX.PIPE_BOTTOM, PIPE_CAP_WIDTH, PIPE_TEXTURE_HEIGHT, (g) =>
    drawPipe(g, false),
  );

  // 10. Scoreboard card & recessed medal slot
  withGraphics(scene, TEX.PANEL, 316, 204, (g) => {
    g.fillStyle(0x0f172a, 0.28);
    g.fillRoundedRect(4, 8, 308, 194, 18);
    g.fillStyle(0xfef3c7, 1);
    g.fillRoundedRect(2, 2, 308, 192, 18);
    g.fillStyle(0xfde68a, 0.45);
    g.fillRoundedRect(8, 8, 296, 24, 10);
    g.lineStyle(2, 0xf59e0b, 0.45);
    g.strokeRoundedRect(10, 10, 292, 176, 12);
    g.lineStyle(3.5, 0x451a03, 1);
    g.strokeRoundedRect(2, 2, 308, 192, 18);
  });

  withGraphics(scene, TEX.MEDAL_SLOT, 54, 54, (g) => {
    g.fillStyle(0xfde68a, 1);
    g.fillCircle(27, 27, 24);
    g.lineStyle(2.5, 0xd97706, 0.55);
    g.strokeCircle(27, 27, 24);
  });

  // 11. Buttons
  withGraphics(scene, TEX.BTN_RESTART, 196, 58, (g) =>
    drawRestartButton(g, 0xfef08a, 0xf97316, 0xc2410c),
  );
  withGraphics(scene, TEX.BTN_RESTART_HOVER, 196, 58, (g) =>
    drawRestartButton(g, 0xffffff, 0xfb923c, 0xea580c),
  );
  withGraphics(scene, TEX.BTN_SOUND_ON, 40, 40, (g) => drawSoundButton(g, false));
  withGraphics(scene, TEX.BTN_SOUND_OFF, 40, 40, (g) => drawSoundButton(g, true));

  // 12. Keycap prompt icon ([ SPACE ])
  withGraphics(scene, TEX.KEYCAP_SPACE, 136, 42, (g) => {
    g.fillStyle(0x0f172a, 0.35);
    g.fillRoundedRect(2, 6, 132, 34, 10);
    g.fillStyle(0x94a3b8, 1);
    g.fillRoundedRect(2, 4, 132, 34, 10);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(2, 1, 132, 31, 10);
    g.lineStyle(2.5, 0x1e293b, 1);
    g.strokeRoundedRect(2, 1, 132, 34, 10);
  });

  // 13. "NEW" high-score ribbon badge
  withGraphics(scene, TEX.NEW_BADGE, 44, 20, (g) => {
    g.fillStyle(0xef4444, 1);
    g.fillRoundedRect(1, 1, 42, 18, 5);
    g.lineStyle(1.5, 0x7f1d1d, 1);
    g.strokeRoundedRect(1, 1, 42, 18, 5);
  });

  // 14. Particles (feather & sparkle)
  withGraphics(scene, TEX.FEATHER, 12, 12, (g) => {
    g.fillStyle(0xfef08a, 1);
    g.fillEllipse(6, 6, 10, 6);
  });

  withGraphics(scene, TEX.SPARKLE, 14, 14, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(7, 0, 5, 6, 9, 6);
    g.fillTriangle(7, 14, 5, 8, 9, 8);
    g.fillTriangle(0, 7, 6, 5, 6, 9);
    g.fillTriangle(14, 7, 8, 5, 8, 9);
  });

  // 15. Medals
  withGraphics(scene, TEX.MEDAL_BRONZE, 54, 56, (g) =>
    drawMedal(g, 0xd97706, 0xb45309, 0xfde68a, 0xef4444),
  );
  withGraphics(scene, TEX.MEDAL_SILVER, 54, 56, (g) =>
    drawMedal(g, 0xe2e8f0, 0x94a3b8, 0xffffff, 0x3b82f6),
  );
  withGraphics(scene, TEX.MEDAL_GOLD, 54, 56, (g) =>
    drawMedal(g, 0xfacc15, 0xeab308, 0xfef9c3, 0xef4444),
  );
  withGraphics(scene, TEX.MEDAL_PLATINUM, 54, 56, (g) =>
    drawMedal(g, 0x67e8f9, 0x06b6d4, 0xecfeff, 0x8b5cf6),
  );
}
