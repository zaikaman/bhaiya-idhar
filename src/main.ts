import { build, MidnightRun, tactic, tease } from './madness'
import {
  briefing,
  invitation,
  nightHUD,
  nightTicket,
  nightSuggestions,
  dailyWarning,
} from './midnightUI'
import { words, rules } from './rules'
import { obstruction, retake } from './scene'
import { reaction, receiptLine, thoughts } from './dialogue'
import '@fontsource/khand/latin-700.css'
import '@fontsource/kalam/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/bangers/latin-400.css'
import '@fontsource/comic-neue/latin-700.css'
import { portrait, option, guide, paper } from './panels'
import { ready } from './street'
import './style.css'
import './title.css'
import './menu.css'
import './midnight.css'
import { get, save } from './storage'
import {
  active,
  today,
  deck,
  commit,
  restore,
  fresh,
  saved,
  settle,
  shareText,
  type Daily,
} from './daily'
import {
  gate,
  gameMenu,
  locker,
  type AlbumTab,
  dailyBrief,
  dailyTicket,
  dailyHUD,
  dailyAside,
  riderBrief,
  riderScreen,
} from './extras'
import {
  achievements,
  award,
  equip,
  items,
  profile,
  type Item,
} from './progress'
import { Call } from './rider'
import { seeded, type Order } from './rules'
import type { Question } from './caller'
import './extras.css'

import {
  create,
  step,
  names,
  penalty,
  tick,
  gap,
  parade,
  type Pose,
} from './game'
import { makeWorld, type Shot } from './world'
import { descriptive, validLetters } from './contract'
import { local } from './local'
import * as voice from './voice'
import { sound, notes, cue, rhythm } from './sound'
import * as cam from './webcam'
import { btn, icon, food, samosa, message, watchDinner } from './ui'

type Phase =
  | 'title'
  | 'album'
  | 'rider'
  | 'riderIntro'
  | 'briefing'
  | 'intro'
  | 'street'
  | 'frozen'
  | 'asking'
  | 'reveal'
  | 'won'
  | 'walkoff'
  | 'lost'
  | 'receipt'
const $ = (id: string) => document.getElementById(id)!
const canvas = document.querySelector('canvas')!,
  main = document.querySelector('main')!,
  modal = document.querySelector('dialog')!
let muted = get('mute') === 'true',
  toggle = get('toggle') === 'true',
  relaxed = get('relax') === 'true',
  reduced =
    get('reduce') === null
      ? matchMedia('(prefers-reduced-motion: reduce)').matches
      : get('reduce') === 'true'
let phase: Phase = 'title',
  configured = false,
  usedLocal = false,
  lastLocal = false,
  age = 0,
  paused = false,
  marker = 0
let dictated = false,
  hindi = get('hindi') === 'true'
let failures = 0,
  swats = 0,
  sent = 0,
  scores: number[] = [],
  bestClue = '',
  bestValue = 0,
  best = 0,
  last = '',
  draft = '',
  tip = '',
  result = '',
  labels: string[] = [],
  shot: Shot
let beat = -1,
  lastNoise = -1
let request: AbortController | undefined, queued: (() => void) | undefined
let w = create(0, innerWidth < innerHeight * 0.92),
  view: ReturnType<typeof makeWorld>
const keys = new Set<string>(),
  holds = new Map<number, Pose>()
let latched: Pose = 'idle',
  joystick = -1,
  jx = 0,
  jz = 0
const gestures: Record<string, Pose> = {
  Space: 'wave',
  KeyQ: 'dance',
  KeyE: 'up',
}
let daily: Daily | undefined,
  orders: Order[] = [],
  dailyReplay = false
let call: Call | undefined,
  callPhoto = '',
  speaker = 0,
  albumTab: AlbumTab = 'badges'
let lastCheckpoint = 0,
  streak = 0,
  usedCamera = false,
  unlocks: string[] = []
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
let orderId = '',
  gateFocus = ''
let alternate = profile().menu !== 'original'
const titleClock = () => get('relax') === 'true'
function openDaily(d = active() ?? fresh(today(), !configured, titleClock())) {
  cam.stop()
  gateFocus = 'daily'
  daily = d
  dailyReplay = false
  orders = deck(d.day)
  unlocks = []
  if (d.scores.length === 10) change('receipt')
  else change('briefing')
}
function startDaily(replay = false) {
  if (!daily) return
  if (!daily.revision && !replay && daily.day !== today()) return openDaily()
  if (replay) daily = fresh(daily.day, !configured, titleClock())
  dailyReplay = replay
  relaxed = daily.relaxed
  usedLocal = daily.local
  sound(!muted)
  cue('call')
  streak = 0
  for (const score of daily.scores) streak = score === 3 ? streak + 1 : 0
  if (daily.failures) streak = 0
  round(-1)
  if (daily.revision && !replay) {
    if (w.started) checkpointDaily()
    else if (!commit(daily)) conflict()
  }
}
function checkpointDaily() {
  if (
    !daily ||
    dailyReplay ||
    !w.order ||
    !w.started ||
    daily.scores.length !== w.order!.number - 1
  )
    return
  if (!daily.revision && daily.day !== today()) {
    w.started = false
    openDaily()
    return
  }
  daily.failures = failures
  if (!commit(daily, w)) return conflict()
  lastCheckpoint = w.time
}
function conflict() {
  daily = undefined
  modal.close()
  paused = false
  home()
  speak('Another tab updated your Daily. Open Daily 10 to resume.')
}
function finishOrder(won: boolean) {
  const points = won ? 3 - failures : 0
  streak = won && !failures ? streak + 1 : 0
  if (daily) {
    if (!settle(daily, w.order!.number, points, draft)) return
    if (dailyReplay) return
    if (!commit(daily)) return conflict()
  }
  if (won) {
    const delivered =
      midnight?.completed ??
      daily?.scores.filter(Boolean).length ??
      scores.length + 1
    unlocks.push(
      ...award(
        orderId,
        points,
        delivered,
        achievements(shot, draft, streak, usedCamera && dictated),
      ),
    )
  }
}
function refreshShare() {
  const el = $('sharePreview')
  if (!el || !daily) return
  el.textContent = shareText(
    daily,
    !!($('include') as HTMLInputElement)?.checked,
    location.origin + location.pathname + '#daily',
  )
  if ($('copied')) $('copied').textContent = ''
}
async function share(native: boolean) {
  const preview = $('sharePreview'),
    text = preview.textContent!,
    note = $('copied')
  try {
    if (native) await navigator.share({ text })
    else {
      await navigator.clipboard.writeText(text)
      note.textContent = 'Score copied!'
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    window.getSelection()?.selectAllChildren(preview)
    note.textContent = 'Select and copy the score above.'
  }
}

function nextCall() {
  if (scores.length === 3) scores = []
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  if (!scores.length) speaker = seed % 4
  call = new Call(
    scores.length + 1,
    innerWidth < innerHeight * 0.92,
    seed,
    (speaker + scores.length) % 4,
  )
  orderId = uid()
  unlocks = []
  view.dispose()
  w = call.world
  view = makeWorld(canvas, w)
  sound(!muted)
  cue('call')
  phase = 'rider'
  askCaller('hello')
}
function askCaller(q: Question) {
  if (!call?.ask(q, uid())) return
  view.draw({ phase: 'street', labels: [], age: 0, reduced })
  callPhoto = view.capture(seeded(call.seed + 101), false).image
  reply()
}
async function reply() {
  const c = call,
    packet = c?.pending
  if (!c || !packet) return
  if (configured) {
    render()
    const controller = (request = new AbortController())
    const timer = setTimeout(() => controller.abort(), 9500)
    try {
      const response = await fetch('/api/student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(packet),
        signal: controller.signal,
      })
      const data = await response.json()
      if (request !== controller || call !== c) return
      if (
        !response.ok ||
        data.requestId !== packet.requestId ||
        data.mode !== 'student' ||
        typeof data.line !== 'string' ||
        !c.accept(packet, data.line)
      )
        throw Error()
    } catch {
      if (request !== controller || call !== c) return
      c.accept(packet)
    } finally {
      clearTimeout(timer)
      if (request === controller) request = undefined
    }
  } else c.accept(packet)
  render()
  speak(c.conversation.at(-1)!.line + ' ' + c.left + ' questions left.')
  $(
    c.left
      ? c.conversation.length === 1
        ? 'ask-row'
        : 'ask-' +
          (['row', 'place'].find((q) => c.canAsk(q as Question)) ?? 'pose')
      : 'pick-A',
  )?.focus({ preventScroll: true })
}
function pick(letter: string) {
  if (call?.pick(letter)) {
    render()
    $('deliver').focus({ preventScroll: true })
    speak('Selected ' + letter + '. Confirm to deliver.')
  }
}

