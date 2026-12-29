import { doors, people } from '../content'
import { Arrow, vars } from './ui'

/** The three ways into Trill. */
export function Doors() {
  return (
    <ul className="doors">
      {doors.map((d) => (
        <li key={d.href}>
          <a className="door" href={d.href} style={vars({ '--fill': d.fill })}>
            <img src={`/art/${d.art}.webp`} alt="" width="256" height="256" />
            <span className="door__name">{d.name}</span>
            <span className="door__text">{d.text}</span>
            <span className="door__arrow"><Arrow /></span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** What each person can and cannot see. */
export function People() {
  return (
    <div className="people">
      {people.map((p) => (
        <article key={p.title} className="people__card" style={vars({ '--fill': p.fill })}>
          <img src={`/art/${p.art}.webp`} alt="" width="256" height="256" />
          <h3>{p.title}</h3>
          <ul>{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
        </article>
      ))}
    </div>
  )
}
