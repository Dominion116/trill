import { useState } from 'react'
import { pairs } from '../content'
import { sayWord } from '../sound'
import { useOneShot, vars } from './ui'

/** A sample of the scoring. The answers are set in advance and no microphone is used. */
export function PairGame() {
  const [pair, setPair] = useState(pairs[0])
  const [said, setSaid] = useState<string | null>(null)
  const [bouncing, bounce] = useOneShot('is-bouncing', 700)
  const right = said === pair.target

  const choose = (word: string) => { setSaid(word); bounce(); sayWord(word) }

  return (
    <div className="pair">
      <div className="pair__chips" role="group" aria-label="Choose a sound to practise">
        {pairs.map((p) => (
          <button key={p.id} type="button" className="chip" aria-pressed={p === pair}
            onClick={() => { setPair(p); setSaid(null) }}>{p.focus}</button>
        ))}
      </div>
      <div className="pair__stage">
        <div className="pair__play">
          <p className="pair__ask">The card shows “{pair.target}”. Choose what the child says.</p>
          <div className="pair__options">
            {[pair.target, pair.heard].map((word, i) => (
              <button key={word} type="button" className={`pair__option ${said === word ? bouncing : ''}`} aria-pressed={said === word}
                onClick={() => choose(word)} style={vars({ '--fill': i ? 'var(--color-lilac)' : 'var(--color-orange)' })}>
                <img src={`/art/${word}.webp`} alt="" width="256" height="256" />
                <span>“{word}”</span>
              </button>
            ))}
          </div>
        </div>
        <div className="pair__result" role="status">
          {said === null ? (
            <>
              <img src="/art/mic.webp" alt="" width="256" height="256" />
              <p className="pair__heard">Trill is ready to listen.</p>
              <p>Its answer will appear here as soon as you choose a word.</p>
            </>
          ) : right ? (
            <>
              <img key={pair.id} className="pop" src="/art/star.webp" alt="" width="256" height="256" />
              <p className="pair__heard">Trill heard “{pair.target}”.</p>
              <p>That was clear, so your child earns a star. The score is saved and the recording is deleted.</p>
            </>
          ) : (
            <>
              <img key={pair.id} className="pop" src="/art/bird.webp" alt="" width="256" height="256" />
              <p className="pair__heard">Trill heard “{pair.heard}”, so {pair.slip}.</p>
              <p>Your child hears a tip: {pair.tip} The recording is kept for the therapist.</p>
            </>
          )}
        </div>
      </div>
      <div className="pair__foot">
        <p className="pair__note">This is a sample with set answers, and it does not use your microphone.</p>
        <a className="btn btn--secondary" href="/app/practice/try">Try a full practice session</a>
      </div>
    </div>
  )
}
