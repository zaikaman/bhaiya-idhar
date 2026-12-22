import { create, shuffle, type Student } from './game'
import { snapshot } from './scene'
import { seeded } from './rules'
import {
  personalities,
  questions,
  rows,
  places,
  poses,
  replies,
  type Question,
  type Packet,
} from './caller'

export class Call {
  readonly world
  readonly target: Student
  readonly layout
  readonly personality
  readonly conversation: { question: Question; line: string }[] = []
  selected = ''
  delivered = false
  pending?: Packet
  localReply = false
  constructor(
    readonly number: number,
    tall: boolean,
    readonly seed: number,
    person = seed % personalities.length,
  ) {
    const rand = seeded(seed)
    this.world = create(1, tall, rand)
    this.target = this.world.people[Math.floor(rand() * 12)]
    this.personality = personalities[person]
    const cast = shuffle([...this.world.people], rand)
    cast.forEach(
      (p, i) =>
        (p.pose = i < 3 ? (['wave', 'up', 'dance'] as const)[i] : 'idle'),
    )
    this.layout = snapshot(this.world, seeded(seed + 101))
  }
  get left() {
    return 3 - this.conversation.length
  }
  get answer() {
    return this.layout.labels[this.world.people.indexOf(this.target)]
  }
  get points() {
    return this.selected === this.answer ? Math.min(3, 2 + this.left) : 0
  }
  describe(p: Student) {
    const { tall, people } = this.world
    const row = (s: Student) =>
      tall
        ? s.z < -3
          ? 0
          : s.z < 0
            ? 1
            : s.z < 3
              ? 2
              : 3
        : s.z < -1
          ? 0
          : s.z < 1
            ? 1
            : 2
    const lane = people
      .filter((s) => row(s) === row(p))
      .sort((a, b) => a.x - b.x)
    const name = rows[(tall ? [0, 1, 2, 4] : [0, 3, 4])[row(p)]]
    return {
      row: 'in the ' + name + ' row',
      place: places[lane.indexOf(p)] + ' from the left in my row',
      pose: poses[p.pose],
    }
  }
  canAsk(q: Question) {
    return (
      !this.pending &&
      !this.delivered &&
      this.left > 0 &&
      !this.conversation.some((m) => m.question === q)
    )
  }
  ask(question: Question, requestId: string) {
    if (!this.canAsk(question)) return
    if (question === 'wave' || question === 'up' || question === 'dance') {
      // Imitators move at the same instant, always in other rows.
      const rand = seeded(this.seed + this.left)
      const occupied = new Set([this.describe(this.target).row])
      // Previous volunteers drop their hands. Every requested pose now
      // identifies exactly one person per participating row.
      for (const student of this.world.people)
        if (student.pose === question) student.pose = 'idle'
      this.target.pose = question
      for (const p of shuffle([...this.world.people], rand)) {
        const row = this.describe(p).row
        if (occupied.size >= this.number) break
        if (!occupied.has(row)) {
          p.pose = question
          occupied.add(row)
        }
      }
    }
    const { row, place, pose } = this.describe(this.target)
    const fact =
      question === 'hello'
        ? 'wearing black'
        : question === 'row'
          ? row
          : question === 'place'
            ? place
            : pose
    this.pending = { requestId, question, fact, personality: this.personality }
    return this.pending
  }
  accept(packet: Packet, line?: string) {
    if (this.pending !== packet) return false
    const lines = replies(packet)
    if (line !== undefined && !lines.includes(line)) return false
    this.conversation.push({
      question: packet.question,
      line:
        line ?? lines[(this.seed + this.conversation.length) % lines.length],
    })
    this.pending = undefined
    this.localReply = line === undefined
    return true
  }
  pick(letter: string) {
    if (this.pending || this.delivered || !this.layout.labels.includes(letter))
      return false
    this.selected = letter
    return true
  }
  deliver() {
    if (!this.selected || this.delivered || this.pending) return false
    this.delivered = true
    return true
  }
}
export const followups = Object.keys(questions).slice(1) as Question[]
