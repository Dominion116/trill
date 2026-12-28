import { tips, type Label, type Word } from './words.ts'

export type Phase = 'ready' | 'listening' | 'checking' | Label | 'silent' | 'failed'
/** The messages that Trill reads aloud. */
export const spoken = ['slip', 'other', 'unclear', 'silent'] as const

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
