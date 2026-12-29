import { tips, type Label, type Word } from './words.ts'

export type Phase = 'ready' | 'listening' | 'checking' | Label | 'silent' | 'failed'
/** Children aged 4 to 10 read or hear these lines, so each sentence is short and holds one idea. Trill says "I". */
export function feedback(phase: Phase, w: Word, last: boolean): { title: string; text: string } {
  // After the last try there is nothing left to practise, so the advice is left out.
  const next = (advice: string) => (last ? 'Good try! Let’s move on.' : `${advice} Try one more time.`.trim())
  switch (phase) {
    case 'ready': return { title: `Say “${w.word}”.`, text: 'Tap the big button. Then say it.' }
    case 'listening': return { title: 'I am listening.', text: 'Say the word now.' }
    case 'checking': return { title: 'I am thinking.', text: 'Wait for a moment.' }
    case 'correct': return { title: 'You got a star!', text: `You said “${w.word}”.` }
    case 'slip': return { title: `I heard “${w.pair}”.`, text: next(tips[w.sound] ?? '') }
    case 'other': return { title: 'I heard another word.', text: `Our word is “${w.word}”. ${next('')}` }
    case 'unclear': return { title: 'I could not hear that well.', text: next('Say it big and slow.') }
    case 'silent': return { title: 'I did not hear you.', text: 'Come closer and try again.' }
    case 'failed': return { title: 'Please ask a grown-up to help.', text: 'Check the internet, then try again.' }
  }
}

export const HELP = 'Please ask a grown-up to help.'
/** Trill says this before a child has a session. */
export const NICKNAME = 'What is your nickname? A grown-up can help you type it.'
export const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
export const greeting = (name: string, words: number) => ({
  title: `Hello${name && `, ${name}`}. Let’s play with words.`,
  text: `You will say ${count(words, 'word')}. I will listen.`,
})
export const ending = (name: string, stars: number, words: number) => ({
  title: `Well done${name && `, ${name}`}! ${stars ? `You got ${count(stars, 'star')}.` : 'You tried so hard.'}`,
  text: words === 1 ? 'You said your word.' : `You said all ${words} words.`,
})

/** Everything that Trill can say in a session. These lines go to Deepgram, so they never hold a child's name. */
export const lines = ['hello', 'check', 'heard', 'help', 'done', 'word', 'ready', 'correct', 'slip', 'other', 'unclear', 'silent', 'failed'] as const
export type Line = (typeof lines)[number]
type About = { word?: Word; last?: boolean; words?: number; stars?: number }
export const needsWord = (line: Line) => ['word', 'ready', 'correct', 'slip', 'other'].includes(line)

export function lineFor(line: Line, { word = { word: '', pair: '', sound: '' }, last = false, words = 0, stars = 0 }: About = {}): string {
  const read = ({ title, text }: { title: string; text: string }) => `${title} ${text}`
  switch (line) {
    case 'hello': return `${read(greeting('', words))} Tap the big button.`
    case 'check': return 'Say hello to me.'
    case 'heard': return 'I can hear you! Now tap start.'
    case 'help': return HELP
    case 'done': return read(ending('', stars, words))
    case 'word': return `${word.word}.`
    default: return read(feedback(line, word, last))
  }
}
