export type Word = { word: string; pair: string; sound: string; art?: string }
export type Session = { name: string; focus: string; days: number; words: Word[] }

/** What the child hears after a slip on each sound. */
export const tips: Record<string, string> = {
  k: 'Lift the back of your tongue.',
  r: 'Pull your tongue back and keep your lips still.',
  f: 'Rest your top teeth on your bottom lip and blow.',
  s: 'Keep your tongue behind your teeth and let the air hiss.',
  sh: 'Round your lips and make a quiet, long sound.',
}

const w = (sound: string, word: string, pair: string): Word => ({ sound, word, pair })

/** Sample sessions, keyed by the code in the practice link. The server replaces these in Phase 4. */
export const sessions: Record<string, Session> = {
  ada: {
    name: 'Ada', focus: 'k at the start of words', days: 4,
    words: [
      w('k', 'key', 'tea'), w('k', 'car', 'tar'), w('k', 'cake', 'take'), w('k', 'corn', 'torn'), w('k', 'cap', 'tap'),
      w('k', 'kite', 'tight'), w('k', 'can', 'tan'), w('k', 'coat', 'tote'), w('k', 'cool', 'tool'), w('k', 'call', 'tall'),
    ],
  },
  try: {
    name: '', focus: 'a mix of sounds', days: 0,
    words: [
      w('k', 'key', 'tea'), w('r', 'ring', 'wing'), w('f', 'fan', 'pan'), w('s', 'mouse', 'mouth'), w('sh', 'ship', 'sip'),
      w('s', 'sea', 'tea'), w('r', 'rock', 'wok'), w('k', 'car', 'tar'), w('sh', 'shell', 'sell'), w('k', 'corn', 'torn'),
    ],
  },
  new: { name: 'Ben', focus: '', days: 0, words: [] },
}
