import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';

export class UIScene extends Phaser.Scene {
  private waterBar!: Phaser.GameObjects.Graphics;
  private waterText!: Phaser.GameObjects.Text;
  private containedText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private windText!: Phaser.GameObjects.Text;
  private gameScene!: Phaser.Scene;

  constructor() {
    super('UIScene');
  }

  create(data: { windSpeed: number; windAngle: number }) {
    this.gameScene = this.scene.get('GameScene');

    // Top HUD Bar Background
    const hudBg = this.add.graphics();
    hudBg.fillStyle(0x0f172a, 0.85);
    hudBg.fillRect(0, 0, GAME_WIDTH, 60);
    hudBg.lineStyle(2, 0x334155);
    hudBg.lineBetween(0, 60, GAME_WIDTH, 60);

    // Water Pressure Label & Bar
    this.add.text(20, 18, 'WATER PRESSURE:', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      fontWeight: 'bold',
      color: '#38bdf8'
    });

    this.waterBar = this.add.graphics();
    this.drawWaterBar(100);

    // Contained Percentage
    this.containedText = this.add.text(420, 18, 'FOREST CONTAINED: 100%', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontWeight: 'bold',
      color: '#10b981'
    });

    // Wind Info
    const windDirs = ['EAST ➔', 'SOUTH ⬇', 'WEST ⬅', 'NORTH ⬆'];
    let windDirStr = 'EAST';
    if (data.windAngle === Math.PI / 2) windDirStr = 'SOUTH';
    else if (data.windAngle === Math.PI) windDirStr = 'WEST';
    else if (data.windAngle === -Math.PI / 2) windDirStr = 'NORTH';

    this.windText = this.add.text(700, 18, `WIND: ${windDirStr} (x${data.windSpeed})`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      fontWeight: 'bold',
      color: '#facc15'
    });

    // Elapsed Time
    this.timeText = this.add.text(900, 18, 'TIME: 0s', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontWeight: 'bold',
      color: '#ffffff'
    });

    // Listen to GameScene events
    this.gameScene.events.on('updateWater', (pressure: number) => {
      this.drawWaterBar(pressure);
    });

    this.gameScene.events.on('updateStats', (stats: any) => {
      this.containedText.setText(`FOREST CONTAINED: ${Math.floor(stats.containedPercentage)}%`);
      if (stats.containedPercentage < 40) {
        this.containedText.setColor('#ef4444');
      } else if (stats.containedPercentage < 70) {
        this.containedText.setColor('#f59e0b');
      } else {
        this.containedText.setColor('#10b981');
      }
    });

    this.gameScene.events.on('updateTime', (time: number) => {
      this.timeText.setText(`TIME: ${time}s`);
    });

    this.gameScene.events.on('gameOver', (result: { isVictory: boolean; time: number; stats: any }) => {
      this.showGameOverScreen(result);
    });
  }

  private drawWaterBar(pressure: number) {
    this.waterBar.clear();
    // Background bar
    this.waterBar.fillStyle(0x334155, 1);
    this.waterBar.fillRect(160, 18, 200, 20);
    
    // Fill bar
    const barColor = pressure < 25 ? 0xef4444 : 0x0284c7;
    this.waterBar.fillStyle(barColor, 1);
    this.waterBar.fillRect(160, 18, 200 * (pressure / 100), 20);

    // Border
    this.waterBar.lineStyle(1, 0x475569);
    this.waterBar.strokeRect(160, 18, 200, 20);
  }

  private showGameOverScreen(result: { isVictory: boolean; time: number; stats: any }) {
    // Dim background
    const overlay = this.add.graphics();
    overlay.fillStyle(0x0f172a, 0.85);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const panel = this.add.graphics();
    panel.fillStyle(0x1e293b, 1);
    panel.lineStyle(4, result.isVictory ? 0x10b981 : 0xef4444);
    panel.fillRoundedRect(GAME_WIDTH / 2 - 250, GAME_HEIGHT / 2 - 200, 500, 400, 16);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 250, GAME_HEIGHT / 2 - 200, 500, 400, 16);

    // Title
    const titleText = result.isVictory ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED';
    const titleColor = result.isVictory ? '#10b981' : '#ef4444';
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 140, titleText, {
      fontFamily: 'Impact, sans-serif',
      fontSize: '36px',
      color: titleColor
    }).setOrigin(0.5);

    // Stats
    const statsText = [
      `Time Elapsed: ${result.time} seconds`,
      `Forest Saved: ${Math.floor(result.stats.containedPercentage)}%`,
      `Total Burnt Area: ${Math.floor(result.stats.burntPercentage)}%`
    ];

    statsText.forEach((text, index) => {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50 + index * 35, text, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '18px',
        color: '#e2e8f0'
      }).setOrigin(0.5);
    });

    // Restart Button
    const restartBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 100, 'RETURN TO HEADQUARTERS', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      fontWeight: 'bold',
      color: '#ffffff',
      backgroundColor: '#0284c7',
      padding: { x: 24, y: 12 }
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true })
    .on('pointerover', () => restartBtn.setBackgroundColor('#0369a1'))
    .on('pointerout', () => restartBtn.setBackgroundColor('#0284c7'))
    .on('pointerdown', () => {
      this.scene.stop('GameScene');
      this.scene.stop('UIScene');
      this.scene.start('MainMenuScene');
    });
  }
}
