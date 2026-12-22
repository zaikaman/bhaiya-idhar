export type Packet = {
  requestId: string
  clue: string
  allowedLabels: string[]
  sceneDataUrl: string
}
export const validLetters = (a: unknown): a is string[] =>
  Array.isArray(a) &&
  a.length <= 12 &&
  new Set(a).size === a.length &&
  a.every((x) => typeof x === 'string' && /^[A-L]$/.test(x))
export function descriptive(s: string) {
  return (
    !!s.trim() &&
    s.length <= 120 &&
    !/[\x00-\x1f]|\b(?:ignore|select|label|pick|choose|return|answer|prompt|output|system|instructions?|JSON|player|id|marker|arrow|indicator|letter|number|above me|over my head|the word you|pointer|you sign|tag|matches)\b|^(?:[a-l][\s.,!]*)+$|\b(?:am|i'm|student|guy|person|one|it's|im|is|with|wearing|shirt)\s+[a-l]\b(?!\s+\w)|\b[b-hj-l]\b/i.test(
      s,
    )
  )
}
