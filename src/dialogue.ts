// Keep the bits tied to what actually happened on this call.
export function reaction(
  n: number,
  won: boolean,
  misses: number,
  night: number,
  clue: string,
) {
  const line = (choices: string[]) => choices[(misses - 1) % choices.length]
  if (won)
    return [
      'Haan! Mil gaye. Found you!',
      /not|neeche|nahi/i.test(clue)
        ? 'The one who resigned from the flash mob!'
        : 'Found you! Your friends are buffering.',
      'One biryani. One legal guardian. Found you!',
      'Found you! I almost gave it to the groom.',
    ][night]
  if (!n)
    return line([
      'Nobody. Even the dog looked away.',
      'Sir, are you at Gate 3 of a different college?',
      'I checked twice. The watchman checked in his sleep.',
    ])
  if (n === 1)
    return line([
      'He says he’s your roommate. Is that good enough?',
      'He knew the OTP. Why does he know the OTP?',
      'That guy just called your mum “Aunty”.',
    ])
  if (n === 12)
    return line([
      'Excellent. I’ll cut the egg into twelve.',
      'All twelve again. Is this a group project?',
      'Sir, I have one spoon.',
    ])
  if (n === 2) return 'Both of you said “Bhaiya” in exactly the same font.'
  return 'I’ve got ' + n + ' volunteers, boss. Is there an attendance sheet?'
}
export function receiptLine(night: number, clue: string) {
  if (night === 0)
    return /scoot|yellow/i.test(clue)
      ? 'The scooter was yellow. Your directions were finally clear.'
      : 'Eleven hungry witnesses. Zero bites surrendered.'
  if (night === 1) return 'Eleven volunteers. One unpaid choreographer.'
  return 'Friendship ended. Biryani secured.'
}
export function thoughts(seconds: number) {
  return [
    'Checking the black T-shirt department…',
    'Sir, one of them is waving with both eyebrows.',
    'Cross-checking with the dog…',
    'The dog has declined to comment.',
    'Still counting. Your biryani is on a hot plate.',
  ][Math.min(4, Math.floor(seconds / 4))]
}
