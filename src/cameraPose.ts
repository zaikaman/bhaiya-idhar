import type { Pose } from './game'

type Joint = { x: number; y: number; visibility: number }
type Hands = 'left' | 'right' | 'up' | 'idle'
type Side = 'left' | 'right'
const visible = (joint?: Joint): joint is Joint =>
  !!joint && joint.visibility >= 0.56

// One reader per tracking session. Distances are relative to shoulder width
// and timings are in milliseconds so slower cameras can play too.
export class CameraPose {
  private lastSeen = -Infinity
  private candidate: Hands = 'idle'
  private since = 0
  private hands: Hands = 'idle'
  private extreme = NaN
  private direction = 0
  private move?: 'sway' | 'arm'
  private side?: Side
  private lastBeat = -Infinity
  private beats = 0
  private dancingUntil = 0

  private beat(move: 'sway' | 'arm', side: Side, now: number) {
    const interval = now - this.lastBeat
    this.beats =
      interval >= 170 &&
      interval <= 1050 &&
      move === this.move &&
      side !== this.side
        ? this.beats + 1
        : 1
    this.move = move
    this.side = side
    this.lastBeat = now
    // Keep the dance long enough to reach the shutter after the last beat.
    if (this.beats >= 3) this.dancingUntil = now + 1250
  }

  private sway(center: number, width: number, now: number) {
    // Follow each peak until the player swings back a third of a shoulder span.
    const delta = center - this.extreme
    if (Number.isNaN(delta) || delta * this.direction > 0) {
      this.extreme = center
    } else if (Math.abs(delta) >= width * (this.direction ? 0.32 : 0.16)) {
      this.extreme = center
      this.direction = Math.sign(delta)
      this.beat('sway', delta > 0 ? 'right' : 'left', now)
    }
  }

  private trackHands(next: Hands, now: number) {
    if (next !== this.candidate) {
      this.candidate = next
      this.since = now
    }
    if (next !== this.hands && now - this.since >= 100) {
      this.hands = next
      if (next === 'left' || next === 'right') this.beat('arm', next, now)
    }
  }

  private pose(now: number): Pose {
    if (now < this.dancingUntil) return 'dance'
    return this.hands === 'left' || this.hands === 'right' ? 'wave' : this.hands
  }

  read(points: Joint[] | undefined, now: number): Pose {
    if (now - this.lastSeen > 300) {
      this.hands = this.candidate = 'idle'
      this.extreme = NaN
      this.direction = this.beats = this.dancingUntil = 0
    }
    if (!points) return this.pose(now)
    const left = points[11],
      right = points[12]
    if (!visible(left) || !visible(right)) return this.pose(now)
    const width = Math.abs(left.x - right.x)
    if (width < 0.08) return this.pose(now)
    this.lastSeen = now
    const raised = (wrist: Joint, shoulder: Joint) =>
      visible(wrist) && wrist.y < shoulder.y - width * 0.14
    const l = raised(points[15], left),
      r = raised(points[16], right)
    const next = l && r ? 'up' : l ? 'left' : r ? 'right' : 'idle'
    this.trackHands(next, now)
    if (next === 'idle' && this.hands === 'idle') {
      this.sway((left.x + right.x) / 2, width, now)
    } else {
      this.extreme = NaN
      this.direction = 0
    }
    return this.pose(now)
  }
}
