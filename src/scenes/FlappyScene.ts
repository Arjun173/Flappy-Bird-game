import Phaser from 'phaser';
import {
  BEST_SCORE_STORAGE_KEY,
  BIRD_START_Y,
  BIRD_X,
  FLAP_VELOCITY,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_HEIGHT,
  MAX_FALL_SPEED,
  PIPE_BASE_SPEED,
  PIPE_BODY_WIDTH,
  PIPE_CAP_WIDTH,
  PIPE_EDGE_MARGIN,
  PIPE_GAP_MAX,
  PIPE_GAP_MIN,
  PIPE_MAX_SPEED,
  PIPE_MAX_STEP_DELTA_Y,
  PIPE_SPAWN_DISTANCE,
  PIPE_TEXTURE_HEIGHT,
  PLAYABLE_HEIGHT,
  TEX,
} from '../constants';
import {
  isMuted,
  playClickSound,
  playFlapSound,
  playHitSound,
  playScoreSound,
  toggleMuted,
} from '../sound';
import { generateAllTextures } from '../textures';

type GameState = 'ready' | 'playing' | 'gameover';

export class FlappyScene extends Phaser.Scene {
  private gameState: GameState = 'ready';
  private score = 0;
  private bestScore = 0;
  private isNewBest = false;
  private currentPipeSpeed = PIPE_BASE_SPEED;
  private distanceSinceSpawn = 0;
  private lastGapCenterY = PLAYABLE_HEIGHT * 0.48;
  private gameOverAtMs = 0;

  private cloudsFar!: Phaser.GameObjects.TileSprite;
  private cloudsNear!: Phaser.GameObjects.TileSprite;
  private city!: Phaser.GameObjects.TileSprite;
  private hills!: Phaser.GameObjects.TileSprite;
  private bushes!: Phaser.GameObjects.TileSprite;
  private ground!: Phaser.GameObjects.TileSprite;

  private bird!: Phaser.Physics.Arcade.Sprite;
  private pipes!: Phaser.Physics.Arcade.Group;
  private scoreZones!: Phaser.Physics.Arcade.Group;
  private groundZone!: Phaser.GameObjects.Zone;
  private feathers!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;

