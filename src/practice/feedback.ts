import { tips, type Label, type Word } from './words.ts'

export type Phase = 'ready' | 'listening' | 'checking' | Label | 'silent' | 'failed'
/** The messages that Trill reads aloud. */
export const spoken = ['slip', 'other', 'unclear', 'silent'] as const

export function feedback(phase: Phase, w: Word, last: boolean): { title: string; text: string } {
  const again = last ? 'You tried hard, so let’s go to the next word.' : 'Have one more try.'
  switch (phase) {
    case 'ready': return { title: `Say “${w.word}”.`, text: 'Tap the microphone, then say the word.' }
    case 'listening': return { title: 'Trill is listening.', text: 'Say the word now.' }
    case 'checking': return { title: 'Trill is thinking.', text: 'This only takes a moment.' }
    case 'correct': return { title: 'You earned a star.', text: `That was a clear “${w.word}”.` }
    case 'slip': return { title: `That sounded like “${w.pair}”.`, text: `${tips[w.sound] ?? ''} ${again}`.trim() }
    case 'other': return { title: 'That sounded like a different word.', text: `The word is “${w.word}”. ${again}` }
    case 'unclear': return { title: 'That was hard to hear.', text: `Say it a little louder and slower. ${again}` }
    case 'silent': return { title: 'Trill did not hear a word.', text: 'Move a little closer, then try again.' }
    case 'failed': return { title: 'Trill could not check that word.', text: 'Ask a grown-up to check the internet, then try again.' }
  }
}
