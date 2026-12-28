export type Word = { word: string; pair: string; sound: string; art?: string }
export type Session = { name: string; focus: string; days: number; words: Word[] }

export const soundNames = ['s', 'r', 'k', 'f', 'l', 'th', 'sh'] as const
export const positions = ['at the start', 'in the middle', 'at the end'] as const
export type Position = (typeof positions)[number]
export const describe = (sound: string, position: string) => `${sound} ${position} of words`

/** What the child hears after a slip on each sound. */
export const tips: Record<string, string> = {
  s: 'Keep your tongue behind your teeth and let the air hiss.',
  r: 'Pull your tongue back and keep your lips still.',
  k: 'Lift the back of your tongue.',
  f: 'Rest your top teeth on your bottom lip and blow.',
  l: 'Put the tip of your tongue just behind your top teeth.',
  th: 'Put your tongue between your teeth and blow gently.',
  sh: 'Round your lips and make a quiet, long sound.',
}

/** Built-in minimal pairs, written as "word/pair" or "word/pair/picture". */
const bank: Record<string, string> = {
  's at the start': 'sun/ton sea/tea sock/tock sail/tail/sailboat six/ticks sew/toe/thread sick/tick sad/tad soap/taupe seal/teal',
  's at the end': 'mouse/mouth face/faith',
  'r at the start': 'ring/wing rock/wok rain/wane rose/woes red/wed rail/whale read/weed ride/wide/bike right/white rest/west',
  'k at the start': 'key/tea car/tar cake/take corn/torn cap/tap kite/tight can/tan coat/tote cool/tool call/tall',
  'k in the middle': 'bacon/baton parking/parting monkey/Monty biking/biting/bike',
  'k at the end': 'bike/bite lock/lot rock/rot sick/sit',
  'f at the start': 'fan/pan fork/pork fire/pyre foot/put file/pile fox/pox face/pace fries/prize four/pour full/pull',
  'f in the middle': 'coffee/copy',
  'f at the end': 'leaf/leap laugh/lap',
  'l at the start': 'light/white lock/wok lip/whip/mouth letter/wetter leap/weep',
  'th at the start': 'three/free thought/fought thirst/first thread/Fred',
  'sh at the start': 'ship/sip shell/sell shoe/Sue sheep/seep shower/sour shore/sore shock/sock',
}

export function builtIn(sound: string, position: string): Word[] {
  return (bank[`${sound} ${position}`] ?? '').split(' ').filter(Boolean).map((entry) => {
    const [word, pair, art = word] = entry.split('/')
    return { sound, word, pair, art }
  })
}

const pick = (sound: string, word: string) => builtIn(sound, 'at the start').find((w) => w.word === word)!

/** Sessions that do not belong to a child on the caseload. */
export const openSessions: Record<string, Session> = {
  try: {
    name: '', focus: 'a mix of sounds', days: 0,
    words: [
      pick('k', 'key'), pick('r', 'ring'), pick('f', 'fan'), { sound: 's', word: 'mouse', pair: 'mouth', art: 'mouse' }, pick('sh', 'ship'),
      pick('s', 'sea'), pick('r', 'rock'), pick('k', 'car'), pick('sh', 'shell'), pick('k', 'corn'),
    ],
  },
}

/** The pairs an adult reads aloud, right and wrong, to measure how well the scoring works. */
export const checkPairs: Word[] = [
  pick('k', 'key'), pick('r', 'ring'), pick('f', 'fan'), pick('s', 'sea'), pick('sh', 'ship'),
  pick('s', 'sun'), pick('s', 'sock'), { sound: 's', word: 'mouse', pair: 'mouth', art: 'mouse' }, pick('r', 'rock'), pick('r', 'red'),
  pick('k', 'car'), pick('k', 'cap'), pick('k', 'corn'), pick('f', 'four'), pick('f', 'fork'),
  pick('l', 'light'), pick('th', 'three'), pick('sh', 'shell'), pick('sh', 'shoe'), { sound: 'k', word: 'bike', pair: 'bite', art: 'bike' },
]
