const R = 'F:/Church Manager App/src/core/'
const M = require(R + 'ministries.ts'), P = require(R + 'people.ts'), L = require(R + 'lists.ts'), N = require(R + 'note.ts')
const lists = L.readStatusLists(undefined), today = new Date(2026, 11, 3)
let fail = 0
const J = JSON.stringify
const eq = (label: string, got: unknown, want: unknown) => { const ok = J(got) === J(want); if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : ` got=${J(got)} want=${J(want)}`}`) }
const info = (label: string, got: unknown) => console.log(`INFO ${label}: ${J(got)}`)
const rec = (name: string, data: any, error?: string) => ({ rel: name + '.md', name, data, body: '', mtimeMs: 0, ...(error ? { error } : {}) })
const age = (name: string, a: unknown, b: unknown) => M.parseMinistry(rec(name, { loai: 'tuoi', tuoi_tu: a, tuoi_den: b }))
const person = (name: string, d: any, err?: string) => P.parsePerson(rec(name, d, err), lists)
const nhi = age('Thiếu nhi', 6, 11), nien = age('Thiếu niên', 12, 17), thanh = age('Thanh niên', 18, 35), trung = age('Trung niên', 30, 55)
const all = [nhi, nien, thanh, trung], names = (x: any[]) => x.map(m => m.name)
const ageOf = (p: any) => P.ageAndGrade(p, today).age
const inNien = (name: string, birth: unknown) => person(name, { ...(birth === undefined ? {} : { ngay_sinh: birth }), ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020' }] })

// suggestion by age, birthday edges
eq('18th birthday today suggests Thanh niên', names(M.suggest(ageOf(person('a', { ngay_sinh: '2008-12-03' })), all)), ['Thanh niên'])
eq('18th birthday tomorrow still Thiếu niên', names(M.suggest(ageOf(person('a', { ngay_sinh: '2008-12-04' })), all)), ['Thiếu niên'])
eq('age 0, range 0-5', names(M.suggest(0, [age('Ấu', 0, 5)])), ['Ấu'])
eq('overlap 30 gives both', names(M.suggest(30, all)), ['Thanh niên', 'Trung niên'])

// unknown age: every form
for (const b of [undefined, '?', '', 'khoảng 2000', '2008-13-01', '2008-02-30', null, [2008], { y: 2008 }]) {
  const p = inNien('u', b)
  eq(`unknown birth ${J(b)}: no suggestion, not flagged`, [ageOf(p), M.suggest(ageOf(p), all).length, M.outOfRange(nien, [p], today).length], [null, 0, 0])
}
const fut = inNien('f', '2090'); info('future birth year age / flagged', [ageOf(fut), M.outOfRange(nien, [fut], today).length])
eq('YAML number year 2008 flagged', M.outOfRange(nien, [inNien('n', 2008)], today).length, 1)

// out-of-range list
const list = [inNien('18', '2008-01-01'), inNien('11', '2015-01-01'), inNien('12', '2014-01-01'), inNien('17', '2009-01-01'), inNien('?', '?')]
eq('outOfRange both sides, ends inside', M.outOfRange(nien, list, today).map((p: any) => p.name), ['18', '11'])
eq('broken person not listed', M.outOfRange(nien, [person('b', { ngay_sinh: '2000', ban_nganh: '[[Thiếu niên]]' }, 'yaml')], today), [])
eq('broken ministry flags nobody', M.outOfRange({ ...nien, rec: { ...nien.rec, error: 'yaml' } }, list, today), [])

// broken ranges
for (const [a, b] of [[17, 12], ['12', ''], [null, 17], [-5, 10], [0, 999], ['12.0', 17], [[12], 17], [true, 17], ['mười', 'hai']]) {
  const m = age('X', a, b)
  eq(`bad range ${J([a, b])}: kind tuoi, no range, nobody suggested/flagged`, [m.kind, m.from ?? null, M.suggest(14, [m]).length, M.outOfRange(m, [person('p', { ngay_sinh: '2000', ban_nganh: '[[X]]' })], today).length], ['tuoi', null, 0, 0])
}
info('range [[12], 17] parsed (txt of list)', age('X', [12], 17).from ?? null)

// move + hand-edited data
const move = (d: any) => M.moveMinistry(d, 'Thiếu niên', 'Thanh niên', '2026-12')
const open = (d: any, n: string) => M.membersOf(n === 'Thiếu niên' ? nien : thanh, [person('x', d)]).map((x: any) => x.role)
const two = { ho_ten: 'T', la: 'giữ', ban_nganh: ['[[Thiếu nhi]]', { ten: '[[Thiếu niên]]', vai: 'Ủy viên', tu: 2020, la: 1 }, { ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: '2024', den: null }, null] }
const t = move(two) as any
eq('two open: role is latest tu', open(two, 'Thiếu niên'), ['Phó ban'])
eq('two open: move closes both, keeps unknown keys, bare link, null', t.ban_nganh, ['[[Thiếu nhi]]', { ten: '[[Thiếu niên]]', vai: 'Ủy viên', tu: 2020, la: 1, den: '2026-12' }, { ten: '[[Thiếu niên]]', vai: 'Phó ban', tu: '2024', den: '2026-12' }, null, { ten: '[[Thanh niên]]', tu: '2026-12' }])
eq('two open: gone from old, Ban viên in new', [open(t, 'Thiếu niên'), open(t, 'Thanh niên')], [[], ['Ban viên']])
eq('two open: leave removes membership', open(M.leaveMinistry(two, 'Thiếu niên', '2026-12'), 'Thiếu niên'), [])
eq('role reset from Trưởng ban', open(move({ ban_nganh: [{ ten: '[[Thiếu niên]]', vai: 'Trưởng ban' }] }), 'Thanh niên'), ['Ban viên'])

// NFD, alias, folder links, plain text names
const D = (s: string) => s.normalize('NFD')
for (const ten of [D('[[Thiếu niên]]'), '[[Ban ngành/Thiếu niên|TN]]', 'Thiếu niên', D('Thiếu niên')]) {
  const d = { ban_nganh: [{ ten, vai: D('Thư ký') }] }
  eq(`match ${J(ten)} NFD=${ten !== ten.normalize('NFC')}: member, role NFC, move closes`, [open(d, 'Thiếu niên'), open(M.moveMinistry(d, D('Thiếu niên'), D('Thanh niên'), '2026-12'), 'Thiếu niên')], [['Thư ký'], []])
}
const nfdMin = M.parseMinistry(rec(D('Thiếu niên'), { loai: D('tuoi'), tuoi_tu: 12, tuoi_den: 17 }))
eq('NFD ministry file name', [nfdMin.name === 'Thiếu niên', M.membersOf(nfdMin, [inNien('m', '2010')]).length], [true, 1])
eq('NFD "Ban viên" never written', M.joinMinistry({}, D('Thanh niên'), D('Ban viên'), '2026-12').ban_nganh, [{ ten: '[[Thanh niên]]', tu: '2026-12' }])

// real file round trip: parseNote -> move -> serializeNote
for (const eol of ['\n', '\r\n']) {
  const raw = ['---', 'ho_ten: Lê Thị Hồng', 'ngay_sinh: 2008-01-01', '# ghi chú tay', 'la_lung: 007', 'ban_nganh:', '  - ten: "[[Thiếu nhi]]"', '    tu: 2015', '    den: 2020', '  - ten: "[[Thiếu niên]]"   # cũ', '    vai: Thư ký', '    tu: 2020', '---', 'Thân bài.', ''].join(eol)
  const note = N.parseNote(raw), out = N.serializeNote(note, move(note.data), note.body), back = N.parseNote(out)
  eq(`save ${J(eol)}: no error, data equals move`, [back.error ?? null, back.data.ban_nganh.length], [null, 3])
  eq(`save ${J(eol)}: untouched lines kept`, raw.split(eol).filter(l => !out.split(eol).includes(l)), [])
  info(`saved file ${J(eol)}`, out)
}
// hand-written one-map and flow-style forms still save
for (const form of ['ban_nganh: "[[Thiếu niên]]"', 'ban_nganh: {ten: "[[Thiếu niên]]", tu: 2020}', 'ban_nganh: [{ten: "[[Thiếu niên]]"}]', 'ban_nganh:\n  ten: "[[Thiếu niên]]"']) {
  const note = N.parseNote(`---\nho_ten: A\n${form}\n---\n`)
  try { const back = N.parseNote(N.serializeNote(note, move(note.data), note.body)); eq(`save form ${J(form)}`, [back.error ?? null, back.data.ban_nganh.length], [null, 2]) }
  catch (e: any) { fail++; console.log(`FAIL save form ${J(form)} threw ${e.message}`) }
}
console.log(`failures: ${fail}`)
