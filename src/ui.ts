import {
  PhoneCall,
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
  PhoneCall,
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
export const title = `<h1 aria-label="Bhaiya, Idhar!"><span>Bhaiya,</span><span>Idhar!</span><i></i><b></b></h1>`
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
