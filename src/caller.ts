// The entire student protocol. No label, cast index, image, raw question or coordinates.
export const personalities = [
  'Hostel poet',
  'Exam topper',
  'Drama captain',
  'Gym bro',
] as const
export const questions = {
  hello: 'Incoming call',
  row: 'Which row?',
  place: 'How far across?',
  pose: 'What pose?',
  wave: 'Wave',
  up: 'Hands up',
  dance: 'Dance',
}
export type Question = keyof typeof questions
export const poses = {
  idle: 'standing still',
  wave: 'waving',
  up: 'holding both hands up',
  dance: 'dancing',
}
export const rows = ['back', 'second', 'third', 'middle', 'front']
export const places = ['first', 'second', 'third', 'fourth', 'fifth']
export type Packet = {
  requestId: string
  personality: (typeof personalities)[number]
  question: Question
  fact: string
}

const facts: Record<Question, string[]> = {
  hello: ['wearing black'],
  row: rows.map((r) => 'in the ' + r + ' row'),
  place: places.map((p) => p + ' from the left in my row'),
  pose: Object.values(poses),
  wave: [poses.wave],
  up: [poses.up],
  dance: [poses.dance],
}
export function validQuestion(b: Packet) {
  return (
    b &&
    Object.keys(b).length === 4 &&
    typeof b.requestId === 'string' &&
    /^[\w-]{1,80}$/.test(b.requestId) &&
    personalities.includes(b.personality) &&
    typeof b.question === 'string' &&
    Object.hasOwn(facts, b.question) &&
    facts[b.question].includes(b.fact)
  )
}
const quips = {
  'Hostel poet': [
    'The moon is full. I am not.',
    'O rice, unbreak my heart.',
    'My stomach sings in D minor.',
    'One more verse till dinner.',
  ],
  'Exam topper': [
    'This counts as revision, right?',
    'Deduct marks for my directions.',
    'I have a viva in six hours.',
    'Please show your working.',
  ],
  'Drama captain': [
    'My finest performance yet.',
    'Cue the dramatic music!',
    'My roommate is my stunt double.',
    'Hold the applause. Pass the raita.',
  ],
  'Gym bro': [
    'It’s my cheat day, bhai!',
    'This is my cardio.',
    'Protein waits for nobody.',
    'One more rep for the rice.',
  ],
}
// An exact response vocabulary keeps the model from inventing a second pose or disclosing a tag.
export function replies(b: Packet) {
  const start =
    b.question === 'hello'
      ? ['Bhaiya, I’m ', 'Easy! I’m ', 'Sir, I’m ', 'You’ll spot me. I’m ']
      : ['I’m ', 'Idhar! I’m ', 'Bhai, I’m ', 'Look now! I’m ']
  return quips[b.personality].map((q, i) => start[i] + b.fact + '. ' + q)
}
