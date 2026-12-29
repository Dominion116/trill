/** Every address in Trill, with what search engines and link previews should say. The server and the browser both use this. */
export type Page = 'landing' | 'design' | 'docs' | 'privacy' | 'terms' | 'check' | 'start' | 'entry' | 'therapist' | 'child' | 'parents' | 'parent' | 'practice' | 'missing'
export type Route = { page: Page; code: string; title: string; description: string; listed: boolean }

const pages: [pattern: RegExp, page: Page, title: string, description: string, listed?: boolean][] = [
  [/^\/$/, 'landing', 'Trill | Speech practice at home, heard by your therapist',
    'Trill turns speech homework into a short picture game. It listens to each word, gives gentle tips and shows the therapist how the week went.', true],
  [/^\/docs$/, 'docs', 'Guide | Trill', 'Learn how Trill scores a word, what it stores, how long it keeps recordings and how to run it yourself.', true],
  [/^\/privacy$/, 'privacy', 'Privacy policy | Trill', 'Read what Trill collects about a child, who receives it, how long it is kept and how to have it deleted.', true],
  [/^\/terms$/, 'terms', 'Terms and conditions | Trill', 'Read the terms for using Trill, including what it can and cannot do for a child in speech therapy.', true],
  [/^\/app\/start$/, 'start', 'I’m here to practise | Trill', 'Type a nickname, say ten words and earn stars. You do not need an account.', true],
  [/^\/app\/parent$/, 'parents', 'I’m a parent | Trill', 'See how your child’s week of speech practice went and how you can help at home.', true],
  [/^\/app\/sign-in$/, 'entry', 'I’m a therapist | Trill', 'Create a practice or sign in, then add a child and send them a practice link.', true],
  [/^\/app\/practice\/([\w-]+)$/, 'practice', 'Practice | Trill', 'Say ten words, earn stars and hear a gentle tip when a sound slips.'],
  [/^\/app\/parent\/([\w-]+)$/, 'parent', 'Weekly summary | Trill', 'See how a week of speech practice went and how you can help at home.'],
  [/^\/app\/therapist$/, 'therapist', 'Caseload | Trill', 'See who has practised, and hear the tries that need a therapist’s ear.'],
  [/^\/app\/therapist\/child\/([\w-]+)$/, 'child', 'Child | Trill', 'Choose a child’s sounds and words, hear their tries and file their weekly report.'],
  [/^\/design$/, 'design', 'Design system | Trill', 'See the colours, type and components that Trill is built from.'],
  [/^\/check$/, 'check', 'Voice check | Trill', 'Measure how well Trill scores words with an adult’s voice.'],
]

export function match(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  for (const [pattern, page, title, description, listed = false] of pages) {
    const found = path.match(pattern)
    if (found) return { page, code: found[1] ?? '', title, description, listed }
  }
  return { page: 'missing', code: '', title: 'Page not found | Trill', description: 'This page does not exist. You can go back to the home page.', listed: false }
}
/** The addresses that belong in the sitemap. */
export const listed = ['/', '/docs', '/app/start', '/app/parent', '/app/sign-in', '/privacy', '/terms']
