// The import page's logic (plan 10a "roster-import page", GOAL US6, check 11; T-415). The core (core/roster-import, T-414)
// reads the tables and lists every place it does not understand; this file says each one in plain words, says which
// questions still block `Nhập`, and builds what `Nhập` writes: the setup (joined to a roster already there) and every year
// file, keeping every name already in them. Nothing about a particular church (plan 10a Global rule 1).
import { proposeSetup, type ImportAnswers, type ImportProblem, type ImportTable } from '../core/roster-import'
import { setupData, type RosterSetup } from '../core/roster'
import { readYear, writeYear, lostCells, droppedRows } from '../core/roster-file'
import type { Note } from '../core/note'
import type { Day } from '../core/roster-dates'
import { lossText } from './roster-setup'

const full = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`

/** One line of the preview: where, the file's own text, what the app will do, and the tick "leave it out" when allowed. */
export function problemLine(p: ImportProblem, tables: ImportTable[]): { where: string; text: string; does: string; leaveOut?: string } {
  const t = tables[p.table]
  const where = [p.day ? full(p.day) : '', p.col ?? ''].filter(Boolean).join(' · ') || t?.name || 'Cả tệp'
  const arrowNew = /(?:→|->)\s*(.+)$/.exec(p.text)?.[1].trim()
  const line = (does: string, leaveOut?: string) => ({ where, text: p.text, does, ...(p.canLeaveOut && leaveOut ? { leaveOut } : {}) })
  switch (p.kind) {
    case 'strike': return line('Giữ nguyên chữ gạch ngang.', 'Bỏ tên bị gạch')
    case 'arrow': return line('Giữ nguyên cả hai tên và mũi tên.', `Chỉ giữ tên mới: ${arrowNew ?? ''}`)
    case 'highlight': return line('Giữ tên, bỏ dấu tô màu (==).')
    case 'off': return p.does === 'day_off' ? line('Cả hàng ghi OFF: ngày này thành ngày nghỉ.', 'Không cho nghỉ ngày này') : line('Giữ chữ OFF trong ô.', 'Bỏ chữ OFF')
    case 'event': return line('Không giống tên người: giữ nguyên là chữ.', 'Bỏ chữ này')
    case 'no_date': return line('Hàng không có ngày: không nhập hàng này.')
    case 'bad_date': return line('Ngày không có thật: không nhập hàng này.')
    case 'twice': return line('Ngày này đã có một hàng trước: không nhập hàng thứ hai.')
    case 'date_text': return line('Chữ ghi sau ngày: không nhập chữ này.')
    case 'extra_cell': return line('Ô nằm ngoài các cột của bảng: không nhập chữ này.')
    case 'bad_table': return line('Bảng không có cột ngày: không nhập bảng này.')
    case 'no_year': return line('Không biết năm của bảng: hãy chọn năm ở trên.')
    case 'irregular': return line('Các ngày không cùng một thứ trong tuần: buổi này nhóm đúng những ngày có trong bảng.')
    case 'separate': return line('Có ngày trùng với một bảng trước: hãy chọn gộp vào đâu.')
    case 'ROSTER_NO_TABLE': return line('Không thấy bảng có cột ngày trong tệp này. Hãy chọn tệp khác.')
  }
}

/** The answer to a separate table's question: `own` (its own service) or `<table>:<sitting index | new>`. */
export type MergeChoice = string
/** The choices for a separate table: its own service, or one sitting (or a new one) of each other table's service. */
export function mergeChoices(tables: ImportTable[], i: number): { value: MergeChoice; label: string }[] {
  const others = tables.map((t, k) => ({ t, k })).filter(({ t, k }) => k !== i && t.days.length && t.overlaps === undefined)
  return [{ value: 'own', label: 'Để riêng thành một buổi' }, ...others.flatMap(({ t, k }) => [
    { value: `${k}:0`, label: `Gộp vào ${t.name} · Lễ 1` },
    { value: `${k}:new`, label: `Gộp vào ${t.name} · thêm một lễ mới` },
  ])]
}
/** The page's answers as the core's `merge` (a table kept as its own service has no entry). */
export function mergeAnswers(picked: Record<number, MergeChoice>): NonNullable<ImportAnswers['merge']> {
  const out: NonNullable<ImportAnswers['merge']> = {}
  for (const [i, v] of Object.entries(picked)) {
    const m = /^(\d+):(\d+|new)$/.exec(v)
    if (m) out[+i] = { into: +m[1], sitting: m[2] === 'new' ? 'new' : +m[2] }
  }
  return out
}
/** Problems the pastor must answer before `Nhập` (a separate table not yet placed, a table without a year). */
export const openAsks = (problems: ImportProblem[], picked: Record<number, MergeChoice>): number[] =>
  problems.filter(p => p.does === 'ask' && !(p.kind === 'separate' && picked[p.table])).map(p => p.id)

/**
 * What `Nhập` writes: the setup's frontmatter and each year file (the imported years and every year file of the app's
 * already there, so a new service gets its table). Each year keeps every cell and day off it has, then the imported
 * ones are added. `loss`: the question when a write would still drop names, '-' marks, days off or the pastor's rows.
 * `yearOf(y)` gives the year file on disk (the app's own, readable) or null.
 */
export function importPlan(tables: ImportTable[], answers: ImportAnswers, base: RosterSetup | null, yearOf: (y: number) => Note | null, diskYears: number[] = []) {
  const { setup, years } = proposeSetup(tables, answers, base)
  const all = [...new Set([...Object.keys(years).map(Number), ...diskYears])].sort((a, b) => a - b)
  const questions: string[] = []
  const files = all.map(year => {
    const old = yearOf(year)
    const before = old ? readYear(old, setup, year) : null
    if (before?.problems.some(p => p.code !== 'ROSTER_TABLE')) throw new Error('note_has_error')
    const add = years[year] ?? { cells: {}, offDays: {} }
    const y = writeYear(old, setup, year, { ...before?.cells, ...add.cells }, { ...before?.offDays, ...add.offDays })
    if (before) {
      const after = readYear({ data: y.data, body: y.body }, setup, year)
      const dash = (s: { text: string }[] = []) => s.some(x => x.text === '-')
      const text = lossText(year, {
        lost: lostCells(before.cells, after.cells).length, later: 0, rows: droppedRows(old, setup, year).length,
        offs: Object.keys(before.offDays).filter(k => !(k in after.offDays)).length,
        marks: Object.keys(before.cells).filter(k => dash(before.cells[k]) && !dash(after.cells[k])).length,
      })
      if (text) questions.push(text)
    }
    return { year, data: y.data, body: y.body }
  })
  return { setupData: setupData(setup), setup, files, loss: questions.length ? questions.join(' ') : null }
}
