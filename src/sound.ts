let audio: AudioContext | undefined, gain: GainNode
export function sound(on: boolean) {
  try {
    if (!audio && on) {
      audio = new AudioContext()
      gain = audio.createGain()
      gain.connect(audio.destination)
    }
    if (audio) {
      void audio.resume()
      gain.gain.value = on ? 0.38 : 0
    }
  } catch {
    /* captions carry every cue */
  }
}
export function notes(
  list: number[],
  step = 0.09,
  type: OscillatorType = 'sine',
  vol = 0.24,
) {
  if (!audio || !gain.gain.value) return
  const a = audio
  list.forEach((freq, i) => {
    if (!freq) return
    const t = a.currentTime + i * step,
      osc = a.createOscillator(),
      g = a.createGain()
    osc.type = type
    osc.frequency.value = freq
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.001, t + step * 1.8)
    osc.connect(g)
    g.connect(gain)
    osc.start(t)
    osc.stop(t + step * 2)
  })
}
