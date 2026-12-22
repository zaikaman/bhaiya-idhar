import { btn, icon, samosa, title } from './ui'
import { preview } from './midnightUI'
import {
  profile,
  rank,
  ranks,
  badges,
  items,
  type Item,
  type Badge,
} from './progress'
import {
  active,
  challenge,
  dailyMode,
  sum,
  today,
  saved,
  type Daily,
} from './daily'
import { rules, type Order } from './rules'
import { questions } from './caller'
import { followups, type Call } from './rider'
import { volatile } from './storage'

const back = btn('home', 'Back to gate', 'ArrowLeft', 'link')
export function gate(tools: string) {
  const cover = profile().menu
  const art = cover === 'sunrise' ? 'daily' : cover === 'chase' ? 'midnight' : ''
  return `${art ? '<img alt="" class="variant" src="/' + art + '.webp">' : ''}
 <section class="start">${title}
 <div class="caller">Ravi is calling…</div>
 ${btn('answer', 'Answer call', 'Phone', 'yellow')}
 <button id="gameMenu" aria-haspopup="dialog">${icon('Menu')} Game menu</button>
 </section>
 <header>${tools}</header>`
}
export function gameMenu(unlocked: boolean, live: boolean) {
  const p = profile(),
    d = active()
  const dailyStatus = !d
    ? 'Ten pickups a day'
    : d.scores.length === 10
      ? sum(d.scores) + '/30 · Results'
      : 'Resume pickup #' + (d.scores.length + 1)
  return `<div class="menuHeading"><h2 id="menuTitle">Game menu</h2>
 ${btn('closeMenu', 'Close menu', 'X', 'circle')}</div>
 <div class="editions">
 <button id="story"><img src="/cover.webp" alt=""><span>Story mode<small>Four nights${live ? ' · AI vision' : ''}</small></span></button>
 <button id="daily"><img src="/daily.webp" alt=""><span>Daily 10<small>${dailyStatus}</small></span></button>
 <button id="ravi"><img src="/ravi.webp" alt=""><span>Play as Ravi<small>Find the caller</small></span></button>
 <button id="midnight" ${unlocked ? '' : 'disabled'}><img src="/midnight.webp" alt=""><span>Midnight Madness<small>${unlocked ? 'Endless pickups' : icon('Lock') + ' Finish Night 4 to unlock'}</small></span></button>
 </div>
 <button id="locker" aria-label="Rewards and shop, ${rank(p.best)}, ${p.balance} samosas">${icon('Trophy')} Rewards &amp; shop <span>${samosa} ${p.balance}</span></button>`
}
export type AlbumTab = 'badges' | 'ranks' | 'shop'
export function locker(tab: AlbumTab) {
  const p = profile()
  const next = ranks.find(([n]) => p.best < n)
  const prevGoal = [...ranks].reverse().find(([n]) => p.best >= n)?.[0] ?? 0
  const pct = next
    ? Math.max(
        6,
        Math.min(100, Math.round(((p.best - prevGoal) / (next[0] - prevGoal)) * 100)),
      )
    : 100
  const list = (kind: string) =>
    (Object.keys(items) as Item[])
      .filter((id) => items[id][1] === kind)
      .map((id) => {
        const [name, type, cost] = items[id],
          owned = p.owned.includes(id),
          on = p[type] === id
        const art =
          id === 'original' ? 'cover' : id === 'sunrise' ? 'daily' : 'midnight'
        return `<button class="sample" id="item-${id}" aria-pressed="${on}" ${!owned && cost > p.balance ? 'disabled' : ''}>
 ${kind === 'menu' ? '<img src="/' + art + '.webp" alt="">' : '<span class="stub ' + id + '">Gate 3<br>₹180</span>'}
 <b>${name}</b><small>${on ? icon('Check') + ' Equipped' : owned ? 'Equip' : 'Buy · ' + cost + samosa}</small></button>`
      })
      .join('')
  const body =
    tab === 'shop'
      ? `<p>Spend samosas to buy and equip. Your photos stay the same.</p>
 <h3>Receipt designs</h3><div class="samples">${list('receipt')}</div><h3>Menu artwork</h3><div class="samples">${list('menu')}</div>`
      : tab === 'ranks'
        ? `<p>${next ? next[0] - p.best + ' more in one run for ' + next[1] + '.' : 'You’re on Ravi’s speed dial!'}</p>
 <div class="rankList">${ranks
   .map(([n, r]) => {
     const reached = p.best >= n
     const current = reached && rank(p.best) === r
     return `<div class="rankRow${reached ? ' reached' : ''}${current ? ' isCurrent' : ''}"><b class="rankGoal">${n}</b><span class="rankName">${r}${current ? '<em class="rankNow">Now</em>' : ''}</span><span class="rankMark" aria-label="${reached ? 'Earned' : 'Locked'}">${reached ? icon('Check') : ''}</span></div>`
   })
   .join('')}</div>`
        : `<div class="rankBar"><div class="rankBarText"><span>${next ? 'Next: <b>' + next[1] + '</b>' : '<b>Top rank reached!</b>'}</span><span>${next ? p.best + ' / ' + next[0] : p.best + ' delivered'}</span></div><div class="rankTrack" aria-hidden="true"><i style="width:${pct}%"></i></div></div>
 <div class="honours">${(Object.keys(badges) as Badge[]).map((id) => `<div class="${p.badges.includes(id) ? 'earned' : ''}"><span aria-label="${p.badges.includes(id) ? 'Earned' : 'Locked'}">${icon(p.badges.includes(id) ? 'Check' : 'Lock')}</span><div><b>${badges[id][0]}</b><small>${badges[id][1]}</small></div></div>`).join('')}</div>`
  return `<section class="album"><div class="albumHead"><img src="/dance.webp" alt=""><div><h2>${rank(p.best)}</h2>
 Best run · ${p.best} delivered</div><b aria-label="${p.balance} samosas">${samosa} ${p.balance}</b></div>
 <nav>${btn('badges', 'Achievements', 'Trophy', tab === 'badges' ? 'current' : '')}${btn('ranks', 'Ranks', 'Award', tab === 'ranks' ? 'current' : '')}${btn('shop', 'Shop', 'ShoppingBag', tab === 'shop' ? 'current' : '')}</nav>
 ${body}
 <div role="status" id="purchase"></div>${volatile() ? '<p>Storage unavailable. Rewards last until reload.</p>' : ''}${back}</section>`
}
const clock = (relaxed: boolean) => (relaxed ? 'Untimed' : 'Timed')
const start = (id: string, label: string) =>
  `${btn(id + 'Start', label, 'Play', 'yellow')}<div>${back}</div>`
