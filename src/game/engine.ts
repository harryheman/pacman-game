import {
  COLS,
  DIRECTIONS,
  GHOST_DEFS,
  GHOST_EXIT,
  GHOST_HOUSE,
  LEFT,
  MAZE,
  PACMAN_START,
  ROWS,
  ZERO,
  isGhostWalkable,
  isPacmanWalkable,
  tileKey,
  wrapCol,
} from './maze'
import type { Dir, GhostKind } from './maze'
import { GameSound } from './sound'

export type Phase =
  | 'idle'
  | 'playing'
  | 'paused'
  | 'dying'
  | 'levelcleared'
  | 'gameover'

export type GhostState =
  | 'house'
  | 'leaving'
  | 'chase'
  | 'frightened'
  | 'eaten'

export type PacmanState = {
  x: number
  y: number
  dir: Dir
  desired: Dir
  facing: Dir
}

export type GhostData = {
  id: number
  kind: GhostKind
  name: string
  color: string
  x: number
  y: number
  dir: Dir
  state: GhostState
  releaseTimer: number
  scatterX: number
  scatterY: number
}

export type GameSnapshot = {
  phase: Phase
  score: number
  highScore: number
  lives: number
  level: number
  pelletsLeft: number
  pelletsTotal: number
  frightened: boolean
}

const HIGH_SCORE_KEY = 'pacman:high-score'

const MODE_SEQUENCE = [
  { mode: 'scatter', duration: 7 },
  { mode: 'chase', duration: 20 },
  { mode: 'scatter', duration: 7 },
  { mode: 'chase', duration: 20 },
  { mode: 'scatter', duration: 5 },
  { mode: 'chase', duration: Number.POSITIVE_INFINITY },
] as const

function loadHighScore() {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_KEY)
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

function saveHighScore(value: number) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(value))
  } catch {
    // The game still works without persistent storage.
  }
}

function isMoving(dir: Dir) {
  return dir.x !== 0 || dir.y !== 0
}

export class GameEngine {
  phase: Phase = 'idle'
  score = 0
  highScore = 0
  lives = 3
  level = 1
  pacman: PacmanState = {
    x: PACMAN_START.x,
    y: PACMAN_START.y,
    dir: LEFT,
    desired: LEFT,
    facing: LEFT,
  }
  ghosts: GhostData[] = []
  dots = new Set<number>()
  powers = new Set<number>()
  pelletsTotal = 0
  frightenedTimer = 0
  deathTimer = 0
  elapsed = 0

  private onSnapshot: (snapshot: GameSnapshot) => void
  private sound = new GameSound()
  private mode: 'scatter' | 'chase' = 'scatter'
  private modeIndex = 0
  private modeTimer = 7
  private ghostCombo = 0
  private extraLifeAwarded = false
  private destroyed = false

  constructor(onSnapshot: (snapshot: GameSnapshot) => void) {
    this.onSnapshot = onSnapshot
    this.highScore = loadHighScore()
    this.buildLevel(1)
    this.resetActors()
    this.emit()
  }

  get pelletsLeft() {
    return this.dots.size + this.powers.size
  }

  setSoundEnabled(enabled: boolean) {
    this.sound.setEnabled(enabled)
  }

  startGame() {
    if (this.destroyed) return

    this.sound.unlock()
    this.score = 0
    this.lives = 3
    this.level = 1
    this.extraLifeAwarded = false
    this.buildLevel(1)
    this.resetActors()
    this.phase = 'playing'
    this.sound.start()
    this.emit()
  }

  restartGame() {
    this.startGame()
  }

  nextLevel() {
    if (this.phase !== 'levelcleared') return

    this.level += 1
    this.buildLevel(this.level)
    this.resetActors()
    this.phase = 'playing'
    this.sound.start()
    this.emit()
  }

  pause() {
    if (this.phase !== 'playing') return
    this.phase = 'paused'
    this.emit()
  }

  resume() {
    if (this.phase !== 'paused') return
    this.phase = 'playing'
    this.emit()
  }

  togglePause() {
    if (this.phase === 'playing') this.pause()
    else if (this.phase === 'paused') this.resume()
  }

  primaryAction() {
    if (this.phase === 'idle' || this.phase === 'gameover') {
      this.startGame()
    } else if (this.phase === 'playing') {
      this.pause()
    } else if (this.phase === 'paused') {
      this.resume()
    } else if (this.phase === 'levelcleared') {
      this.nextLevel()
    }
  }

  setDirection(dir: Dir) {
    if (this.phase !== 'playing') return

    this.pacman.desired = dir
    const current = this.pacman.dir
    if (current.x === -dir.x && current.y === -dir.y) {
      this.pacman.dir = dir
      this.pacman.facing = dir
    }
  }

  destroy() {
    this.destroyed = true
    this.sound.destroy()
  }

