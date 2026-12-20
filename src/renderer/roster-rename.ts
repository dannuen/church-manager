// A person's new name follows into the roster (GOAL US4, check 9, the pastor's decision of 2026-12-20; T-462): what changes in
// `Cách đặt lịch.md` and the year files, and the question asked before anything is written. The person page saves it.
import { readSetup } from '../core/roster'
import { renameInYear } from '../core/roster-file'
import type { NoteRec } from '../core/records'
import type { NoteItem } from '../shared/api'
import type { Plain } from '../shared/errors'
import { linksTo, nfc, renameShown } from '../core/links'
import { rosterName } from './roster-lists'

export const ROSTER_DIR = 'Roster/Lịch phục vụ'
const SETUP = `${ROSTER_DIR}/Cách đặt lịch.md`

/** `items`: the roster files to write (never one that stays the same). */
export type RenamePlan = { items: NoteItem[]; title: string; text: string; act: string }

/** `was`: the person's note as it is now; `file`: its note name after the save. Null: the roster does not use the old name. */
export function renamePlan(roster: NoteRec[], people: NoteRec[], was: NoteRec, to: string, file: string): RenamePlan | null {
  const from = rosterName(was), path = was.rel.replace(/\.md$/i, '')
  const setupRec = roster.find(r => nfc(r.rel) === nfc(SETUP))
  if (!setupRec || from === to) return null
  const years = roster.flatMap(r => { const m = nfc(r.rel).startsWith(`${ROSTER_DIR}/`) && /^(\d{4})\.md$/.exec(nfc(r.rel).slice(ROSTER_DIR.length + 1)); return m ? [{ year: Number(m[1]), r }] : [] })
    .sort((a, b) => a.year - b.year)
  const read = setupRec.error ? null : readSetup(setupRec.data)
  if (read?.problems.some(p => p.code === 'ROSTER_NOT_OURS')) return null

  let lost = '' // what the app cannot read, said in the question
  const unread: string[] = [], items: NoteItem[] = [], cells: [number, number][] = [], kept: [number, number][] = []
  let lists = false, twins: string[] = [], taken: string[] = []
  if (!read?.setup || read.problems.length) {
    // The setup says who is in the lists: without it nobody can tell whose name a cell holds, so nothing is changed.
    const has = (r: NoteRec) => nfc(r.body + JSON.stringify(r.data)).includes(from)
    if (has(setupRec) || years.some(y => has(y.r))) lost = 'Tệp Cách đặt lịch.md bị lỗi hoặc ứng dụng không đọc được, nên cả lịch và danh sách phục vụ giữ tên cũ. Muốn đổi cả lịch, hãy sửa tệp đó trong Obsidian trước.'
  } else {
    const mine = (p: { nguoi?: unknown }) => typeof p.nguoi === 'string' && linksTo(p.nguoi, path)
    const entries = read.setup.danh_sach.flatMap(l => l.nguoi)
    const others = (name: string) => [
      ...people.filter(r => nfc(r.rel) !== nfc(was.rel) && rosterName(r) === name).map(r => r.name),
      ...(entries.some(p => !mine(p) && nfc(p.ten).trim() === name) ? [`một người tên "${name}" trong danh sách phục vụ`] : []),
    ]
    twins = others(from); taken = others(to)
    const data = structuredClone(setupRec.data) as { danh_sach?: { nguoi?: { nguoi?: unknown; ten?: unknown }[] }[] }
    for (const p of (data.danh_sach ?? []).flatMap(l => l?.nguoi ?? [])) if (p && mine(p) && typeof p.ten === 'string' && nfc(p.ten).trim() === from) { p.ten = to; lists = true }
    for (const { year, r } of years) {
      const y = renameInYear(r, read.setup, year, { from, to, plain: !twins.length, link: x => renameShown(x, path, from, to), follows: x => file !== was.name && linksTo(x, path, true) })
      if (y.cells) cells.push([year, y.cells])
      if (y.kept) kept.push([year, y.kept])
      if (y.unread) unread.push(`${year}.md`)
      if (y.data) items.push({ rel: r.rel, data: y.data, body: y.body!, mtimeMs: r.mtimeMs })
    }
    if (unread.length) lost = `Tệp ${unread.join(', ')} có chỗ bị lỗi hoặc ứng dụng không đọc được, nên tên cũ ở đó giữ nguyên.`
    if (lists) items.push({ rel: setupRec.rel, data, body: setupRec.body, mtimeMs: setupRec.mtimeMs })
  }
  if (!items.length && !cells.length && !kept.length && !lost) return null

  const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}` : xs[0])
  const n = (xs: [number, number][]) => `${xs.reduce((s, x) => s + x[1], 0)} ô lịch (${xs.map(([y, k]) => `năm ${y}: ${k} ô`).join(', ')})`
  const where = [lists && 'danh sách người phục vụ', cells.length && n(cells)].filter((x): x is string => !!x)
  const text = [
    where.length ? `"${from}" sẽ thành "${to}" trong ${and(where)}${cells.length ? ', cả ngày đã qua và sắp tới' : ''}.`
      : `Tên "${from}" sẽ thành "${to}" trong hồ sơ, còn các ô lịch không đổi.`,
    kept.length && `${n(kept)} ghi "${from}" được giữ nguyên, vì ${and(twins)} cũng mang tên này. Nếu cần, hãy tự sửa các ô đó.`,
    taken.length && `Lưu ý: tên "${to}" cũng là tên của ${and(taken)}, nên trong lịch sẽ có hai người cùng tên.`,
    lost,
    items.length && 'Bản cũ của các tệp lịch được cất trong Thùng rác của Windows.',
  ].filter(Boolean).join('\n')
  return { items, title: where.length ? 'Đổi tên trong lịch phục vụ?' : 'Lịch phục vụ giữ tên cũ', text, act: where.length ? 'Lưu và đổi tên' : 'Vẫn lưu tên mới' }
}

/** A name the roster files cannot hold: over 120 letters (the setup file would be refused) or only a dash (an empty place). */
export const ROSTER_PERSON_NAME: Plain = { text: 'Người này có tên trong lịch phục vụ, nên tên gọi phải có từ 1 đến 120 chữ và không được chỉ là dấu gạch. Hãy sửa ô Tên gọi rồi bấm Lưu lại. Chưa có gì được lưu.', retry: false }
export const badRosterName = (name: string): boolean => [...name].length > 120 || /^[-—–]$/.test(name)

type SaveApi = {
  trashRoster(rels: string[], mode: 'copy', logText: string): Promise<void>
  saveMany(items: NoteItem[], logText: string): Promise<number>
}
/** Writes the plan and the person in one saveMany, the person last: stopped part way, the profile still has the old name, so the
 *  same save again finishes what is left. Copies go to the Recycle Bin first; a file already copied as it is now (`copied`, an
 *  earlier try) is not copied twice. */
export async function saveRename(api: SaveApi, plan: RenamePlan | null, person: NoteItem, logText: string, copied: Record<string, number | null>): Promise<void> {
  const items = plan?.items ?? []
  const copy = items.filter(it => copied[it.rel] !== it.mtimeMs)
  for (let i = 0; i < copy.length; i += 20) { // main takes 20 files a call
    const some = copy.slice(i, i + 20)
    await api.trashRoster(some.map(c => c.rel), 'copy', `Lưu bản cũ vào Thùng rác: ${some.map(c => c.rel.split('/').pop()).join(', ')}`)
    for (const c of some) copied[c.rel] = c.mtimeMs
  }
  await api.saveMany([...items, person], logText)
}
