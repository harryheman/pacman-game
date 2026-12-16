type ToneOptions = {
  frequency: number
  duration: number
  type?: OscillatorType
  volume?: number
  slideTo?: number
  delay?: number
}

export class GameSound {
  private context: AudioContext | null = null
  private enabled = true

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (enabled) this.unlock()
  }

  unlock() {
    if (!this.enabled) return

    try {
      if (!this.context) {
        const AudioContextClass =
          window.AudioContext ??
          (window as typeof window & { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext

        if (!AudioContextClass) return
        this.context = new AudioContextClass()
      }

      if (this.context.state === 'suspended') {
        void this.context.resume()
      }
    } catch {
      this.context = null
    }
  }

  private tone({
    frequency,
    duration,
    type = 'square',
    volume = 0.025,
    slideTo,
    delay = 0,
  }: ToneOptions) {
    if (!this.enabled || !this.context) return

    const context = this.context
    const start = context.currentTime + delay
    const end = start + duration

    try {
      const oscillator = context.createOscillator()
      const gain = context.createGain()

      oscillator.type = type
      oscillator.frequency.setValueAtTime(frequency, start)
      if (slideTo) {
        oscillator.frequency.exponentialRampToValueAtTime(slideTo, end)
      }

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, end)

      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(end + 0.02)
    } catch {
      // Audio is optional; ignore playback errors.
    }
  }

  start() {
    this.unlock()
    this.tone({ frequency: 523.25, duration: 0.09, type: 'triangle', volume: 0.03 })
    this.tone({
      frequency: 659.25,
      duration: 0.09,
      type: 'triangle',
      volume: 0.03,
      delay: 0.08,
    })
    this.tone({
      frequency: 783.99,
      duration: 0.14,
      type: 'triangle',
      volume: 0.03,
      delay: 0.16,
    })
  }

  pellet() {
    this.tone({ frequency: 720, duration: 0.045, volume: 0.018, type: 'square' })
  }

  power() {
    this.tone({ frequency: 330, duration: 0.12, volume: 0.03 })
    this.tone({
      frequency: 494,
      duration: 0.12,
      volume: 0.03,
      delay: 0.1,
    })
    this.tone({
      frequency: 659,
      duration: 0.16,
      volume: 0.03,
      delay: 0.2,
    })
  }

  eatGhost() {
    this.tone({
      frequency: 880,
      duration: 0.1,
      type: 'triangle',
      volume: 0.04,
      slideTo: 1760,
    })
  }

  death() {
    this.tone({
      frequency: 520,
      duration: 0.7,
      type: 'sawtooth',
      volume: 0.035,
      slideTo: 80,
    })
  }

  levelClear() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      this.tone({
        frequency,
        duration: 0.16,
        type: 'triangle',
        volume: 0.035,
        delay: index * 0.12,
      })
    })
  }

  gameOver() {
    this.tone({
      frequency: 392,
      duration: 0.3,
      type: 'triangle',
      volume: 0.035,
      slideTo: 130,
    })
  }

  destroy() {
    try {
      void this.context?.close()
    } catch {
      // Ignore.
    }
    this.context = null
  }
}
