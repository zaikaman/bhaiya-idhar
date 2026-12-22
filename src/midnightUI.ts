import { btn, samosa } from './ui'
import { tease, type MidnightRun } from './madness'
import { rules, type Order } from './rules'
import { gap, type World } from './game'
import type { Scene } from './scene'

export const invitation = btn(
  'midnight',
  'Midnight Madness',
  'MoonStar',
  'midnight',
)
const hearts = (n: number) =>
  `<span class="lives" role="img" aria-label="${n} ${n === 1 ? 'life' : 'lives'} left">${[0, 1, 2].map((i) => `<svg aria-hidden="true" viewBox="0 0 32 30"><path d="M16 28L4 16C-4 7 7 -3 16 6C26 -4 36 8 28 16Z" fill="${i < n ? '#f33c14' : '#333743'}" stroke="#ffefc6" stroke-width="2"/>${i < n ? '<path d="M6 12Q5 7 10 7" fill="none" stroke="white" stroke-width="2.5"/>' : '<path stroke="#ffefc6" stroke-width="2" d="M12 10L20 18M12 18L20 10"/>'}</svg>`).join('')}</span>`

const mix = (order: Order) => order.rules.map((id) => rules[id][0]).join(' + ')
export function dailyWarning(order: Order) {
  const m = order.memory
  if (m?.side) return 'Rahul’s guarding the ' + m.side + ' edge!'
  if (m?.landmark) return 'Rahul’s at the ' + m.landmark + '. Watch his hands!'
  return ''
}
export const preview = (
  order: Order,
  daily = false,
) => `<div class="forecast"><b>${order.number % 5 === 0 ? 'Rush hour! ' : ''}Pickup #${order.number}</b>
${order.rules.map((id) => `<p><strong>${rules[id][0]}</strong> ${rules[id][1]}</p>`).join('')}
${(daily ? dailyWarning(order) : tease(order)) ? `<p class="quip">“${daily ? dailyWarning(order) : tease(order)}”</p>` : ''}</div>`

export function briefing(
  run: MidnightRun,
  live: boolean,
  relaxed: boolean,
  record: (local: boolean) => number,
) {
  return `<section class="special">
    <div class="cover"><img src="/midnight.webp" alt="Ravi races a hungry hostel crowd and a dog through the monsoon."><h2>Midnight <span>Madness!</span></h2></div>
    <div class="briefing">
    <h3>${hearts(3)} How long can you last?</h3>
    <p>Three misses or cold rice cost a life. Five pickups in a row on clue one earn a life back. Watch out, Rahul learns your tricks.</p>
    ${preview(run.order)}
    <small>${relaxed ? 'No timer' : 'Timed'} · Best deliveries · ${live ? 'AI ' + record(false) + ' / ' : ''}Local ${record(true)}</small>
    ${btn('startRun', live ? 'Start with AI' : 'Start locally', 'Play', 'yellow')}
    <div>${live ? btn('startLocal', 'Play locally', undefined, 'link') : ''}${btn('home', 'Back to gate', undefined, 'link')}</div>
    </div></section>`
}
export function nightHUD(run: MidnightRun) {
  return `<div class="nightHUD"><div>${hearts(run.lives)}<b>${run.completed} delivered</b><span aria-label="${run.streak} of 5 first-clue wins">Streak ${run.streak}/5</span></div>
    <div class="mix"><b>#${run.order.number}</b> ${mix(run.order)}</div></div>`
}
export function nightTicket(
  run: MidnightRun,
  won: boolean,
  mode: string,
  record: number,
  swats: number,
  failures: number,
  cold: boolean,
) {
  const over = run.lives === 0
  const headline = over
    ? 'Shift over!'
    : run.restored
      ? 'One life back!'
      : won
        ? failures
          ? 'Biryani secured!'
          : 'First clue!'
        : cold
          ? 'Cold rice!'
          : 'Rahul got it!'
  const perfect = {
    copy: 'Eleven photocopies. One original.',
    parking: 'Ravi found you. The parking guy is still looking.',
    dog: 'Biscuit gets a five-star rating. And a biscuit.',
    rahul: 'Rahul brought a spoon. You brought a better plan.',
    network: 'Four bars of hunger. One bar of signal.',
    closed: 'Gate shut. Tiffin open.',
    silent: 'Even the warden whispered “wah”.',
    rain: 'Wet socks. Dry biryani. Fair trade.',
    party: 'Twelve dance auditions. One dinner break.',
    auto: 'The auto wanted ₹300 for that crossing.',
    friends: 'Two best friends. One suspiciously small spoon.',
    power: 'No electricity bill. Still a delivery charge.',
  }[run.order.rules[0]]
  const line = over
    ? 'Ravi’s gone home. Rahul’s still ordering.'
    : won
      ? run.restored
        ? 'Five clean pickups. Extra raita, extra life.'
        : run.order.number % 5 === 0
          ? 'Rush hour cleared. The warden wants your autograph.'
          : failures
            ? 'Close call. The spoon was already in his hand.'
            : perfect
      : 'One life lost. Same pickup, fresh crowd.'
  return `<section class="ticket midnightTicket">
    <div class="summary"><div class="slip">Midnight Madness</div>
    <strong>${mode}</strong>
    <h2>${headline}</h2><p>${line}</p>
    <div class="bill">
    <div>${hearts(run.lives)} <b>${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left</b></div>
    <div>Deliveries <b>${run.completed}</b></div>
    <div>Samosas ${won ? '<b>' + samosa.repeat(3 - failures) + '</b>' : ''}<b>${run.points} total</b></div>
    ${
      over
        ? `<div>Fly discount <b>−₹${swats}</b></div><div class="total">Personal best <b>${Math.max(record, run.completed)}</b></div>${run.completed > record ? '<p class="stamp">New record!</p>' : ''}`
        : `<div>First-clue streak <b>${run.streak} / 5</b></div>`
    }
    </div>
    </div><div class="upNext">${over ? '<img src="/midnight.webp" alt="">' : preview(run.preview())}
    ${over ? btn('againRun', 'One more run', 'RotateCcw', 'yellow') : btn('continueRun', won ? 'Next pickup' : 'Try a new crowd', 'ArrowRight', 'yellow')}
    ${btn('home', 'Back to gate', undefined, 'link')}</div></section>`
}

export function nightSuggestions(scene: Scene, w: World) {
  const me = scene.people.find((p) => p.label === scene.answer)!
  const place = scene.props
    .filter((l) => gap(me, l) <= 1.8)
    .sort((a, b) => gap(me, a) - gap(me, b))[0]
  const landmark =
    place?.name ?? (w.rules.includes('dog') ? 'hostel dog' : 'yellow scooter')
  if (w.rules.includes('silent'))
    return ['Near ' + landmark, 'Far left', 'Far right']
  const pose = {
    up: 'Hands up',
    wave: 'Waving',
    dance: 'Dancing',
    idle: 'Hands down',
  }[me.pose]
  return [pose, 'Near ' + landmark, pose + ' by ' + landmark.split(' ').at(-1)]
}
