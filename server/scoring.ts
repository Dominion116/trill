import type { Label } from '../src/practice/words.ts'

export type Heard = { transcript: string; confidence: number }

/** Below this, Trill asks for another try instead of judging the word. The voice check sets this number. */
export const MIN_CONFIDENCE = 0.4

/**
 * Spellings that sound the same as a word on a card. A transcript spells what it hears without knowing the card,
 * so "tea" can come back as "t" and "pour" as "poor". Both words of a pair must never share a spelling.
 */
const soundAlikes: Record<string, string> = {
  sun: 'son', ton: 'tonne tun', sea: 'see c', tea: 't tee', tock: 'talk tok', sail: 'sale', tail: 'tale', six: '6', ticks: 'tics tix',
  sew: 'so sow', toe: 'tow', sick: 'sic', tick: 'tic', taupe: 'tope', seal: 'ceil', teal: 'teel', face: 'phase', mouse: 'maus',
  ring: 'wring', rock: 'roc', wok: 'walk woke', rain: 'reign rein', wane: 'wayne wain', rose: 'rows roes', woes: 'whoas', red: 'read',
  wed: 'whet', rail: 'rale', whale: 'wail wale', read: 'reed', weed: "we'd", ride: 'wried', right: 'write rite', white: 'wight', rest: 'wrest',
  key: 'quay ki', tar: 'ta', car: 'kar', torn: 'tourn', kite: 'kyte', tight: 'tite', can: 'cann', coat: 'cote', call: 'kol', tall: 'tol',
  bacon: 'bakin', baton: 'batten', monty: 'monte montie', bike: 'byke', bite: 'byte bight', lock: 'loch', rot: 'wrought', sit: 'cit',
  fan: 'phan', pan: 'panne', fork: 'forke', pyre: 'pire', file: 'phile', fox: 'fawkes', pox: 'pocks', fries: 'frys', prize: 'prise pries',
  four: '4 for fore', pour: 'poor pore paw', full: 'ful', copy: 'coppy', coffee: 'coffey', leaf: 'lief', laugh: 'laff',
  light: 'lite', whip: 'wip', wetter: 'weather', weep: 'wheep', three: '3', thought: 'thot', fought: 'fort fot', first: '1st', fred: 'fredd',
  sell: 'cell', shoe: 'shoo', sue: 'soo su', shower: 'shour', sour: 'sower', shore: 'sure', sore: 'soar saw', shell: 'shel', ship: 'shipp', sheep: 'sheap',
}

export const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean)
const spellings = (word: string) => [word.toLowerCase(), ...(soundAlikes[word.toLowerCase()] ?? '').split(' ').filter(Boolean)]

/** Compares what was heard with the word on the card and with the word its usual slip would make. */
export function label({ transcript, confidence }: Heard, word: string, pair: string): Label {
  const words = clean(transcript)
  const includes = (target: string) => {
    const known = spellings(target)
    return words.some((w) => known.includes(w))
  }
  const right = includes(word)
  const slip = includes(pair)
  if (!words.length || confidence < MIN_CONFIDENCE || (right && slip)) return 'unclear'
  return right ? 'correct' : slip ? 'slip' : 'other'
}
