// Cell editing on the roster page (plan 10a "Pages, rail and tile", "Whose cell is it"; T-411): typed text to slots, the save
// of one change to a year file with what it would lose (asked first), and the suggestions of a cell (never forced).
import { versionOn, type RosterSetup } from '../core/roster'
import { readYear, writeYear, lostCells, droppedRows, type Cells, type OffDays, type Slot } from '../core/roster-file'
import type { Day } from '../core/roster-dates'
import type { Note } from '../core/note'
import { str, linkName, type NoteRec } from '../core/records'
import { nfc } from '../core/links'
import { lossText } from './roster-setup'

/** The box's fields to a cell's slots: trimmed (the file keeps no spaces at the ends), `—` or `–` as `-` (empty on purpose),
 *  empty slots at the end dropped. A filled slot is the pastor's (10a: every typed slot is locked). `[]` = the cell is cleared. */
export function typedSlots(texts: string[]): Slot[] {
  const out = texts.map(t => nfc(t.trim())).map(t => (t === '—' || t === '–' ? '-' : t))
  while (out.length && out[out.length - 1] === '') out.pop()
  return out.map(text => ({ text, locked: text !== '' }))
}

/** A cell as one line of text (the conflict question, the undo check); `-` shows as `–`. */
export const cellText = (s: Slot[] | undefined): string =>
  (s ?? []).map(x => (x.text === '-' ? '–' : x.text)).filter(Boolean).join(', ')

/**
 * The year file to save after one change (`cells` and `offDays` are the whole file as the page wants it), and the question
 * when the write would lose more than that change: names, '-' marks, days off the write does not keep, or the pastor's own
 * rows (`droppedRows`). Same sentence as the setup's save (`lossText`, T-431). Throws on a file `readYear` refuses.
 */
export function yearSave(old: Note | null, setup: RosterSetup, year: number, cells: Cells, offDays: OffDays) {
  const y = writeYear(old, setup, year, cells, offDays)
  const after = readYear({ data: y.data, body: y.body }, setup, year)
  const dash = (s: Slot[] = []) => s.some(x => x.text === '-')
  const text = lossText(year, {
    lost: lostCells(cells, after.cells).length,
    marks: Object.keys(cells).filter(k => dash(cells[k]) && !dash(after.cells[k])).length,
    offs: Object.keys(offDays).filter(k => !(k in after.offDays)).length,
    rows: old ? droppedRows(old, setup, year).length : 0,
    later: 0,
  })
  return { y, text }
}

export type Suggestion = { text: string; detail: string }

/**
 * What the cell box suggests (GOAL US3: suggested, never forced): the people of the column's list who are not on leave
 * that day, then everyone in `Người` (the nickname, else the full name). `twins`: names that two or more people in `Người`
 * share; the box asks which one is meant and never picks (GOAL edge case).
 */
export function suggestionsFor(setup: RosterSetup, buoi: string, day: Day, key: string, people: NoteRec[]) {
  const [sitting, itemId, partId] = key.split(':')
  const item = versionOn(setup, day).buoi.find(s => s.id === buoi)?.tiet_muc.find(t => t.id === itemId)
  const part = item?.phan?.find(p => p.id === partId)
  const listId = part ? part.danh_sach_le?.[sitting] ?? part.danh_sach : item?.danh_sach
  const away = (n: { tu: Day; den?: Day }[] = []) => n.some(l => l.tu <= day && (!l.den || day < l.den))
  const listed0 = setup.danh_sach.find(l => l.id === listId)?.nguoi ?? []
  const fromList: Suggestion[] = listed0.filter(p => !away(p.nghi)).map(p => ({ text: nfc(p.ten), detail: '' }))
  // A person on leave in this column's list is not suggested from Người either (check 9, T-412); a free name by its text.
  const offNotes = new Set(listed0.filter(p => away(p.nghi) && p.nguoi).map(p => nfc(linkName(p.nguoi) ?? '')))
  const offTexts = new Set(listed0.filter(p => away(p.nghi) && !p.nguoi).map(p => nfc(p.ten)))
  const fromPeople: Suggestion[] = people.filter(r => !r.error && !offNotes.has(nfc(r.name))).map(r => {
    const full = nfc(str(r.data, 'ho_ten')) || r.name
    const text = nfc(str(r.data, 'ten_goi')) || full
    const born = /^\d{4}/.exec(str(r.data, 'ngay_sinh'))?.[0]
    return { text, detail: [text !== full ? full : '', born ? `sinh ${born}` : ''].filter(Boolean).join(', ') }
  }).filter(p => !offTexts.has(p.text)).sort((a, b) => a.text.localeCompare(b.text, 'vi') || a.detail.localeCompare(b.detail, 'vi'))
  const twins = new Map<string, Suggestion[]>()
  for (const p of fromPeople) twins.set(p.text, [...(twins.get(p.text) ?? []), p])
  for (const [k, v] of twins) if (v.length < 2) twins.delete(k)
  const listed = new Set(fromList.map(x => x.text))
  return { list: [...fromList, ...fromPeople.filter(p => !listed.has(p.text) || twins.has(p.text))], twins }
}
