export const GAME_WIDTH = 1024;
export const GAME_HEIGHT = 768;

export const GRID_SIZE = 32; // 32x32 pixels per cell
export const COLS = 32;      // 32 columns -> 1024 width
export const ROWS = 24;      // 24 rows -> 768 height

export enum CellType {
  GRASS = 'grass',
  TREE = 'tree',
  ROCK = 'rock'
}

export enum BurnState {
  UNBURNT = 0,
  BURNING = 1,
  BURNT = 2
}

export interface Cell {
  x: number;
  y: number;
  type: CellType;
  burnState: BurnState;
  fuel: number;
  maxFuel: number;
  temperature: number;
  ignitionTemp: number;
}

export const CELL_PROPERTIES = {
  [CellType.GRASS]: {
    fuel: 100,
    ignitionTemp: 150,
    burnRate: 1.5,
    spreadChance: 0.25
  },
  [CellType.TREE]: {
    fuel: 300,
    ignitionTemp: 250,
    burnRate: 2.5,
    spreadChance: 0.45
  },
  [CellType.ROCK]: {
    fuel: 0,
    ignitionTemp: 9999,
    burnRate: 0,
    spreadChance: 0
  }
};

export interface Wind {
  angle: number; // in radians
  speed: number; // 0 to 5 scale
}
