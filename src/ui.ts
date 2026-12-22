import {
  Mic,
  MapPin,
  Volume2,
  VolumeX,
  CircleHelp,
  Pause,
  Hand,
  PersonStanding,
  Music2,
  Camera,
  LocateFixed,
  Video,
  VideoOff,
  Send,
  RotateCcw,
  Clock3,
  Utensils,
  ReceiptText,
  ChevronRight,
  Play,
  Eye,
  ScanFace,
  Phone,
  ArrowRight,
  Flame,
  Move,
  MessageCircle,
} from 'lucide'
const icons = {
  Mic,
  MapPin,
  Volume2,
  VolumeX,
  CircleHelp,
  Pause,
  Hand,
  PersonStanding,
  Music2,
  Camera,
  LocateFixed,
  Video,
  VideoOff,
  Send,
  RotateCcw,
  Clock3,
  Utensils,
  ReceiptText,
  ChevronRight,
  Play,
  Eye,
  ScanFace,
  Phone,
  ArrowRight,
  Flame,
  Move,
  MessageCircle,
}
export function icon(name: keyof typeof icons) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name]
      .map(
        ([tag, props]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(props)
            .map(([key, val]) => key + '="' + val + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
export function btn(
  id: string,
  label: string,
  symbol?: keyof typeof icons,
  cls = '',
  key = '',
) {
  return (
    '<button type="button" class="' +
    cls +
    '" id="' +
    id +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    (symbol ? icon(symbol) : '') +
    '<span>' +
    label +
    '</span>' +
    (key ? '<kbd>' + key + '</kbd>' : '') +
    '</button>'
  )
}
export const samosa =
  '<svg viewBox="0 0 40 40" class="samosa" aria-hidden="true"><path d="M3 32Q1 28 6 23L16 6Q20 1 24 7L37 29Q39 36 31 36H9Z" stroke="#74371d" stroke-width="3" fill="#ffb52a"/><path d="M20 7L26 30 36 32 23 8" fill="#e26a17"/><path stroke="#ad4a19" stroke-width="3" d="M11 27h3m2-8h3m-1 11h3"/></svg>'
export const food =
  '<svg viewBox="0 0 44 44" class="food" aria-hidden="true"><path d="M11 16Q15 13 12 10T13 4M21 15Q25 12 22 9T23 2M31 16Q35 13 32 10T33 4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path fill="#ffedc4" d="M4 24Q9 16 16 19Q20 14 28 19Q36 17 40 24Z"/><path fill="#fc603f" d="M1 24H43L35 40H9Z"/><path stroke="#ffcb57" stroke-width="4" d="M5 29H39"/></svg>'
export function watchDinner(count: number) {
  return `<div class="looking"><h2>Ravi is looking…</h2><div id="wait">Heat paused</div></div>
  <p id="thought">No charge for waiting.</p>
  <div class="flylane">
  <span>Swat the flies! <b id="swats" aria-live="polite">× ${count}</b></span>${food}
  <button id="fly" type="button" aria-label="Swat the fly"><svg viewBox="0 0 56 46" aria-hidden="true">
  <g stroke="#15140f" stroke-width="2.3" fill="#ffefbd" stroke-linecap="round" stroke-linejoin="round">
  <path d="M22 21C1 25 0 1 12 4Q19 6 22 21M26 17C33 -6 51 7 42 15Q39 20 26 21"/>
  <path d="M26 32L19 37L20 41M30 34L27 40L31 43M13 31L8 35M13 27L4 27" fill="none"/>
  <path d="M36 20Q15 14 11 28Q24 40 39 30Z" fill="#222"/>
  <path d="M17 22L16 31M23 20L24 33" stroke="#fdb716"/>
  <circle cx="35" cy="25" r="8"/><circle cx="45" cy="24" r="7"/>
  <path d="M37 25L38 27M47 24L48 26" stroke-width="4"/>
  </g></svg><em>THWAP!</em></button></div>`
}
export const title = '<h1 class="sr">Bhaiya, Idhar!</h1>'
export function message(head: string, text: string, sub = '') {
  return (
    '<div class="speech"><strong>' +
    head +
    '</strong> ' +
    text +
    (sub ? '<small>' + sub + '</small>' : '') +
    '</div>'
  )
}
