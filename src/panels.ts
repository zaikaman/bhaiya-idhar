import { sheet, stock } from './street'

export function portrait(pose: string) {
  return `<img class="portrait" alt="" draggable="false" src="/${pose}.webp">`
}
export function paper() {
  const c = sheet(256, 256)
  c.globalAlpha = 0.37
  c.drawImage(stock(), 0, 0)
  document.documentElement.style.setProperty(
    '--grain',
    'url(' + c.canvas.toDataURL() + ')',
  )
}
export function option(
  id: string,
  name: string,
  detail: string,
  on: boolean,
  locked = false,
) {
  return `<label class="option"><span>${name}<small>${detail}</small></span><input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${locked ? 'disabled' : ''}></label>`
}
export function guide(toggle: boolean, silent = false) {
  if (silent)
    return `<section class="guide"><h3>Silent Hostel</h3>
    <div class="moveRow"><kbd>WASD</kbd> Move, or tap the street</div>
    <div><kbd>F</kbd> Look now!</div>
    <p>No poses or camera. Stand apart and describe your spot.</p></section>`
  return `<section class="guide"><h3>Controls</h3>
 <div class="moveRow"><kbd>WASD</kbd><span>Move, or tap the street</span></div>
 <div><kbd>Space</kbd><span>Wave</span></div>
 <div><kbd>E</kbd><span>Hands up</span></div>
 <div><kbd>Q</kbd><span>Dance</span></div>
 <div><kbd>F</kbd><span>Look now!</span></div>
 <p id="tipMode">${toggle ? 'Tap a pose again to stop.' : 'Hold a pose to keep it going.'}</p></section>`
}
const symbols = {
  Menu: '<path d="M1 5L35 2L34 8L2 10ZM3 14L32 12L33 18L2 20ZM1 24L34 22L32 28L1 30Z"/>',
  Volume2:
    '<path d="M3 11L10 10L21 2L20 29L10 21L3 22Z"/><path d="M25 10Q30 15 25 21M29 5Q37 15 29 26" fill="none" stroke="currentColor" stroke-width="3.4"/>',
  VolumeX:
    '<path d="M2 11L8 10L18 3L17 29L8 21L2 22ZM21 11L24 8L34 21L31 24ZM32 8L35 11L23 24L20 21Z"/>',
  Pause: '<path d="M7 4L15 3L14 28L5 29ZM21 4L29 3L28 28L20 29Z"/>',
  CircleHelp:
    '<path d="M5 11Q5 1 18 2Q30 1 29 11C29 17 20 17 20 21L13 21C12 13 22 14 21 9Q19 4 13 11ZM13 24L21 23L20 30L12 30Z"/>',
  LocateFixed:
    '<path d="M16 31Q1 17 5 9C8 -2 28 -2 29 11Q30 19 16 31M17 6A6 6 0 1 0 17.1 6" fill-rule="evenodd"/><path d="M30 4L35 1L32 7ZM31 9L36 8L35 12Z"/>',
  Video:
    '<path d="M2 7L23 6L24 26L2 27ZM26 13L35 7L34 26L26 21Z"/><circle cx="12" cy="16" r="6" fill="#fff0c9"/><circle cx="12" cy="16" r="3.5" fill="#161410"/>',
  Camera:
    '<g stroke="#111410" stroke-width="2.1" fill="#fff0c9"><path d="M1 11L10 10L12 6L24 5L26 9L34 9L35 28L2 30Z"/><circle cx="19" cy="19" r="8" fill="#ef471c"/><circle cx="19" cy="19" r="5" fill="#181914"/><path d="M5 15H9"/></g><path fill="#ffd243" d="M2 3L8 8L5 1ZM10 7L9 0H13ZM27 5L32 0L34 3Z"/><circle cx="17" cy="17" r="1.7"/>',
  Play: '<path d="M7 2L32 15L6 30Z"/>',
  Phone:
    '<path d="M3 4L11 1L15 10L10 14Q13 19 20 22L23 17L34 20L31 28Q28 34 16 28Q1 20 3 4Z"/>',
}
export type Stamp = keyof typeof symbols
export function stamp(name: Stamp) {
  const art = symbols[name]
  return (
    '<svg viewBox="0 0 36 32" fill="currentColor" aria-hidden="true">' +
    art +
    '</svg>'
  )
}
