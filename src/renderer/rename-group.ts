// Đổi tên of a family or a Chi phái (docs/plans/plan-4.md decision 7), shared by FamilyPage and ChiPhaiPage (T-125).
// Order: check the name (the same rule as main renameNote: no other note in the vault, letter case ignored), save `ten`,
// then rename the file. A refusal from main after `ten` was saved puts the old `ten` back. Typing the file's own name
// repairs a `ten` that differs from it. The bridge calls come in as `api`, so a test can run this on the real main writer.
import type { NoteRec } from '../core/records'
import { personNameError } from '../core/people'
import { nfc } from '../core/links'
import { plainError, plainRenameError, GROUP_NAME, type Plain } from '../shared/errors'

export type RenameApi = {
  notes(folder: string): Promise<NoteRec[]>
  saveNote(rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null): Promise<unknown>
  renameNote(oldRel: string, newRel: string): Promise<string[]>
}
export type Pending = Record<string, { from: string; to: string; error: Plain }>
/** `to`: the file is now there (the page closes the form); `error`: shown in the form; neither: a part-way stop is in `pending`. */
export type RenameResult = { to?: string; error?: Plain }

const msg = (e: unknown) => (e instanceof Error ? e.message : '')
const folderOf = (rel: string) => rel.slice(0, rel.lastIndexOf('/') + 1)

/** The page check before anything is saved: empty, the name rules, then every note in the vault and `linkOnly` (Chi phái known only from links). */
export async function groupNameError(api: RenameApi, rel: string, name: string, linkOnly: string[]): Promise<Plain | null> {
  if (!name) return GROUP_NAME.bad_name // a blank name would save `ten: ""` (T-121 finding 2)
  const bad = /[/\\]/.test(name) ? 'bad_name' : personNameError(name)
  if (bad) return GROUP_NAME[bad]
  const low = name.toLowerCase()
  // Main renameNote refuses a name used by any note (T-120); asking for the whole vault here gives the same answer (T-121 finding 1).
  const all = (await api.notes('')).filter(x => nfc(x.rel) !== nfc(rel)).map(x => x.name)
  if ([...all, ...linkOnly].some(n => nfc(n).toLowerCase() === low)) return plainError(new Error('cm:exists'), 'note')
  return null
}

/** The file rename, from Lưu or Thử lại; run again, it finishes (the PersonPage rules, T-83, T-86). Returns the error when the file did not move. */
/** `label`: what was saved before the file rename (`Ngày nhiệm kỳ` for Sửa ngày, PLAN plan 5 decision 13; `Họ tên` for a person). */
export async function moveGroupFile(api: Pick<RenameApi, 'renameNote'>, pending: Pending, cur: string, from: string, to: string, label = 'Tên'): Promise<unknown> {
  cur = nfc(cur)
  try {
    await api.renameNote(from, to)
    delete pending[cur]; delete pending[nfc(to)]
    return null
  } catch (e) {
    const moved = /cm:links_not_fixed/.test(msg(e))
    const was = pending[cur], there = !moved && cur === nfc(to) && was
    delete pending[cur]
    pending[moved || there ? nfc(to) : cur] = { from, to, error: there ? was.error : plainRenameError(e, label) }
    return moved ? null : e
  }
}

export async function renameGroup(api: RenameApi, pending: Pending, r: NoteRec, typed: string, logText: string, linkOnly: string[]): Promise<RenameResult> {
  const name = nfc(typed).trim()
  const oldTen = r.data.ten
  if (name === nfc(r.name)) {
    // The file's own name: nothing to move, but a `ten` left by an earlier stop is put right (T-121 finding 1).
    if (nfc(String(oldTen ?? '')) !== name) {
      try { await api.saveNote(r.rel, { ...r.data, ten: name }, r.body, logText, r.mtimeMs) } catch (e) { return { error: plainError(e, 'note') } }
    }
    delete pending[nfc(r.rel)]
    return { to: r.rel }
  }
  const bad = await groupNameError(api, r.rel, name, linkOnly)
  if (bad) return { error: bad }
  if (nfc(String(oldTen ?? '')) !== name) {
    try { await api.saveNote(r.rel, { ...r.data, ten: name }, r.body, logText, r.mtimeMs) } catch (e) { return { error: plainError(e, 'note') } }
  }
  const to = `${folderOf(r.rel)}${name}.md`
  const e = await moveGroupFile(api, pending, r.rel, r.rel, to)
  if (!e) return { to } // links_not_fixed too: the file moved; its sentence stays in `pending` under the new name
  // Main refused the name itself (a note made since the check, or a rule only main has): nothing moved, so `ten` goes back.
  if (!/cm:(exists|bad_name|bad_path)\b/.test(msg(e))) return {}
  const now = (await api.notes(folderOf(r.rel).slice(0, -1)).catch(() => [])).find(x => nfc(x.rel) === nfc(r.rel))
  if (!now || now.error || nfc(String(now.data.ten ?? '')) !== name) return {}
  const back: Record<string, unknown> = { ...now.data, ten: oldTen }
  if (oldTen === undefined) delete back.ten
  try { await api.saveNote(r.rel, back, now.body, logText, now.mtimeMs) } catch { return {} } // the pending sentence stays; typing the old name repairs it
  delete pending[nfc(r.rel)]
  return { error: plainError(e, 'note') }
}
