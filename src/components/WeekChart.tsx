import { vars } from './ui'
import type { Day } from '../practice/store'

/** The share of words that were clear on each day. One series, so it needs no legend. */
export function WeekChart({ week, name }: { week: Day[]; name: string }) {
  return (
    <figure className="chart">
      <figcaption>Clear words out of all the words said each day</figcaption>
      <div className="chart__plot" aria-hidden="true">
        {week.map((d) => (
          <div key={d.day} className="chart__day">
            <div className="chart__track">
              {d.said > 0 && <span className="chart__bar" style={vars({ '--part': d.clear / d.said })}><b>{d.clear}/{d.said}</b></span>}
              <span className="chart__tip">{d.day}: {d.said ? `${d.clear} of ${d.said} words were clear` : `${name} did not practise`}</span>
            </div>
            <span className="chart__label">{d.day.slice(0, 3)}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>Clear words each day</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Clear words</th></tr></thead>
        <tbody>{week.map((d) => <tr key={d.day}><th scope="row">{d.day}</th><td>{d.said ? `${d.clear} of ${d.said}` : 'No practice'}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
