import { useState } from 'react'
import { canSpeak, sayWord } from '../sound'

const flagged = [
  { day: 'Monday', target: 'key', heard: 'tea' },
  { day: 'Wednesday', target: 'car', heard: 'tar' },
  { day: 'Thursday', target: 'cup', heard: null },
]

/** A sample of the therapist's view of one child. */
export function Board() {
  const [moved, setMoved] = useState(false)
  return (
    <div className="board" role="group" aria-label="A sample of the therapist’s board">
      <div className="board__card">
        <div className="board__head">
          <div>
            <h3>Ada</h3>
            <p>{moved ? 'Ada will practise k in the middle of words.' : 'Ada is practising k at the start of words.'}</p>
          </div>
          <span className="badge badge--success">Practised today</span>
        </div>
        <dl className="board__stats">
          <div><dt>Days practised</dt><dd>5 <small>of 7</small></dd></div>
          <div><dt>Words said clearly</dt><dd>38 <small>of 50</small></dd></div>
        </dl>
        <h4>These tries need your ear.</h4>
        <ul className="board__list">
          {flagged.map((f) => (
            <li key={f.day}>
              {canSpeak && (
                <button type="button" className="round-btn round-btn--primary board__play" onClick={() => sayWord(f.heard ?? f.target)}
                  aria-label={`Play the sample try at “${f.target}” from ${f.day}`}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.500 2.300v11.400c0 .6.700 1 1.200.6l8-5.700a.8.8 0 0 0 0-1.200l-8-5.700c-.5-.4-1.200 0-1.200.6Z" /></svg>
                </button>
              )}
              <p><span>Ada tried “{f.target}”.</span><small>{f.day}</small></p>
              {f.heard
                ? <span className="badge badge--warning">Heard “{f.heard}”</span>
                : <span className="badge board__unclear">Unclear</span>}
            </li>
          ))}
        </ul>
        <button type="button" className={`btn ${moved ? 'btn--secondary' : 'btn--primary'} board__next`} onClick={() => setMoved(!moved)}>
          {moved ? 'Go back to the start of words' : 'Move on to the middle of words'}
        </button>
        <p className="sr-only" role="status">{moved ? 'Ada will practise k in the middle of words.' : ''}</p>
      </div>
      <p className="board__note">Ada is not a real child. This is sample data{canSpeak && ', read aloud by a computer voice'}.</p>
    </div>
  )
}
