import { portrait, stamp, type Stamp } from './panels'
import {
  Trophy,
  Award,
  ShoppingBag,
  Copy,
  Share2,
  Check,
  Lock,
  X,
  MoonStar,
  Mic,
  MapPin,
  VideoOff,
  Send,
  RotateCcw,
  ReceiptText,
  ChevronRight,
  Eye,
  ScanFace,
  ArrowRight,
  ArrowLeft,
  Move,
} from 'lucide'
const icons = {
  Trophy,
  Award,
  ShoppingBag,
  Copy,
  Share2,
  Check,
  Lock,
  X,
  MoonStar,
  Mic,
  MapPin,
  VideoOff,
  Send,
  RotateCcw,
  ReceiptText,
  ChevronRight,
  Eye,
  ScanFace,
  ArrowRight,
  ArrowLeft,
  Move,
}
type SymbolName = keyof typeof icons | Stamp
function drawn(name: SymbolName): name is Stamp {
  return !(name in icons)
}
export function icon(name: SymbolName) {
  if (drawn(name)) return stamp(name)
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
  symbol?: SymbolName,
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
    (['up', 'wave', 'dance'].includes(id)
      ? portrait(id)
      : symbol
        ? icon(symbol)
        : '') +
    '<span>' +
    label +
    '</span>' +
    (key ? '<kbd>' + key + '</kbd>' : '') +
    '</button>'
  )
}
export const samosa =
  '<svg viewBox="0 0 40 40" class="samosa" aria-hidden="true"><path d="M3 32Q1 28 6 23L16 6Q20 1 24 7L37 29Q39 36 31 36H9Z" stroke="#74371d" stroke-width="3" fill="#ffb52a"/><path d="M20 7L26 30 36 32 23 8" fill="#e26a17"/><path stroke="#ad4a19" stroke-width="3" d="M11 27h3m2-8h3m-1 11h3"/></svg>'
export const food = `<svg viewBox="-2 -4 60 57" class="food" aria-hidden="true">
<g stroke="#131410" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6">
<path fill="none" stroke="#fff2c4" stroke-width="3.3" d="M16 13C23 9 10 8 17 2M28 11C34 6 22 6 29 -2M39 13C45 9 34 6 41 2"/>
<path fill="#ffcf47" d="M5 30Q3 21 11 21Q12 15 19 17Q21 10 30 15Q37 11 40 18Q46 16 46 22Q55 21 52 31Z"/>
<path fill="#fff2c4" d="M14 24L16 21M21 24L24 24M27 18L30 19M33 23L36 21M43 26L45 25"/>
<path fill="#ee3717" d="M2 28Q27 32 54 27L48 40L39 48L18 49L9 42Z"/>
<path stroke="#ffd876" stroke-width="3" d="M9 35Q27 39 48 34"/>
<path fill="#131410" d="M43 39L37 45L22 46Z"/>
</g></svg>`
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
