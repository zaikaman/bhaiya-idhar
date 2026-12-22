let audio: AudioContext | undefined, gain: GainNode, noise: AudioBuffer
export function sound(on: boolean) {
  try {
    if (!audio && on) {
      const ctx = (audio = new AudioContext())
      gain = ctx.createGain()
      gain.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.44, ctx.sampleRate)
      const channel = noise.getChannelData(0)
      for (let i = 0; i < channel.length; i++)
        channel[i] = Math.random() * 2 - 1
    }
    if (audio) {
      if (on) void audio.resume().catch(() => {})
      gain.gain.value = on ? 0.36 : 0
    }
  } catch {
    /* all essential cues have captions */
  }
}
function hit(
  freq: number,
  end: number,
  volume: number,
  length: number,
  type: OscillatorType | 'noise',
  delay = 0,
) {
  const ctx = audio
  if (!ctx || !gain?.gain.value) return
  const t = ctx.currentTime + delay,
    env = ctx.createGain()
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(volume, t + 0.005)
  env.gain.exponentialRampToValueAtTime(0.0001, t + length)
  env.connect(gain)
  if (type === 'noise') {
    const source = ctx.createBufferSource(),
      band = ctx.createBiquadFilter()
    source.buffer = noise
    band.type = 'bandpass'
    band.frequency.value = freq
    band.Q.value = 0.8
    source.connect(band)
    band.connect(env)
    source.start(t)
    source.stop(t + length)
  } else {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.62)
    osc.connect(env)
    osc.start(t)
    osc.stop(t + length)
  }
}
export function notes(
  list: number[],
  step = 0.09,
  type: OscillatorType = 'sine',
  vol = 0.24,
) {
  list.forEach((f, i) => {
    if (f) hit(f, f, vol, step * 1.85, type, i * step)
  })
}
export function cue(
  what:
    | 'snap'
    | 'call'
    | 'miss'
    | 'handoff'
    | 'bark'
    | 'paper'
    | 'scooter'
    | 'whoosh',
) {
  if (what === 'snap') {
    hit(2800, 0, 0.76, 0.09, 'noise')
    hit(1320, 0, 0.6, 0.13, 'noise', 0.09)
    hit(600, 180, 0.19, 0.1, 'triangle')
  } else if (what === 'call') {
    for (const dt of [0, 0.25])
      for (const f of [540, 680]) hit(f, f, 0.16, 0.21, 'sine', dt)
  } else if (what === 'paper') {
    for (let i = 0; i < 7; i++) {
      hit(1850, 0, 0.17, 0.06, 'noise', i * 0.045)
      hit(228, 175, 0.06, 0.055, 'triangle', i * 0.045)
    }
  } else if (what === 'bark') {
    for (const dt of [0, 0.23]) {
      hit(440, 130, 0.19, 0.17, 'sawtooth', dt)
      hit(730, 0, 0.32, 0.17, 'noise', dt)
    }
  } else if (what === 'scooter') {
    for (let i = 0; i < 10; i++) {
      hit(106 - i * 4, 48, 0.19, 0.13, 'triangle', i * 0.08)
      hit(440, 0, 0.1, 0.09, 'noise', i * 0.08)
    }
  } else if (what === 'whoosh') {
    hit(990, 0, 0.5, 0.32, 'noise')
    hit(180, 52, 0.42, 0.42, 'sine')
  } else if (what === 'miss') {
    hit(242, 95, 0.24, 0.54, 'triangle')
    hit(248, 108, 0.17, 0.56, 'triangle', 0.06)
  } else {
    notes([392, 494, 587, 784, 0, 988, 1175], 0.075, 'triangle', 0.36)
    hit(1397, 1400, 0.14, 1, 'sine', 0.36)
  }
}
// Subdivide a two-bar phrase on simulation time, so tab hiding, pausing
// and composing a clue do not leave a sequencer running out of sync.
export function rhythm(index: number, dance: boolean, wedding: boolean) {
  const n = index % 16,
    loud = wedding || dance,
    level = loud ? 0.48 : 0.14
  if ([0, 6, 8, 11, 14].includes(n)) {
    hit(186, 64, level, 0.3, 'sine')
    hit(380, 0, level * 0.43, 0.12, 'noise')
  }
  if (n % 4 === 2 || (wedding && n % 2)) {
    hit(420, 241, level * 0.53, 0.14, 'triangle')
    hit(2800, 0, level * 0.54, 0.105, 'noise')
  }
  if (loud) {
    const tone = [
      392, 0, 494, 523, 587, 0, 659, 587, 784, 0, 659, 587, 523, 494, 0, 330,
    ][n]
    if (tone) {
      hit(tone * 0.94, tone, 0.14, 0.26, 'triangle')
      hit(tone * 2, tone * 2, 0.05, 0.16, 'sine')
    }
  } else if (n % 4 === 0)
    hit([98, 110, 130.81, 123.47][n / 4], 98, 0.13, 0.43, 'triangle')
}