const mode = (local = usedLocal) =>
  daily
    ? (local ? 'Local' : 'Live') + (dailyReplay ? ' practice' : ' · Daily')
    : local
      ? 'Local practice'
      : 'AI vision'
let midnight: MidnightRun | undefined
let unlocked = ['AI vision', 'Local practice'].some((m) =>
  [true, false].some((t) => Number(get('best' + m + t)) > 0),
)
const recordKey = (local: boolean) =>
  'midnight:' +
  (local ? 'local' : 'live') +
  ':' +
  (relaxed ? 'untimed' : 'timed')
const record = (local: boolean) => Number(get(recordKey(local))) || 0
function bankRun() {
  if (midnight && midnight.completed > record(usedLocal))
    save(recordKey(usedLocal), String(midnight.completed))
}
const score = () => scores.reduce((a, b) => a + b, 0)
const speak = (text: string) => {
  $('announce').textContent = text
}
const smallBtn = (id: string, label: string, i: Parameters<typeof btn>[2]) =>
  btn(id, label, i, 'circle')
const tools = () =>
  '<div class="tools">' +
  smallBtn('mute', muted ? 'Sound on' : 'Mute', muted ? 'VolumeX' : 'Volume2') +
  (phase === 'title'
    ? smallBtn('help', 'How to play', 'CircleHelp')
    : smallBtn('pause', 'Pause', 'Pause')) +
  '</div>'
