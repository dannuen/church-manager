// T-139 Reviewer probe: the sentences of src/shared/errors.ts at 7184d75 against the file one commit before (errors-before.ts,
// from `git show 7184d75^:src/shared/errors.ts`, import path only changed) and against PLAN.md's error table.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as now from '../../src/shared/errors'
import * as before from './errors-before'

const AGAIN = 'Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'
const BASE = 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.'
const CODES = ['not_a_package', 'exists', 'onedrive', 'bad_name', 'bad_path', 'bad_list', 'note_has_error', 'note_changed', 'not_found', 'photo_outside',
  'too_long', 'note_locked', 'note_unsafe', 'links_not_fixed', 'other', 'boom', 'note_changed_later', 'too_many', 'usage']
const NOTES: string[][] = [[], ['Người/Lê Thị Mai.md'], ['Người/Lê Thị Mai.md', 'Gia đình/Gia đình Tô.md'], ['?Người/Lê Thị Mai.md'], ['Người/A.md', '?Người/B.md'], ['Người/A.md', 'Người/B.md', 'Người/C.md']]
const errs: unknown[] = [new Error('raw text'), 'note_changed', null, undefined, new Error('cm:'), new Error('note_changed')]
for (const c of CODES) for (const n of NOTES) errs.push(new Error(['cm:' + c, ...n].join('|')))
const OLD_KINDS = ['church', 'note', 'create', 'group'] as const
const out: string[] = []

test('every sentence other than the new one is byte for byte the same as before the commit', () => {
  let n = 0
  for (const e of errs) {
    expect((now.plainError as any)(e), 'default kind').toEqual((before.plainError as any)(e)); n++
    for (const k of OLD_KINDS) { expect(now.plainError(e, k), `${String((e as any)?.message)} / ${k}`).toEqual(before.plainError(e, k)); n++ }
    for (const total of [1, 2, 3, 5]) { expect(now.plainManyError(e, total)).toEqual(before.plainManyError(e, total)); n++ }
    for (const label of [undefined, 'Tên']) { expect(now.plainRenameError(e, label)).toEqual(before.plainRenameError(e, label)); n++ }
    expect(now.changed(e)).toBe(before.changed(e)); n++
  }
  expect(now.PERSON_NAME).toEqual(before.PERSON_NAME)
  expect(now.GROUP_NAME).toEqual(before.GROUP_NAME)
  expect(now.GROUP).toEqual(before.GROUP)
  expect(now.EARLY_END('2020')).toEqual(before.EARLY_END('2020'))
  expect(now.encodeError(Object.assign(new Error('note_changed'), { notes: ['a.md'] })).message).toBe(before.encodeError(Object.assign(new Error('note_changed'), { notes: ['a.md'] })).message)
  out.push(`compared ${n} results of plainError / plainManyError / plainRenameError / changed (${errs.length} errors): all equal to the commit before`)
})

test("kind 'edit': only note_changed gets the added sentence, with the exact wording, after the old text", () => {
  let same = 0, added = 0
  for (const e of errs) {
    const edit = now.plainError(e, 'edit'), note = before.plainError(e, 'note')
    if (now.changed(e)) {
      expect(edit).toEqual({ text: `${BASE} ${AGAIN}`, retry: true }); added++
      expect(Buffer.from(edit.text, 'utf8').equals(Buffer.from(BASE + ' ' + AGAIN, 'utf8'))).toBe(true)
    } else { expect(edit, String((e as any)?.message)).toEqual(note); same++ }
  }
  expect(AGAIN.normalize('NFC')).toBe(AGAIN)
  expect(added).toBeGreaterThan(0)
  out.push(`kind 'edit': ${added} note_changed errors get "<old text> ${AGAIN}"; ${same} other errors read exactly as kind 'note' did before the commit`)
  // note_changed that carries note names (never sent by saveNote for one file): on 'edit' the names are not shown, as on 'note'.
  expect(before.plainError(new Error('cm:note_changed|Người/A.md'), 'note').text).toBe(BASE)
})

test('PLAN.md error table: which sentences of errors.ts are in it byte for byte', () => {
  const plan = readFileSync(join(__dirname, '../../PLAN.md'), 'utf8')
  const loose = plan.replace(/`/g, '').replace(/\\\|/g, '|') // table cells escape | and wrap some words in backticks
  const seen = new Map<string, string>()
  for (const e of errs) for (const k of [...OLD_KINDS, 'edit'] as const) { const t = now.plainError(e, k).text; if (!seen.has(t)) seen.set(t, `${String((e as any)?.message)} / ${k}`) }
  let raw = 0, afterUnescape = 0; const not: string[] = []
  for (const [t, from] of seen) {
    if (plan.includes(t)) raw++
    else if (loose.includes(t)) afterUnescape++
    else not.push(`${from}: ${t}`)
  }
  out.push(`PLAN table: ${seen.size} different sentences from plainError; ${raw} are in PLAN.md byte for byte; ${afterUnescape} more once the table's backticks and \\| are removed; ${not.length} are not found as one piece:`)
  for (const l of not) out.push('  NOT IN PLAN AS ONE PIECE: ' + l)
  out.push(`old note_changed sentence in PLAN.md byte for byte: ${plan.includes(BASE)}`)
  out.push(`new sentence in PLAN.md: ${plan.includes(AGAIN)}`)
  expect(plan.includes(BASE)).toBe(true)
  // Sentences that are not in PLAN as one piece must be the same set before and after the commit (so none is a T-138 change) except the new one.
  const beforeSeen = new Set<string>()
  for (const e of errs) for (const k of OLD_KINDS) beforeSeen.add(before.plainError(e, k).text)
  const fresh = [...seen.keys()].filter(t => !beforeSeen.has(t))
  out.push(`sentences that did not exist before the commit: ${JSON.stringify(fresh)}`)
  expect(fresh).toEqual([`${BASE} ${AGAIN}`])
})

afterAll(() => writeFileSync(join(__dirname, 'errors-compare.txt'), out.join('\n') + '\n'))
