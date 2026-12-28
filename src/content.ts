import type { Layer, Sound } from './components/ui'

/** Every picture in a tile starts with the sound that the tile practises. */
const trio = (main: string, left: string, right: string): Layer[] => [
  { art: left, x: 25, y: 31, w: 32, depth: -5, tilt: -10 },
  { art: right, x: 77, y: 30, w: 30, depth: -8, tilt: 12 },
  { art: main, x: 50, y: 58, w: 56, depth: 7 },
]
const pink = 'var(--color-pink)', lilac = 'var(--color-lilac)', sky = 'var(--color-sky)', orange = 'var(--color-orange)'

export const sounds: Sound[] = [
  { id: 's', sound: 's', word: 'sun', fill: pink, layers: trio('sun', 'sailboat', 'star') },
  { id: 'r', sound: 'r', word: 'rabbit', fill: lilac, layers: trio('rabbit', 'ring', 'rainbow') },
  { id: 'k', sound: 'k', word: 'key', fill: sky, layers: trio('key', 'carrot', 'cookie') },
  { id: 'f', sound: 'f', word: 'fish', fill: orange, layers: trio('fish', 'fan', 'fox') },
  { id: 'l', sound: 'l', word: 'lion', fill: pink, layers: trio('lion', 'leaf', 'lemon') },
  { id: 'th', sound: 'th', word: 'thumb', fill: lilac, layers: trio('thumb', 'thread', 'thought') },
  { id: 'sh', sound: 'sh', word: 'ship', fill: sky, layers: trio('ship', 'sheep', 'shell') },
]

export const steps = [
  {
    title: 'The therapist sets the sound.',
    text: 'They pick a sound, choose the words and send you a private link.',
    href: '#therapists', linkLabel: 'See what the therapist sees', fill: lilac,
    layers: [
      { art: 'key', x: 22, y: 40, w: 24, depth: -6, tilt: -14 },
      { art: 'rabbit', x: 79, y: 38, w: 25, depth: -9, tilt: 10 },
      { art: 'clipboard', x: 50, y: 54, w: 46, depth: 7 },
    ],
  },
  {
    title: 'Your child says ten words.',
    text: 'Each word has its own picture. A clear try earns a star, and a slip gets a gentle tip.',
    href: '#try', linkLabel: 'Try a sample word', fill: orange, solid: true,
    layers: [
      { art: 'phone', x: 24, y: 48, w: 32, depth: -6, tilt: -12 },
      { art: 'star', x: 79, y: 36, w: 26, depth: -9, tilt: 12 },
      { art: 'mic', x: 53, y: 56, w: 46, depth: 8 },
    ],
  },
  {
    title: 'The therapist listens back.',
    text: 'They hear the tries that went wrong and decide what your child should practise next.',
    href: '#privacy', linkLabel: 'Read what happens to each recording', fill: sky,
    layers: [
      { art: 'chart', x: 24, y: 50, w: 30, depth: -6, tilt: -8 },
      { art: 'note', x: 80, y: 36, w: 24, depth: -9, tilt: 10 },
      { art: 'headphone', x: 53, y: 54, w: 46, depth: 7 },
    ],
  },
]

/** Minimal pairs: a slip on the target sound makes a different real word. */
export const pairs = [
  { id: 'key', focus: 'k at the start', target: 'key', heard: 'tea', slip: 'the k sound came out as t', tip: 'Lift the back of your tongue, then try “key” again.' },
  { id: 'ring', focus: 'r at the start', target: 'ring', heard: 'wing', slip: 'the r sound came out as w', tip: 'Pull your tongue back and keep your lips still, then try “ring” again.' },
  { id: 'fan', focus: 'f at the start', target: 'fan', heard: 'pan', slip: 'the f sound came out as p', tip: 'Rest your top teeth on your bottom lip and blow, then try “fan” again.' },
  { id: 'mouse', focus: 's at the end', target: 'mouse', heard: 'mouth', slip: 'the s sound came out as th', tip: 'Keep your tongue behind your teeth, then try “mouse” again.' },
]