const suggestions = () => {
  if (midnight || daily) return nightSuggestions(shot, w)
  const a =
    w.me.pose === 'up'
      ? 'Both hands up'
      : w.me.pose === 'dance'
        ? 'I’m dancing'
        : w.me.pose === 'wave'
          ? 'I’m waving'
          : w.night === 1
            ? 'Only one not waving'
            : 'Hands down'
  const b = [
    'Yellow scooter ke paas',
    'Chai stall ke paas',
    'Red postbox ke paas',
    'Dancing near the gate',
  ][w.night]
  const c =
    w.night === 0
      ? 'Black T-shirt'
      : w.night === 1
        ? 'I’m waving'
        : w.night === 2
          ? 'Yellow scooter ke paas'
          : 'Hands up near the postbox'
  return [...new Set([a, b, c, 'Black T-shirt'])].slice(0, 3)
}
const objectives = [
  'Stand by the yellow scooter or strike a pose.',
  'Hold Wave until everyone joins in.',
  'Lose your friends. Try the red postbox.',
  'Wait for a gap. Combine a place and pose.',
]
function describe() {
  const frozen = ['frozen', 'asking', 'reveal'].includes(phase)
  const m = frozen ? shot.people.find((p) => p.label === shot.answer)! : w.me
  const others = frozen
    ? shot.people.filter((p) => p !== m)
    : w.others.filter((p) => !obstruction(w, p))
  const near = (frozen ? shot.props : w.props)
    .filter((l) => gap(m, l) <= 1.8)
    .map((l) => l.name)
  const row = m.z > 1.5 ? 'front' : m.z < -1.5 ? 'back' : 'middle'
  const side = m.x > 1 ? 'right' : m.x < -1 ? 'left' : 'centre'
  const place = near.length
    ? 'by the ' + near.join(' and the ')
    : 'in the ' +
      row +
      ' row, ' +
      (side === 'centre' ? 'in the centre' : 'on the ' + side)
  const poses = {
    idle: 'standing still',
    wave: 'waving',
    dance: 'dancing',
    up: 'holding both hands up',
  }
  const counts = (Object.keys(poses) as Pose[]).flatMap((k) => {
    const n = others.filter((p) => p.pose === k).length
    return n ? [n + ' ' + poses[k]] : []
  })
  if (!frozen && obstruction(w, w.me))
    return 'You’re ' + place + '. ' + retake[obstruction(w, w.me)]
  if (!others.length)
    return 'Only you are visible. You’re ' + poses[m.pose] + ' ' + place + '.'
  const group = others.length === 11 && others.every((p) => p.pose === m.pose)
  return group
    ? 'You’re ' + place + '. All twelve of you are ' + poses[m.pose] + '.'
    : 'You’re ' +
        poses[m.pose] +
        ' ' +
        place +
        '. Around you, ' +
        counts.join(', ') +
        '.'
}
function reset() {
  keys.clear()
  holds.clear()
  latched = 'idle'
  joystick = -1
  jx = jz = 0
  w.destination = null
}
function change(next: Phase) {
  voice.abort()
  if (['won', 'lost', 'receipt'].includes(next)) cue('paper')
  phase = next
  age = 0
  reset()
  render()
}
function status() {
  const name = 'Night ' + (w.night + 1) + ' / 4'
  const order = daily
    ? dailyHUD(daily, w.order!, dailyReplay)
    : midnight
      ? nightHUD(midnight)
      : `<div class="order"><strong>${name}</strong> <span>${names[w.night]}</span><small id="objective">${objectives[w.night]}</small></div>`
  return `<header>${order}<div class="heat">${food}<div><b id="seconds"></b><div id="pips" aria-label="${3 - failures} clues left">${'●'.repeat(3 - failures)}${'○'.repeat(failures)}</div></div></div>${tools()}</header>`
}
function render() {
  document.body.className =
    phase + (midnight || daily ? ' madness' : '') + (reduced ? ' reduced' : '')
  let html = ''
  if (phase === 'title') {
    alternate = profile().menu !== 'original'
    html = gate(tools())
  } else if (phase === 'album') {
    html = locker(albumTab)
  } else if (phase === 'riderIntro') {
    html = riderBrief(configured)
  } else if (phase === 'rider' && call) {
    html = riderScreen(call, callPhoto, scores)
  } else if (phase === 'briefing' && daily) {
    html = dailyBrief(daily, orders[daily.scores.length])
  } else if (daily && ['lost', 'won', 'receipt'].includes(phase)) {
    html = dailyTicket(daily, orders[daily.scores.length], dailyReplay)
  } else if (phase === 'briefing' && midnight) {
    html = briefing(midnight, relaxed, record(!configured))
  } else if (phase === 'intro') {
    html =
      '<header>' +
      btn('skip', 'Skip', 'ChevronRight') +
      tools() +
      '</header><div id="joke"></div>'
  } else if (phase === 'walkoff') {
    html =
      '<div class="verdict">' +
      message(
        w.left ? 'Rahul' : 'Ravi',
        w.left
          ? 'Bro, the bag said “handle with care”. I care.'
          : 'Sir, I can hear the rice shivering.',
      ) +
      '</div>'
  } else if (phase === 'street' || phase === 'reveal') {
    html =
      status() +
      '<div class="marker" id="you">You!<svg aria-hidden="true" viewBox="0 0 40 22"><path d="M11 2L28 2L27 8L36 6L19 20L2 6L12 8Z" fill="#ffbe24" stroke="#111410" stroke-width="3"/></svg></div><div id="hint"></div>'
    if (phase === 'street')
      html += `${w.order && tease(w.order) ? '<div class="marker" id="rival">Rahul!</div>' : ''}<section class="dock">
 <div class="utility">${btn('find', 'Find me', 'LocateFixed', '', 'R')}${w.rules.includes('silent') ? '' : btn('cam', cam.active ? 'Camera off' : 'Use camera', cam.active ? 'VideoOff' : 'Video')}</div>
 <div id="stick" aria-label="Drag to move"><div>${icon('Move')}</div></div>
 ${w.rules.includes('silent') ? '<div class="quiet">Silent Hostel · Move only</div>' : `<div class="actions"><small>${toggle ? 'Tap to toggle' : 'Hold a pose'}</small>${btn('wave', 'Wave', undefined, '', 'Space')}${btn('up', 'Hands up', undefined, '', 'E')}${btn('dance', 'Dance', undefined, '', 'Q')}</div>`}
 ${btn('look', 'Look now!', 'Camera', 'yellow', 'F')}</section><div id="walk">WASD / arrows · Tap the street to move</div>`
    else
      html += `<div class="verdict">${labels.length === 1 && labels[0] !== shot.answer ? '<img id="review" alt="Ravi’s original shot">' : ''}${message(mode(lastLocal) + ' · ' + labels.length + ' match' + (labels.length === 1 ? '' : 'es'), result, last)}</div>`
  } else if (['frozen', 'asking'].includes(phase)) {
    html = `<div class="photoTop"><b>${icon('ScanFace')} Ravi sees this moment</b>${smallBtn('describe', 'Describe scene', 'Eye')}${tools()}</div>
 <div class="photo"><img id="shot" alt="Ravi’s exact frozen view, with letter tags" /></div>
 <section class="composer">
 <div class="note">${mode(!configured)} · ${phase === 'asking' ? '<q id="askingClue"></q>' : w.rules.includes('network') ? '<strong id="wordCount"></strong>' : 'Describe the person, not the letter.'}</div>
 <div id="notice" role="status"></div>
 ${
   phase === 'asking'
     ? watchDinner(swats)
     : '<div class="quick">' +
       suggestions()
         .map((s, i) => btn('suggest' + i, s))
         .join('') +
       '</div><form>' +
       btn('retake', 'Retake', 'RotateCcw') +
       (voice.available ? btn('talk', 'Talk', 'Mic') : '') +
       '<input id="clue" autocomplete="off" aria-label="Your clue" maxlength="120" placeholder="I’m the one…" enterkeyhint="send"><button class="yellow" aria-label="Send clue" id="send">' +
       icon('Send') +
       '<span>Send clue</span></button></form>'
 }
 <small>${configured ? 'Clue and game image go to external AI. Omit personal details.' : 'Local matching.'} ${voice.available && phase === 'frozen' ? 'Tap or hold the mic. Your browser may send audio to its speech service.' : ''}</small></section>`
  } else if (midnight) {
    html = nightTicket(
      midnight,
      phase === 'won',
      mode() + ' · ' + (relaxed ? 'No timer' : 'Timed'),
      record(usedLocal),
      swats,
      failures,
      !w.left,
    )
  } else {
    const receipt = phase === 'receipt',
      won = phase === 'won'
    html = `<section class="ticket"><div class="slip">Gate 3 Biryani Co.</div><strong>${icon('ReceiptText')} ${mode()} · ${relaxed ? 'Relaxed' : 'Timed'}</strong>
 <h2>${receipt ? 'Delivered!' : won ? 'Haan! Mil gaye.' : w.left <= 0 ? 'Cold case.' : 'Rahul signed for it.'}</h2>
 <p>${receipt ? 'Delivery instructions saved. Roommate problem unresolved.' : won ? 'Found you! ' + receiptLine(w.night, draft) : w.left <= 0 ? 'Your biryani is now a rice salad.' : 'He knew your name, room number and exact spice tolerance.'}</p>
 <div class="bill">
 <div>Chicken biryani <b>₹180</b></div>
 <div>${receipt ? 'Identifying you' : won ? ['Witness protection', 'Choreography', 'Friendship tax', 'Wedding catering'][w.night] : 'Emotional damage'} <b>₹${receipt ? 399 : won ? failures * 10 : 49}</b></div>
 ${receipt ? '<div>Delivery + therapy <b>₹74</b></div><div>Fly control × ' + swats + ' <b>−₹' + Math.min(swats, 653) + '</b></div><div class="total">Total <b>₹' + Math.max(0, 653 - swats) + '</b></div><p class="stamp">Rahul declined UPI</p>' : ''}${
   receipt
     ? '<div>4 nights cleared <b>' +
       sent +
       ' clues sent</b></div><div>Samosas <b>' +
       score() +
       ' / 12</b></div><div>Personal best <b>' +
       best +
       ' / 12</b></div><small>Best clue</small><q id="quote"></q>'
     : won
       ? '<div>Night ' +
         (w.night + 1) +
         ' · ' +
         (failures + 1) +
         ' clue' +
         (failures ? 's' : '') +
         ' <b>' +
         samosa.repeat(3 - failures) +
         '</b></div><div>Total samosas<b>' +
         score() +
         ' / 12</b></div>'
       : '<b>Try this</b><p>' + objectives[w.night] + '</p>'
 }</div>
 ${receipt ? invitation : ''}
 ${receipt ? btn('again', 'Play again', 'RotateCcw', 'yellow') : won ? btn('next', 'Next night  ·  #' + (4748 + w.night), 'ArrowRight', 'yellow') : btn('retry', 'Try again', 'RotateCcw', 'yellow')}
 <div class="ticketLinks">${!receipt && !won ? btn('restart', 'Restart run', undefined, 'link') : ''}${btn('home', 'Back to gate', 'ArrowLeft', 'link')}</div></section>`
  }
  if (phase === 'street' && daily) html += dailyAside(daily)
  main.innerHTML = html
  const ticket = main.querySelector('.ticket')
  if (ticket) {
    ticket.classList.add(profile().receipt)
    if (unlocks.length)
      ticket
        .querySelector('.bill')
        ?.insertAdjacentHTML(
          'afterend',
          '<p class="prize">' +
            icon('Trophy') +
            ' ' +
            unlocks.join(' · ') +
            '</p>',
        )
  }
  if ($('sharePreview')) {
    refreshShare()
    if ($('include')) $('include').onchange = refreshShare
  }
  if (phase === 'rider' && call?.delivered) {
    if (unlocks.length)
      $('nextCall').insertAdjacentHTML(
        'beforebegin',
        '<p>' + icon('Trophy') + ' ' + unlocks.join(' · ') + '</p>',
      )
    $('nextCall').focus({ preventScroll: true })
  }
  if ($('review')) ($('review') as HTMLImageElement).src = shot.image
  if ($('askingClue')) $('askingClue').textContent = draft
  if ($('quote')) $('quote').textContent = bestClue
  if ($('shot')) ($('shot') as HTMLImageElement).src = shot.image
  if ($('clue')) {
    const field = $('clue') as HTMLInputElement
    if ($('talk'))
      voice.bindMic(
        $('talk'),
        $('notice'),
        field,
        hindi ? 'hi-IN' : 'en-IN',
        (text) => {
          draft = text
          checkWords()
          dictated = true
        },
      )
    field.value = draft
    checkWords()
    field.oninput = () => {
      draft = field.value
      $('notice').textContent = ''
      checkWords()
    }
    field.form!.onsubmit = (e) => {
      e.preventDefault()
      submit()
    }
    if (!matchMedia('(pointer:coarse)').matches)
      field.focus({ preventScroll: true })
  }
  if (['won', 'lost', 'receipt', 'briefing', 'riderIntro'].includes(phase)) {
    const action = main.querySelector('button')
    if (action && action.getBoundingClientRect().bottom < innerHeight - 12)
      action.focus({ preventScroll: true })
    else if (action) {
      const paper = action.closest<HTMLElement>('.special,.ticket')!
      paper.tabIndex = -1
      paper.focus({ preventScroll: true })
      paper.scrollTop = 0
    }
  }
  if ($('seconds')) updateHUD()
}

