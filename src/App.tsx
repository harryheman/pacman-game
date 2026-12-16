import { useEffect } from 'react'
import {
  ArrowRight,
  Gamepad2,
  Ghost,
  Info,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'

import { ControlPad } from '@/components/control-pad'
import { PacmanIcon } from '@/components/pacman-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { GHOST_DEFS } from '@/game/maze'
import { usePacman } from '@/hooks/use-pacman'

const CONTROL_HINTS = [
  { keys: '↑ ↓ ← →', label: 'or W A S D - move' },
  { keys: 'Esc', label: 'pause / resume' },
  { keys: 'Space', label: 'start, pause / resume, next level' },
]

const SCORING = [
  { label: 'Dot', points: '+10' },
  { label: 'Power pellet', points: '+50' },
  { label: 'Ghost', points: '+200…1600' },
  { label: 'Level bonus', points: '+600…' },
]

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark')
  }, [])

  const {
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
  } = usePacman()

  const isPlaying = snapshot.phase === 'playing'
  const isDying = snapshot.phase === 'dying'
  const eaten = snapshot.pelletsTotal - snapshot.pelletsLeft
  const progress =
    snapshot.pelletsTotal > 0 ? (eaten / snapshot.pelletsTotal) * 100 : 0

  const primaryLabel =
    snapshot.phase === 'playing'
      ? 'Pause'
      : snapshot.phase === 'paused'
        ? 'Resume'
        : snapshot.phase === 'dying'
          ? 'In progress…'
          : snapshot.phase === 'levelcleared'
            ? 'Next level'
            : snapshot.phase === 'gameover'
              ? 'Play again'
              : 'Start game'

  return (
    <TooltipProvider>
      <div className='relative min-h-screen overflow-hidden'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute -top-40 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]'
        />
        <div
          aria-hidden='true'
          className='pointer-events-none absolute right-0 bottom-0 size-[26rem] translate-x-1/4 translate-y-1/4 rounded-full bg-[#3358ff]/15 blur-[130px]'
        />

        <div className='relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:py-8'>
          <header className='mb-5 flex flex-wrap items-center justify-between gap-3'>
            <div className='flex items-center gap-3'>
              <div className='grid size-12 place-items-center rounded-2xl bg-primary/15 ring-1 ring-primary/40 shadow-[0_0_30px_-6px_var(--primary)]'>
                <PacmanIcon className='size-7 text-primary' />
              </div>
              <div>
                <h1 className='font-heading text-2xl font-semibold tracking-[0.28em] text-foreground'>
                  PACMAN
                </h1>
                <p className='text-xs tracking-wide text-muted-foreground'>
                  Neon arcade · Canvas 2D
                </p>
              </div>
            </div>

            <div className='flex items-center gap-2'>
              <Badge
                variant='outline'
                className='h-7 gap-1.5 border-primary/30 px-2.5 text-[0.7rem] text-primary/90'
              >
                <Trophy className='size-3.5' />
                High score
                <span className='font-mono tabular-nums'>
                  {snapshot.highScore > 0 ? snapshot.highScore : '-'}
                </span>
              </Badge>

              <Dialog>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                      <Button
                        variant='outline'
                        size='icon-lg'
                        aria-label='How to play'
                      >
                        <Info />
                      </Button>
                    </DialogTrigger>
                  </TooltipTrigger>
                  <TooltipContent>How to play</TooltipContent>
                </Tooltip>
                <DialogContent className='sm:max-w-md'>
                  <DialogHeader>
                    <DialogTitle className='flex items-center gap-2'>
                      <Gamepad2 className='size-4 text-primary' />
                      How to play
                    </DialogTitle>
                    <DialogDescription>
                      Clear every dot on the level and don't get caught by the
                      ghosts. A power pellet turns you into the hunter.
                    </DialogDescription>
                  </DialogHeader>

                  <div className='flex flex-col gap-3'>
                    <div className='flex flex-col gap-1.5 rounded-lg bg-muted/50 p-3'>
                      {CONTROL_HINTS.map((hint) => (
                        <div
                          key={hint.keys}
                          className='flex items-center justify-between gap-3 text-sm'
                        >
                          <kbd className='rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[0.7rem] text-foreground'>
                            {hint.keys}
                          </kbd>
                          <span className='text-right text-xs text-muted-foreground'>
                            {hint.label}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className='grid grid-cols-2 gap-2'>
                      {SCORING.map((item) => (
                        <div
                          key={item.label}
                          className='rounded-lg border border-border/70 px-2.5 py-2'
                        >
                          <p className='text-[0.7rem] text-muted-foreground'>
                            {item.label}
                          </p>
                          <p className='font-mono text-sm text-foreground'>
                            {item.points}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div>
                      <p className='mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                        <Ghost className='size-3.5' />
                        Ghosts
                      </p>
                      <div className='flex flex-wrap gap-x-3 gap-y-1.5'>
                        {GHOST_DEFS.map((ghost) => (
                          <span
                            key={ghost.kind}
                            className='flex items-center gap-1.5 text-xs text-muted-foreground'
                          >
                            <span
                              className='size-2 rounded-full'
                              style={{
                                backgroundColor: ghost.color,
                                boxShadow: `0 0 8px ${ghost.color}`,
                              }}
                            />
                            {ghost.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className='text-xs text-muted-foreground'>
                      An extra life is awarded at 10,000 points.
                    </p>
                  </div>

                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant='outline'>Got it</Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </header>

          <main className='grid flex-1 items-start gap-4 lg:grid-cols-[minmax(0,40rem)_20rem] lg:justify-center xl:gap-5'>
            <Card className='mx-auto w-full max-w-[min(100%,40rem,calc((100dvh_-_11rem)*0.9032))] gap-0 overflow-hidden border border-primary/15 py-0 ring-1 ring-primary/20 shadow-[0_0_60px_-25px_var(--primary)]'>
              <div className='relative'>
                <canvas
                  ref={canvasRef}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className='block h-auto w-full touch-none select-none'
                  role='img'
                  aria-label='Pacman playfield: maze, dots and ghosts'
                />

                {snapshot.phase === 'idle' && (
                  <div className='absolute inset-0 grid place-items-center bg-gradient-to-b from-background/30 via-background/65 to-background/95 backdrop-blur-[1.5px]'>
                    <div className='flex flex-col items-center gap-5 px-6 text-center'>
                      <div className='relative grid place-items-center'>
                        <PacmanIcon className='size-16 animate-pulse text-primary drop-shadow-[0_0_24px_var(--primary)]' />
                      </div>
                      <div className='space-y-1.5'>
                        <h2 className='font-heading text-2xl font-semibold tracking-wide'>
                          Ready to play?
                        </h2>
                        <p className='mx-auto max-w-xs text-sm text-muted-foreground'>
                          Eat every dot, dodge the ghosts, and hunt them down
                          once you grab a power pellet.
                        </p>
                      </div>
                      <Button size='lg' className='h-10 px-5' onClick={start}>
                        <Play />
                        Start game
                      </Button>
                    </div>
                  </div>
                )}

                {snapshot.phase === 'paused' && (
                  <div className='absolute inset-0 grid place-items-center bg-background/75 backdrop-blur-sm'>
                    <div className='flex flex-col items-center gap-4 px-6 text-center'>
                      <Badge variant='secondary' className='gap-1.5'>
                        <Pause className='size-3' />
                        Paused
                      </Badge>
                      <div className='space-y-1'>
                        <h2 className='font-heading text-xl font-semibold'>
                          Game paused
                        </h2>
                        <p className='text-sm text-muted-foreground'>
                          Resume whenever you're ready.
                        </p>
                      </div>
                      <div className='flex gap-2'>
                        <Button onClick={togglePause}>
                          <Play />
                          Resume
                        </Button>
                        <Button variant='outline' onClick={restart}>
                          <RotateCcw />
                          Restart
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            <aside className='flex w-full items-center flex-col gap-4'>
              <Card className='w-full'>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2 text-sm'>
                    <Zap className='size-4 text-primary' />
                    Stats
                  </CardTitle>
                  <CardAction>
                    <Badge variant='outline'>Level {snapshot.level}</Badge>
                  </CardAction>
                </CardHeader>
                <CardContent className='flex flex-col gap-4'>
                  <div className='flex items-end justify-between gap-3'>
                    <div>
                      <p className='text-[0.65rem] tracking-[0.2em] text-muted-foreground uppercase'>
                        Score
                      </p>
                      <p className='font-mono text-4xl leading-none font-semibold tabular-nums'>
                        {String(snapshot.score).padStart(4, '0')}
                      </p>
                    </div>
                    <div className='text-right'>
                      <p className='text-[0.65rem] tracking-[0.2em] text-muted-foreground uppercase'>
                        High score
                      </p>
                      <p className='font-mono text-lg font-medium text-primary tabular-nums'>
                        {snapshot.highScore > 0 ? snapshot.highScore : '-'}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <div className='mb-1.5 flex items-center justify-between text-xs'>
                      <span className='text-muted-foreground'>Eaten</span>
                      <span className='font-mono tabular-nums'>
                        {eaten} / {snapshot.pelletsTotal}
                      </span>
                    </div>
                    <Progress
                      value={progress}
                      className='h-2 bg-muted'
                      aria-label={`Level progress: ${Math.round(progress)}%`}
                    />
                  </div>

                  <div className='flex items-center justify-between gap-2'>
                    <div
                      role='img'
                      className='flex items-center gap-1.5'
                      aria-label={`Lives: ${snapshot.lives}`}
                    >
                      {snapshot.lives > 0 ? (
                        Array.from({ length: snapshot.lives }, (_, index) => (
                          <PacmanIcon
                            key={index}
                            className='size-4 text-primary drop-shadow-[0_0_6px_var(--primary)]'
                          />
                        ))
                      ) : (
                        <span className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                          <Skull className='size-3.5' />
                          No lives left
                        </span>
                      )}
                    </div>
                    <Badge
                      variant={snapshot.frightened ? 'default' : 'secondary'}
                      className='gap-1.5'
                    >
                      <Ghost className='size-3' />
                      {snapshot.frightened ? 'Hunt!' : 'Beware'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className='w-full'>
                <CardHeader className='flex justify-between'>
                  <div>
                    <CardTitle className='flex items-center gap-2 text-sm'>
                      <Keyboard className='size-4 text-primary' />
                      Controls
                    </CardTitle>
                    <CardDescription>Arrow keys or WASD</CardDescription>
                  </div>
                  <div className='flex flex-col gap-2'>
                    <Button
                      onClick={primaryAction}
                      disabled={isDying}
                      aria-label={
                        snapshot.phase === 'playing' ? 'pause' : 'play'
                      }
                    >
                      {snapshot.phase === 'playing' ? <Pause /> : <Play />}
                      {primaryLabel}
                    </Button>
                    <Button
                      variant='outline'
                      onClick={restart}
                      aria-label='Restart'
                    >
                      <RotateCcw />
                      Restart
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className='flex flex-col gap-4'>
                  <ControlPad
                    onDirection={setDirection}
                    disabled={!isPlaying}
                  />

                  <Separator />

                  <label className='flex cursor-pointer items-center justify-between gap-3 text-sm'>
                    <span className='flex items-center gap-2 text-muted-foreground'>
                      {muted ? (
                        <VolumeX className='size-4' />
                      ) : (
                        <Volume2 className='size-4' />
                      )}
                      Sound
                    </span>
                    <Switch
                      checked={!muted}
                      onCheckedChange={(checked) => setMuted(!checked)}
                      aria-label='Sound effects'
                    />
                  </label>

                  <div className='flex flex-wrap gap-1.5 text-[0.7rem] text-muted-foreground'>
                    <span className='rounded-md border border-border/70 px-1.5 py-0.5'>
                      Esc - pause
                    </span>
                    <span className='rounded-md border border-border/70 px-1.5 py-0.5'>
                      Space - start / pause
                    </span>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </main>

          <footer className='mt-6 flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-muted-foreground'>
            <span>Vite + React + Canvas 2D · shadcn/ui</span>
            <span className='flex items-center gap-1'>
              Grab a power pellet and get your revenge
              <ArrowRight className='size-3' />
            </span>
          </footer>
        </div>

        <Dialog open={snapshot.phase === 'gameover'}>
          <DialogContent
            showCloseButton={false}
            className='text-center sm:max-w-sm'
          >
            <DialogHeader className='items-center'>
              <div className='mb-1 grid size-12 place-items-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/30'>
                <Skull className='size-6' />
              </div>
              <DialogTitle className='text-lg'>Game over</DialogTitle>
              <DialogDescription>
                The ghosts were faster this time.
              </DialogDescription>
            </DialogHeader>

            <div className='grid grid-cols-2 gap-2'>
              <div className='rounded-lg bg-muted/50 p-3'>
                <p className='text-[0.65rem] tracking-wider text-muted-foreground uppercase'>
                  Score
                </p>
                <p className='font-mono text-2xl font-semibold tabular-nums'>
                  {snapshot.score}
                </p>
              </div>
              <div className='rounded-lg bg-muted/50 p-3'>
                <p className='text-[0.65rem] tracking-wider text-muted-foreground uppercase'>
                  High score
                </p>
                <p className='font-mono text-2xl font-semibold text-primary tabular-nums'>
                  {snapshot.highScore}
                </p>
              </div>
            </div>

            <DialogFooter className='sm:justify-center'>
              <Button onClick={restart} className='w-full sm:w-auto'>
                <RotateCcw />
                Play again
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={snapshot.phase === 'levelcleared'}>
          <DialogContent
            showCloseButton={false}
            className='text-center sm:max-w-sm'
          >
            <DialogHeader className='items-center'>
              <div className='mb-1 grid size-12 place-items-center rounded-full bg-primary/15 text-primary ring-1 ring-primary/40'>
                <PacmanIcon className='size-7' />
              </div>
              <DialogTitle className='text-lg'>
                Level {snapshot.level} cleared!
              </DialogTitle>
              <DialogDescription>
                Every dot is eaten. The ghosts are faster now - hang on.
              </DialogDescription>
            </DialogHeader>

            <div className='rounded-lg bg-muted/50 p-3'>
              <p className='text-[0.65rem] tracking-wider text-muted-foreground uppercase'>
                Current score
              </p>
              <p className='font-mono text-2xl font-semibold tabular-nums'>
                {snapshot.score}
              </p>
            </div>

            <DialogFooter className='sm:justify-center'>
              <Button onClick={nextLevel} className='w-full sm:w-auto'>
                <Play />
                Next level
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}

export default App
