import { useCallback, useEffect, useRef, useState } from 'react'
import type { TouchEvent } from 'react'

import { GameEngine } from '@/game/engine'
import type { GameSnapshot } from '@/game/engine'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DOWN,
  LEFT,
  RIGHT,
  UP,
} from '@/game/maze'
import type { Dir } from '@/game/maze'
import { drawScene } from '@/game/render'

const SOUND_KEY = 'pacman:sound'

const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: 'idle',
  score: 0,
  highScore: 0,
  lives: 3,
  level: 1,
  pelletsLeft: 244,
  pelletsTotal: 244,
  frightened: false,
}

const KEY_DIRECTIONS: Record<string, Dir> = {
  arrowup: UP,
  w: UP,
  arrowdown: DOWN,
  s: DOWN,
  arrowleft: LEFT,
  a: LEFT,
  arrowright: RIGHT,
  d: RIGHT,
}

export function usePacman() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT)
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) === 'off'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(CANVAS_WIDTH * dpr)
    canvas.height = Math.round(CANVAS_HEIGHT * dpr)
    context.setTransform(dpr, 0, 0, dpr, 0, 0)

    const engine = new GameEngine(setSnapshot)
    engineRef.current = engine

    let frameId = 0
    let lastTime = performance.now()

    const frame = (now: number) => {
      const delta = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      engine.update(delta)
      drawScene(context, engine, now / 1000)
      frameId = requestAnimationFrame(frame)
    }

    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setSoundEnabled(!muted)

    try {
      localStorage.setItem(SOUND_KEY, muted ? 'off' : 'on')
    } catch {
      // Sound preference is optional.
    }
  }, [muted])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine) return
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }

      const key = event.key.toLowerCase()
      const direction = KEY_DIRECTIONS[key]

      if (direction) {
        event.preventDefault()
        engine.setDirection(direction)
        return
      }

      if (key === 'escape') {
        event.preventDefault()
        engine.togglePause()
        return
      }

      if (key === ' ' || key === 'enter') {
        const target = event.target
        if (
          target instanceof HTMLElement &&
          target.closest('button, input, textarea, select, a')
        ) {
          return
        }

        event.preventDefault()
        engine.primaryAction()
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) engineRef.current?.pause()
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const start = useCallback(() => engineRef.current?.startGame(), [])
  const restart = useCallback(() => engineRef.current?.restartGame(), [])
  const nextLevel = useCallback(() => engineRef.current?.nextLevel(), [])
  const togglePause = useCallback(() => engineRef.current?.togglePause(), [])
  const primaryAction = useCallback(
    () => engineRef.current?.primaryAction(),
    [],
  )
  const setDirection = useCallback((direction: Dir) => {
    engineRef.current?.setDirection(direction)
  }, [])

  const handleTouchStart = useCallback(
    (event: TouchEvent<HTMLCanvasElement>) => {
      const touch = event.touches[0]
      if (!touch) return
      touchStartRef.current = { x: touch.clientX, y: touch.clientY }
    },
    [],
  )

  const handleTouchEnd = useCallback(
    (event: TouchEvent<HTMLCanvasElement>) => {
      const startPoint = touchStartRef.current
      touchStartRef.current = null
      const touch = event.changedTouches[0]
      if (!startPoint || !touch) return

      const dx = touch.clientX - startPoint.x
      const dy = touch.clientY - startPoint.y
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return

      if (Math.abs(dx) > Math.abs(dy)) {
        engineRef.current?.setDirection(dx > 0 ? RIGHT : LEFT)
      } else {
        engineRef.current?.setDirection(dy > 0 ? DOWN : UP)
      }
    },
    [],
  )

  return {
    canvasRef,
    snapshot,
    muted,
    setMuted,
    start,
    restart,
    nextLevel,
    togglePause,
    primaryAction,
    setDirection,
    handleTouchStart,
    handleTouchEnd,
  }
}
