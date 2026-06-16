import Phaser from 'phaser';
import { GRID_SIZE, GAME_WIDTH, GAME_HEIGHT } from '../constants';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: { [key: string]: Phaser.Input.Keyboard.Key };
  private waterEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private isSpraying: boolean = false;
  private waterPressure: number = 100;
  private maxWaterPressure: number = 100;
  private refillRate: number = 0.15;
  private sprayConsumption: number = 0.4;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setBodySize(40, 40);
    this.setDepth(10);

    // Setup controls
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.keys = scene.input.keyboard.addKeys('W,A,S,D') as { [key: string]: Phaser.Input.Keyboard.Key };
    }

    this.setupWaterHose();
  }

  private setupWaterHose() {
    // Create water particle emitter
    const particles = this.scene.add.particles(0, 0, 'water', {
      lifespan: 400,
      speed: { min: 350, max: 500 },
      scale: { start: 1.2, end: 0.3 },
      blendMode: 'ADD',
      frequency: -1, // Emit manually
      quantity: 2,
      alpha: { start: 0.8, end: 0.1 }
    });
    particles.setDepth(9);
    this.waterEmitter = particles;
  }

  public update(time: number, delta: number) {
    // Movement
    let vx = 0;
    let vy = 0;
    const speed = 180;

    if (this.cursors.left.isDown || this.keys.A?.isDown) {
      vx = -speed;
    } else if (this.cursors.right.isDown || this.keys.D?.isDown) {
      vx = speed;
    }

    if (this.cursors.up.isDown || this.keys.W?.isDown) {
      vy = -speed;
    } else if (this.cursors.down.isDown || this.keys.S?.isDown) {
      vy = speed;
    }

    // Normalize diagonal speed
    if (vx !== 0 && vy !== 0) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    this.setVelocity(vx, vy);

    // Rotate player towards mouse pointer
    const pointer = this.scene.input.activePointer;
    const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
    this.setRotation(angle);

    // Handle spraying water
    if (pointer.isDown && this.waterPressure > 5) {
      this.isSpraying = true;
      this.waterPressure = Math.max(0, this.waterPressure - this.sprayConsumption);
      
      // Emit water particles from the nozzle position
      const nozzleLength = 24;
      const nozzleX = this.x + Math.cos(angle) * nozzleLength;
      const nozzleY = this.y + Math.sin(angle) * nozzleLength;

      this.waterEmitter.emitParticleAt(nozzleX, nozzleY);
      
      // Update emitter angle to match player facing direction with a slight spread
      const angleDegrees = Phaser.Math.RadToDeg(angle);
      this.waterEmitter.setAngle({ min: angleDegrees - 12, max: angleDegrees + 12 });
    } else {
      this.isSpraying = false;
      // Refill water pressure when not spraying
      this.waterPressure = Math.min(this.maxWaterPressure, this.waterPressure + this.refillRate);
    }

    // Emit event for UI update
    this.scene.events.emit('updateWater', this.waterPressure);
  }

  public getWaterEmitter() {
    return this.waterEmitter;
  }

  public getWaterPressure() {
    return this.waterPressure;
  }

  public refillFully() {
    this.waterPressure = this.maxWaterPressure;
  }
}