function checkWords() {
  if (!w.rules.includes('network')) return true
  const n = words(draft)
  if ($('wordCount'))
    $('wordCount').textContent = 'Bad Network · ' + n + '/4 words'
  if (n > 4)
    $('notice').textContent = 'Four words max. Shorten your clue for free.'
  return n <= 4
}

function round(n: number, intro = false) {
  request?.abort()
  request = undefined
  queued = undefined
  view?.dispose()
  const tall = innerWidth < innerHeight * 0.92
  orderId = daily ? 'daily:' + daily.day + ':' + daily.scores.length : uid()
  unlocks = []
  w = daily
    ? build(orders[daily.scores.length], true)
    : midnight
      ? build(midnight.order, tall)
      : create(n, tall)
  if (w.rules.includes('silent')) cam.stop()
  view = makeWorld(canvas, w)
  marker = 99
  beat = -1
  lastNoise = -1
  tip = ''
  last = ''
  draft = ''
  failures = daily?.failures ?? 0
  if (daily) restore(daily, w)
  lastCheckpoint = w.time
  labels = []
  change(intro ? 'intro' : 'street')
  if (daily)
    speak(
      'Daily pickup ' +
        w.order!.number +
        '. ' +
        w.rules.map((id) => rules[id].join('. ')).join(' '),
    )
  if (midnight) {
    speak(
      'Pickup ' +
        midnight.order.number +
        '. ' +
        midnight.lives +
        ' lives. ' +
        w.rules.map((id) => rules[id].join('. ')).join(' ') +
        tease(midnight.order),
    )
    if (w.rules.includes('dog')) cue('bark')
    if (w.rules.includes('auto')) cue('scooter')
    if (midnight.order.number % 5 === 0)
      notes([196, 247, 294, 392, 0, 392, 523], 0.11, 'triangle')
  }
}
function begin(intro = false, endless = false) {
  daily = undefined
  dailyReplay = false
  call = undefined
  relaxed = titleClock()
  streak = 0
  midnight = endless
    ? new MidnightRun(crypto.getRandomValues(new Uint32Array(1))[0])
    : undefined
  usedLocal = !configured
  scores = []
  swats = 0
  sent = 0
  bestClue = ''
  bestValue = 0
  sound(!muted)
  if (intro) {
    cue('call')
    cue('scooter')
  }
  if (midnight) {
    cam.stop()
    cue('whoosh')
    change('briefing')
  } else round(0, intro)
}
function home(backToMenu = false) {
  checkpointDaily()
  bankRun()
  cam.stop()
  begin(false)
  change('title')
  if (backToMenu && gateFocus) openMenu(gateFocus)
  else $(gateFocus ? 'gameMenu' : 'answer').focus({ preventScroll: true })
  gateFocus = ''
}
function freeze() {
  if (phase !== 'street') return
  w.started = true
  checkpointDaily()
  if (phase !== 'street') return
  usedCamera =
    cam.active &&
    cam.camPose !== 'idle' &&
    cam.camPose === w.me.pose &&
    !holds.size &&
    latched === 'idle' &&
    ![...keys].some((k) => gestures[k])
  view.draw({ phase, age, labels, shot, reduced, misses: failures })
  try {
    shot = view.capture(daily ? seeded(w.order!.seed) : Math.random)
  } catch (e) {
    tip =
      'Free retake! ' +
      (retake[e instanceof Error ? e.message : ''] || retake.crowd)
    speak(tip)
    marker = w.time + 2
    return
  }
  cue('snap')
  dictated = false
  draft = ''
  change('frozen')
}
function resolve(matches: string[], fallback = false) {
  lastLocal = fallback
  if (fallback) {
    usedLocal = true
    if (daily) daily.local = true
  }
  const n = matches.length
  labels = matches
  sent++
  const won = n === 1 && labels[0] === shot.answer
  const loss = won ? 0 : penalty(n)
  if (!won) {
    failures++
    if (!relaxed) w.left = Math.max(0, w.left - loss)
  }
  if (midnight) {
    if (won) midnight.win(failures, tactic(shot, draft))
    else midnight.miss(failures, w.left)
  }
  if (n === 12 && !dailyReplay) unlocks.push(...award(orderId, 0, 0, ['crowd']))
  if (!won) streak = 0
  if (won || failures === 3 || !w.left) finishOrder(won)
  else checkpointDaily()
  if (phase === 'title') return
  result =
    won && daily
      ? failures
        ? 'Found you! Rahul, put the spoon down.'
        : 'Seedha delivery! First clue, boss.'
      : won && midnight
        ? tease(midnight.order)
          ? 'Arre wah! New trick, same appetite.'
          : [
              'Mil gaye! Guard saab, cancel the search.',
              'Found you! Don’t tell Rahul about the extra egg.',
              'Seedha haath mein! No sharing today.',
              'That’s you! I recognise the hunger.',
            ][midnight.completed % 4]
        : reaction(n, won, failures, w.night, draft)
  last = won
    ? 'Order #' +
      (daily
        ? 8000 + w.order!.number
        : midnight
          ? 4750 + midnight.completed
          : 4747 + w.night) +
      ' · Handing over the biryani…'
    : (relaxed ? '' : '−' + loss + 's · ') +
      (3 - failures) +
      (failures === 2 ? ' clue left' : ' clues left')
  speak(result + ' ' + last)
  cue(won ? 'handoff' : 'miss')
  change('reveal')
  if (dictated && !muted) voice.reply(result)
}
function resolveLocally() {
  const list = local(draft, shot.people, shot.props)
  if (list === null) {
    change('frozen')
    $('notice').textContent =
      'AI unavailable. Try a suggested clue, pose or landmark.'
    return
  }
  resolve(list, true)
}
async function submit() {
  if (phase !== 'frozen') return
  if ($('send')?.hasAttribute('disabled')) return
  draft = draft.trim()
  if (!checkWords()) return
  if (!descriptive(draft)) {
    $('notice').textContent =
      'Describe a gesture or a landmark. No letters or instructions.'
    return
  }
  if (!configured) return resolveLocally()
  change('asking')
  const controller = (request = new AbortController())
  const requestId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join(
      '-',
    ),
    allowedLabels = shot.people.map((p) => p.label).sort()
  const timer = setTimeout(() => controller.abort(), 26000)
  let done = resolveLocally
  try {
    const r = await fetch('/api/identify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clue: draft,
        sceneDataUrl: shot.image,
        requestId,
        allowedLabels,
      }),
      signal: controller.signal,
    })
    const data = await r.json()
    if (
      r.ok &&
      data.requestId === requestId &&
      data.mode === 'vision' &&
      validLetters(data.matches) &&
      data.matches.every((x: string) => allowedLabels.includes(x))
    )
      done = () => resolve(data.matches)
  } catch {
  } finally {
    clearTimeout(timer)
  }
  if (request !== controller || (phase as Phase) !== 'asking') return
  request = undefined
  if (paused) queued = done
  else done()
}
function after() {
  if (labels.length === 1 && labels[0] === shot.answer) {
    if (daily) {
      change(daily.scores.length === 10 ? 'receipt' : 'won')
      return
    }
    if (midnight) {
      if (midnight.restored) notes([523, 659, 784, 1046], 0.11, 'triangle')
      change('won')
      return
    }
    const value = 3 - failures
    scores.push(value)
    if (value >= bestValue) {
      bestValue = value
      bestClue = draft
    }
    if (w.night === 3) {
      unlocked = true
      const key = 'best' + mode() + relaxed
      best = Math.max(score(), Number(get(key)) || 0)
      save(key, String(best))
      change('receipt')
    } else change('won')
  } else if (failures >= 3 || !w.left) change('walkoff')
  else {
    marker = w.time + 2
    tip =
      labels.length > 1
        ? midnight &&
          tease(midnight.order) &&
          shot.people.some(
            (p) =>
              p.index === w.people.indexOf(w.others[2]) &&
              labels.includes(p.label),
          )
          ? 'Rahul’s in the shot too. Try a different spot!'
          : 'Give me a landmark, boss.'
        : 'Try a quick clue or move into the open.'
    change('street')
  }
}
function openMenu(focus = 'story') {
  sound(!muted)
  cue('paper')
  paused = true
  modal.className = 'gameMenu'
  modal.setAttribute('closedby', 'any')
  modal.setAttribute('aria-labelledby', 'menuTitle')
  modal.innerHTML = gameMenu(unlocked, configured)
  modal.showModal()
  $(focus).focus()
}
function closeMenu() {
  paused = false
  modal.close()
  modal.removeAttribute('closedby')
  modal.replaceChildren()
  $('gameMenu').focus({ preventScroll: true })
}
modal.onkeydown = (event) => {
  if (!modal.classList.contains('gameMenu') || !event.key.startsWith('Arrow'))
    return
  event.preventDefault()
  const buttons = Array.from(
    modal.querySelectorAll<HTMLButtonElement>('button:enabled'),
  )
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
  const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown'
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight'
  const across = $('story').offsetTop === $('daily').offsetTop
  const step =
    vertical && across && current > 0 && current < buttons.length - 1 ? 2 : 1
  const next = current + (forward ? step : -step)
  buttons[Math.max(0, Math.min(next, buttons.length - 1))].focus()
}
function pause(camera = false) {
  paused = true
  voice.abort()
  reset()
  sound(false)
  const title = phase === 'title'
  const heading = camera ? 'Use camera' : title ? 'How to play' : 'Paused!'
  const caption = camera
    ? 'Wave for real.'
    : title
      ? 'One biryani. Twelve black shirts.'
      : daily
        ? 'Ten orders. Every clue counts.'
        : midnight
          ? 'Five first-clue wins earn a life back.'
          : [
              'Sir, should I put the rice on hold too?',
              'Even the pause is contagious!',
              'Even Rahul stopped. Suspicious.',
              'You paused a whole wedding?!',
            ][w.night]
  modal.setAttribute('aria-labelledby', 'menuTitle')
  modal.className = camera ? 'cameraMenu' : 'playMenu'
  modal.innerHTML =
    `<div class="banner"><h2 id="menuTitle">${heading}</h2><p>${caption}</p>${portrait('ravi')}</div>` +
    (camera
      ? `<section class="cameraText"><h3>Hands where I can see them!</h3><p>Raise one hand to wave, both for hands up.</p>
    <p><strong>Dance!</strong> Raise one hand at a time. Left, right, left! Or sway your shoulders side to side for three beats with hands down. Hold still to stop.</p>
    <p>Your video stays on this device. Ravi gets your clue and the illustrated scene. MediaPipe may send usage metrics to Google.</p></section>
    <div class="menuActions">${btn('cancel', 'Cancel', undefined, 'link')}${btn('allow', 'Turn camera on', 'Video', 'yellow')}</div>`
      : `<div class="spread">${guide(toggle, w.rules.includes('silent'))}
     <section class="options"><h3>Settings</h3>
     ${voice.available ? option('hindi', 'Spoken Hindi', 'For microphone clues', hindi) : ''}
     ${option('toggle', 'Toggle poses', 'Tap instead of holding', toggle)}
     ${option('reduce', 'Reduced motion', title ? 'Pause title motion' : 'Limit camera moves', reduced)}
     ${option('relax', 'No timer', title ? 'Play at your own pace' : 'Change at the gate', relaxed, !title)}
     </section></div>
     <p class="brief">${title ? 'Stand out, freeze the scene, then tell Ravi how to find you. You get three clues each night. Fewer clues earn more samosas. Keep personal details out.' : describe()}</p>
     <div class="menuActions">${title ? '' : btn('home', 'Back to gate', 'ArrowLeft', 'link')}${btn('resume', title ? 'Got it' : 'Resume', 'Play', 'yellow')}</div>`)
  modal.showModal()
  $(camera ? 'allow' : 'resume').focus({ preventScroll: true })
  modal.scrollTop = 0
}
function resume() {
  paused = false
  modal.close()
  modal.replaceChildren()
  sound(!muted)
  if (queued) {
    const done = queued
    queued = undefined
    done()
  } else if (phase === 'title') $('help').focus({ preventScroll: true })
  else if (phase === 'street' || phase === 'frozen') render()
}
modal.oncancel = (e) => {
  e.preventDefault()
  if (modal.classList.contains('gameMenu')) return closeMenu()
  if ($('cancel')) cam.stop()
  resume()
}
modal.onchange = () => {
  if ($('hindi')) {
    hindi = ($('hindi') as HTMLInputElement).checked
    save('hindi', String(hindi))
  }
  toggle = ($('toggle') as HTMLInputElement).checked
  save('toggle', String(toggle))
  if ($('tipMode'))
    $('tipMode').textContent = toggle
      ? 'Tap a pose again to stop.'
      : 'Hold a pose to keep it going.'
  if (phase === 'title') {
    relaxed = ($('relax') as HTMLInputElement).checked
    save('relax', String(relaxed))
  }
  reduced = ($('reduce') as HTMLInputElement).checked
  save('reduce', String(reduced))
  document.body.classList.toggle('reduced', reduced)
}
function pose() {
  if (w.rules.includes('silent')) return 'idle'
  return (
    [...holds.values()].at(-1) ||
    Array.from(keys)
      .map((k) => gestures[k])
      .filter(Boolean)
      .at(-1) ||
    (latched !== 'idle' ? latched : cam.camPose)
  )
}
function latch(p: Pose) {
  latched = latched === p ? 'idle' : p
}
document.addEventListener('click', async (e) => {
  const button = (e.target as Element).closest('button')
  if (!button) return
  const id = button.id
  if (id === 'fly' && phase === 'asking' && !paused) {
    if (button.classList.contains('splat')) return
    $('swats').textContent = '× ' + ++swats
    button.classList.add('splat')
    notes([94, 225 + (swats % 7) * 50], 0.055, 'triangle', 0.56)
    setTimeout(() => {
      if (button.isConnected) button.classList.remove('splat')
    }, 310)
    return
  }
  if (id !== 'send') button.blur()
  if (id.startsWith('suggest')) {
    voice.abort()
    dictated = false
    draft = suggestions()[Number(id.at(-1))]
    ;($('clue') as HTMLInputElement).value = draft
    if (!matchMedia('(pointer:coarse)').matches) $('clue').focus()
    $('notice').textContent = ''
    checkWords()
    return
  }
  if (id.startsWith('item-')) {
    const item = id.slice(5) as Item
    if (equip(item)) {
      const scroll = main.querySelector('.album')!.scrollTop
      cue('paper')
      render()
      main.querySelector('.album')!.scrollTop = scroll
      $('purchase').textContent = items[item][0] + ' equipped!'
      $(id).focus({ preventScroll: true })
    }
    return
  }
  if (id.startsWith('pick-')) return pick(id.slice(5))
  if (id.startsWith('ask-')) return askCaller(id.slice(4) as Question)
  if (phase === 'title' && modal.open && modal.classList.contains('gameMenu')) {
    closeMenu()
    if (id === 'closeMenu') return
    gateFocus = id
  }
  switch (id) {
    case 'gameMenu':
      openMenu()
      break
    case 'locker':
    case 'shop':
    case 'ranks':
    case 'badges':
      albumTab = id === 'shop' || id === 'ranks' ? id : 'badges'
      change('album')
      $(albumTab).focus({ preventScroll: true })
      break
    case 'daily':
      openDaily()
      break
    case 'dailyStart':
      startDaily()
      break
    case 'dailyNext':
      round(-1)
      break
    case 'dailyPractice':
      startDaily(true)
      break
    case 'official':
      openDaily(saved(daily!.day))
      break
    case 'share':
    case 'copy':
      await share(id === 'share')
      break
    case 'ravi':
      change('riderIntro')
      break
    case 'riderStart':
      scores = []
      nextCall()
      break
    case 'deliver':
      if (call?.deliver()) {
        scores.push(call.points)
        if (call.points)
          unlocks = award(orderId, call.points, scores.filter(Boolean).length)
        cue(call.points ? 'handoff' : 'miss')
        render()
        speak(
          (call.points ? 'Delivered!' : 'Wrong shirt!') +
            ' The caller was ' +
            call.answer +
            '. ' +
            unlocks.join('. '),
        )
      }
      break
    case 'nextCall':
      nextCall()
      break
    case 'midnight':
    case 'againRun':
      if (unlocked) {
        gateFocus = 'midnight'
        begin(false, true)
      }
      break
    case 'startRun':
      round(-1)
      break
    case 'continueRun':
      midnight!.next()
      round(-1)
      break
    case 'story':
    case 'answer':
      begin(true)
      break
    case 'skip':
      change('street')
      break
    case 'again':
    case 'restart':
      begin()
      break
    case 'next':
      round(w.night + 1)
      break
    case 'retry':
      round(w.night)
      break
    case 'home':
      modal.close()
      modal.replaceChildren()
      paused = false
      home()
      break
    case 'mute':
      muted = !muted
      if (muted) voice.silence()
      save('mute', String(muted))
      sound(!muted)
      button.outerHTML = smallBtn(
        'mute',
        muted ? 'Sound on' : 'Mute',
        muted ? 'VolumeX' : 'Volume2',
      )
      if (!e.detail) $('mute').focus()
      notes([440, 660])
      break
    case 'wave':
    case 'up':
    case 'dance':
      if (toggle || !e.detail) latch(id)
      break
    case 'find':
      marker = w.time + 2
      break
    case 'look':
      freeze()
      break
    case 'retake':
      change('street')
      break
    case 'switch':
      request?.abort()
      request = undefined
      change('frozen')
      break
    case 'describe':
      $('notice').textContent = describe()
      break
    case 'pause':
    case 'help':
      pause()
      break
    case 'resume':
      resume()
      break
    case 'cam':
      if (cam.active) {
        cam.stop()
        render()
      } else pause(true)
      break
    case 'cancel':
      cam.stop()
      resume()
      break
    case 'allow':
      button.disabled = true
      button.textContent = 'Starting camera…'
      try {
        await cam.start(() => phase === 'street' && !paused)
        if (button.isConnected && paused) resume()
      } catch {
        if (button.isConnected && paused) {
          cam.stop()
          tip = 'Camera unavailable. Use the pose buttons.'
          marker = w.time + 3
          resume()
        }
      }
      break
  }
})
onkeydown = (e) => {
  if (paused || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'Escape') {
    e.preventDefault()
    if (phase === 'title') openMenu()
    else if (['briefing', 'album', 'riderIntro', 'rider'].includes(phase))
      home(true)
    else if (phase === 'frozen') change('street')
    else pause()
    return
  }
  if (phase === 'rider' && /^[a-l]$/i.test(e.key)) {
    if (!e.repeat) pick(e.key.toUpperCase())
    return
  }
  if (e.target instanceof HTMLInputElement) return
  if (e.target instanceof HTMLButtonElement) {
    if (
      phase !== 'street' ||
      e.code === 'Space' ||
      e.code === 'Enter' ||
      e.code === 'Tab'
    )
      return
    e.target.blur()
  }
  if (e.repeat) {
    if (e.code !== 'Tab') e.preventDefault()
    return
  }
  if (phase === 'intro' && e.code === 'Enter') {
    change('street')
    return
  }
  if (phase === 'title' && e.code === 'Enter') {
    begin(true)
    return
  }
  if (phase !== 'street') return
  if (e.code === 'KeyF' || e.code === 'Enter') {
    e.preventDefault()
    freeze()
    return
  }
  if (e.code === 'KeyR') marker = w.time + 2
  if (gestures[e.code] && w.rules.includes('silent')) {
    e.preventDefault()
    return
  }
  if (gestures[e.code] && toggle) latch(gestures[e.code])
  else keys.add(e.code)
  if (e.code.startsWith('Arrow') || gestures[e.code]) e.preventDefault()
}
onkeyup = (e) => {
  keys.delete(e.code)
}
function drag(e: PointerEvent) {
  const s = $('stick').getBoundingClientRect(),
    x = e.clientX - s.left - s.width / 2,
    z = e.clientY - s.top - s.height / 2
  const length = Math.max(s.width * 0.27, Math.hypot(x, z))
  jx = x / length
  jz = z / length
}
onpointerdown = (e) => {
  if (phase !== 'street' || paused || e.button !== 0) return
  const el = e.target as Element
  const b = el.closest('button')
  if (b?.id === 'look' && e.pointerType === 'touch' && !e.isPrimary) {
    e.preventDefault()
    freeze()
    return
  }
  if (b && ['wave', 'up', 'dance'].includes(b.id) && !toggle) {
    b.setPointerCapture(e.pointerId)
    holds.set(e.pointerId, b.id as Pose)
  } else if (el.closest('#stick')) {
    $('stick').setPointerCapture(e.pointerId)
    joystick = e.pointerId
    drag(e)
  } else if (el === canvas) w.destination = view.ground(e.clientX, e.clientY)
}
onpointermove = (e) => {
  if (joystick === e.pointerId) drag(e)
  const id = holds.get(e.pointerId)
  if (id && !$(id)?.contains(document.elementFromPoint(e.clientX, e.clientY)))
    holds.delete(e.pointerId)
}
function release(e: PointerEvent) {
  holds.delete(e.pointerId)
  if (e.pointerId === joystick) {
    joystick = -1
    jx = jz = 0
  }
}
onpointerup = onpointercancel = release
onblur = () => {
  if (!paused) reset()
}
document.onvisibilitychange = () => {
  if (document.hidden) {
    checkpointDaily()
    if (
      ['intro', 'street', 'asking', 'frozen', 'reveal', 'walkoff'].includes(
        phase,
      ) &&
      !paused
    )
      pause()
  }
}

