import { join } from 'node:path'
import PDFDocument from 'pdfkit'
import { describe, type ChildRecord } from '../src/practice/words.ts'

const FONT = join(import.meta.dirname, 'fonts', 'Onest.ttf')
const ink = '#333333', quiet = '#666666', purple = '#846b9c', line = '#dddddd'
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export type ReportInput = { practice: string; sample: boolean; child: ChildRecord; ending: string }

/** Draws one child's week on a single A4 page. It holds scores and the therapist's note, and never recordings. */
export function drawReport({ practice, sample, child, ending }: ReportInput): Promise<Buffer<ArrayBuffer>> {
  const { name, week, note } = child
  const days = week.filter((d) => d.said).length
  const said = week.reduce((n, d) => n + d.said, 0), clear = week.reduce((n, d) => n + d.clear, 0)
  const waiting = child.flags.length
  const doc = new PDFDocument({ size: 'A4', margin: 56, lang: 'en-GB', info: { Title: `${name}’s week of practice`, Author: practice, Creator: 'Trill' } })
  const parts: Buffer[] = []
  const done = new Promise<Buffer<ArrayBuffer>>((resolve, reject) => {
    doc.on('data', (d: Buffer) => parts.push(d)).on('end', () => resolve(Buffer.concat(parts))).on('error', reject)
  })
  const left = 56, width = doc.page.width - 112
  const text = (s: string, size: number, color = ink, gap = 0.6) => {
    doc.font(FONT).fontSize(size).fillColor(color).text(s, left, doc.y, { width, lineGap: 3 })
    doc.moveDown(gap)
  }

  text(`${practice}${sample ? ' (sample report)' : ''}`, 10, quiet, 0.2)
  text(`Week ending ${ending}`, 10, quiet, 1.6)
  text(`${name}’s week of practice`, 28, ink, 0.5)
  text(`${name} practised on ${words[days]} of the last seven days. Of the ${said} words that ${name} said, ${clear} ${plural(clear, 'was', 'were')} clear.`, 12, ink, 1.6)

  text('Clear words out of all the words said each day', 10, quiet, 0)
  const top = doc.y + 24, height = 150, base = top + height, step = width / 7
  week.forEach((d, i) => {
    const x = left + i * step
    if (d.said) {
      const h = Math.max(2, (d.clear / d.said) * height)
      doc.roundedRect(x + step / 2 - 12, base - h, 24, h, 2).fill(purple)
      doc.fillColor(ink).fontSize(11).text(`${d.clear}/${d.said}`, x, base - h - 17, { width: step, align: 'center' })
    }
    doc.fillColor(quiet).fontSize(10).text(d.day.slice(0, 3), x, base + 8, { width: step, align: 'center' })
  })
  doc.moveTo(left, base).lineTo(left + width, base).lineWidth(0.75).stroke(quiet)
  doc.y = base + 46

  text(`${name} is working on ${describe(child.sound, child.position)}. ${waiting
    ? `${plural(waiting, 'One try is', `There are ${waiting} tries`)} waiting for the therapist to hear.` : 'The therapist has heard every flagged try.'}`, 12, ink, 1.2)
  if (note.trim()) {
    text('Therapist’s note', 10, quiet, 0.2)
    text(note.trim(), 12, ink, 1.2)
  }
  doc.moveTo(left, doc.y).lineTo(left + width, doc.y).lineWidth(0.75).stroke(line)
  doc.y += 14
  text('Trill supports practice at home. It does not diagnose, and it does not replace a therapist.', 9, quiet, 0)
  doc.end()
  return done
}
