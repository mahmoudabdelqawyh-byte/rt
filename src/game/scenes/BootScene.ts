import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Create a beautiful loading screen
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x1e293b, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.make.text({
      x: width / 2,
      y: height / 2 - 50,
      text: 'Loading Wildfire Command...',
      style: {
        font: '20px monospace',
        color: '#ffffff'
      }
    });
    loadingText.setOrigin(0.5, 0.5);

    const percentText = this.make.text({
      x: width / 2,
      y: height / 2,
      text: '0%',
      style: {
        font: '18px monospace',
        color: '#38bdf8'
      }
    });
    percentText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
      percentText.setText(parseInt((value * 100).toString()) + '%');
      progressBar.clear();
      progressBar.fillStyle(0x38bdf8, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
      this.scene.start('MainMenuScene');
    });

    // Load SVG assets
    this.load.image('player', 'assets/sprites/player.svg');
    this.load.image('water', 'assets/sprites/water.svg');
    this.load.image('fire', 'assets/sprites/fire.svg');
    this.load.image('smoke', 'assets/sprites/smoke.svg');
    this.load.image('grass', 'assets/sprites/grass.svg');
    this.load.image('tree', 'assets/sprites/tree.svg');
    this.load.image('charred', 'assets/sprites/charred.svg');
    this.load.image('rock', 'assets/sprites/rock.svg');
  }
}
