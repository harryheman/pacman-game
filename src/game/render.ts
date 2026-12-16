import type { GameEngine, GhostData } from './engine'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLS,
  MAZE,
  ROWS,
  TILE,
} from './maze'

const wallTiles: Array<{ col: number; row: number }> = []
const wallPath = new Path2D()

for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    if (MAZE[row][col] !== '#') continue

    wallTiles.push({ col, row })

    const left = col * TILE
    const top = row * TILE
    const right = left + TILE
    const bottom = top + TILE
    const neighbors = [
      {
        wall: row > 0 && MAZE[row - 1][col] === '#',
        segment: { x1: left, y1: top, x2: right, y2: top },
      },
      {
        wall: col < COLS - 1 && MAZE[row][col + 1] === '#',
        segment: { x1: right, y1: top, x2: right, y2: bottom },
      },
      {
        wall: row < ROWS - 1 && MAZE[row + 1][col] === '#',
        segment: { x1: left, y1: bottom, x2: right, y2: bottom },
      },
      {
        wall: col > 0 && MAZE[row][col - 1] === '#',
        segment: { x1: left, y1: top, x2: left, y2: bottom },
      },
    ]

    for (const neighbor of neighbors) {
      if (neighbor.wall) continue
      wallPath.moveTo(neighbor.segment.x1, neighbor.segment.y1)
      wallPath.lineTo(neighbor.segment.x2, neighbor.segment.y2)
    }
  }
}

function drawBackground(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT * 0.35,
    40,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    CANVAS_HEIGHT * 0.78,
  )
  gradient.addColorStop(0, '#0a1231')
  gradient.addColorStop(0.55, '#06091b')
  gradient.addColorStop(1, '#03040c')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  ctx.fillStyle = 'rgba(130, 160, 255, 0.12)'
  for (let y = 20; y < CANVAS_HEIGHT; y += 40) {
    for (let x = (y / 40) % 2 === 0 ? 20 : 40; x < CANVAS_WIDTH; x += 40) {
      ctx.fillRect(x, y, 1, 1)
    }
  }
}

function drawWalls(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#07102b'

  for (const tile of wallTiles) {
    ctx.fillRect(tile.col * TILE, tile.row * TILE, TILE, TILE)
  }

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(72, 108, 255, 0.9)'
  ctx.lineWidth = 2.4
  ctx.shadowColor = '#3358ff'
  ctx.shadowBlur = 9
  ctx.stroke(wallPath)

  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(150, 180, 255, 0.55)'
  ctx.lineWidth = 1
  ctx.stroke(wallPath)
  ctx.restore()
}

function drawDoor(ctx: CanvasRenderingContext2D, time: number) {
  const glow = 0.7 + Math.sin(time * 3) * 0.15

  ctx.save()
  ctx.fillStyle = `rgba(255, 128, 196, ${glow})`
  ctx.shadowColor = '#ff6fb5'
  ctx.shadowBlur = 12
  ctx.fillRect(13 * TILE + 2, 12 * TILE + TILE / 2 - 2, 2 * TILE - 4, 4)
  ctx.restore()
}

