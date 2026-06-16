import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { FireSimulation } from '../systems/FireSimulation';
import { GRID_SIZE, COLS, ROWS, Cell, BurnState, CellType } from '../constants';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private fireSim!: FireSimulation;
  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private fireEmitters: { [key: string]: Phaser.GameObjects.Particles.ParticleEmitter } = {};
  private smokeEmitters: { [key: string]: Phaser.GameObjects.Particles.ParticleEmitter } = {};
  private fireUpdateTimer!: Phaser.Time.TimerEvent;
  private gameTime: number = 0;
  private gameTimerEvent!: Phaser.Time.TimerEvent;
  private isGameOver: boolean = false;

  constructor() {
    super('GameScene');
  }

  init(data: { windSpeed?: number; windAngle?: number }) {
    this.isGameOver = false;
    this.gameTime = 0;
    this.tileSprites = [];
    this.fireEmitters = {};
    this.smokeEmitters = {};

    // Initialize Fire Simulation
    this.fireSim = new FireSimulation((cell) => this.handleCellVisualChange(cell));
    if (data.windSpeed !== undefined) this.fireSim.wind.speed = data.windSpeed;
    if (data.windAngle !== undefined) this.fireSim.wind.angle = data.windAngle;
  }

  create() {
    // Enable Light2D pipeline
    this.lights.enable();
    this.lights.setAmbientColor(0x334155); // Dark ambient forest glow

    // Render initial grid
    this.renderGrid();

    // Spawn Player in the center
    this.player = new Player(this, (COLS / 2) * GRID_SIZE, (ROWS / 2) * GRID_SIZE);
    this.player.setPipeline('Light2D');

    // Start random fires
    this.fireSim.startRandomFires(4);

    // Cellular Automata update timer (every 200ms)
    this.fireUpdateTimer = this.time.addEvent({
      delay: 200,
      callback: () => this.updateFireSimulation(),
      loop: true
    });

    // Game timer (every 1s)
    this.gameTimerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        if (!this.isGameOver) {
          this.gameTime++;
          this.events.emit('updateTime', this.gameTime);
        }
      },
      loop: true
    });

    // Launch UI Scene in parallel
    this.scene.launch('UIScene', {
      windSpeed: this.fireSim.wind.speed,
      windAngle: this.fireSim.wind.angle
    });

    // Setup collision between water particles and fire cells
    this.physics.world.setBounds(0, 0, COLS * GRID_SIZE, ROWS * GRID_SIZE);
  }

  private renderGrid() {
    for (let r = 0; r < ROWS; r++) {
      const row: Phaser.GameObjects.Image[] = [];
      for (let c = 0; c < COLS; c++) {
        const cell = this.fireSim.grid[r][c];
        const x = c * GRID_SIZE + GRID_SIZE / 2;
        const y = r * GRID_SIZE + GRID_SIZE / 2;

        // Determine texture based on cell type
        let texture = 'grass';
        if (cell.type === CellType.TREE) texture = 'tree';
        if (cell.type === CellType.ROCK) texture = 'rock';

        const img = this.add.image(x, y, texture);
        img.setDisplaySize(GRID_SIZE, GRID_SIZE);
        img.setPipeline('Light2D');
        row.push(img);
      }
      this.tileSprites.push(row);
    }
  }

  private updateFireSimulation() {
    if (this.isGameOver) return;

    this.fireSim.update();

    // Check game over conditions
    const stats = this.fireSim.getStats();
    this.events.emit('updateStats', stats);

    if (stats.burntPercentage >= 80) {
      this.triggerGameOver(false);
    } else if (stats.burning === 0) {
      this.triggerGameOver(true);
    }
  }

  private handleCellVisualChange(cell: Cell) {
    const img = this.tileSprites[cell.y][cell.x];
    const key = `${cell.x},${cell.y}`;

    if (cell.burnState === BurnState.BURNING) {
      // Create fire particle emitter if not exists
      if (!this.fireEmitters[key]) {
        const x = cell.x * GRID_SIZE + GRID_SIZE / 2;
        const y = cell.y * GRID_SIZE + GRID_SIZE / 2;

        const fireEmitter = this.add.particles(x, y, 'fire', {
          lifespan: { min: 400, max: 800 },
          speedY: { min: -20, max: -60 },
          speedX: { min: -10, max: 10 },
          scale: { start: 0.8, end: 0.1 },
          alpha: { start: 0.8, end: 0 },
          blendMode: 'ADD',
          frequency: 100
        });
        fireEmitter.setDepth(5);
        this.fireEmitters[key] = fireEmitter;

        // Add dynamic light source at fire location
        const light = this.lights.addLight(x, y, 120, 0xf97316, 1.5);
        (fireEmitter as any).lightSource = light;
      }
    } else if (cell.burnState === BurnState.BURNT) {
      // Remove fire emitter and light
      if (this.fireEmitters[key]) {
        const emitter = this.fireEmitters[key];
        if ((emitter as any).lightSource) {
          this.lights.removeLight((emitter as any).lightSource);
        }
        emitter.destroy();
        delete this.fireEmitters[key];
      }

      // Change texture to charred
      img.setTexture('charred');

      // Create smoke emitter
      if (!this.smokeEmitters[key]) {
        const x = cell.x * GRID_SIZE + GRID_SIZE / 2;
        const y = cell.y * GRID_SIZE + GRID_SIZE / 2;

        const smokeEmitter = this.add.particles(x, y, 'smoke', {
          lifespan: { min: 1000, max: 2000 },
          speedY: { min: -10, max: -30 },
          scale: { start: 0.6, end: 1.5 },
          alpha: { start: 0.4, end: 0 },
          frequency: 300
        });
        smokeEmitter.setDepth(4);
        this.smokeEmitters[key] = smokeEmitter;

        // Stop smoke after 5 seconds
        this.time.delayedCall(5000, () => {
          if (this.smokeEmitters[key]) {
            this.smokeEmitters[key].destroy();
            delete this.smokeEmitters[key];
          }
        });
      }
    } else if (cell.burnState === BurnState.UNBURNT) {
      // Extinguished!
      if (this.fireEmitters[key]) {
        const emitter = this.fireEmitters[key];
        if ((emitter as any).lightSource) {
          this.lights.removeLight((emitter as any).lightSource);
        }
        emitter.destroy();
        delete this.fireEmitters[key];
      }

      // Revert texture back to original
      let texture = 'grass';
      if (cell.type === CellType.TREE) texture = 'tree';
      img.setTexture(texture);

      // Create a burst of steam/smoke
      const x = cell.x * GRID_SIZE + GRID_SIZE / 2;
      const y = cell.y * GRID_SIZE + GRID_SIZE / 2;
      const steam = this.add.particles(x, y, 'smoke', {
        lifespan: 600,
        speed: { min: 20, max: 50 },
        scale: { start: 0.5, end: 1.2 },
        alpha: { start: 0.6, end: 0 },
        quantity: 5
      });
      steam.setDepth(6);
      this.time.delayedCall(600, () => steam.destroy());
    }
  }

  update(time: number, delta: number) {
    if (this.isGameOver) return;

    this.player.update(time, delta);

    // Handle water particle collisions with grid cells
    this.checkWaterCollisions();
  }

  private checkWaterCollisions() {
    const waterEmitter = this.player.getWaterEmitter();
    const particles = waterEmitter.getAliveParticles();

    particles.forEach((p: any) => {
      // Convert particle world coordinates to grid coordinates
      const c = Math.floor(p.x / GRID_SIZE);
      const r = Math.floor(p.y / GRID_SIZE);

      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
        // Apply water cooling effect
        this.fireSim.applyWater(c, r, 0.08);
      }
    });
  }

  private triggerGameOver(isVictory: boolean) {
    this.isGameOver = true;
    this.fireUpdateTimer.destroy();
    this.gameTimerEvent.destroy();
    this.player.setVelocity(0, 0);

    // Clean up all emitters
    Object.values(this.fireEmitters).forEach(e => e.destroy());
    Object.values(this.smokeEmitters).forEach(e => e.destroy());

    this.events.emit('gameOver', {
      isVictory,
      time: this.gameTime,
      stats: this.fireSim.getStats()
    });
  }
}
