import { useEffect } from 'react'
import { Header } from '../components/ui'

const stored = [
  ['A first name or nickname', 'The therapist types it when adding a child.', 'It stays until the therapist removes the child.'],
  ['Sounds and word lists', 'The therapist chooses them.', 'They stay until the therapist changes them.'],
  ['Scores', 'Trill saves whether each word was clear, but not how it sounded.', 'They stay until the therapist removes the child.'],
  ['Recordings of clear words', 'Trill needs the clip only to score the word.', 'They are deleted as soon as the word is scored.'],
  ['Recordings of flagged tries', 'The therapist listens to them.', 'They are deleted once heard, or after 30 days. In the public demo they are deleted after an hour.'],
]

const results = [
  ['Clear', 'The transcript has the word on the card.', 'The child earns a star.'],
  ['Expected slip', 'The transcript has the other word in the pair.', 'The child hears a tip for that sound, and the clip is flagged.'],
  ['Different word', 'The transcript has some other word.', 'The child is asked to look at the picture again, and the clip is flagged.'],
  ['Unclear', 'The speech service is not confident about what it heard.', 'The child is asked to speak up, and the clip is flagged.'],
]

function Rows({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <table className="doc-table">
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r[0]}><th scope="row">{r[0]}</th>{r.slice(1).map((c, i) => <td key={i} data-label={head[i + 1]}>{c}</td>)}</tr>
      ))}</tbody>
    </table>
  )
}

export function Docs() {
  useEffect(() => { document.title = 'Guide | Trill' }, [])
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet">
        <Header start={[{ href: '#how', label: 'How it works' }, { href: '#scoring', label: 'Scoring' }, { href: '#stored', label: 'What is stored' }]}
          end={[{ href: '#run', label: 'Run it yourself' }]} cta={{ href: '/app', label: 'Open the demo' }} />
        <main id="main" tabIndex={-1} className="wrap docs">
          <h1 className="docs__title">This guide explains how Trill works and what it keeps.</h1>
          <aside className="docs__now" aria-labelledby="now-title">
            <h2 id="now-title">You are looking at a preview.</h2>
            <p>The screens and the microphone work today. The scores are set in advance, the children are made up, and no recording leaves your device. This guide describes the finished version, and we will remove this note when it is ready.</p>
          </aside>

          <section id="how" aria-labelledby="how-t">
            <h2 id="how-t">A week with Trill has four steps.</h2>
            <ol className="docs__steps">
              <li><p>The therapist adds a child, chooses a sound and checks the word list.</p></li>
              <li><p>The parent opens the practice link on a phone, tablet or laptop. Nobody needs an account.</p></li>
              <li><p>The child says up to ten words and gets one more try at any word that goes wrong.</p></li>
              <li><p>The therapist hears the flagged tries, reads the weekly report and chooses the next step.</p></li>
            </ol>
          </section>

          <section id="scoring" aria-labelledby="scoring-t">
            <h2 id="scoring-t">Trill scores a word by comparing it with its pair.</h2>
            <p>Speech-to-text software often corrects a slip into the word it expected. Trill avoids this by using minimal pairs, which are two real words that differ by one sound. If the card shows “key” and the transcript says “tea”, Trill knows that k came out as t.</p>
            <Rows head={['Result', 'What Trill found', 'What happens next']} rows={results} />
            <p>Trill can be wrong, which is why the therapist hears the flagged tries and makes every decision. Trill does not diagnose.</p>
          </section>

          <section id="stored" aria-labelledby="stored-t">
            <h2 id="stored-t">Trill stores very little, and you can see all of it here.</h2>
            <Rows head={['What', 'Why', 'How long']} rows={stored} />
            <p>Everything is kept on one server that belongs to the practice. Two outside services are used. Deepgram turns each clip into text and reads the tips aloud. Box holds the weekly reports, which have scores but no recordings.</p>
            <p>Our own demonstrations never use a child’s voice. An adult imitates the errors instead.</p>
          </section>

          <section id="run" aria-labelledby="run-t">
            <h2 id="run-t">You can run the preview on your own computer.</h2>
            <p>You need Node.js 22.12 or later and a copy of the project. Run these commands in the project folder, then open the address that appears.</p>
            <pre tabIndex={0} aria-label="Commands to run the preview"><code>{'npm install\nnpm run dev'}</code></pre>
            <p>The microphone works only on “localhost” or on a secure address that starts with “https”.</p>
          </section>
        </main>
      </div>
    </div>
  )
}
