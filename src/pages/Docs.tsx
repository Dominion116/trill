import { BottomBar, LegalLinks } from '../components/legal'
import { Header } from '../components/ui'
import { mainNav } from '../content'

const stored = [
  ['A nickname', 'A child types it to start practising, or the therapist types it when adding a child.', 'It stays until the therapist removes the child.'],
  ['Sounds and word lists', 'The therapist chooses them.', 'They stay until the therapist changes them.'],
  ['Scores', 'Trill saves whether each word was clear, but not how it sounded.', 'They stay until the therapist removes the child.'],
  ['Recordings of clear words', 'Trill needs the clip only to score the word.', 'They are deleted as soon as the word is scored.'],
  ['Recordings of flagged tries', 'The therapist listens to them.', 'They are deleted a minute after they are marked as heard, or after 30 days.'],
  ['Practices that nobody has saved', 'A child can start without a therapist, so Trill makes a practice on that device.', 'Everything in it is deleted a day after it was last used, unless somebody gives it a name and a passcode.'],
  ['Weekly reports in Box', 'They show the nickname, the scores and the therapist’s note.', 'Trill cannot delete files in Box, so they stay until the owner of the Box account deletes them.'],
]

const ways = [
  ['I’m here to practise', 'Type a nickname. A child who has a link from a therapist opens it instead.', 'Say up to ten words, get one more try at any word that goes wrong, and earn stars.'],
  ['I’m a parent', 'Open the parent’s link, or use the device that your child practised on.', 'See the days practised, the clear words and a tip for the week’s sound.'],
  ['I’m a therapist', 'Create a practice with a name and a passcode, or sign in.', 'Add children, choose their words, hear the tries that went wrong and file weekly reports.'],
]

const results = [
  ['Clear', 'The transcript has the word on the card.', 'The child earns a star.'],
  ['Expected slip', 'The transcript has the other word in the pair.', 'The child hears a tip for that sound, and the clip is flagged.'],
  ['Different word', 'The transcript has some other word.', 'The child is asked to look at the picture again, and the clip is flagged.'],
  ['Unclear', 'The speech service is not confident about what it heard.', 'The child is asked to speak up, and the clip is flagged.'],
]

export function Rows({ head, rows }: { head: string[]; rows: string[][] }) {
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
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet">
        <Header start={[{ href: '#how', label: 'How it works' }, { href: '#scoring', label: 'Scoring' }, { href: '#stored', label: 'What is stored' }]}
          end={[{ href: '#run', label: 'Run it yourself' }]} cta={mainNav.cta} />
        <main id="main" tabIndex={-1} className="wrap docs">
          <h1 className="docs__title">This guide explains how Trill works and what it keeps.</h1>

          <section id="how" aria-labelledby="how-t">
            <h2 id="how-t">There are three ways in, one for each person.</h2>
            <Rows head={['Button', 'How to start', 'What you can do']} rows={ways} />
            <p>If the therapist and the family use different devices, the therapist sends two links for each child: the child’s practice link and the parent’s link. If everybody uses one device, no links are needed. What the child says there is already on the therapist’s board.</p>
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
            <p>Everything is kept on one server. Two outside services are used. Deepgram turns each clip into text and gives Trill its voice, and it may not keep the clips or train on them. Box holds the weekly reports, which never include recordings.</p>
            <p>Our own videos and tests never use a child’s voice. An adult or a computer imitates the errors instead.</p>
          </section>

          <section id="run" aria-labelledby="run-t">
            <h2 id="run-t">You can run Trill yourself.</h2>
            <p>You need a Fly.io Sprite with connectors for Deepgram and Box, Node.js 24 or later and a copy of the project. Run these commands in the project folder. Trill then answers on port 8080.</p>
            <pre tabIndex={0} aria-label="Commands to run Trill"><code>{'npm install\nnpm run build\nnpm start'}</code></pre>
            <p>The microphone works only on “localhost” or on a secure address that starts with “https”.</p>
          </section>
        </main>
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