let clock = -1,
  prevHint = '',
  acc = 0,
  then = performance.now()
function updateHUD() {
  const s = Math.ceil(w.left),
    p = view.project(w.me, 2.15)
  if (clock !== s && [5, 10, 20].includes(s) && !relaxed)
    speak(s + ' seconds left')
  clock = s
  $('seconds').textContent = relaxed ? '∞' : s + 's'
  document.querySelector('.heat')!.classList.toggle('cold', s <= 10)
  document.querySelector<HTMLElement>('.food')!.style.opacity = String(
    0.4 + (0.6 * w.left) / w.duration,
  )
  $('you').style.cssText =
    'left:' +
    p.x +
    'px;top:' +
    p.y +
    'px;opacity:' +
    (phase === 'street' &&
    (!w.started ||
      (marker === 99 && !w.me.walk) ||
      (marker > w.time && marker !== 99))
      ? 1
      : 0)
  if (marker === 99 && w.me.walk) marker = w.time + 0.6
  if (phase !== 'street') return
  const rival = $('rival')
  if (rival) {
    const point = view.project(w.others[2], 2.15)
    rival.hidden =
      w.time > 3.6 ||
      !!obstruction(w, w.others[2]) ||
      Math.hypot(point.x - p.x, point.y - p.y) < 80
    rival.style.left = point.x + 'px'
    rival.style.top = point.y + 'px'
  }
  const objective =
    w.night === 1 && w.people.every((p) => p.pose === 'wave')
      ? 'Let go, then press Look now!'
      : w.night === 2 && w.time > 3
        ? 'Rahul copies. Bunty follows. Aman steals your spot.'
        : objectives[w.night]
  if (!midnight && !daily && $('objective').textContent !== objective)
    $('objective').textContent = objective
  if (w.started && beat !== Math.floor(w.time * 6)) {
    beat = Math.floor(w.time * 6)
    rhythm(
      beat,
      w.me.pose === 'dance',
      w.night === 3 && (w.time % 8 < 3 || w.time % 8 > 7.4),
    )
  }
  const noise = Math.floor(w.time * 2)
  if (w.started && lastNoise !== noise) {
    lastNoise = noise
    if (noise % 18 === 15) notes([835, 937, 1052, 1070], 0.12, 'sine', 0.045)
    if (noise % 7 === 2) notes([1760, 0, 1890], 0.073, 'sine', 0.033)
  }
  const all = w.people.every((a) => a.pose === 'wave')
  const flash =
    w.time % 6 > 3.8 ? 'What happens if you stop?' : 'Sir, is this a flash mob?'
  let hint =
    w.night === 0
      ? 'Come into the light. Tell me what’s next to you.'
      : w.night === 1
        ? all
          ? flash
          : w.others.every((a) => a.pose === 'wave')
            ? 'Quick! Look now!'
            : w.time > 4
              ? 'What happens if you stop?'
              : 'I can see you. All twelve of you.'
        : w.night === 2
          ? [
              'Bro, just one bite.',
              'We ordered, right?',
              'I paid for the Wi-Fi that placed this order.',
              'My fork is already here.',
            ][Math.floor(w.time / 3) % 4]
          : parade(w) !== 99
            ? 'Baraat crossing → Wedding party on the move.'
            : 'Clear lane! Now’s your chance.'
  if (w.order) {
    const blocked = obstruction(w, w.me)
    const rule = w.rules[Math.floor(w.time / 3.6) % w.rules.length]
    hint = blocked
      ? retake[blocked]
      : (w.time < 3.6 && (daily ? dailyWarning(w.order) : tease(w.order))) ||
        rules[rule][1]
  }
  if (tip && marker > w.time) hint = tip
  else tip = ''
  if (!tip && w.night === 3 && w.time % 8 > 7.36) hint = 'Dhol incoming! →'
  if (!tip && !w.started && w.night === 0)
    hint = matchMedia('(pointer:coarse)').matches
      ? 'Tap the street to move.'
      : 'Tap to move or use WASD.'
  if (hint !== prevHint || !$('hint').innerHTML) {
    $('hint').innerHTML = message(
      tip ? '' : w.night === 2 ? 'Friend' : 'Ravi',
      hint,
    )
    prevHint = hint
  }
  for (const k of ['dance', 'up', 'wave'])
    $(k)?.setAttribute('aria-pressed', String(pose() === k))
  $('stick').firstElementChild!.setAttribute(
    'style',
    'transform:translate(' + jx * 48 + '%,' + jz * 48 + '%)',
  )
}
function run(now: number) {
  const dt = Math.min(0.15, (now - then) / 1000)
  then = now
  if (!paused && phase !== 'rider') {
    age += dt
    if (phase === 'walkoff' && age > 1.85) {
      change('lost')
      if (midnight && !midnight.lives) bankRun()
    }
    if (
      phase === 'asking' &&
      age > 2 &&
      $('thought').textContent !== thoughts(age - 2)
    )
      $('thought').textContent = thoughts(age - 2)
    if (phase === 'asking' && age > 8 && $('wait')) {
      $('wait').outerHTML = btn('switch', 'Stop waiting')
    } else if (phase === 'intro') {
      const line =
        age < 1.4
          ? message('Ravi', 'Sir, where are you?')
          : age < 2.8
            ? message('You', 'Bhaiya, black T-shirt.')
            : message(
                'Ravi',
                'Sir… engineering college hai.',
                'Sir… this is an engineering college.',
              )
      if ($('joke').innerHTML !== line) $('joke').innerHTML = line
      if (age > 3.68 && age - dt <= 3.68) cue('bark')
      if (age > 2.8 && !$('count')) {
        cue('whoosh')
        $('joke').insertAdjacentHTML(
          'beforebegin',
          '<div id="count">47 black T-shirts. One biryani.</div>',
        )
      }
      if (age > 5.8) change('street')
    } else if (phase === 'street') {
      acc += dt
      const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
      while (acc >= tick) {
        step(
          w,
          down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + jx,
          down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + jz,
          pose(),
          relaxed,
        )
        acc -= tick
        if (
          daily &&
          w.started &&
          w.left &&
          (!daily.revision || w.time - lastCheckpoint >= 0.5) &&
          !dailyReplay
        ) {
          checkpointDaily()
          if (!daily || phase !== 'street') break
        }
        if (!w.left) {
          midnight?.miss(failures, 0)
          finishOrder(false)
          if ((phase as Phase) === 'title') break
          change('walkoff')
          break
        }
      }
    } else if (
      phase === 'reveal' &&
      w.night === 3 &&
      labels.length === 1 &&
      labels[0] === shot.answer &&
      age > 2.7 &&
      age < 4.3
    ) {
      const box = document.querySelector('.verdict')!
      if (!box.querySelector('#rahul')) {
        box.innerHTML =
          '<div id="rahul">' +
          message('Rahul', 'Bro, just one bite?') +
          '</div>'
        notes([320, 220, 119], 0.19, 'triangle')
      }
    } else if (
      phase === 'reveal' &&
      age >
        (w.night === 3 && labels[0] === shot.answer && labels.length === 1
          ? 4.3
          : 2.65)
    )
      after()
    if (!['frozen', 'asking'].includes(phase)) {
      view.draw({
        phase,
        age,
        labels,
        shot,
        reduced,
        misses: failures,
        alternate,
      })
      if ($('seconds')) updateHUD()
    }
  } else if (phase === 'title') {
    // Keep the paused cover aligned when the device rotates in a menu.
    view.draw({ phase, age, labels, reduced, alternate })
  }
  requestAnimationFrame(run)
}
function fitKeyboard() {
  const v = window.visualViewport
  if (v) {
    main.style.setProperty('--visible', v.height + 'px')
    main.style.setProperty('--offset', v.offsetTop + 'px')
  }
}
visualViewport?.addEventListener('resize', fitKeyboard)
visualViewport?.addEventListener('scroll', fitKeyboard)
fitKeyboard()
onpagehide = () => {
  checkpointDaily()
  bankRun()
  voice.abort()
  request?.abort()
  cam.stop()
}
function recovery() {
  main.innerHTML =
    '<section class="ticket"><h2>The street didn’t load.</h2><p>Check your connection and try again.</p>' +
    btn('reload', 'Retry', 'RotateCcw', 'yellow') +
    '</section>'
  $('reload').onclick = () => location.reload()
}
canvas.addEventListener('contextlost', (e) => {
  e.preventDefault()
  paused = true
  cam.stop()
  modal.close()
  recovery()
})
async function boot() {
  try {
    const status = fetch('/api/status', { signal: AbortSignal.timeout(2500) })
      .then(async (r) => !r.ok || (await r.json()).vision !== false)
      .catch(() => true)
    await Promise.all([
      ready,
      document.fonts.load('400 26px Bangers'),
      document.fonts.load('700 18px "Comic Neue"'),
      document.fonts.load('700 24px Khand'),
      document.fonts.load('700 22px Kalam'),
    ])
    paper()
    view = makeWorld(canvas, w)
    view.draw({
      phase,
      age,
      labels,
      shot,
      reduced,
      misses: failures,
      alternate,
    })
    configured = await status
    if (location.hash === '#daily') {
      history.replaceState(null, '', location.pathname + location.search)
      openDaily()
    } else render()
    requestAnimationFrame(run)
  } catch (e) {
    console.error(e)
    recovery()
  }
}
boot()
