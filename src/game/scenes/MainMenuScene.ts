import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';

export class MainMenuScene extends Phaser.Scene {
  private selectedWindSpeed: number = 2;
  private selectedWindAngle: number = 0; // East

  constructor() {
    super('MainMenuScene');
  }

  create() {
    // Background
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0f172a).setOrigin(0);

    // Decorative fire particles in background
    const fireParticles = this.add.particles(0, 0, 'fire', {
      x: { min: 0, max: GAME_WIDTH },
      y: GAME_HEIGHT + 20,
      lifespan: 3000,
      speedY: { min: -100, max: -200 },
      scale: { start: 1.5, end: 0.2 },
      alpha: { start: 0.6, end: 0 },
      frequency: 150,
      blendMode: 'ADD'
    });

    // Title
    const title = this.add.text(GAME_WIDTH / 2, 150, 'WILDFIRE COMMAND', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '64px',
      color: '#f97316',
      stroke: '#000000',
      strokeThickness: 8,
      align: 'center'
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, 210, 'Tactical Fire Propagation & Containment Simulator', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      color: '#94a3b8',
      align: 'center'
    }).setOrigin(0.5);

    // Instructions Panel
    const panel = this.add.graphics();
    panel.fillStyle(0x1e293b, 0.85);
    panel.lineStyle(2, 0x334155);
    panel.fillRoundedRect(GAME_WIDTH / 2 - 350, 260, 700, 220, 12);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 350, 260, 700, 220, 12);

    this.add.text(GAME_WIDTH / 2, 285, 'HOW TO PLAY', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      fontWeight: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    const instructions = [
      '• Move Firefighter using WASD or Arrow Keys.',
      '• Aim water hose with Mouse Cursor.',
      '• Hold Left Click to spray high-velocity water particles.',
      '• Extinguish burning cells before they consume 80% of the forest.',
      '• Watch your Water Pressure! It refills automatically when not spraying.',
      '• Wind direction and speed heavily influence fire propagation.'
    ];

    instructions.forEach((text, index) => {
      this.add.text(GAME_WIDTH / 2 - 320, 320 + index * 24, text, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '15px',
        color: '#e2e8f0'
      });
    });

    // Wind Configuration Panel
    const windPanel = this.add.graphics();
    windPanel.fillStyle(0x1e293b, 0.85);
    windPanel.lineStyle(2, 0x334155);
    windPanel.fillRoundedRect(GAME_WIDTH / 2 - 350, 500, 700, 100, 12);
    windPanel.strokeRoundedRect(GAME_WIDTH / 2 - 350, 500, 700, 100, 12);

    this.add.text(GAME_WIDTH / 2 - 320, 520, 'WIND SETTINGS:', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      fontWeight: 'bold',
      color: '#38bdf8'
    });

    // Wind Speed Buttons
    const speeds = [1, 2, 3, 4];
    const speedButtons: Phaser.GameObjects.Text[] = [];
    
    this.add.text(GAME_WIDTH / 2 - 320, 555, 'Speed:', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#94a3b8'
    });

    speeds.forEach((speed, index) => {
      const btn = this.add.text(GAME_WIDTH / 2 - 250 + index * 50, 550, `x${speed}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        color: speed === this.selectedWindSpeed ? '#ffffff' : '#64748b',
        backgroundColor: speed === this.selectedWindSpeed ? '#0284c7' : '#334155',
        padding: { x: 8, y: 4 }
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.selectedWindSpeed = speed;
        speedButtons.forEach((b, i) => {
          b.setColor(speeds[i] === speed ? '#ffffff' : '#64748b');
          b.setBackgroundColor(speeds[i] === speed ? '#0284c7' : '#334155');
        });
      });
      speedButtons.push(btn);
    });

    // Wind Direction Buttons
    const directions = [
      { name: 'EAST ➔', angle: 0 },
      { name: 'SOUTH ⬇', angle: Math.PI / 2 },
      { name: 'WEST ⬅', angle: Math.PI },
      { name: 'NORTH ⬆', angle: -Math.PI / 2 }
    ];
    const dirButtons: Phaser.GameObjects.Text[] = [];

    this.add.text(GAME_WIDTH / 2 + 20, 555, 'Direction:', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      color: '#94a3b8'
    });

    directions.forEach((dir, index) => {
      const btn = this.add.text(GAME_WIDTH / 2 + 100 + index * 60, 550, dir.name.split(' ')[1] || dir.name, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        color: dir.angle === this.selectedWindAngle ? '#ffffff' : '#64748b',
        backgroundColor: dir.angle === this.selectedWindAngle ? '#0284c7' : '#334155',
        padding: { x: 8, y: 4 }
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.selectedWindAngle = dir.angle;
        dirButtons.forEach((b, i) => {
          b.setColor(directions[i].angle === dir.angle ? '#ffffff' : '#64748b');
          b.setBackgroundColor(directions[i].angle === dir.angle ? '#0284c7' : '#334155');
        });
      });
      dirButtons.push(btn);
    });

    // Start Button
    const startBtn = this.add.text(GAME_WIDTH / 2, 650, 'DISPATCH FIREFIGHTER', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '24px',
      fontWeight: 'bold',
      color: '#ffffff',
      backgroundColor: '#ef4444',
      padding: { x: 32, y: 16 }
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true })
    .on('pointerover', () => startBtn.setBackgroundColor('#dc2626'))
    .on('pointerout', () => startBtn.setBackgroundColor('#ef4444'))
    .on('pointerdown', () => {
      this.scene.start('GameScene', {
        windSpeed: this.selectedWindSpeed,
        windAngle: this.selectedWindAngle
      });
    });
  }
}
