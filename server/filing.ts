import type { PracticeRecord } from '../src/practice/words.ts'
import { create, folder, read, replace } from './box.ts'
import type { Store } from './db.ts'
import { drawReport } from './report.ts'

type Practice = { id: string; name: string; demo: boolean }
/** Box does not allow slashes, control characters or trailing dots in names. */
const safe = (s: string) => s.replace(/[\\/\u0000-\u001f]/g, ' ').trim().replace(/\.+$/, '') || 'Unnamed'

/** Files one child's weekly report. Filing again on the same day replaces the report. */
export async function fileReport(store: Store, p: Practice, code: string, zone: string) {
  const child = store.practice(p, zone).children.find((c) => c.code === code)
  if (!child?.canFile) return
  const now = Date.now()
  const ending = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: zone }).format(now)
  // Anyone can open the demo, so its reports carry no typed text and always replace the same three files.
  const pdf = await drawReport({ practice: p.name, sample: p.demo, ending, child: p.demo ? { ...child, note: '' } : child })
  const owner = p.demo ? `demo:${child.name}` : child.code, week = p.demo ? 'sample' : ending

  const known = store.filed(owner, week)
  if (known && await replace(known.file, pdf)) { store.setFiled(owner, week, known.file, now); return now }

  const place = await folder(safe(p.demo ? `${p.name} (demo)` : p.name), await folder('Trill reports'))
  const name = safe(p.demo ? `${child.name}, sample report` : `${child.name}, week ending ${ending}`)
  let made = await create(`${name}.pdf`, place, pdf)
  if (made.taken && (p.demo || store.filedBy(made.id) === owner)) {
    await replace(made.id, pdf)
  } else {
    // The name belongs to another child's report, such as one who was removed, so that report is left alone.
    for (let n = 2; made.taken && n < 20; n++) made = await create(`${name} (${n}).pdf`, place, pdf)
    if (made.taken) throw new Error('No free name was found for this report.')
  }
  store.setFiled(owner, week, made.id, now)
  return now
}

/** Reads the latest filed report back from Box. */
export async function readReport(store: Store, p: Practice, code: string, zone: string) {
  const child = (store.practice(p, zone) satisfies PracticeRecord).children.find((c) => c.code === code)
  const last = child?.canFile && store.lastFiled(p.demo ? `demo:${child.name}` : child.code)
  return last ? read(last.file) : undefined
}

/** Files a report for every child who has practised in the last seven days. The Sprite runs this once a week. */
export async function fileEveryReport(store: Store) {
  let filed = 0, failed = 0
  for (const p of store.realPractices()) for (const c of store.practice(p, p.zone).children) {
    if (!c.week.some((d) => d.said)) continue
    try { if (await fileReport(store, p, c.code, p.zone)) filed++ } catch (e) { failed++; console.error((e as Error).message) }
  }
  return { filed, failed }
}
