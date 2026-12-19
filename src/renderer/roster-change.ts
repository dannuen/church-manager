// Changes after first use (GOAL US5, check 14; plan 10a "roster-setup page" and "Deletes"; T-413). The setup page edits a
// working copy of the LAST version (`workOf`); `fromDay` puts it back as a version from the day the pastor picks
// (`changeFrom`), so the days before keep their columns and names. Lists live outside versions: the working copy's lists,
// plus each old list an earlier version still points at (a split from a day leaves the earlier days their list).
import { changeFrom, type RosterSetup } from '../core/roster'
import { meetingDays, dayNum, dayText, type Day } from '../core/roster-dates'
import type { Cells, OffDays } from '../core/roster-file'
import type { Note } from '../core/note'
import { seedIds } from './roster-setup'
import { listsPlan } from './roster-lists'

const last = (s: RosterSetup) => s.phien[s.phien.length - 1]

/** A copy of the setup with its last version only, handing out ids above every id the setup ever used. */
export function workOf(old: RosterSetup): RosterSetup {
  const w: RosterSetup = { ...structuredClone(old), phien: [structuredClone(last(old))] }
  seedIds(w, old)
  return w
}

/** The working copy's services as the version from `day` on (`day` on or after the last version's `tu`). */
export function fromDay(old: RosterSetup, work: RosterSetup, day: Day): RosterSetup {
  const next = changeFrom(old, day, v => {
    const before = new Map(v.buoi.map(s => [s.id, s.ngay]))
    v.buoi = structuredClone(work.phien[0].buoi)
    // changeFrom pinned the count of an every-N-weeks service (moc); the copy keeps it when N and the day did not change.
    for (const s of v.buoi) {
      const o = before.get(s.id)
      if (s.ngay.kieu === 'tuan' && s.ngay.cach > 1 && !s.ngay.moc && o?.kieu === 'tuan' && o.moc && o.cach === s.ngay.cach && o.thu.join() === s.ngay.thu.join()) s.ngay.moc = o.moc
    }
  })
  const refs = new Set(next.phien.flatMap(v => v.buoi.flatMap(s => s.tiet_muc.flatMap(t =>
    [t.danh_sach, ...(t.phan ?? []).flatMap(p => [p.danh_sach, ...Object.values(p.danh_sach_le ?? {})])]))))
  const mine = new Set(work.danh_sach.map(l => l.id))
  next.danh_sach = [...structuredClone(work.danh_sach), ...old.danh_sach.filter(l => refs.has(l.id) && !mine.has(l.id)).map(l => structuredClone(l))]
  return next
}

/** The default of "Đổi từ ngày nào?": the first meeting day after `today` of the last version, else the day after. */
export function nextMeeting(setup: RosterSetup, today: Day): Day {
  const v = last(setup), from = dayText(dayNum(today) + 1), to = dayText(dayNum(today) + 400)
  const days = v.buoi.map(s => meetingDays(s, v, from, to)[0]).filter(Boolean).sort()
  return days[0] ?? from
}

/** A delete question as shown (Xoá buổi, Xoá lịch năm). `key`: what the pastor chose in it (the day); the same key with a new
 *  sentence means the files changed from outside, so it is a new question (`again`), never the old one with a new number,
 *  and the press that found it writes nothing (T-453 must-fix 1, optional 2). */
export type Said = { key: string; text: string; again: boolean }
export function sayNow(said: Said | null, key: string, text: string): Said {
  if (!said || said.key !== key) return { key, text, again: false }
  return said.text === text ? said : { key, text, again: true }
}
export const ASK_AGAIN = 'Tệp vừa được sửa bên ngoài ứng dụng, nên câu hỏi đã đổi. Xin đọc lại trước khi trả lời.'

/** Xoá buổi: the service leaves every version from `day` (from the first version's `tu`: entirely), and what goes. */
export function dropPlan(old: RosterSetup, id: string, day: Day, years: { year: number; note: Note }[]) {
  return listsPlan(old, changeFrom(old, day, v => { v.buoi = v.buoi.filter(s => s.id !== id) }), years)
}

/** Xoá lịch năm: the question's sentence, naming the file and what of that year goes. `partial`: the file was read only in
 *  part (a damaged table), so the counts may be short and the sentence says so instead of a false zero (T-446). */
export function yearDeleteText(year: number, cells: Cells, offDays: OffDays, partial = false): string {
  const all = Object.values(cells)
  const named = all.filter(c => c.some(x => x.text && x.text !== '-')).length
  const marks = all.filter(c => c.some(x => x.text === '-') && !c.some(x => x.text && x.text !== '-')).length
  const offs = Object.keys(offDays).length
  const xs = [named && `${named} ô đã có tên`, marks && `${marks} ô có dấu -`, offs && `${offs} ngày nghỉ`].filter(Boolean)
  const what = xs.length > 1 ? `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}` : xs[0] || ''
  const rest = `${partial ? 'Tệp này đọc không hết, có thể còn chữ trong đó. ' : ''}Cách đặt lịch và các năm khác giữ nguyên.`
  return what ? `Tệp ${year}.md sẽ vào Thùng rác của Windows: ${what} của năm ${year} sẽ không còn trong lịch. ${rest}`
    : `Tệp ${year}.md sẽ vào Thùng rác của Windows. ${partial ? '' : `Năm ${year} chưa có ô nào có tên. `}${rest}`
}
