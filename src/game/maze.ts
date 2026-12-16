export const TILE = 20
export const COLS = 28
export const ROWS = 31
export const CANVAS_WIDTH = COLS * TILE
export const CANVAS_HEIGHT = ROWS * TILE

export const MAZE = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.##### ## #####.######',
  'XXXXX#.##### ## #####.#XXXXX',
  'XXXXX#.##          ##.#XXXXX',
  'XXXXX#.## ###--### ##.#XXXXX',
  '######.## #      # ##.######',
  '      .   #      #   .      ',
  '######.## #      # ##.######',
  'XXXXX#.## ######## ##.#XXXXX',
  'XXXXX#.##          ##.#XXXXX',
  'XXXXX#.## ######## ##.#XXXXX',
  '######.## ######## ##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#.####.#####.##.#####.####.#',
  '#o..##.......P .......##..o#',
  '###.##.##.########.##.##.###',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
] as const

export type Dir = { readonly x: number; readonly y: number }

export const ZERO: Dir = { x: 0, y: 0 }
export const UP: Dir = { x: 0, y: -1 }
export const DOWN: Dir = { x: 0, y: 1 }
export const LEFT: Dir = { x: -1, y: 0 }
export const RIGHT: Dir = { x: 1, y: 0 }
export const DIRECTIONS: readonly Dir[] = [UP, LEFT, DOWN, RIGHT]

export const PACMAN_START = { x: 13.5, y: 23.5 }
export const GHOST_EXIT = { col: 13, row: 11 }
export const GHOST_HOUSE = { col: 13, row: 14 }

export type GhostKind = 'blinky' | 'pinky' | 'inky' | 'clyde'

export type GhostDefinition = {
  kind: GhostKind
  name: string
  color: string
  startX: number
  startY: number
  releaseDelay: number
  scatterX: number
  scatterY: number
}

export const GHOST_DEFS: readonly GhostDefinition[] = [
  {
    kind: 'blinky',
    name: 'Blinky',
    color: '#ff5d73',
    startX: 13.5,
    startY: 11.5,
    releaseDelay: 0,
    scatterX: 26.5,
    scatterY: 0.5,
  },
  {
    kind: 'pinky',
    name: 'Pinky',
    color: '#ff9bd2',
    startX: 13.5,
    startY: 14.5,
    releaseDelay: 1.8,
    scatterX: 1.5,
    scatterY: 0.5,
  },
  {
    kind: 'inky',
    name: 'Inky',
    color: '#5ce1e6',
    startX: 11.5,
    startY: 14.5,
    releaseDelay: 4.5,
    scatterX: 26.5,
    scatterY: 29.5,
  },
  {
    kind: 'clyde',
    name: 'Clyde',
    color: '#ffb347',
    startX: 15.5,
    startY: 14.5,
    releaseDelay: 7.5,
    scatterX: 1.5,
    scatterY: 29.5,
  },
]

export function wrapCol(col: number) {
  return ((col % COLS) + COLS) % COLS
}

export function tileKey(col: number, row: number) {
  return row * COLS + col
}

export function tileChar(col: number, row: number) {
  if (row < 0 || row >= ROWS) return undefined
  return MAZE[row][wrapCol(col)]
}

export function isPacmanWalkable(col: number, row: number) {
  const char = tileChar(col, row)
  return char !== undefined && char !== '#' && char !== 'X' && char !== '-'
}

export function isGhostWalkable(
  col: number,
  row: number,
  allowDoor = false,
) {
  const char = tileChar(col, row)
  if (char === undefined || char === '#' || char === 'X') return false
  if (char === '-') return allowDoor
  return true
}

export function isWallTile(col: number, row: number) {
  return tileChar(col, row) === '#'
}
