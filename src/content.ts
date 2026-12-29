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
    href: '#people', linkLabel: 'See what each person can do', fill: lilac,
    layers: [
      { art: 'key', x: 22, y: 40, w: 24, depth: -6, tilt: -14 },
      { art: 'rabbit', x: 79, y: 38, w: 25, depth: -9, tilt: 10 },
      { art: 'clipboard', x: 50, y: 54, w: 46, depth: 7 },
    ],
  },
  {
    title: 'Your child says ten words.',
    text: 'Each word has its own picture. A clear try earns a star, and a slip gets a gentle tip.',
    href: '/app/start', linkLabel: 'Start practising', fill: orange, solid: true,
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

/** The three doors. Each has the same name everywhere. */
export const doors = [
  { href: '/app/start', name: 'I’m here to practise', text: 'Type a nickname, say ten words and earn stars.', art: 'mic', fill: orange },
  { href: '/app/parent', name: 'I’m a parent', text: 'See how your child’s week went.', art: 'house', fill: pink },
  { href: '/app/therapist', name: 'I’m a therapist', text: 'Add a child, send a link and hear the tries that went wrong.', art: 'clipboard', fill: sky },
]

export const people = [
  { title: 'Children play and earn stars.', fill: orange, art: 'star', points: ['They type a nickname, and they never need an account.', 'Trill reads each word aloud, and gives a tip when a sound slips.', 'They never see another child.'] },
  { title: 'Parents see the week.', fill: pink, art: 'house', points: ['They see the days practised, the clear words and a tip for this week’s sound.', 'They see only their own child.', 'They cannot play recordings or read the therapist’s notes.'] },
  { title: 'Therapists hear what matters.', fill: sky, art: 'headphone', points: ['They choose the sounds and words, and they decide when a child is ready to move on.', 'They hear the tries that went wrong, and get a report each week.', 'They see only the children in their own practice.'] },
]

/** The links at the top of every public page. */
export const mainNav = {
  start: [{ href: '/#how', label: 'How it works' }, { href: '/#people', label: 'Who sees what' }],
  end: [{ href: '/docs', label: 'Guide' }, { href: '/#privacy', label: 'Privacy' }],
  cta: { href: '/#start', label: 'Get started' },
}