function drawPellets(ctx: CanvasRenderingContext2D, game: GameEngine, time: number) {
  ctx.fillStyle = '#ffd9a2'

  ctx.beginPath()
  for (const key of game.dots) {
    const col = key % COLS
    const row = Math.floor(key / COLS)
    const x = col * TILE + TILE / 2
    const y = row * TILE + TILE / 2

    ctx.moveTo(x + 1.9, y)
    ctx.arc(x, y, 1.9, 0, Math.PI * 2)
  }
  ctx.fill()

  for (const key of game.powers) {
    const col = key % COLS
    const row = Math.floor(key / COLS)
    const x = col * TILE + TILE / 2
    const y = row * TILE + TILE / 2
    const radius = 4.4 + Math.sin(time * 5 + key) * 1.1

    ctx.save()
    ctx.fillStyle = '#ffd166'
    ctx.shadowColor = '#ffbf3f'
    ctx.shadowBlur = 16
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fff5cc'
    ctx.shadowBlur = 0
    ctx.beginPath()
    ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function paintGhost(
  ctx: CanvasRenderingContext2D,
  ghost: GhostData,
  frightenedTimer: number,
  time: number,
  xOffset: number,
) {
  const bob = ghost.state === 'house' ? Math.sin(time * 4 + ghost.id) * 1.5 : 0
  const x = ghost.x * TILE + xOffset
  const y = ghost.y * TILE + bob
  const radius = 8.4
  const isFrightened = ghost.state === 'frightened'
  const isEaten = ghost.state === 'eaten'
  const flashing =
    isFrightened &&
    frightenedTimer < 2 &&
    Math.floor(time * 9) % 2 === 0

  const bodyColor = flashing
    ? '#eef2ff'
    : isFrightened
      ? '#2f63f5'
      : ghost.color

  if (!isEaten) {
    ctx.save()
    ctx.fillStyle = bodyColor
    ctx.shadowColor = isFrightened ? '#3b82f6' : ghost.color
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.arc(x, y - 6.5, radius, Math.PI, 0)
    ctx.lineTo(x + radius, y + 5)
    ctx.quadraticCurveTo(x + radius * 0.83, y + 8.2, x + radius * 0.67, y + 5)
    ctx.quadraticCurveTo(x + radius * 0.5, y + 8.2, x + radius * 0.33, y + 5)
    ctx.quadraticCurveTo(x + radius * 0.17, y + 8.2, x, y + 5)
    ctx.quadraticCurveTo(x - radius * 0.17, y + 8.2, x - radius * 0.33, y + 5)
    ctx.quadraticCurveTo(x - radius * 0.5, y + 8.2, x - radius * 0.67, y + 5)
    ctx.quadraticCurveTo(x - radius * 0.83, y + 8.2, x - radius, y + 5)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  const eyeY = y - 3.5
  const eyeOffset = 3
  const pupilDirection = isMovingDir(ghost) ? ghost.dir : { x: 0, y: -1 }

  if (isFrightened) {
    ctx.save()
    ctx.fillStyle = flashing ? '#3346a8' : '#f8fbff'
    ctx.beginPath()
    ctx.arc(x - eyeOffset, eyeY, 2.1, 0, Math.PI * 2)
    ctx.arc(x + eyeOffset, eyeY, 2.1, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = flashing ? '#1e2a6d' : '#18256a'
    ctx.beginPath()
    ctx.arc(x - eyeOffset, eyeY, 0.9, 0, Math.PI * 2)
    ctx.arc(x + eyeOffset, eyeY, 0.9, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = flashing ? '#3346a8' : '#f8fbff'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(x - 4, y + 3)
    ctx.lineTo(x - 2, y + 1.5)
    ctx.lineTo(x, y + 3)
    ctx.lineTo(x + 2, y + 1.5)
    ctx.lineTo(x + 4, y + 3)
    ctx.stroke()
    ctx.restore()
    return
  }

  ctx.save()
  ctx.globalAlpha = isEaten ? 0.9 : 1

  for (const side of [-1, 1]) {
    ctx.fillStyle = '#f7f9ff'
    ctx.beginPath()
    ctx.ellipse(x + side * eyeOffset, eyeY, 2.5, 2.9, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#1b2a6b'
    ctx.beginPath()
    ctx.arc(
      x + side * eyeOffset + pupilDirection.x * 1,
      eyeY + pupilDirection.y * 1,
      1.25,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }

  ctx.restore()
}

function isMovingDir(ghost: GhostData) {
  return ghost.dir.x !== 0 || ghost.dir.y !== 0
}

function drawGhost(
  ctx: CanvasRenderingContext2D,
  ghost: GhostData,
  frightenedTimer: number,
  time: number,
) {
  paintGhost(ctx, ghost, frightenedTimer, time, 0)

  if (ghost.x < 1) {
    paintGhost(ctx, ghost, frightenedTimer, time, CANVAS_WIDTH)
  } else if (ghost.x > COLS - 1) {
    paintGhost(ctx, ghost, frightenedTimer, time, -CANVAS_WIDTH)
  }
}

function paintPacman(
  ctx: CanvasRenderingContext2D,
  game: GameEngine,
  time: number,
  xOffset: number,
) {
  if (game.phase === 'gameover') return

  const pacman = game.pacman
  const x = pacman.x * TILE + xOffset
  const y = pacman.y * TILE
  const dying = game.phase === 'dying'
  const deathProgress = dying ? Math.min(1, game.deathTimer / 1.6) : 0
  const radius = dying ? 8.5 * (1 - deathProgress * 0.82) : 8.5
  const mouth = dying
    ? 0.1 + deathProgress * Math.PI
    : 0.12 + Math.abs(Math.sin(time * 12)) * 0.5

  if (radius <= 0.4) return

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(pacman.facing.y, pacman.facing.x))
  ctx.globalAlpha = dying ? 1 - deathProgress * 0.45 : 1

  ctx.fillStyle = '#ffe14d'
  ctx.shadowColor = '#ffd21f'
  ctx.shadowBlur = 15
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, radius, mouth, Math.PI * 2 - mouth)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

function drawPacman(ctx: CanvasRenderingContext2D, game: GameEngine, time: number) {
  paintPacman(ctx, game, time, 0)

  if (game.pacman.x < 1) {
    paintPacman(ctx, game, time, CANVAS_WIDTH)
  } else if (game.pacman.x > COLS - 1) {
    paintPacman(ctx, game, time, -CANVAS_WIDTH)
  }
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  game: GameEngine,
  time: number,
) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  drawBackground(ctx)
  drawWalls(ctx)
  drawDoor(ctx, time)
  drawPellets(ctx, game, time)

  for (const ghost of game.ghosts) {
    drawGhost(ctx, ghost, game.frightenedTimer, time)
  }

  drawPacman(ctx, game, time)
}
