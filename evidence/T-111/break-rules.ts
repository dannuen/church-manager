// Throwaway: try to break family / Chi phái rules on fake notes in a temp folder, pass results through serializeNote.
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseNote, serializeNote } from '../../src/core/note'
import { parseFamily, familiesOf, addMember, endMember, moveChiPhai, withoutFamily, notYetBelievers } from '../../src/core/families'
import { gatherChiPhai, setLeader } from '../../src/core/chiphai'

const dir = mkdtempSync(join(tmpdir(), 'cm-t111-'))
console.log('temp folder', dir)
let fails = 0
const ok = (n: string, c: boolean, extra = '') => { if (!c) fails++; console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${extra}`) }
const load = (name: string, raw: string) => {
  const p = join(dir, name + '.md'); writeFileSync(p, raw, 'utf8')
  const note = parseNote(readFileSync(p, 'utf8'))
  return { note, rec: { rel: `Gia đình/${name}.md`, name, data: note.data, body: note.body, error: note.error, mtimeMs: 0 } }
}
const save = (note: any, data: any, body = note.body) => serializeNote(note, data, body)
const changedLines = (a: string, b: string) => { const x = a.split('\n'), y = b.split('\n'); return y.filter(l => !x.includes(l)) }

const FAM = `---
ten: Gia đình A
dia_chi: 1 Đường X
chi_phai:
  - ten: "[[Chi phái 9]]"
    tu: 2020
thanh_vien:
  - nguoi: "[[A]]"
    vai: Chủ hộ
  - nguoi: "[[B]]"
    vai: Vợ
  - nguoi: "[[C]]"
    vai: Con
    den: 2025
cua_toi: giữ nguyên   # unknown field
---
Ghi chú chung
`
// 1. spec case
const fa = load('Gia đình A', FAM); const A = parseFamily(fa.rec)
ok('members A,B', A.members.map(m => m.person).join() === 'A,B')
ok('past C', A.past.map(m => m.person).join() === 'C')
ok('familiesOf C: 0 current 1 past', familiesOf('C', [A]).current.length === 0 && familiesOf('C', [A]).past.length === 1)
ok('chi phái 9 no note', gatherChiPhai([], [A]).some(g => g.cp.name === 'Chi phái 9' && !g.cp.rec))
// 2. person in two families
const fb = load('Gia đình B', FAM.replace('Gia đình A', 'Gia đình B').replace('[[B]]', '[[Z]]')); const B = parseFamily(fb.rec)
ok('A in two current', familiesOf('A', [A, B]).current.length === 2)
ok('Chi phái 9 counts 2 families, people distinct (A,B,Z)', (() => { const g = gatherChiPhai([], [A, B])[0]; return g.families.length === 2 && g.people.length === 3 })())
// 3. moveChiPhai twice same day
const m1 = moveChiPhai(fa.rec.data, 'Chi phái 1', '2026-11-29'); const m2 = moveChiPhai(m1, 'Chi phái 2', '2026-11-29')
const cp = (m2 as any).chi_phai
console.log(JSON.stringify(cp))
ok('moveChiPhai twice: length 3', cp.length === 3)
ok('old 2020 entry keeps den=2026-11-29 and tu', cp[0].den === '2026-11-29' && cp[0].tu === 2020 || cp[0].tu === '2020')
ok('same-day twice: only one open entry at end (Chi phái 2 current)', parseFamily({ ...fa.rec, data: m2 }).chiPhai === 'Chi phái 2')
ok('same-day twice: middle entry closed (den set)', !!cp[1].den, JSON.stringify(cp[1]))
const out2 = save(fa.note, m2)
ok('serialize moveChiPhai x2', out2.includes('cua_toi: giữ nguyên   # unknown field'))
console.log(changedLines(FAM, out2).join('\n'))
// 4. endMember not in family; and for person with no open entry; and twice
ok('endMember outsider returns same object', endMember(fa.rec.data, 'Nobody', '2026-01') === fa.rec.data)
ok('endMember already-ended C returns same object', endMember(fa.rec.data, 'C', '2026-01') === fa.rec.data)
ok('save no-op returns raw byte for byte', save(fa.note, endMember(fa.rec.data, 'Nobody', '2026-01')) === FAM)
const e1 = endMember(fa.rec.data, 'A', '2026-11-29')
const out3 = save(fa.note, e1)
ok('endMember A: C den 2025 untouched', out3.includes('den: 2025'))
ok('endMember A: only den line added', changedLines(FAM, out3).length === 1, JSON.stringify(changedLines(FAM, out3)))
// 4b. endMember with empty date -> den '' (reopens?)
const eEmpty = endMember(fa.rec.data, 'A', '   ')
ok('endMember blank date leaves A still current (den empty)', parseFamily({ ...fa.rec, data: eEmpty }).members.some(m => m.person === 'A'), 'den="" written: ' + JSON.stringify((eEmpty as any).thanh_vien[0]))
// 5. all-ended family
const allEnd = endMember(endMember(fa.rec.data, 'A', '2026-11'), 'B', '2026-11')
const fe = parseFamily({ ...fa.rec, data: allEnd })
ok('all ended -> ended true', fe.ended && fe.members.length === 0)
ok('all-ended family not in gatherChiPhai.families/people', (() => { const g = gatherChiPhai([], [fe]); return g.length === 1 && g[0].families.length === 0 && g[0].people.length === 0 })(), 'name still listed: ' + gatherChiPhai([], [fe]).map(g => g.cp.name))
ok('past members familiesOf', familiesOf('A', [fe]).current.length === 0 && familiesOf('A', [fe]).past.length === 1)
// 6. no chi_phai
const fn = load('Gia đình N', `---\nten: Gia đình N\nthanh_vien:\n  - nguoi: "[[A]]"\n    vai: Chủ hộ\n---\n`); const N = parseFamily(fn.rec)
ok('no chi_phai -> null, no crash', N.chiPhai === null)
ok('gatherChiPhai skips null name', gatherChiPhai([], [N]).length === 0)
const nm = moveChiPhai(fn.rec.data, 'Chi phái 3', '2026-11')
ok('moveChiPhai on no chi_phai creates 1 entry', (nm as any).chi_phai.length === 1)
const outN = save(fn.note, nm); console.log(outN)
ok('serialize no chi_phai result parses back', parseFamily({ ...fn.rec, data: parseNote(outN).data }).chiPhai === 'Chi phái 3')
// no thanh_vien / empty / garbage
const fg = load('G', `---\nten: G\nthanh_vien: oops\nchi_phai: [1, null, "x"]\n---\n`); const G = parseFamily(fg.rec)
ok('garbage lists no crash', G.ended && G.chiPhai === null)
// 7. NFD names
const nfd = 'Nguyễn Văn Ân'.normalize('NFD'), nfc = nfd.normalize('NFC')
const fd = load('Gia đình D', `---\nten: Gia đình D\nchi_phai:\n  - ten: "[[${'Chi phái 3'.normalize('NFD')}]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[${nfd}]]"\n    vai: ${'Chủ hộ'.normalize('NFD')}\n---\n`); const D = parseFamily(fd.rec)
ok('NFD member read as NFC', D.members[0].person === nfc && D.members[0].role === 'Chủ hộ')
ok('NFD chi phái read as NFC', D.chiPhai === 'Chi phái 3')
ok('familiesOf NFD query', familiesOf(nfd, [D]).current.length === 1)
ok('endMember NFD query closes NFC-stored entry', parseFamily({ ...fd.rec, data: endMember(fd.rec.data, nfd, '2026-11') }).ended)
const cpNote = { rel: 'Chi phái/Chi phái 3.md', name: 'Chi phái 3'.normalize('NFD'), data: { ten: 'Chi phái 3', truong: [] }, body: '', mtimeMs: 0 }
ok('gatherChiPhai NFD note name matches NFC family link (one entry)', gatherChiPhai([cpNote], [D]).length === 1)
const ad = addMember(fd.rec.data, nfd + ' Mới'.normalize('NFD'), 'Con'.normalize('NFD'), '')
ok('addMember writes NFC link', (ad as any).thanh_vien[1].nguoi === `[[${(nfd + ' Mới').normalize('NFC')}]]`)
const outD = save(fd.note, ad); ok('serialize NFD add ok', outD.includes('[[' + (nfd + ' Mới').normalize('NFC') + ']]'))
// 8. member with no dates
ok('no-date member is current', A.members[0].since === undefined && A.members[0].until === undefined)
const am = addMember(fa.rec.data, 'D', 'Con', '')
ok('addMember blank date writes no tu key', !('tu' in (am as any).thanh_vien[3]))
ok('addMember duplicate person allowed? (person added twice)', (addMember(am, 'D', 'Con', '') as any).thanh_vien.length === 5, 'no duplicate guard in core')
const outAm = save(fa.note, am); ok('addMember: only appended lines changed', changedLines(FAM, outAm).every(l => /D|Con|nguoi|vai|- /.test(l)), JSON.stringify(changedLines(FAM, outAm)))
// 9. no-date chi_phai entry ordering: tu missing on both
const nd = moveChiPhai({ chi_phai: [{ ten: '[[X]]' }] }, 'Y', '')
console.log('no-date move:', JSON.stringify(nd))
ok('move with blank since: closes old with den "" => old stays OPEN (two open entries)', (nd as any).chi_phai.filter((e: any) => !e.den).length === 1, JSON.stringify((nd as any).chi_phai))
// 10. setLeader same-day twice and on empty note
const cp1 = { rel: 'Chi phái/Chi phái 1.md', name: 'Chi phái 1', data: { ten: 'Chi phái 1', truong: [] as any[] }, body: '', mtimeMs: 0 }
const l1 = setLeader(setLeader(cp1.data, 'A', '2026-11-29'), 'B', '2026-11-29') as any
ok('setLeader twice same day: B current', gatherChiPhai([{ ...cp1, data: l1 }], [])[0].cp.leader === 'B', JSON.stringify(l1.truong))
ok('leaders history kept (2)', gatherChiPhai([{ ...cp1, data: l1 }], [])[0].cp.leaders.length === 2)
// 11. withoutFamily / notYetBelievers
ok('notYetBelievers unknown person ignored', notYetBelievers(A, new Map()).length === 0)
// 12. serialize guard on broken YAML
const bad = load('Bad', '---\nten: [oops\n---\n')
let threw = false; try { save(bad.note, { ten: 'x' }) } catch { threw = true }
ok('broken note refuses to serialize', threw && !!bad.rec.error)
// 13. CRLF file, key order and comments kept
const crlf = FAM.replace(/\n/g, '\r\n'); const fc = load('CRLF', crlf)
const oc = save(fc.note, endMember(fc.rec.data, 'B', '2026-11-29'))
ok('CRLF kept', !/[^\r]\n/.test(oc))
ok('CRLF: one line changed', changedLines(crlf.replace(/\r/g, ''), oc.replace(/\r/g, '')).length === 1)
// 14. tu as number preserved
ok('year 2020 stays number-looking text, not rewritten', out2.includes('tu: 2020'))
// 15. very long name / many members
const many = Array.from({ length: 2000 }, (_, i) => ({ nguoi: `[[P${i}]]`, vai: 'Con' }))
const big = parseFamily({ ...fa.rec, data: { ...fa.rec.data, thanh_vien: many } }); ok('2000 members parse', big.members.length === 2000)
console.log(fails ? `\n${fails} FAILURES` : '\nALL OK')
