// Audio stays out of our HTTP requests. Browsers may use their own remote
// speech service, so only start on a direct action beside the disclosure.
type Recognizer = {
  lang: string
  interimResults: boolean
  onresult: (event: {
    results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>
  }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
  start: () => void
  stop: () => void
  abort: () => void
}
type SpeechAPI = new () => Recognizer
const api = window as Window & {
  SpeechRecognition?: SpeechAPI
  webkitSpeechRecognition?: SpeechAPI
}
const Engine = api.SpeechRecognition || api.webkitSpeechRecognition
export const available = !!Engine
let cancel: (() => void) | undefined
let utterance: SpeechSynthesisUtterance | undefined
export function silence() {
  if (utterance) window.speechSynthesis?.cancel()
  utterance = undefined
}
export function reply(text: string) {
  try {
    silence()
    if (!window.speechSynthesis) return
    const voice =
      speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang === 'en-IN') ||
      speechSynthesis
        .getVoices()
        .find((v) => v.localService && v.lang.startsWith('en'))
    if (!voice) return
    utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.rate = 1.08
    utterance.pitch = 0.92
    speechSynthesis.speak(utterance)
  } catch {
    /* Keep the printed punchline. */
  }
}
export function abort() {
  cancel?.()
  silence()
}
export function bindMic(
  button: HTMLElement,
  notice: HTMLElement,
  field: HTMLInputElement,
  language: string,
  accept: (text: string) => void,
) {
  if (!Engine) return
  let active: Recognizer | undefined,
    pressed = 0,
    deadline = 0
  const send = field.form!.querySelector(
    'button[type=submit],#send',
  ) as HTMLButtonElement
  const caption = button.querySelector('span')!
  function finish(message: string, abort = false) {
    const r = active
    if (!r) return
    active = undefined
    cancel = undefined
    clearTimeout(deadline)
    if (abort)
      try {
        r.abort()
      } catch {}
    button.setAttribute('aria-pressed', 'false')
    caption.textContent = 'Talk'
    notice.textContent = message
    send.disabled = false
    field.readOnly = false
  }
  function stop() {
    if (!active) return
    try {
      active.stop()
    } catch {}
    if (!active) return
    caption.textContent = 'Wait…'
    notice.textContent = 'Listening for the last word…'
    clearTimeout(deadline)
    deadline = window.setTimeout(
      () => finish('No speech received. Type a clue or try again.', true),
      5000,
    )
  }
  function start() {
    if (active) {
      stop()
      return
    }
    if (!Engine) return
    abort()
    try {
      const r = (active = new Engine())
      cancel = () => finish('', true)
      r.lang = language
      r.interimResults = true
      button.setAttribute('aria-pressed', 'true')
      caption.textContent = 'Stop'
      send.disabled = true
      field.readOnly = true
      notice.textContent = 'Listening… Release or tap again to stop.'
      r.onresult = (e) => {
        if (active !== r) return
        const rows = Array.from(e.results)
        const spoken = rows
          .map((a) => a[0].transcript)
          .join(' ')
          .trim()
          .slice(0, 120)
        if (!spoken) return
        if (!rows.every((a) => a.isFinal)) {
          notice.textContent = spoken
          return
        }
        finish('Check your words, then send.')
        try {
          r.stop()
        } catch {}
        field.value = spoken
        accept(spoken)
      }
      r.onerror = (e) => {
        if (active !== r) return
        const denied = ['not-allowed', 'service-not-allowed'].includes(e.error)
        finish(
          denied
            ? 'Microphone blocked. Type or choose a clue.'
            : 'Couldn’t hear you. Type a clue or try again.',
        )
      }
      r.onend = () => {
        if (active === r)
          finish('No speech received. Type a clue or try again.')
      }
      deadline = window.setTimeout(
        () => finish('Call dropped. Type a clue or try again.', true),
        15000,
      )
      r.start()
    } catch {
      finish('Speech unavailable. Type a clue or try again.', true)
      notice.textContent = 'Speech unavailable. Type a clue or try again.'
    }
  }
  button.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    pressed = performance.now()
    start()
  }
  button.onpointerup = () => {
    if (performance.now() - pressed > 340) stop()
  }
  button.onpointercancel = () => finish('Recording cancelled.', true)
  button.onclick = (e) => {
    if (!e.detail) start()
  }
  button.oncontextmenu = (e) => e.preventDefault()
}