  private scoreText!: Phaser.GameObjects.Text;
  private soundBtn!: Phaser.GameObjects.Image;
  private readyContainer!: Phaser.GameObjects.Container;
  private gameOverContainer!: Phaser.GameObjects.Container;
  private medalSparkleTimer?: Phaser.Time.TimerEvent;

  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private upKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super('FlappyScene');
  }

  create(): void {
    generateAllTextures(this);
    this.ensureAnimations();

    this.gameState = 'ready';
    this.score = 0;
    this.isNewBest = false;
    this.currentPipeSpeed = PIPE_BASE_SPEED;
    this.distanceSinceSpawn = PIPE_SPAWN_DISTANCE * 0.55;
    this.lastGapCenterY = PLAYABLE_HEIGHT * 0.48;
    this.gameOverAtMs = 0;
    this.bestScore = this.loadBestScore();

    this.createBackground();
    this.createBird();
    this.createPipesAndColliders();
    this.createHud();
    this.createReadyOverlay();
    this.setupInputs();
  }

  private ensureAnimations(): void {
    if (this.anims.exists('bird-flap')) return;
    this.anims.create({
      key: 'bird-flap',
      frames: [
        { key: TEX.BIRD_UP },
        { key: TEX.BIRD_MID },
        { key: TEX.BIRD_DOWN },
        { key: TEX.BIRD_MID },
      ],
      frameRate: 12,
      repeat: -1,
    });
  }

  private createBackground(): void {
    this.add.image(GAME_WIDTH / 2, PLAYABLE_HEIGHT / 2, TEX.SKY).setDepth(0);
    this.add.image(GAME_WIDTH - 74, 86, TEX.SUN).setDepth(0.5);

    this.cloudsFar = this.add
      .tileSprite(GAME_WIDTH / 2, 118, GAME_WIDTH, 60, TEX.CLOUD_FAR)
      .setDepth(1);

    this.city = this.add
      .tileSprite(GAME_WIDTH / 2, PLAYABLE_HEIGHT - 64, GAME_WIDTH, 130, TEX.CITY)
      .setDepth(2);

    this.cloudsNear = this.add
      .tileSprite(GAME_WIDTH / 2, 180, GAME_WIDTH, 72, TEX.CLOUD_NEAR)
      .setDepth(2.5);

    this.hills = this.add
      .tileSprite(GAME_WIDTH / 2, PLAYABLE_HEIGHT - 36, GAME_WIDTH, 72, TEX.HILLS)
      .setDepth(3);

    this.bushes = this.add
      .tileSprite(GAME_WIDTH / 2, PLAYABLE_HEIGHT - 22, GAME_WIDTH, 52, TEX.BUSH)
      .setDepth(4);

    this.ground = this.add
      .tileSprite(
        GAME_WIDTH / 2,
        PLAYABLE_HEIGHT + GROUND_HEIGHT / 2,
        GAME_WIDTH,
        GROUND_HEIGHT,
        TEX.GROUND,
      )
      .setDepth(12);

    this.groundZone = this.add.zone(
      GAME_WIDTH / 2,
      PLAYABLE_HEIGHT + GROUND_HEIGHT / 2,
      GAME_WIDTH,
      GROUND_HEIGHT,
    );
    this.physics.add.existing(this.groundZone, true);
  }

  private createBird(): void {
    this.feathers = this.add
      .particles(0, 0, TEX.FEATHER, {
        speed: { min: 45, max: 130 },
        angle: { min: 130, max: 230 },
        scale: { start: 1, end: 0 },
        alpha: { start: 0.95, end: 0 },
        rotate: { min: -90, max: 90 },
        lifespan: 380,
        emitting: false,
      })
      .setDepth(8);

    this.sparkles = this.add
      .particles(0, 0, TEX.SPARKLE, {
        speed: { min: 25, max: 85 },
        scale: { start: 1, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 420,
        emitting: false,
      })
      .setDepth(35);

    this.bird = this.physics.add.sprite(BIRD_X, BIRD_START_Y, TEX.BIRD_MID).setDepth(9);
    this.bird.play('bird-flap');

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setMaxVelocityY(MAX_FALL_SPEED);
    body.setSize(28, 22, true);
  }

  private createPipesAndColliders(): void {
    this.pipes = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    this.scoreZones = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    this.physics.add.collider(this.bird, this.pipes, () => this.handleCrash());
    this.physics.add.collider(this.bird, this.groundZone, () => this.handleCrash());
    this.physics.add.overlap(this.bird, this.scoreZones, (_bird, zone) => {
      this.collectScore(zone as Phaser.GameObjects.Zone);
    });
  }

  private createHud(): void {
    this.scoreText = this.add
      .text(GAME_WIDTH / 2, 50, '0', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '56px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#1e293b',
        strokeThickness: 9,
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setVisible(false);

    this.soundBtn = this.add
      .image(GAME_WIDTH - 32, 32, isMuted() ? TEX.BTN_SOUND_OFF : TEX.BTN_SOUND_ON)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });

    this.soundBtn.on('pointerover', () => this.soundBtn.setScale(1.06));
    this.soundBtn.on('pointerout', () => this.soundBtn.setScale(1));
    this.soundBtn.on('pointerdown', (
      _pointer: Phaser.Input.Pointer,
      _localX: number,
      _localY: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      const nowMuted = toggleMuted();
      this.soundBtn.setTexture(nowMuted ? TEX.BTN_SOUND_OFF : TEX.BTN_SOUND_ON);
      if (!nowMuted) {
        playClickSound();
      }
    });
  }

  private createReadyOverlay(): void {
    const titleShadow = this.add
      .text(0, -138, 'FLAPPY BIRD', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '44px',
        fontStyle: '900',
        color: '#7c2d12',
      })
      .setOrigin(0.5)
      .setAlpha(0.45);

    const title = this.add
      .text(0, -142, 'FLAPPY BIRD', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '44px',
        fontStyle: '900',
        color: '#fef08a',
        stroke: '#451a03',
        strokeThickness: 9,
      })
      .setOrigin(0.5);

    const getReady = this.add
      .text(0, -92, 'GET READY!', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '20px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#0369a1',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const keycap = this.add.image(0, 72, TEX.KEYCAP_SPACE);
    const keycapLabel = this.add
      .text(0, 69, 'SPACE', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '16px',
        fontStyle: '900',
        color: '#1e293b',
      })
      .setOrigin(0.5);

    const hint = this.add
      .text(0, 112, 'OR CLICK TO FLAP', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '15px',
        fontStyle: '800',
        color: '#ffffff',
        stroke: '#1e293b',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: [keycap, keycapLabel],
      y: '+=4',
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.tweens.add({
      targets: hint,
      alpha: 0.55,
      duration: 700,
      yoyo: true,
      repeat: -1,
    });

    this.readyContainer = this.add
      .container(GAME_WIDTH / 2, PLAYABLE_HEIGHT * 0.45, [
        titleShadow,
        title,
        getReady,
        keycap,
        keycapLabel,
        hint,
      ])
      .setDepth(25);
  }

  private setupInputs(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      keyboard.addCapture([
        Phaser.Input.Keyboard.KeyCodes.SPACE,
        Phaser.Input.Keyboard.KeyCodes.UP,
        Phaser.Input.Keyboard.KeyCodes.ENTER,
      ]);
      this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.upKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.enterKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    }

    this.input.on('pointerdown', (
      _pointer: Phaser.Input.Pointer,
      currentlyOver: Phaser.GameObjects.GameObject[],
    ) => {
      if (currentlyOver.includes(this.soundBtn)) return;
      if (this.gameState !== 'gameover') {
        this.flap();
      }
    });
  }

  private isFlapKeyJustDown(): boolean {
    return Boolean(
      (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) ||
        (this.upKey && Phaser.Input.Keyboard.JustDown(this.upKey)),
    );
  }

  private flap(): void {
    if (this.gameState === 'gameover') return;

    if (this.gameState === 'ready') {
      this.gameState = 'playing';
      this.tweens.add({
        targets: this.readyContainer,
        alpha: 0,
        duration: 180,
        onComplete: () => this.readyContainer.setVisible(false),
      });
      this.scoreText.setVisible(true);
      const body = this.bird.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
    }

    this.bird.setVelocityY(FLAP_VELOCITY);
    this.bird.setAngle(-25);

    this.tweens.killTweensOf(this.bird);
    this.bird.setScale(1.14, 0.88);
    this.tweens.add({
      targets: this.bird,
      scaleX: 1,
      scaleY: 1,
      duration: 120,
      ease: 'Quad.easeOut',
    });

    this.feathers.emitParticleAt(this.bird.x - 10, this.bird.y + 4, 4);
    playFlapSound();
  }

  private spawnPipePair(): void {
    const gapHeight = Phaser.Math.Between(PIPE_GAP_MIN, PIPE_GAP_MAX);
    const minCenterY = PIPE_EDGE_MARGIN + gapHeight / 2;
    const maxCenterY = PLAYABLE_HEIGHT - PIPE_EDGE_MARGIN - gapHeight / 2;

    // Clamp relative to previous gap so every procedural pipe pair remains cleanly reachable.
    const clampedMinY = Math.max(minCenterY, this.lastGapCenterY - PIPE_MAX_STEP_DELTA_Y);
    const clampedMaxY = Math.min(maxCenterY, this.lastGapCenterY + PIPE_MAX_STEP_DELTA_Y);
    const gapCenterY = Phaser.Math.Between(Math.round(clampedMinY), Math.round(clampedMaxY));
    this.lastGapCenterY = gapCenterY;

    const spawnX = GAME_WIDTH + PIPE_CAP_WIDTH / 2 + 12;
    const topPipeBottomY = gapCenterY - gapHeight / 2;
    const bottomPipeTopY = gapCenterY + gapHeight / 2;

    this.createPipeSprite(spawnX, topPipeBottomY, TEX.PIPE_TOP, 1);
    this.createPipeSprite(spawnX, bottomPipeTopY, TEX.PIPE_BOTTOM, 0);

    const scoreZone = this.add.zone(
      spawnX + PIPE_BODY_WIDTH * 0.45,
      PLAYABLE_HEIGHT / 2,
      6,
      PLAYABLE_HEIGHT,
    );
    this.scoreZones.add(scoreZone);
    const zoneBody = scoreZone.body as Phaser.Physics.Arcade.Body;
    zoneBody.setAllowGravity(false);
    zoneBody.setImmovable(true);
    zoneBody.setVelocityX(-this.currentPipeSpeed);
  }

  private createPipeSprite(x: number, y: number, textureKey: string, originY: number): void {
    const pipe = this.pipes.create(x, y, textureKey) as Phaser.Physics.Arcade.Sprite;
    pipe.setOrigin(0.5, originY).setDepth(6);

    const body = pipe.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(PIPE_BODY_WIDTH, PIPE_TEXTURE_HEIGHT, false);
    body.setOffset((PIPE_CAP_WIDTH - PIPE_BODY_WIDTH) / 2, 0);
    body.setVelocityX(-this.currentPipeSpeed);
  }

  private updatePipeSpeed(newSpeed: number): void {
    this.currentPipeSpeed = newSpeed;
    for (const child of this.pipes.getChildren()) {
      const body = (child as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
      body.setVelocityX(-newSpeed);
    }
    for (const child of this.scoreZones.getChildren()) {
      const body = (child as Phaser.GameObjects.Zone).body as Phaser.Physics.Arcade.Body;
      body.setVelocityX(-newSpeed);
    }
  }

  private collectScore(zone: Phaser.GameObjects.Zone): void {
    if (this.gameState !== 'playing' || !zone.active) return;
    zone.setActive(false);
    zone.destroy();

    this.score += 1;
    const isMilestone = this.score % 10 === 0;
    this.scoreText.setText(String(this.score));
    playScoreSound(isMilestone);

    const nextSpeed = Math.min(PIPE_MAX_SPEED, PIPE_BASE_SPEED + this.score * 1.15);
    this.updatePipeSpeed(nextSpeed);

    this.tweens.add({
      targets: this.scoreText,
      scale: isMilestone ? 1.35 : 1.2,
      duration: 95,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    if (isMilestone) {
      this.sparkles.emitParticleAt(GAME_WIDTH / 2, 50, 10);
    }
  }

  private handleCrash(): void {
    if (this.gameState === 'gameover') return;
    this.gameState = 'gameover';
    this.gameOverAtMs = this.time.now;

    playHitSound();
    this.cameras.main.flash(180, 255, 255, 255, false);
    this.cameras.main.shake(150, 0.011);

    this.bird.stop();
    this.bird.setTexture(TEX.BIRD_HIT);
    this.tweens.killTweensOf(this.bird);
    this.bird.setScale(1);
    this.feathers.emitParticleAt(this.bird.x, this.bird.y, 12);

    this.updatePipeSpeed(0);

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
      this.saveBestScore(this.bestScore);
    }

    this.time.delayedCall(260, () => this.showGameOverScreen());
  }

  private getMedalInfo(score: number): { key: string; label: string } | null {
    if (score >= 50) return { key: TEX.MEDAL_PLATINUM, label: 'PLATINUM' };
    if (score >= 35) return { key: TEX.MEDAL_GOLD, label: 'GOLD' };
    if (score >= 20) return { key: TEX.MEDAL_SILVER, label: 'SILVER' };
    if (score >= 10) return { key: TEX.MEDAL_BRONZE, label: 'BRONZE' };
    return null;
  }

  private showGameOverScreen(): void {
    this.scoreText.setVisible(false);

    const heading = this.add
      .text(0, -162, 'GAME OVER', {
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        fontSize: '42px',
        fontStyle: '900',
        color: '#f97316',
        stroke: '#451a03',
        strokeThickness: 9,
      })
      .setOrigin(0.5);

    const panel = this.add.image(0, -16, TEX.PANEL);

    const medalLabel = this.add
      .text(-80, -74, 'MEDAL', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '900',
        color: '#92400e',
      })
      .setOrigin(0.5);

    const medalSlot = this.add.image(-80, -16, TEX.MEDAL_SLOT);

    const medalInfo = this.getMedalInfo(this.score);
    const medalChildren: Phaser.GameObjects.GameObject[] = [medalSlot];
    if (medalInfo) {
      const medalSprite = this.add.image(-80, -18, medalInfo.key);
      const medalName = this.add
        .text(-80, 26, medalInfo.label, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: '900',
          color: '#78350f',
        })
        .setOrigin(0.5);
      medalChildren.push(medalSprite, medalName);
    }

    const scoreHeading = this.add
      .text(78, -74, 'SCORE', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '900',
        color: '#92400e',
      })
      .setOrigin(0.5);

    const scoreValue = this.add
      .text(78, -44, '0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#451a03',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    const bestHeading = this.add
      .text(78, 8, 'BEST', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '900',
        color: '#92400e',
      })
      .setOrigin(0.5);

    const bestValue = this.add
      .text(78, 38, String(this.bestScore), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#451a03',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    const restartBtn = this.add
      .image(0, 128, TEX.BTN_RESTART)
      .setInteractive({ useHandCursor: true });

    const restartLabel = this.add
      .text(0, 124, 'RESTART', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#7c2d12',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    restartBtn.on('pointerover', () => {
      restartBtn.setTexture(TEX.BTN_RESTART_HOVER);
      restartBtn.setScale(1.03);
      restartLabel.setScale(1.03);
    });

    restartBtn.on('pointerout', () => {
      restartBtn.setTexture(TEX.BTN_RESTART);
      restartBtn.setScale(1);
      restartLabel.setScale(1);
    });

    restartBtn.on('pointerdown', (
      _p: Phaser.Input.Pointer,
      _lx: number,
      _ly: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      restartBtn.setScale(0.97);
      restartLabel.setScale(0.97);
    });

    restartBtn.on('pointerup', () => {
      playClickSound();
      this.restartGame();
    });

    const hint = this.add
      .text(0, 178, 'Press SPACE or ENTER to play again', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: '700',
        color: '#ffffff',
        stroke: '#1e293b',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const children: Phaser.GameObjects.GameObject[] = [
      heading,
      panel,
      medalLabel,
      ...medalChildren,
      scoreHeading,
      scoreValue,
      bestHeading,
      bestValue,
      restartBtn,
      restartLabel,
      hint,
    ];

    if (this.isNewBest) {
      const newBadge = this.add.image(28, 8, TEX.NEW_BADGE);
      const newText = this.add
        .text(28, 8, 'NEW', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: '900',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      children.push(newBadge, newText);
      this.tweens.add({
        targets: [newBadge, newText],
        scale: 1.1,
        duration: 420,
        yoyo: true,
        repeat: -1,
      });
    }

    const baseY = GAME_HEIGHT * 0.48;
    this.gameOverContainer = this.add
      .container(GAME_WIDTH / 2, baseY + 26, children)
      .setDepth(30)
      .setAlpha(0)
      .setScale(0.94);

    this.tweens.add({
      targets: this.gameOverContainer,
      y: baseY,
      alpha: 1,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });

    if (this.score > 0) {
      this.tweens.addCounter({
        from: 0,
        to: this.score,
        duration: Math.min(600, 140 + this.score * 18),
        ease: 'Quad.easeOut',
        onUpdate: (tween) => {
          scoreValue.setText(String(Math.round(tween.getValue() ?? 0)));
        },
      });
    }

    if (medalInfo) {
      this.medalSparkleTimer = this.time.addEvent({
        delay: 480,
        loop: true,
        callback: () => {
          if (!this.gameOverContainer.active) return;
          const sx = this.gameOverContainer.x - 80 + Phaser.Math.Between(-18, 18);
          const sy = this.gameOverContainer.y - 18 + Phaser.Math.Between(-18, 18);
          this.sparkles.emitParticleAt(sx, sy, 2);
        },
      });
    }
  }

  private restartGame(): void {
    this.medalSparkleTimer?.remove(false);
    this.scene.restart();
  }

  private loadBestScore(): number {
    try {
      const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;

    if (this.gameState === 'ready') {
      this.scrollParallax(dt, PIPE_BASE_SPEED);
      this.bird.y = BIRD_START_Y + Math.sin(time * 0.0052) * 9;

      if (this.isFlapKeyJustDown()) {
        this.flap();
      }
      return;
    }

    if (this.gameState === 'playing') {
      this.scrollParallax(dt, this.currentPipeSpeed);

      if (this.isFlapKeyJustDown()) {
        this.flap();
      }

      // Clamp ceiling so the bird cannot fly above off-screen pipes.
      const body = this.bird.body as Phaser.Physics.Arcade.Body;
      if (this.bird.y < 18) {
        this.bird.y = 18;
        if (body.velocity.y < 0) {
          body.setVelocityY(0);
        }
      }

      // Smooth upward hang-time transitioning into a crisp nose-dive.
      const targetAngle =
        body.velocity.y < 80
          ? -25
          : Phaser.Math.Clamp((body.velocity.y - 80) * 0.17, -25, 88);
      this.bird.angle = Phaser.Math.Linear(this.bird.angle, targetAngle, Math.min(1, dt * 11));

      this.distanceSinceSpawn += this.currentPipeSpeed * dt;
      if (this.distanceSinceSpawn >= PIPE_SPAWN_DISTANCE) {
        this.distanceSinceSpawn -= PIPE_SPAWN_DISTANCE;
        this.spawnPipePair();
      }

      this.cleanupOffscreenObjects();
      return;
    }

    const body = this.bird.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down) {
      this.bird.angle = Phaser.Math.Linear(this.bird.angle, 90, Math.min(1, dt * 12));
    }

    const canKeyboardRestart = time - this.gameOverAtMs > 420;
    const enterPressed = Boolean(this.enterKey && Phaser.Input.Keyboard.JustDown(this.enterKey));
    if (canKeyboardRestart && (this.isFlapKeyJustDown() || enterPressed)) {
      playClickSound();
      this.restartGame();
    }
  }

  private scrollParallax(dt: number, groundSpeed: number): void {
    const ratio = groundSpeed / PIPE_BASE_SPEED;
    this.cloudsFar.tilePositionX += 10 * ratio * dt;
    this.city.tilePositionX += 22 * ratio * dt;
    this.cloudsNear.tilePositionX += 28 * ratio * dt;
    this.hills.tilePositionX += 46 * ratio * dt;
    this.bushes.tilePositionX += 76 * ratio * dt;
    this.ground.tilePositionX += groundSpeed * dt;
  }

  private cleanupOffscreenObjects(): void {
    const cutoffX = -PIPE_CAP_WIDTH;
    for (const child of [...this.pipes.getChildren()]) {
      const sprite = child as Phaser.Physics.Arcade.Sprite;
      if (sprite.x < cutoffX) {
        sprite.destroy();
      }
    }
    for (const child of [...this.scoreZones.getChildren()]) {
      const zone = child as Phaser.GameObjects.Zone;
      if (zone.x < cutoffX) {
        zone.destroy();
      }
    }
  }
}
