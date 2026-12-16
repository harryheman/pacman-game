import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DOWN, LEFT, RIGHT, UP } from '@/game/maze'
import type { Dir } from '@/game/maze'

type ControlPadProps = {
  onDirection: (direction: Dir) => void
  disabled?: boolean
}

export function ControlPad({ onDirection, disabled }: ControlPadProps) {
  return (
    <div
      className='mx-auto grid w-40 grid-cols-3 gap-1.5 select-none justify-items-center'
      role='group'
      aria-label='Direction controls'
    >
      <span />
      <Button
        type='button'
        variant='secondary'
        size='icon-lg'
        onClick={() => onDirection(UP)}
        disabled={disabled}
        aria-label='Up'
      >
        <ArrowUp />
      </Button>
      <span />

      <Button
        type='button'
        variant='secondary'
        size='icon-lg'
        onClick={() => onDirection(LEFT)}
        disabled={disabled}
        aria-label='Left'
      >
        <ArrowLeft />
      </Button>
      <div className='grid place-items-center'>
        <span className='size-2 rounded-full bg-primary/60 shadow-[0_0_12px_var(--primary)]' />
      </div>
      <Button
        type='button'
        variant='secondary'
        size='icon-lg'
        onClick={() => onDirection(RIGHT)}
        disabled={disabled}
        aria-label='Right'
      >
        <ArrowRight />
      </Button>

      <span />
      <Button
        type='button'
        variant='secondary'
        size='icon-lg'
        onClick={() => onDirection(DOWN)}
        disabled={disabled}
        aria-label='Down'
      >
        <ArrowDown />
      </Button>
      <span />
    </div>
  )
}
