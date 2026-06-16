import { Cell, CellType, BurnState, CELL_PROPERTIES, COLS, ROWS, Wind } from '../constants';

export class FireSimulation {
  public grid: Cell[][] = [];
  public wind: Wind = { angle: 0, speed: 1 }; // Default wind pointing East (0 rad)
  private onCellChange: (cell: Cell) => void;

  constructor(onCellChange: (cell: Cell) => void) {
    this.onCellChange = onCellChange;
    this.initializeGrid();
  }

  private initializeGrid() {
    this.grid = [];
    for (let r = 0; r < ROWS; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < COLS; c++) {
        // Determine cell type: mostly grass, some trees, some rocks
        let type = CellType.GRASS;
        const rand = Math.random();
        
        // Create some natural clusters of trees and rocks
        const noise = Math.sin(c * 0.3) * Math.cos(r * 0.3);
        if (noise > 0.4) {
          type = CellType.TREE;
        } else if (noise < -0.5) {
          type = CellType.ROCK;
        } else if (rand < 0.12) {
          type = CellType.TREE;
        } else if (rand < 0.05) {
          type = CellType.ROCK;
        }

        // Keep player spawn area clear of obstacles
        if (c >= 14 && c <= 18 && r >= 10 && r <= 14) {
          type = CellType.GRASS;
        }

        const props = CELL_PROPERTIES[type];
        row.push({
          x: c,
          y: r,
          type,
          burnState: BurnState.UNBURNT,
          fuel: props.fuel,
          maxFuel: props.fuel,
          temperature: 20, // Ambient temperature
          ignitionTemp: props.ignitionTemp
        });
      }
      this.grid.push(row);
    }
  }

  public startRandomFires(count: number = 3) {
    let firesStarted = 0;
    let attempts = 0;
    while (firesStarted < count && attempts < 100) {
      attempts++;
      const r = Math.floor(Math.random() * (ROWS - 4)) + 2;
      const c = Math.floor(Math.random() * (COLS - 4)) + 2;
      
      // Don't start fire right on top of player spawn
      if (c >= 12 && c <= 20 && r >= 8 && r <= 16) continue;

      const cell = this.grid[r][c];
      if (cell.type !== CellType.ROCK && cell.burnState === BurnState.UNBURNT) {
        cell.burnState = BurnState.BURNING;
        cell.temperature = cell.ignitionTemp + 50;
        this.onCellChange(cell);
        firesStarted++;
      }
    }
  }

  public update() {
    const nextGridState = this.grid.map(row => row.map(cell => ({ ...cell })));

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        const nextCell = nextGridState[r][c];

        if (cell.burnState === BurnState.BURNING) {
          // Reduce fuel
          const props = CELL_PROPERTIES[cell.type];
          nextCell.fuel -= props.burnRate;

          if (nextCell.fuel <= 0) {
            nextCell.fuel = 0;
            nextCell.burnState = BurnState.BURNT;
            nextCell.temperature = 50; // Cools down to ash temp
            this.onCellChange(nextCell);
          } else {
            // Spread fire to neighbors
            this.spreadFireToNeighbors(r, c, nextGridState);
          }
        } else if (cell.burnState === BurnState.UNBURNT) {
          // Heat up if neighbors are burning
          if (nextCell.temperature >= nextCell.ignitionTemp) {
            nextCell.burnState = BurnState.BURNING;
            this.onCellChange(nextCell);
          } else {
            // Dissipate heat slowly
            if (nextCell.temperature > 20) {
              nextCell.temperature -= 1;
            }
          }
        }
      }
    }

    this.grid = nextGridState;
  }

  private spreadFireToNeighbors(r: number, c: number, nextGrid: Cell[][]) {
    const neighbors = [
      { r: r - 1, c, dirX: 0, dirY: -1 }, // North
      { r: r + 1, c, dirX: 0, dirY: 1 },  // South
      { r, c: c - 1, dirX: -1, dirY: 0 }, // West
      { r, c: c + 1, dirX: 1, dirY: 0 },  // East
      { r: r - 1, c: c - 1, dirX: -0.7, dirY: -0.7 }, // NW
      { r: r - 1, c: c + 1, dirX: 0.7, dirY: -0.7 },  // NE
      { r: r + 1, c: c - 1, dirX: -0.7, dirY: 0.7 },  // SW
      { r: r + 1, c: c + 1, dirX: 0.7, dirY: 0.7 }   // SE
    ];

    const windX = Math.cos(this.wind.angle) * this.wind.speed;
    const windY = Math.sin(this.wind.angle) * this.wind.speed;

    neighbors.forEach(n => {
      if (n.r >= 0 && n.r < ROWS && n.c >= 0 && n.c < COLS) {
        const neighbor = this.grid[n.r][n.c];
        const nextNeighbor = nextGrid[n.r][n.c];

        if (neighbor.burnState === BurnState.UNBURNT && neighbor.type !== CellType.ROCK) {
          const props = CELL_PROPERTIES[neighbor.type];
          
          // Calculate wind influence
          // Dot product of wind vector and direction to neighbor
          const windInfluence = (n.dirX * windX + n.dirY * windY) * 0.15;
          const baseSpreadChance = props.spreadChance;
          const finalSpreadChance = Math.max(0.02, baseSpreadChance + windInfluence);

          if (Math.random() < finalSpreadChance) {
            // Heat up neighbor
            nextNeighbor.temperature += 35;
          }
        }
      }
    });
  }

  public applyWater(c: number, r: number, amount: number) {
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
      const cell = this.grid[r][c];
      if (cell.burnState === BurnState.BURNING) {
        cell.temperature -= amount * 15;
        if (cell.temperature <= cell.ignitionTemp - 30) {
          // Extinguished!
          cell.burnState = BurnState.UNBURNT;
          cell.temperature = 20;
          this.onCellChange(cell);
        }
      } else if (cell.burnState === BurnState.UNBURNT) {
        // Wetting unburnt cells lowers temperature and prevents ignition
        cell.temperature = Math.max(0, cell.temperature - amount * 10);
      }
    }
  }

  public getStats() {
    let totalBurnable = 0;
    let burning = 0;
    let burnt = 0;
    let unburnt = 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.type !== CellType.ROCK) {
          totalBurnable++;
          if (cell.burnState === BurnState.BURNING) burning++;
          else if (cell.burnState === BurnState.BURNT) burnt++;
          else unburnt++;
        }
      }
    }

    const burntPercentage = totalBurnable > 0 ? (burnt / totalBurnable) * 100 : 0;
    const containedPercentage = totalBurnable > 0 ? (unburnt / totalBurnable) * 100 : 100;

    return {
      burning,
      burnt,
      unburnt,
      burntPercentage,
      containedPercentage
    };
  }
}
