// T-120 Reviewer probes for T-119 (commit 0ee9f8b). Run:
//   npx vitest run --config evidence/T-120/vitest.config.ts
// Fake vault in the temp folder only (CONSTITUTION rule 13). FAKE_VAULT = a copy target for the 1,000-person fake church.
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, cp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { createNote, listNotes } from '../../src/main/writer'
import { familyGroups } from '../../src/core/families'
import { noteName } from '../../src/core/links'
import { parsePerson } from '../../src/core/people'
import { readStatusLists } from '../../src/core/lists'

const now = new Date(2026, 10, 29, 9, 30)
let dir: string
let store: VaultStore
const tree = async () => (await readdir(dir, { recursive: true })).map(String).sort()
const read = (rel: string) => readFile(join(dir, rel), 'utf8')
const fam = (name: string, who: string, cp = 'Chi phái 1') => `---\nten: ${name}\ndia_chi: 12 Lê Lợi\nchi_phai:\n  - ten: "[[${cp}]]"\n    tu: 2020\nthanh_vien:\n  - nguoi: "[[${who}]]"\n    vai: Chủ hộ\n---\n`
const person = (n: string) => `---\nho_ten: ${n}\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2010\n---\n`
const HUNG = 'Gia đình/Gia đình Trần Văn Hùng.md', BINH = 'Gia đình/Gia đình Lê Văn Bình.md'

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t120-'))
  for (const f of ['Người', 'Gia đình', 'Chi phái', 'Danh sách']) await mkdir(join(dir, f))
  for (const n of ['Trần Văn Hùng', 'Lê Văn Bình', 'Phạm Thị Cô Đơn']) await writeFile(join(dir, 'Người', `${n}.md`), person(n))
  await writeFile(join(dir, 'Chi phái', 'Chi phái 1.md'), '---\nten: Chi phái 1\ntruong: []\n---\n')
  await writeFile(join(dir, HUNG), fam('Gia đình Trần Văn Hùng', 'Trần Văn Hùng'))
  await writeFile(join(dir, BINH), fam('Gia đình Lê Văn Bình', 'Lê Văn Bình', 'Chi phái 3')) // Chi phái 3 is link-only
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const groups = () => familyGroups(listNotes(store, 'Gia đình'), listNotes(store, 'Người').map(r => parsePerson(r, readStatusLists(undefined))))
const names = () => { const g = groups(); return { current: g.current.map(f => f.name), old: g.old.map(f => f.name), broken: g.broken.map(r => r.name), alone: g.alone.map(p => p.rec.name) } }
const mk = (rel: string) => createNote(store, rel, { ten: noteName(rel) }, '', 'Lập', now)

describe('broken family note', () => {
  test('control: no broken note, the one person with no family is offered', () => {
    expect(names()).toEqual({ current: ['Gia đình Lê Văn Bình', 'Gia đình Trần Văn Hùng'], old: [], broken: [], alone: ['Phạm Thị Cô Đơn'] })
  })

  test.each([
    ['open quote', (s: string) => Buffer.from(s.replace('12 Lê Lợi', '"12 Lê Lợi'))],
    ['tab indent', (s: string) => Buffer.from(s.replace('  - nguoi', '\t- nguoi'))],
    ['not UTF-8', (s: string) => Buffer.concat([Buffer.from(s), Buffer.from([0xff, 0xfe, 0xc3])])],
    ['front matter never closed', (s: string) => Buffer.from(s.replace(/---\n$/, ''))]
  ])('%s: only in broken; not current, not old; nobody offered', async (_n, breakIt) => {
    await writeFile(join(dir, HUNG), breakIt(fam('Gia đình Trần Văn Hùng', 'Trần Văn Hùng')))
    await store.refresh()
    const rec = listNotes(store, 'Gia đình').find(r => r.name === 'Gia đình Trần Văn Hùng')!
    const n = names()
    console.log(_n, 'error =', rec.error, JSON.stringify(n))
    if (!rec.error) return // the parser reads this input; then it is not a broken note
    expect(n).toEqual({ current: ['Gia đình Lê Văn Bình'], old: [], broken: ['Gia đình Trần Văn Hùng'], alone: [] })
  })

  test('the file is fixed again: back to current, and the offer returns', async () => {
    const good = fam('Gia đình Trần Văn Hùng', 'Trần Văn Hùng')
    await writeFile(join(dir, HUNG), good.replace('12 Lê Lợi', '"12 Lê Lợi'))
    await store.refresh()
    expect(names().broken).toEqual(['Gia đình Trần Văn Hùng'])
    await writeFile(join(dir, HUNG), good + '\n')
    await store.refresh()
    expect(names()).toEqual({ current: ['Gia đình Lê Văn Bình', 'Gia đình Trần Văn Hùng'], old: [], broken: [], alone: ['Phạm Thị Cô Đơn'] })
  })

  test('a broken family note keeps its name: a new family with that name is refused, the broken file is untouched', async () => {
    const bad = fam('Gia đình Trần Văn Hùng', 'Trần Văn Hùng').replace('12 Lê Lợi', '"12 Lê Lợi')
    await writeFile(join(dir, HUNG), bad)
    await store.refresh()
    const before = await tree()
    await expect(mk(HUNG)).rejects.toThrow('exists')
    await expect(mk('Chi phái/Gia đình Trần Văn Hùng.md')).rejects.toThrow('exists')
    expect(await read(HUNG)).toBe(bad)
    expect(await tree()).toEqual(before)
  })
})

