import assert from 'node:assert/strict'
import { test } from 'node:test'
import { feedback, type Phase } from '../src/practice/feedback.ts'
import { builtIn, checkPairs, positions, soundNames } from '../src/practice/words.ts'
import { label } from './scoring.ts'

const say = (transcript: string, word: string, pair: string, confidence = 0.9) => label({ transcript, confidence }, word, pair)

test('labels each kind of try', () => {
  assert.equal(say('Key.', 'key', 'tea'), 'correct')
  assert.equal(say('T.', 'key', 'tea'), 'slip')
  assert.equal(say('A key', 'key', 'tea'), 'correct')
  assert.equal(say('Poor', 'four', 'pour'), 'slip')
  assert.equal(say('4', 'four', 'pour'), 'correct')
  assert.equal(say('recept', 'ship', 'sip'), 'other')
  assert.equal(say('', 'ship', 'sip'), 'unclear')
  assert.equal(say('ship', 'ship', 'sip', 0.1), 'unclear')
  assert.equal(say('key tea', 'key', 'tea'), 'unclear')
})

test('no card word can be mistaken for its pair', () => {
  const all = [...checkPairs, ...soundNames.flatMap((s) => positions.flatMap((p) => builtIn(s, p)))]
  for (const { word, pair } of all) {
    assert.equal(say(word, word, pair), 'correct', word)
    assert.equal(say(pair, word, pair), 'slip', `${pair} on the card ${word}`)
  }
})

test('every line for a child is made of short sentences', () => {
  const phases: Phase[] = ['ready', 'listening', 'checking', 'correct', 'slip', 'other', 'unclear', 'silent', 'failed']
  for (const sound of soundNames) for (const phase of phases) for (const last of [true, false]) {
    const { title, text } = feedback(phase, { word: 'key', pair: 'tea', sound }, last)
    for (const s of `${title} ${text}`.split(/(?<=[.!?]”?)\s+/)) assert.ok(s.split(' ').length <= 8, `too long: ${s}`)
  }
})
