import { build, MidnightRun, tactic, tease } from './madness'
import {
  briefing,
  invitation,
  nightHUD,
  nightTicket,
  nightSuggestions,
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
import './menu.css'
import './midnight.css'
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
import { btn, icon, food, samosa, title, message, watchDinner } from './ui'

type Phase =
  | 'title'
  | 'briefing'
  | 'intro'
  | 'street'
  | 'frozen'
  | 'asking'
  | 'error'
  | 'reveal'
  | 'won'
  | 'walkoff'
  | 'lost'
  | 'receipt'
const $ = (id: string) => document.getElementById(id)!
const canvas = document.querySelector('canvas')!,
  main = document.querySelector('main')!,
  modal = document.querySelector('dialog')!
const get = (key: string) => {
  try {
    return localStorage.getItem('bhaiya:' + key)
  } catch {
    return null
  }
}
const save = (key: string, v: string) => {
  try {
    localStorage.setItem('bhaiya:' + key, v)
  } catch {}
}
let muted = get('mute') === 'true',
  toggle = get('toggle') === 'true',
  relaxed = get('relax') === 'true',
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let phase: Phase = 'title',
  configured = false,
  practice = false,
  solo = false,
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
const mode = () => (practice ? 'Local practice' : 'AI vision')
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
  if (midnight && midnight.completed > record(practice))
    save(recordKey(practice), String(midnight.completed))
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
  if (midnight) return nightSuggestions(shot, w)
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
  const frozen = ['frozen', 'asking', 'error', 'reveal'].includes(phase)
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
  const name = solo ? 'Practice' : 'Night ' + (w.night + 1) + ' / 4'
  const order = midnight
    ? nightHUD(midnight)
    : `<div class="order"><strong>${name}</strong> <span>${names[w.night]}</span><small id="objective">${objectives[w.night]}</small></div>`
  return `<header>${order}<div class="heat">${food}<div><b id="seconds"></b><div id="pips" aria-label="${3 - failures} clues left">${'●'.repeat(3 - failures)}${'○'.repeat(failures)}</div></div></div>${tools()}</header>`
}
function render() {
  document.body.className =
    phase + (midnight ? ' madness' : '') + (reduced ? ' reduced' : '')
  let html = ''
  if (phase === 'title') {
    html = `<header><div class="loc">${icon('MapPin')} Hostel Gate 3 <i></i> 11:47 PM</div>${tools()}</header>
 <section class="start">${title}<div class="caller">Ravi is calling…</div>
 ${btn('answer', 'Answer call', 'Phone', 'yellow')}
 ${unlocked ? invitation : '<p>Get spotted before your biryani gets cold.</p>'}</section>
 <footer><span id="mode">${mode()}</span>${btn('practice', 'Practice copycats', 'Play', 'link')}</footer>`
  } else if (phase === 'briefing' && midnight) {
    html = briefing(midnight, configured, relaxed, record)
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
      html += `${midnight && tease(midnight.order) ? '<div class="marker" id="rival">Rahul!</div>' : ''}<section class="dock">
 <div class="utility">${btn('find', 'Find me', 'LocateFixed', '', 'R')}${w.rules.includes('silent') ? '' : btn('cam', cam.active ? 'Camera off' : 'Use camera', cam.active ? 'VideoOff' : 'Video')}</div>
 <div id="stick" aria-label="Drag to move"><div>${icon('Move')}</div></div>
 ${w.rules.includes('silent') ? '<div class="quiet">Silent Hostel · Move only</div>' : `<div class="actions"><small>${toggle ? 'Tap to toggle' : 'Hold a pose'}</small>${btn('wave', 'Wave', undefined, '', 'Space')}${btn('up', 'Hands up', undefined, '', 'E')}${btn('dance', 'Dance', undefined, '', 'Q')}</div>`}
 ${btn('look', 'Look now!', 'Camera', 'yellow', 'F')}</section><div id="walk">WASD / arrows · Tap the street to move</div>`
    else
      html += `<div class="verdict">${labels.length === 1 && labels[0] !== shot.answer ? '<img id="review" alt="Ravi’s original shot">' : ''}${message(mode() + ' · ' + labels.length + ' match' + (labels.length === 1 ? '' : 'es'), result, last)}</div>`
  } else if (['frozen', 'asking', 'error'].includes(phase)) {
    html = `<div class="photoTop"><b>${icon('ScanFace')} Ravi sees this moment</b>${smallBtn('describe', 'Describe scene', 'Eye')}${tools()}</div>
 <div class="photo"><img id="shot" alt="Ravi’s exact frozen view, with letter tags" /></div>
 <section class="composer">
 <div class="note">${mode()} · ${phase === 'asking' ? '<q id="askingClue"></q>' : w.rules.includes('network') ? '<strong id="wordCount"></strong>' : 'Describe the person, not the letter.'}</div>
 <div id="notice" role="status"></div>
 ${
   phase === 'asking'
     ? watchDinner(swats)
     : phase === 'error'
       ? '<p>AI unavailable. Your shot and heat are safe.' +
         (midnight ? ' Switching makes this whole run local.' : '') +
         '</p><div class="row">' +
         btn('retake', 'Retake') +
         btn('local', 'Continue locally') +
         btn('retryAI', 'Retry AI', 'RotateCcw', 'yellow') +
         '</div>'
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
 <small>${practice ? 'Local matching.' : 'Clue and game image go to external AI. Omit personal details.'} ${voice.available && phase === 'frozen' ? 'Tap or hold the mic. Your browser may send audio to its speech service.' : ''}</small></section>`
  } else if (midnight) {
    html = nightTicket(
      midnight,
      phase === 'won',
      mode() + ' · ' + (relaxed ? 'No timer' : 'Timed'),
      record(practice),
      swats,
      failures,
      !w.left,
    )
  } else {
    const receipt = phase === 'receipt',
      won = phase === 'won',
      end = receipt || (solo && won)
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
         '</b></div><div>' +
         (solo ? 'Practice score' : 'Total samosas') +
         '<b>' +
         score() +
         ' / ' +
         (solo ? 3 : 12) +
         '</b></div>'
       : '<b>Try this</b><p>' + objectives[w.night] + '</p>'
 }</div>
 ${receipt ? invitation : ''}
 ${end ? btn('again', solo ? 'Replay copycats' : 'Play again', 'RotateCcw', 'yellow') + btn(solo ? 'restart' : 'practice', solo ? 'Start campaign' : 'Replay copycats', 'Play', 'link') : won ? btn('next', 'Next night  ·  #' + (4748 + w.night), 'ArrowRight', 'yellow') : btn('retry', 'Try again', 'RotateCcw', 'yellow') + btn('restart', 'Restart run', undefined, 'link')}
 ${btn('home', 'Back to gate', undefined, 'link')}</section>`
  }
  main.innerHTML = html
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
  if (['won', 'lost', 'receipt', 'briefing'].includes(phase)) {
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
  w = midnight ? build(midnight.order, tall) : create(n, tall)
  if (w.rules.includes('silent')) cam.stop()
  view = makeWorld(canvas, w)
  marker = 99
  beat = -1
  lastNoise = -1
  tip = ''
  last = ''
  draft = ''
  failures = 0
  labels = []
  change(intro ? 'intro' : 'street')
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
function begin(copy = false, intro = false, endless = false) {
  midnight = endless
    ? new MidnightRun(crypto.getRandomValues(new Uint32Array(1))[0])
    : undefined
  solo = copy
  practice = copy || !configured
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
  } else if (copy) round(1)
  else round(0, intro)
}
function home() {
  bankRun()
  cam.stop()
  begin(false)
  change('title')
}
function freeze() {
  if (phase !== 'street') return
  w.started = true
  view.draw({ phase, age, labels, shot, reduced, misses: failures })
  try {
    shot = view.capture()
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
function resolve(matches: string[]) {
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
  result =
    won && midnight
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
      (midnight ? 4750 + midnight.completed : 4747 + w.night) +
      ' · Handing over the biryani…'
    : (relaxed ? '' : '−' + loss + 's · ') +
      (3 - failures) +
      (failures === 2 ? ' clue left' : ' clues left')
  speak(result + ' ' + last)
  cue(won ? 'handoff' : 'miss')
  change('reveal')
  if (dictated && !muted) voice.reply(result)
}
async function submit(forceLocal = false) {
  if (!['frozen', 'error'].includes(phase)) return
  if ($('send')?.hasAttribute('disabled')) return
  draft = draft.trim()
  if (!checkWords()) return
  if (!descriptive(draft)) {
    $('notice').textContent =
      'Describe a gesture or a landmark. No letters or instructions.'
    return
  }
  if (forceLocal) practice = true
  if (practice) {
    const list = local(draft, shot.people, shot.props)
    if (list === null) {
      change('frozen')
      $('notice').textContent =
        'Try a quick clue. Local practice knows poses and landmarks.'
      return
    }
    resolve(list)
    return
  }
  change('asking')
  const controller = (request = new AbortController())
  const requestId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join(
      '-',
    ),
    allowedLabels = shot.people.map((p) => p.label).sort()
  const timer = setTimeout(() => controller.abort(), 26000)
  let done = () => change('error')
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
     <div class="menuActions">${title ? '' : btn('home', 'Back to gate', undefined, 'link')}${btn('resume', title ? 'Got it' : 'Resume', 'Play', 'yellow')}</div>`)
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
  } else if (phase === 'street' || phase === 'title') render()
  else if (phase === 'frozen') render()
}
modal.oncancel = (e) => {
  e.preventDefault()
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
  relaxed = ($('relax') as HTMLInputElement).checked
  save('relax', String(relaxed))
  reduced = ($('reduce') as HTMLInputElement).checked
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
  switch (id) {
    case 'midnight':
    case 'againRun':
      if (unlocked) begin(false, false, true)
      break
    case 'startLocal':
    case 'startRun':
      practice = id === 'startLocal' || !configured
      round(-1)
      break
    case 'continueRun':
      midnight!.next()
      round(-1)
      break
    case 'answer':
      begin(false, true)
      break
    case 'skip':
      change('street')
      break
    case 'practice':
      begin(true)
      break
    case 'again':
      begin(solo)
      break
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
      change('error')
      break
    case 'local':
      submit(true)
      break
    case 'retryAI':
      submit()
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
    if (phase === 'briefing') home()
    else if (phase === 'frozen' || phase === 'error') change('street')
    else pause()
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
    begin(false, true)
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
  if (document.hidden && phase !== 'title' && !paused) pause()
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
  if (!midnight && $('objective').textContent !== objective)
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
  if (midnight) {
    const blocked = obstruction(w, w.me)
    const rule = w.rules[Math.floor(w.time / 3.6) % w.rules.length]
    hint = blocked
      ? retake[blocked]
      : (w.time < 3.6 && tease(midnight.order)) || rules[rule][1]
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
  if (!paused) {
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
        if (!w.left) {
          midnight?.miss(failures, 0)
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
    if (!['frozen', 'asking', 'error'].includes(phase)) {
      view.draw({ phase, age, labels, shot, reduced, misses: failures })
      if ($('seconds')) updateHUD()
    }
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
      .then((r) => r.json())
      .catch(() => ({ vision: false }))
    await Promise.all([
      ready,
      document.fonts.load('400 26px Bangers'),
      document.fonts.load('700 18px "Comic Neue"'),
      document.fonts.load('700 24px Khand'),
      document.fonts.load('700 22px Kalam'),
    ])
    paper()
    view = makeWorld(canvas, w)
    view.draw({ phase, age, labels, shot, reduced, misses: failures })
    configured = (await status).vision
    practice = !configured
    render()
    requestAnimationFrame(run)
  } catch (e) {
    console.error(e)
    recovery()
  }
}
boot()
