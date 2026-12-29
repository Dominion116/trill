export type Word = { word: string; pair: string; sound: string; art?: string }
export type Label = 'correct' | 'slip' | 'other' | 'unclear'
export type Flag = { id: string; day: string; target: string; heard: string | null; clip: boolean }
export type Day = { day: string; clear: number; said: number }

/** A practice session, as the server sends it. `days` counts the days in a row before today, and `board` says whether this device can open the therapist's board for it. */
export type Session = { code: string; name: string; focus: string; days: number; words: Word[]; temporary: boolean; board: boolean }

/** One child, as the server sends it. Word lists are saved by focus, and only when they differ from the built-in ones. */
export type ChildRecord = {
  code: string; name: string; sound: string; position: Position; note: string; lists: Record<string, Word[]>
  /** Days since the last practice, or null if there has not been one. */
  lastDays: number | null
  /** The last seven days, ending today. */
  week: Day[]; flags: Flag[]
  /** When the last report was filed in Box. */
  filedAt: number | null
}
/** A temporary practice has no name or passcode yet, and it is deleted a day after its last use. */
export type PracticeRecord = { name: string; temporary: boolean; children: ChildRecord[] }

/** The target of a child who starts without a therapist. The list covers several sounds. */
export const MIX = 'mix'
/** The fewest characters that a practice's passcode can have. */
export const PASSCODE = 8
export const soundNames = ['s', 'r', 'k', 'f', 'l', 'th', 'sh'] as const
export const positions = ['at the start', 'in the middle', 'at the end'] as const
export type Position = (typeof positions)[number]
export const describe = (sound: string, position: string) => (sound === MIX ? 'a mix of sounds' : `${sound} ${position} of words`)

/** What the child hears after a slip on each sound. */
export const tips: Record<string, string> = {
  s: 'Hide your tongue behind your teeth. Hiss like a snake.',
  r: 'Pull your tongue back. Growl like a lion.',
  k: 'Lift the back of your tongue. Make a tiny cough.',
  f: 'Put your top teeth on your lip. Now blow.',
  l: 'Touch behind your top teeth with your tongue. Sing “la, la, la”.',
  th: 'Peek your tongue out between your teeth. Now blow.',
  sh: 'Make your lips round. Say “shhh”, like a baby is asleep.',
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
  if (sound === MIX) return mixed
  return (bank[`${sound} ${position}`] ?? '').split(' ').filter(Boolean).map((entry) => {
    const [word, pair, art = word] = entry.split('/')
    return { sound, word, pair, art }
  })
}

const pick = (sound: string, word: string) => builtIn(sound, 'at the start').find((w) => w.word === word)!

const mixed: Word[] = [
  pick('k', 'key'), pick('r', 'ring'), pick('f', 'fan'), { sound: 's', word: 'mouse', pair: 'mouth', art: 'mouse' }, pick('sh', 'ship'),
  pick('s', 'sea'), pick('r', 'rock'), pick('k', 'car'), pick('sh', 'shell'), pick('k', 'corn'),
]

/** Words that anyone may hear, because they are on the public pages or in the built-in lists. */
export const knownWords = new Set([
  'rabbit', 'fish', 'lion', 'thumb', 'cup',
  ...soundNames.flatMap((s) => positions.flatMap((p) => builtIn(s, p))).flatMap((w) => [w.word, w.pair]),
])

/** A session has ten words at most. */
export const LIMIT = 10
export const wordsFor = (c: Pick<ChildRecord, 'sound' | 'position' | 'lists'>) =>
  (c.lists[describe(c.sound, c.position)] ?? builtIn(c.sound, c.position)).slice(0, LIMIT)

/** The pairs an adult reads aloud, right and wrong, to measure how well the scoring works. */
export const checkPairs: Word[] = [
  pick('k', 'key'), pick('r', 'ring'), pick('f', 'fan'), pick('s', 'sea'), pick('sh', 'ship'),
  pick('s', 'sun'), pick('s', 'sock'), { sound: 's', word: 'mouse', pair: 'mouth', art: 'mouse' }, pick('r', 'rock'), pick('r', 'red'),
  pick('k', 'car'), pick('k', 'cap'), pick('k', 'corn'), pick('f', 'four'), pick('f', 'fork'),
  pick('l', 'light'), pick('th', 'three'), pick('sh', 'shell'), pick('sh', 'shoe'), { sound: 'k', word: 'bike', pair: 'bite', art: 'bike' },
]