describe('name used by a note in another folder', () => {
  test('refused in main for every spelling; nothing written, no stray file, no log line', async () => {
    await mkdir(join(dir, 'Tài liệu', 'Sâu'), { recursive: true })
    await writeFile(join(dir, 'Tài liệu', 'Sâu', 'Nội quy.md'), 'x')
    await writeFile(join(dir, 'Người', 'Nguyễn Ở Đĩa NFD.md'.normalize('NFD')), person('Nguyễn Ở Đĩa NFD'))
    await store.load()
    const before = await tree(), cpFile = await read('Chi phái/Chi phái 1.md'), hung = await read('Người/Trần Văn Hùng.md')
    for (const rel of [
      'Gia đình/Chi phái 1.md', 'Gia đình/chi phái 1.md', 'Gia đình/CHI PHÁI 1.md', 'Gia đình/Chi phái 1.md'.normalize('NFD'), 'GIA ĐÌNH/Chi phái 1.md',
      'Gia đình/Trần Văn Hùng.md', 'Gia đình/TRẦN VĂN HÙNG.md', 'Gia đình/Nguyễn Ở Đĩa NFD.md', 'Gia đình/Nội quy.md',
      'Chi phái/Gia đình Lê Văn Bình.md', 'Chi phái/Lê Văn Bình.md', 'Chi phái/nội quy.md', 'chi phái/Trần Văn Hùng.md'
    ]) await expect(mk(rel), rel).rejects.toThrow('exists')
    expect(await tree()).toEqual(before)
    expect(await read('Chi phái/Chi phái 1.md')).toBe(cpFile)
    expect(await read('Người/Trần Văn Hùng.md')).toBe(hung)
  })

  test('Tạo ghi chú for a link-only Chi phái is still possible; a free family name too', async () => {
    await mk('Chi phái/Chi phái 3.md')
    expect(await read('Chi phái/Chi phái 3.md')).toContain('ten: Chi phái 3')
    await mk('Gia đình/Gia đình Phạm Thị Cô Đơn.md')
    expect(await read('Gia đình/Gia đình Phạm Thị Cô Đơn.md')).toContain('Gia đình Phạm Thị Cô Đơn')
  })

  // The three below only record what main does today (console output); they assert nothing about right or wrong.
  test('RECORD: a note made outside the app in another folder after the store read', async () => {
    await writeFile(join(dir, 'Người', 'Người Mới Ngoài.md'), person('Người Mới Ngoài'))
    const r = await mk('Gia đình/Người Mới Ngoài.md').then(() => 'created', e => String(e.message))
    console.log('RECORD outside-made person, then family of that name:', r)
  })
  test('RECORD: main alone, family named like a link-only Chi phái', async () => {
    const r = await mk('Gia đình/Chi phái 3.md').then(() => 'created', e => String(e.message))
    console.log('RECORD family named like link-only Chi phái (main only):', r)
  })
  test('RECORD: a new person named like a Chi phái or a family; a family named like a log file', async () => {
    const p = await createNote(store, 'Người/Chi phái 1.md', { ho_ten: 'Chi phái 1' }, '', 'Thêm', now).then(() => 'created', e => String(e.message))
    await createNote(store, 'Người/Zed.md', { ho_ten: 'Zed' }, '', 'Thêm', now) // makes _log/2026-11.md
    const l = await mk('Gia đình/2026-11.md').then(() => 'created', e => String(e.message))
    console.log('RECORD person named Chi phái 1:', p, '| family named 2026-11 (a log file name):', l)
  })
})

// Timing on the 1,000-person fake church: FAKE_VAULT is copied to a temp folder first, so the generated one stays as made.
describe.runIf(process.env.FAKE_VAULT)('createNote vault scan, 1,000-person fake church', () => {
  test('milliseconds per family create', async () => {
    const big = await mkdtemp(join(tmpdir(), 'cm-t120-big-'))
    try {
      await cp(process.env.FAKE_VAULT!, big, { recursive: true })
      const s = new VaultStore(big)
      await s.load()
      const all = s.list(''), notes = all.filter(f => f.note).length
      const N = 50
      const run = async (folder: string, tag: string) => {
        const t: number[] = []
        for (let i = 0; i < N; i++) {
          const name = `${tag} ${i}`
          const t0 = performance.now()
          await createNote(s, `${folder}/${name}.md`, { ten: name }, '', `Lập: [[${name}]]`, now)
          t.push(performance.now() - t0)
        }
        t.sort((a, b) => a - b)
        return { mean: t.reduce((a, b) => a + b, 0) / N, median: t[N >> 1], max: t[N - 1] }
      }
      const person = await run('Người', 'Người Đo Thử')     // no scan: the control
      const family = await run('Gia đình', 'Gia đình Đo Thử') // with the scan
      // The scan line alone, as writer.ts line 246 runs it (worst case: no match, so every file is looked at).
      const low = 'không có tên này'
      const scan: number[] = []
      for (let i = 0; i < 200; i++) { const t0 = performance.now(); s.list('').some(f => f.note && noteName(f.rel).toLowerCase() === low); scan.push(performance.now() - t0) }
      scan.sort((a, b) => a - b)
      const f = (n: number) => n.toFixed(2)
      console.log(`TIMING files=${all.length} notes=${notes} creates=${N}`)
      console.log(`TIMING person create (no scan): mean ${f(person.mean)} ms, median ${f(person.median)} ms, max ${f(person.max)} ms`)
      console.log(`TIMING family create (scan):    mean ${f(family.mean)} ms, median ${f(family.median)} ms, max ${f(family.max)} ms`)
      console.log(`TIMING scan line alone (200 runs): mean ${f(scan.reduce((a, b) => a + b, 0) / 200)} ms, median ${f(scan[100])} ms, max ${f(scan[199])} ms`)
    } finally { await rm(big, { recursive: true, force: true }) }
  })
})
