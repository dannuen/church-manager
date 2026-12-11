// Biên bản rules (docs/plans/plan-8.md decisions 10 and 13). Pure core (CONSTITUTION 11): imports only core files.
import type { NoteRec } from './records'

export const BB_DIR = 'Tài liệu/Biên bản'

/** The file name (without extension) of a month's biên bản: `2025-03 Biên bản họp BCS`. */
export const bbBase = (month: string) => `${month} Biên bản họp BCS`

/** The month of a biên bản file name (`YYYY-MM Biên bản họp BCS.pdf` or `.md`, NFC), else null. */
export function bbMonth(name: string): string | null {
  return /^(\d{4}-(0[1-9]|1[0-2])) Biên bản họp BCS\.(pdf|md)$/.exec(name.normalize('NFC'))?.[1] ?? null
}

/** A biên bản file: directly in `Tài liệu/Biên bản/` with a biên bản name. Other files there are ordinary documents. */
/** `anyCase`: letter case ignored for the folder and the name, as Windows does (trashDocument's real-path guard, T-304). */
export function isBienBanFile(rel: string, anyCase = false): boolean {
  const low = (s: string) => anyCase ? s.toLowerCase() : s
  const r = low(rel.normalize('NFC')), dir = low(BB_DIR) + '/'
  return r.startsWith(dir) && !r.slice(dir.length).includes('/') && (anyCase ? BB_ANY.test(r.slice(dir.length)) : bbMonth(r.slice(dir.length)) !== null)
}
const BB_ANY = /^\d{4}-(0[1-9]|1[0-2]) biên bản họp bcs\.(pdf|md)$/

export type BBItem = { month: string; pdf?: string /* rel */; note?: NoteRec }

/** One item per month that has a PDF or a note directly in Biên bản/, oldest first; other names are skipped. */
export function listBienBan(files: { rel: string }[], notes: NoteRec[]): BBItem[] {
  const by = new Map<string, BBItem>()
  const item = (rel: string) => {
    if (!isBienBanFile(rel)) return null
    const month = bbMonth(rel.slice(BB_DIR.length + 1))!
    return by.get(month) ?? by.set(month, { month }).get(month)!
  }
  for (const f of files) if (/\.pdf$/.test(f.rel)) { const i = item(f.rel); if (i) i.pdf = f.rel }
  for (const n of notes) { const i = item(n.rel); if (i) i.note = n }
  return [...by.values()].sort((a, b) => a.month.localeCompare(b.month))
}

export type BBKey = 'summary' | 'decisions' | 'todo'
const HEADS: [BBKey, string][] = [['summary', 'Tóm tắt'], ['decisions', 'Quyết định'], ['todo', 'Việc cần làm']]
const BOUNDARY = /^\s*#{1,2}\s/ // a `# ` or `## ` line ends a section (### does not)
const blank = (l: string) => /^\s*$/.test(l)
const lineSplit = (body: string) => body.match(/[^\n]*\n|[^\n]+$/g) ?? []
const bare = (l: string) => l.replace(/\r?\n$/, '')
// The lines as text, without the blank lines at the start and the end.
function trimmed(lines: string[]): string {
  const t = lines.map(bare)
  while (t.length && blank(t[0]!)) t.shift()
  while (t.length && blank(t[t.length - 1]!)) t.pop()
  return t.join('\n')
}
// Where each section is: its heading line `h` and the line that ends it `end` (the next # or ## line, or the end).
function sections(lines: string[]): Map<BBKey, { h: number; end: number }> {
  const out = new Map<BBKey, { h: number; end: number }>()
  lines.forEach((l, i) => {
    const m = /^\s*##\s+(.+?)\s*$/.exec(bare(l).normalize('NFC'))
    const key = m && HEADS.find(([, t]) => t === m[1])?.[0]
    if (!key || out.has(key)) return
    let end = i + 1
    while (end < lines.length && !BOUNDARY.test(lines[end]!)) end++
    out.set(key, { h: i, end })
  })
  return out
}

/** The three sections' texts as written (blank lines at the start and end left out). */
export function bbSections(body: string): Record<BBKey, string> {
  const lines = lineSplit(body), secs = sections(lines)
  const text = (k: BBKey) => { const s = secs.get(k); return s ? trimmed(lines.slice(s.h + 1, s.end)) : '' }
  return { summary: text('summary'), decisions: text('decisions'), todo: text('todo') }
}

/** Each `- ` or `* ` item of the Quyết định section, the marker removed, trimmed; empty ones left out. */
export function bbDecisions(body: string): string[] {
  return bbSections(body).decisions.split('\n').map(l => /^\s*[-*]\s?(.*)$/.exec(l)?.[1]?.trim() ?? '').filter(Boolean)
}

/** One section's new text (the money setMonth rule, plan 7 decision 2): the same text keeps the body byte for byte; otherwise
 *  only that section's lines change, in the file's own line ending; a missing heading goes in order, else at the end. */
export function setBBSection(body: string, key: BBKey, text: string): string {
  const typedLines = text.replace(/\r\n?/g, '\n').split('\n')
  if (typedLines.some(l => BOUNDARY.test(l))) throw new Error('BB_NOTE')
  const lines = lineSplit(body), secs = sections(lines), sec = secs.get(key)
  const typed = trimmed(typedLines)
  if (typed === (sec ? trimmed(lines.slice(sec.h + 1, sec.end)) : '') && (sec || !typed)) return body
  const eol = /\r?\n/.exec(body)?.[0] ?? '\n'
  const noteText = typed ? typed.split('\n').map(l => l + eol).join('') : ''
  const join = (a: string[]) => a.join('')
  if (sec) {
    const head = lines[sec.h]!.endsWith('\n') ? lines[sec.h]! : lines[sec.h]! + eol
    const tail = lines.slice(sec.end)
    return join(lines.slice(0, sec.h)) + head + noteText + (tail.length ? eol : '') + join(tail)
  }
  const heading = `## ${HEADS.find(([k]) => k === key)![1]}${eol}${noteText}`
  const order = HEADS.map(([k]) => k), at = order.indexOf(key)
  const next = [...secs].filter(([k]) => order.indexOf(k) > at).sort((a, b) => a[1].h - b[1].h)[0]
  if (next) return join(lines.slice(0, next[1].h)) + heading + eol + join(lines.slice(next[1].h))
  let pre = body
  if (pre && !pre.endsWith('\n')) pre += eol
  if (lines.length && !blank(lines[lines.length - 1]!)) pre += eol
  return pre + heading
}

/** A new month's note: `thang` and three empty sections (GOAL check 8). */
export const newBBNote = (month: string) => ({ data: { thang: month }, body: '## Tóm tắt\n\n## Quyết định\n\n## Việc cần làm\n' })
