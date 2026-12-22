import { replies, type Packet } from '../src/caller.js'

export async function student(b: Packet, signal: AbortSignal) {
  const { AI_BASE_URL, AI_MODEL, AI_API_KEY } = process.env
  const lines = replies(b)
  const response = await fetch(
    AI_BASE_URL!.replace(/\/+$/, '') + '/chat/completions',
    {
      method: 'POST',
      signal,
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + AI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          {
            role: 'system',
            content:
              'Role-play a hungry Indian college student on a call with delivery rider Ravi. Based on the personality, question and current fact, choose the funniest fitting line of dialogue. Return only one exact line from lines. No quotes or formatting.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              personality: b.personality,
              question: b.question,
              fact: b.fact,
              lines,
            }),
          },
        ],
      }),
    },
  )
  if (!response.ok) throw Error('student unavailable')
  const line = (await response.json()).choices[0].message.content.trim()
  if (!lines.includes(line)) throw Error('invalid reply')
  return line as string
}