export function dailyBrief(d: Daily, order: Order) {
  const resume = !!d.revision
  return `<section class="special"><div class="cover"><img src="/daily.webp" alt="Biscuit leaps for a flying samosa."><h2>Daily <span>10!</span></h2></div>
 <div class="briefing"><h3>${resume ? sum(d.scores) + '/30 samosas · ' + d.scores.length + ' done' : 'Ten pickups. One shot at 30.'}</h3>
 <p>Win on clue one, two or three for 3, 2 or 1 samosas. Three misses or cold rice score zero. Only your first run counts. Unlimited practice follows.</p>
 ${preview(order, true)}
 <small>${challenge(d.day)} · ${clock(d.relaxed)} · New at 00:00 UTC</small>
 <small>${volatile() ? 'Storage unavailable. Reloading loses progress.' : 'Saved in this browser from your first move.'}</small>
 ${start('daily', resume ? 'Resume' : 'Start')}</div></section>`
}
export function dailyAside(d: Daily) {
  return `<aside class="stampBook"><h3>Order book</h3>${d.day}<div>${Array.from({ length: 10 }, (_, i) => `<b class="${d.scores[i] !== undefined ? 'filled' : ''}">${d.scores[i] === undefined ? i + 1 : d.scores[i] === 0 ? '×' : samosa.repeat(d.scores[i])}</b>`).join('')}</div></aside>`
}
export function dailyHUD(d: Daily, order: Order, replay: boolean) {
  return `<div class="nightHUD dailyHUD"><div>${replay ? 'Practice' : 'Daily'} <b>${order.number}/10</b><span>${sum(d.scores)}/30</span></div><div class="mix">${order.rules.map((id) => rules[id][0]).join(' + ')}</div></div>`
}
export function dailyTicket(
  d: Daily,
  next: Order | undefined,
  replay: boolean,
) {
  const pts = d.scores.at(-1)!,
    score = sum(d.scores)
  const headline = next
    ? ['Rahul ate it!', 'By a whisker!', 'Second time lucky!', 'First clue!'][
        pts
      ]
    : score === 30
      ? 'Perfect ten!'
      : score >= 20
        ? 'Feast secured!'
        : 'Shift over!'
  const recorded = saved(d.day)
  return `<section class="ticket dailySlip"><div class="slip">Daily 10 · ${replay ? 'Practice' : next ? 'Pickup ' + d.scores.length : 'Official score'}</div>
 <strong>${challenge(d.day)}<br>${dailyMode(d)}</strong><h2>${headline}</h2>
 <div class="strip">${Array.from({ length: 10 }, (_, i) => `<span aria-label="Pickup ${i + 1}">${d.scores[i] ?? '·'}</span>`).join('')}</div>
 <div class="bill"><div>${next ? 'This order' : 'Delivered'}<b>${next ? '+' + pts + samosa : d.scores.filter(Boolean).length + ' / 10'}</b></div>
 <div class="total">${replay ? 'Practice' : 'Samosas'} <b>${score} / 30</b></div>
 ${replay && recorded ? '<div>Official score <b>' + sum(recorded.scores) + ' / 30</b></div>' : ''}</div>
 ${
   next
     ? preview(next, true) +
       btn('dailyNext', 'Next pickup', 'ArrowRight', 'yellow')
     : replay
       ? btn('official', 'View official score', 'ReceiptText', 'yellow')
       : `<div class="shareBox"><p id="sharePreview"></p>
 ${d.bestClue ? '<label><input type="checkbox" id="include"> Include my best clue</label>' : ''}
 <div>${typeof navigator.share === 'function' ? btn('share', 'Share', 'Share2') : ''}${btn('copy', 'Copy score', 'Copy')}</div><small id="copied" role="status"></small></div>`
 }
 ${!next && !replay ? btn('dailyPractice', 'Play for practice', 'RotateCcw', 'yellow') : ''}
 <div class="ticketLinks">${!next && replay ? btn('dailyPractice', 'Practice again', 'RotateCcw', 'link') : ''}${!next && d.day !== today() ? btn('daily', 'Today’s Daily', 'ArrowRight', 'link') : ''}${back}</div></section>`
}