  update(dt: number) {
    if (this.destroyed) return

    this.elapsed += dt

    if (this.phase === 'playing') {
      this.updateTimers(dt)
      this.updatePacman(dt)
      this.updateGhosts(dt)
      this.checkCollisions()
      this.checkLevelClear()
      return
    }

    if (this.phase === 'dying') {
      this.deathTimer += dt
      if (this.deathTimer < 1.6) return

      this.deathTimer = 0
      if (this.lives > 0) {
        this.resetActors()
        this.phase = 'playing'
      } else {
        this.phase = 'gameover'
        this.sound.gameOver()
      }
      this.emit()
    }
  }

  private buildLevel(level: number) {
    this.level = level
    this.dots.clear()
    this.powers.clear()

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const char = MAZE[row][col]
        if (char === '.') this.dots.add(tileKey(col, row))
        else if (char === 'o') this.powers.add(tileKey(col, row))
      }
    }

    this.pelletsTotal = this.dots.size + this.powers.size
  }

  private resetActors() {
    this.pacman = {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: LEFT,
      desired: LEFT,
      facing: LEFT,
    }

    this.ghosts = GHOST_DEFS.map((definition, index) => {
      const startsOutside = definition.kind === 'blinky'

      return {
        id: index,
        kind: definition.kind,
        name: definition.name,
        color: definition.color,
        x: definition.startX,
        y: definition.startY,
        dir: startsOutside ? LEFT : ZERO,
        state: startsOutside ? 'chase' : 'house',
        releaseTimer: definition.releaseDelay,
        scatterX: definition.scatterX,
        scatterY: definition.scatterY,
      }
    })

    this.frightenedTimer = 0
    this.ghostCombo = 0
    this.modeIndex = 0
    this.mode = MODE_SEQUENCE[0].mode
    this.modeTimer = MODE_SEQUENCE[0].duration
    this.deathTimer = 0
  }

  private updateTimers(dt: number) {
    if (this.frightenedTimer > 0) {
      this.frightenedTimer = Math.max(0, this.frightenedTimer - dt)
      if (this.frightenedTimer === 0) {
        for (const ghost of this.ghosts) {
          if (ghost.state === 'frightened') ghost.state = 'chase'
        }
        this.emit()
      }
    } else {
      this.modeTimer -= dt
      if (this.modeTimer <= 0) {
        this.modeIndex = Math.min(
          this.modeIndex + 1,
          MODE_SEQUENCE.length - 1,
        )
        this.mode = MODE_SEQUENCE[this.modeIndex].mode
        this.modeTimer = MODE_SEQUENCE[this.modeIndex].duration
      }
    }

    for (const ghost of this.ghosts) {
      if (ghost.state !== 'house') continue

      ghost.releaseTimer -= dt
      if (ghost.releaseTimer <= 0) {
        ghost.releaseTimer = 0
        ghost.state = 'leaving'
      }
    }
  }

  private updatePacman(dt: number) {
    const pacman = this.pacman
    let remaining = 6.7 * dt
    let guard = 0

    this.consumePelletNear(pacman.x, pacman.y)

    while (remaining > 1e-6 && guard < 24) {
      guard += 1
      const centered = this.isCentered(pacman.x, pacman.y)

      if (centered) {
        const col = Math.round(pacman.x - 0.5)
        const row = Math.round(pacman.y - 0.5)
        pacman.x = col + 0.5
        pacman.y = row + 0.5

        if (
          isMoving(pacman.desired) &&
          isPacmanWalkable(col + pacman.desired.x, row + pacman.desired.y)
        ) {
          pacman.dir = pacman.desired
          pacman.facing = pacman.desired
        }

        if (
          isMoving(pacman.dir) &&
          !isPacmanWalkable(col + pacman.dir.x, row + pacman.dir.y)
        ) {
          pacman.dir = ZERO
        }

        if (!isMoving(pacman.dir)) break
      }

      const target = this.nextCenter(pacman.x, pacman.y, pacman.dir)
      const distance =
        Math.abs(target.x - pacman.x) + Math.abs(target.y - pacman.y)
      if (distance < 1e-9) break

      const step = Math.min(remaining, distance)
      pacman.x += pacman.dir.x * step
      pacman.y += pacman.dir.y * step
      remaining -= step

      if (step >= distance - 1e-9) {
        pacman.x = wrapCol(target.x)
        pacman.y = target.y
      }

      this.consumePelletNear(pacman.x, pacman.y)
    }
  }

  private updateGhosts(dt: number) {
    for (const ghost of this.ghosts) {
      if (ghost.state === 'house') continue

      let remaining = this.ghostSpeed(ghost) * dt
      let guard = 0

      while (remaining > 1e-6 && guard < 24) {
        guard += 1

        if (this.isCentered(ghost.x, ghost.y)) {
          const col = Math.round(ghost.x - 0.5)
          const row = Math.round(ghost.y - 0.5)
          ghost.x = col + 0.5
          ghost.y = row + 0.5

          if (
            ghost.state === 'leaving' &&
            col === GHOST_EXIT.col &&
            row === GHOST_EXIT.row
          ) {
            ghost.state =
              this.frightenedTimer > 0 ? 'frightened' : 'chase'
            ghost.dir = LEFT
          }

          if (
            ghost.state === 'eaten' &&
            col === GHOST_HOUSE.col &&
            row === GHOST_HOUSE.row
          ) {
            ghost.state = 'house'
            ghost.releaseTimer = 1.2
            ghost.dir = ZERO
            break
          }

          ghost.dir = this.chooseGhostDirection(ghost, col, row)
          if (!isMoving(ghost.dir)) break
        }

        const target = this.nextCenter(ghost.x, ghost.y, ghost.dir)
        const distance =
          Math.abs(target.x - ghost.x) + Math.abs(target.y - ghost.y)
        if (distance < 1e-9) break

        const step = Math.min(remaining, distance)
        ghost.x += ghost.dir.x * step
        ghost.y += ghost.dir.y * step
        remaining -= step

        if (step >= distance - 1e-9) {
          ghost.x = wrapCol(target.x)
          ghost.y = target.y
        }
      }
    }
  }

  private chooseGhostDirection(ghost: GhostData, col: number, row: number) {
    if (ghost.state === 'leaving') {
      return this.bfsDirection(
        col,
        row,
        GHOST_EXIT.col,
        GHOST_EXIT.row,
        true,
      )
    }

    if (ghost.state === 'eaten') {
      return this.bfsDirection(
        col,
        row,
        GHOST_HOUSE.col,
        GHOST_HOUSE.row,
        true,
      )
    }

    const options = this.ghostOptions(ghost, col, row, false)
    if (options.length === 0) return ZERO

    if (ghost.state === 'frightened') {
      return options[Math.floor(Math.random() * options.length)]
    }

    const target = this.ghostTarget(ghost)
    let best = options[0]
    let bestDistance = Number.POSITIVE_INFINITY

    for (const dir of options) {
      const x = col + dir.x + 0.5
      const y = row + dir.y + 0.5
      const distance = (x - target.x) ** 2 + (y - target.y) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = dir
      }
    }

    return best
  }

  private ghostOptions(
    ghost: GhostData,
    col: number,
    row: number,
    allowDoor: boolean,
  ) {
    const all = DIRECTIONS.filter((dir) =>
      isGhostWalkable(col + dir.x, row + dir.y, allowDoor),
    )
    const forward = all.filter(
      (dir) => dir.x !== -ghost.dir.x || dir.y !== -ghost.dir.y,
    )

    return forward.length > 0 ? forward : all
  }

  private ghostTarget(ghost: GhostData) {
    if (this.mode === 'scatter') {
      return { x: ghost.scatterX, y: ghost.scatterY }
    }

    const pacman = this.pacman
    const facing = pacman.facing

    if (ghost.kind === 'blinky') {
      return { x: pacman.x, y: pacman.y }
    }

    if (ghost.kind === 'pinky') {
      return {
        x: pacman.x + facing.x * 4,
        y: pacman.y + facing.y * 4,
      }
    }

    if (ghost.kind === 'inky') {
      const blinky = this.ghosts.find((item) => item.kind === 'blinky')
      const pivot = {
        x: pacman.x + facing.x * 2,
        y: pacman.y + facing.y * 2,
      }

      if (!blinky) return pivot

      return {
        x: pivot.x * 2 - blinky.x,
        y: pivot.y * 2 - blinky.y,
      }
    }

    const distance = Math.hypot(pacman.x - ghost.x, pacman.y - ghost.y)
    return distance > 8
      ? { x: pacman.x, y: pacman.y }
      : { x: ghost.scatterX, y: ghost.scatterY }
  }

  private bfsDirection(
    startCol: number,
    startRow: number,
    goalCol: number,
    goalRow: number,
    allowDoor: boolean,
  ): Dir {
    const goalKey = tileKey(goalCol, goalRow)
    const distances = new Map<number, number>([[goalKey, 0]])
    const queue = [goalKey]

    for (let head = 0; head < queue.length; head += 1) {
      const key = queue[head]
      const distance = distances.get(key) ?? 0
      const col = key % COLS
      const row = Math.floor(key / COLS)

      for (const dir of DIRECTIONS) {
        const nextCol = wrapCol(col + dir.x)
        const nextRow = row + dir.y
        if (!isGhostWalkable(nextCol, nextRow, allowDoor)) continue

        const nextKey = tileKey(nextCol, nextRow)
        if (distances.has(nextKey)) continue

        distances.set(nextKey, distance + 1)
        queue.push(nextKey)
      }
    }

    let best = ZERO
    let bestDistance = Number.POSITIVE_INFINITY

    for (const dir of DIRECTIONS) {
      const col = wrapCol(startCol + dir.x)
      const row = startRow + dir.y
      const distance = distances.get(tileKey(col, row))

      if (distance !== undefined && distance < bestDistance) {
        bestDistance = distance
        best = dir
      }
    }

    return best
  }

  private ghostSpeed(ghost: GhostData) {
    if (ghost.state === 'eaten') return 12

    let speed =
      ghost.state === 'frightened'
        ? 4.2
        : 5.6 + (this.level - 1) * 0.18

    if (ghost.kind === 'blinky') speed += 0.25

    const row = Math.round(ghost.y - 0.5)
    if (row === 14) speed *= 0.7

    return speed
  }

  private checkCollisions() {
    const pacman = this.pacman

    for (const ghost of this.ghosts) {
      if (ghost.state === 'eaten' || ghost.state === 'house') continue

      const dx = ghost.x - pacman.x
      const dy = ghost.y - pacman.y
      if (dx * dx + dy * dy > 0.72 * 0.72) continue

      if (ghost.state === 'frightened') {
        this.eatGhost(ghost)
      } else {
        this.loseLife()
        return
      }
    }
  }

  private eatGhost(ghost: GhostData) {
    ghost.state = 'eaten'

    const points = 200 * 2 ** this.ghostCombo
    this.ghostCombo = Math.min(this.ghostCombo + 1, 3)
    this.addScore(points)
    this.sound.eatGhost()
    this.emit()
  }

  private loseLife() {
    this.lives -= 1
    this.phase = 'dying'
    this.deathTimer = 0
    this.frightenedTimer = 0
    this.sound.death()
    this.emit()
  }

  private checkLevelClear() {
    if (this.phase !== 'playing') return
    if (this.dots.size > 0 || this.powers.size > 0) return

    this.addScore(500 + this.level * 100)
    this.phase = 'levelcleared'
    this.sound.levelClear()
    this.emit()
  }

  private consumePelletNear(x: number, y: number) {
    const col = Math.floor(x)
    const row = Math.floor(y)
    const centerX = col + 0.5
    const centerY = row + 0.5

    if (Math.abs(x - centerX) > 0.4 || Math.abs(y - centerY) > 0.4) {
      return
    }

    const key = tileKey(wrapCol(col), row)

    if (this.dots.delete(key)) {
      this.addScore(10)
      this.sound.pellet()
      this.emit()
      return
    }

    if (this.powers.delete(key)) {
      this.addScore(50)
      this.activatePower()
      this.sound.power()
      this.emit()
    }
  }

  private activatePower() {
    this.frightenedTimer = Math.max(4, 7 - (this.level - 1) * 0.5)
    this.ghostCombo = 0

    for (const ghost of this.ghosts) {
      if (ghost.state === 'chase' || ghost.state === 'frightened') {
        ghost.state = 'frightened'
      }
    }
  }

  private addScore(points: number) {
    this.score += points

    if (this.score > this.highScore) {
      this.highScore = this.score
      saveHighScore(this.highScore)
    }

    if (!this.extraLifeAwarded && this.score >= 10000) {
      this.extraLifeAwarded = true
      this.lives += 1
    }
  }

  private isCentered(x: number, y: number) {
    return (
      Math.abs(x - (Math.floor(x) + 0.5)) < 1e-4 &&
      Math.abs(y - (Math.floor(y) + 0.5)) < 1e-4
    )
  }

  private nextCenter(x: number, y: number, dir: Dir) {
    const epsilon = 1e-4
    const centeredX = Math.abs(x - (Math.floor(x) + 0.5)) < epsilon
    const centeredY = Math.abs(y - (Math.floor(y) + 0.5)) < epsilon

    let targetX = x
    let targetY = y

    if (dir.x < 0) {
      const base = Math.floor(x - 0.5) + 0.5
      targetX = centeredX ? base - 1 : base
    } else if (dir.x > 0) {
      const base = Math.ceil(x - 0.5) + 0.5
      targetX = centeredX ? base + 1 : base
    }

    if (dir.y < 0) {
      const base = Math.floor(y - 0.5) + 0.5
      targetY = centeredY ? base - 1 : base
    } else if (dir.y > 0) {
      const base = Math.ceil(y - 0.5) + 0.5
      targetY = centeredY ? base + 1 : base
    }

    return { x: targetX, y: targetY }
  }

  private emit() {
    if (this.destroyed) return

    this.onSnapshot({
      phase: this.phase,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      level: this.level,
      pelletsLeft: this.pelletsLeft,
      pelletsTotal: this.pelletsTotal,
      frightened: this.frightenedTimer > 0,
    })
  }
}
