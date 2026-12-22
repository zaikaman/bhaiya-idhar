// Keep the game playable in private windows that block storage.
const temporary = new Map<string, string>()
export function get(key: string) {
  if (temporary.has(key)) return temporary.get(key)!
  try {
    return localStorage.getItem('bhaiya:' + key)
  } catch {
    return null
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem('bhaiya:' + key, value)
    temporary.delete(key)
  } catch {
    temporary.set(key, value)
  }
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(get(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
export const volatile = () => temporary.size > 0