export function riderBrief(live: boolean) {
  return `<section class="special"><div class="cover riderArt"><img src="/ravi.webp" alt=""><h2>Play as <span>Ravi!</span></h2></div>
 <div class="briefing"><h3>Twelve shirts. Who ordered?</h3>
 <p>Work a three-call shift. Ask up to two questions, then tap a student or press A–L and confirm the handoff.</p>
 <div class="forecast"><b>Watch their hands!</b> Ask for a wave. On later calls, friends copy the move. Check the row before you deliver.</div>
 <small>Earn 3 samosas for a quick catch, 2 if you ask twice. No timer.</small>
 ${live ? '<small>AI receives a scene fact and your chosen question.</small>' : ''}
 ${start('rider', 'Start')}</div></section>`
}

export function riderScreen(c: Call, photo: string, scores: number[]) {
  const { labels, marks, pic, tags } = c.layout
  const message = c.conversation.at(-1)
  const done = c.delivered
  const buttons = labels
    .map((letter, i) => {
      const selected = c.selected === letter
      const info = c.describe(c.world.people[i])
      const state =
        done && letter === c.answer
          ? 'correct'
          : selected
            ? done
              ? 'wrong'
              : 'picked'
            : ''
      return `<button id="pick-${letter}" class="person ${state}" aria-label="${letter}, ${info.pose}, ${info.row}, ${info.place}" aria-pressed="${selected}" ${done || c.pending ? 'disabled' : ''}
 style="left:${(marks[i].x / pic.width) * 100}%;top:${(marks[i].y / pic.height) * 100}%"><b style="--dx:${((tags[i].x - marks[i].x) * 100) / pic.width}cqw">${state === 'correct' ? '✓ ' : state === 'wrong' ? '× ' : ''}${letter}</b></button>`
    })
    .join('')
  const asks = followups
    .map(
      (q) =>
        `<button id="ask-${q}" ${c.canAsk(q) ? '' : 'disabled'}>${['wave', 'up', 'dance'].includes(q) ? '<img src="/' + q + '.webp" alt="">' : ''}${questions[q]}</button>`,
    )
    .join('')
  const latest = message ? message.line : ''
  const outcome = c.points ? 'Handoff! +' + c.points : 'Wrong shirt!'
  const line = done
    ? c.points
      ? '“That’s me! Extra raita bhi hai?”'
      : 'You chose ' +
        c.selected +
        '. ' +
        c.answer +
        ' was waiting ' +
        c.describe(c.target).row +
        '.'
    : c.pending
      ? 'Hello? Can you hear me?'
      : latest
  return `<section class="shift">
 <div class="shiftHead"><h2>Ravi’s shift <span>${c.number}/3</span></h2><b>${samosa}${sum(scores)}/9</b>
 <span>${!c.pending && c.localReply ? 'Local' : 'AI call'}</span>${btn('home', 'Back to gate', 'X', 'circle')}</div>
 <div class="photoArea"><div class="lineup ${c.world.tall ? 'vertical' : ''}" style="--ratio:${pic.width / pic.height}"><img src="${photo}" alt="Hostel pickup lane">${buttons}</div></div>
 <div class="phoneCall">
 <div class="callerPanel" role="status"><b>${done ? outcome : c.personality}</b> ${line}</div>
 ${
   done
     ? `<p>${c.number === 3 ? sum(scores) + '/9 samosas · ' + scores.filter(Boolean).length + ' delivered' : c.number + ' copycat' + (c.number === 1 ? '' : 's') + ' on the next call!'}</p>
 ${btn('nextCall', c.number === 3 ? 'Another shift' : 'Next caller', 'Phone', 'yellow')}`
     : c.pending
       ? ''
       : `${
           c.conversation.length > 2
             ? '<p class="earlier">' +
               c.conversation
                 .slice(1, -1)
                 .map((m) => 'Earlier · ' + m.line)
                 .join(' ') +
               '</p>'
             : ''
         }
 <p>${c.left ? c.left + ' question' + (c.left > 1 ? 's' : '') + ' left · ' + (c.number === 1 ? 'Watch for a move' : 'Look out for copycats') : 'No more questions. Make your pick!'}</p>
 ${c.left ? '<div class="askGrid">' + asks + '</div>' : ''}
 ${btn('deliver', c.selected ? 'Deliver to ' + c.selected : 'Pick a student · A–L', 'Check', 'yellow').replace('<button', c.selected ? '<button' : '<button disabled')}`
 }
 </div></section>`
}
