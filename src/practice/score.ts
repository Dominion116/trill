import type { Word } from './words'

export type Label = 'correct' | 'slip' | 'other' | 'unclear'

/** Which tries go wrong in the sample, by word number. Every other try is correct. */
const script: Record<number, Label[]> = { 2: ['slip', 'correct'], 5: ['unclear', 'correct'], 7: ['slip', 'slip'], 8: ['other', 'correct'] }

/**
 * Labels one recorded try. The result is set in advance for now and the clip is not used.
 * Phase 3 replaces the body with a request to the server, which sends the clip to Deepgram.
 */
export async function score(_clip: Blob, _word: Word, index: number, attempt: number): Promise<Label> {
  await new Promise((r) => setTimeout(r, 700))
  if (new URLSearchParams(location.search).get('state') === 'offline') throw new Error('offline')
  return script[index]?.[attempt] ?? 'correct'
}
