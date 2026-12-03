// T-101 Reviewer (final pass): attack on the T-100 save path. Fake data only, temp folders under os.tmpdir() (rule 13).
// Run: npx vitest run --config evidence/T-101/vitest.config.ts --silent=false --reporter=verbose
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeMany, saveNote, listNotes } from '../../src/main/writer'
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'

let top: string, dir: string, store: VaultStore
const N = 60
const rels = Array.from({ length: N }, (_, i) => `Người/Người ${String(i).padStart(3, '0')}.md`)
const p = (rel: string) => join(dir, rel)
const read = (rel: string) => readFileSync(p(rel), 'utf8')
// Shapes a hand-edited vault has: CRLF, BOM, comments, unknown keys, leading-0 phone, blank lines, no end newline.
const SHAPES = [
  (i: number) => `---\nho_ten: N${i}\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2001\n---\n`,
  (i: number) => `---\r\nho_ten: N${i}\r\n# chú thích\r\nla: 0912345678\r\ntrang_thai:\r\n  - ten: Tín hữu\r\n    tu: 2001\r\n---\r\nDòng một\r\nDòng hai\r\n`,
  (i: number) => `﻿---\nho_ten: "N${i}"\n\nkhac: [a, b]   \ntrang_thai:\n- ten: Tín hữu\n  tu: "2001"\n---\nthân bài không xuống dòng`,
  (i: number) => `---\nho_ten: N${i}\ntrang_thai:\n  - ten: Tín hữu   # cũ\n    tu: 2001\n    den: 2005\n  - ten: Tín hữu\n    tu: 2010\nx: {a: 1}\n---\n\nGhi chú.\n`,
]
const rawOf = (i: number) => SHAPES[i % SHAPES.length](i)
// The renamed line is a changed line: the spaces before its comment may be folded to one. Every other byte must stay.
const unrename = (t: string) => t.replace(/Tín hữu chính thức/g, 'Tín hữu')
const loose = (t: string) => t.replace(/Tín hữu +# cũ/, 'Tín hữu # cũ')
const renamed = (data: any) => ({ ...data, trang_thai: data.trang_thai.map((e: any) => (e.ten === 'Tín hữu' ? { ...e, ten: 'Tín hữu chính thức' } : e)) })
const logLines = () => { const d = p('_log'); return existsSync(d) ? readdirSync(d).flatMap(f => readFileSync(join(d, f), 'utf8').split(/\r?\n/).filter(Boolean)) : [] }
const tmpLeft = () => readdirSync(p('Người')).filter(f => f.endsWith('.tmp'))
const items = () => listNotes(store, 'Người').map(r => ({ rel: r.rel, data: renamed(r.data), body: r.body, mtimeMs: r.mtimeMs }))
// Runs `f` once, at the first main-loop turn (a writeMany tick) where `when()` is true.
const atTick = (when: () => boolean, f: () => void) => { const go = () => { if (when()) f(); else setImmediate(go) }; setImmediate(go) }

beforeEach(async () => {
  top = mkdtempSync(join(tmpdir(), 'cm-t101-'))
  dir = join(top, 'Vault')
  mkdirSync(p('Người'), { recursive: true })
  rels.forEach((rel, i) => writeFileSync(p(rel), rawOf(i)))
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rmSync(top, { recursive: true, force: true }))

test('B0 clean batch: every written file is exactly the guard-checked text of its own old bytes; one log line; no tmp file', async () => {
  const its = items()
  expect(await writeMany(store, its, 'Đổi tên trạng thái')).toBe(N)
  rels.forEach((rel, i) => {
    const old = parseNote(rawOf(i)), it = its.find(x => x.rel === rel)!, now = read(rel)
    expect(now, rel).toBe(serializeNote(old, it.data, it.body))
    expect(writeGuard(old, it.data, it.body, now), rel).toBe(true)
    expect(unrename(now), rel).toBe(loose(rawOf(i))) // nothing else changed, byte for byte
  })
  expect(logLines().length).toBe(1)
  expect(tmpLeft()).toEqual([])
})

test('B1 outside edit lands between the first pass and that file\'s write (cache not refreshed): never written over; part-way; Thử lại finishes with one log line', async () => {
  const its = items(), EDIT = '---\nho_ten: Sửa trong Obsidian\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2001\n---\nViết trong Obsidian.\n'
  let fired = false
  // File 0 is rewritten in the second pass before its first tick: so the first pass is over and files 24.. are not written yet.
  atTick(() => read(rels[0]).includes('chính thức'), () => { fired = true; writeFileSync(p(rels[40]), EDIT) })
  const err: any = await writeMany(store, its, 'Đổi tên trạng thái').catch(e => e)
  expect(fired).toBe(true)
  expect(err?.message).toBe('note_changed')
  expect(err.notes[0]).toBe(rels[40])
  expect(read(rels[40])).toBe(EDIT) // the Obsidian edit is whole
  expect(read(rels[39])).toContain('chính thức')
  expect(read(rels[41])).not.toContain('chính thức')
  expect(logLines().filter(l => l.includes('Đổi tên trạng thái')).length).toBe(1)
  // Thử lại: the screen reloads, builds the plan again from what main holds now.
  await store.refresh()
  expect(await writeMany(store, items(), 'Đổi tên trạng thái')).toBe(N - 40)
  expect(read(rels[40])).toBe(EDIT.replace('- ten: Tín hữu', '- ten: Tín hữu chính thức'))
  for (const rel of rels) expect(read(rel), rel).toContain('chính thức')
  expect(logLines().filter(l => l.includes('Đổi tên trạng thái')).length).toBe(1)
  expect(tmpLeft()).toEqual([])
})

test('B2 outside edit between the passes that main has already read (watcher caught up): refused by mtime, not built from the stale first-pass text', async () => {
  const its = items(), EDIT = '---\nho_ten: Sửa trong Obsidian\nmoi: 1\ntrang_thai:\n  - ten: Tín hữu\n    tu: 2001\n---\n'
  atTick(() => read(rels[0]).includes('chính thức'), () => { writeFileSync(p(rels[40]), EDIT); void store.put(rels[40], EDIT) }) // put has no await before it is done
  const err: any = await writeMany(store, its, 'Đổi').catch(e => e)
  expect(err?.message).toBe('note_changed')
  expect(read(rels[40])).toBe(EDIT)
})

test('B3 a file changed to the SAME bytes it had (touch) between the passes is still written correctly', async () => {
  const its = items()
  atTick(() => read(rels[0]).includes('chính thức'), () => writeFileSync(p(rels[40]), rawOf(40)))
  expect(await writeMany(store, its, 'Đổi')).toBe(N)
  expect(unrename(read(rels[40]))).toBe(loose(rawOf(40)))
})

test('B4 a second save of one note runs at a tick of the batch: both edits survive or one is refused; no text is lost or mixed', async () => {
  const its = items(), r40 = listNotes(store, 'Người').find(r => r.rel === rels[40])!
  let other: Promise<unknown> | null = null
  atTick(() => read(rels[0]).includes('chính thức'), () => { other = saveNote(store, rels[40], { ...r40.data, zalo: '0912 000 111' }, r40.body, 'Sửa người', r40.mtimeMs).catch(e => e) })
  const err: any = await writeMany(store, its, 'Đổi').catch(e => e)
  const res = await other
  const now = read(rels[40])
  // The single save came first on that file, so the batch must stop there and leave the zalo line.
  expect(res).toBe('written')
  expect(err?.message).toBe('note_changed')
  expect(now).toContain('zalo: 0912 000 111')
  expect(parseNote(now).error).toBeUndefined()
  expect(now.replace(/zalo: 0912 000 111\r?\n/, '')).toBe(rawOf(40))
  await store.refresh()
  await writeMany(store, items(), 'Đổi')
  expect(read(rels[40])).toContain('zalo: 0912 000 111')
  expect(read(rels[40])).toContain('chính thức')
  expect(tmpLeft()).toEqual([])
})

test('B5 the same batch started twice (double click): files end right, exactly one log line, nothing torn', async () => {
  const a = writeMany(store, items(), 'Đổi tên trạng thái').catch(e => e), b = writeMany(store, items(), 'Đổi tên trạng thái').catch(e => e)
  const [ra, rb] = await Promise.all([a, b])
  console.log('B5 results', ra?.message ?? ra, rb?.message ?? rb, (ra as any)?.notes?.length, (rb as any)?.notes?.length)
  rels.forEach((rel, i) => expect(unrename(read(rel)), rel).toBe(loose(rawOf(i))))
  // Whatever the two calls answered, finishing it leaves every file renamed.
  await store.refresh()
  await writeMany(store, items(), 'Đổi tên trạng thái')
  for (const rel of rels) expect(read(rel), rel).toContain('chính thức')
  expect(logLines().filter(l => l.includes('Đổi tên trạng thái')).length).toBe(1)
  expect(tmpLeft()).toEqual([])
})

test('B6 a watcher-style refresh running through the whole batch: no file wrong, no false "Sửa ngoài ứng dụng" line', async () => {
  let stop = false
  const spin = (async () => { while (!stop) { await store.refresh(); await new Promise(r => setImmediate(r)) } })()
  const n = await writeMany(store, items(), 'Đổi').catch(e => e)
  stop = true; await spin
  console.log('B6 result', (n as any)?.message ?? n)
  await store.refresh()
  if (typeof n !== 'number') await writeMany(store, items(), 'Đổi')
  rels.forEach((rel, i) => expect(unrename(read(rel)), rel).toBe(loose(rawOf(i))))
  for (const rel of rels) expect(read(rel), rel).toContain('chính thức')
  for (const rel of rels) expect(store.get(rel)!.note!.raw, rel).toBe(read(rel)) // main's copy is the file
})

// --- CRLF body (bodyEnds): every other byte stays ---
const rnd = (seed: number) => () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
test('B7 CRLF and mixed bodies, 4,000 random edits: top part byte for byte, untouched lines keep their ending, the text is the typed text, body sent back unchanged writes nothing', () => {
  const r = rnd(101), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const fronts = ['---\r\nho_ten: Ba # c\r\nla: 0912\r\n---\r\n', '---\nho_ten: Ba\n---\n', '﻿---\r\nho_ten: Ba\r\n\r\n---  \r\n', '']
  let bad: string[] = [], written = 0
  for (let k = 0; k < 4000; k++) {
    const front = pick(fronts), nl = Math.floor(r() * 6)
    const lines = Array.from({ length: nl }, (_, i) => `d${i}${pick(['', ' x', 'é'])}`)
    const ends = lines.map(() => pick(['\r\n', '\r\n', '\n']))
    const lastOpen = nl > 0 && r() < 0.3
    const oldBody = lines.map((l, i) => l + (i === nl - 1 && lastOpen ? '' : ends[i])).join('')
    const raw = front + oldBody, old = parseNote(raw)
    if (old.error) continue
    // what the textarea gives back
    const typedSame = old.body.replace(/\r\n/g, '\n')
    if (serializeNote(old, old.data, typedSame) !== raw) bad.push(`same body rewrote: ${JSON.stringify(raw)}`)
    // one edit: change, add or delete a line
    const t = typedSame.split('\n'), at = Math.floor(r() * (t.length || 1)), op = pick(['chg', 'add', 'del'])
    if (op === 'chg') t[at] = t[at] + '!'; else if (op === 'add') t.splice(at, 0, 'MỚI'); else if (t.length > 1) t.splice(at, 1)
    const typed = t.join('\n')
    let out: string
    try { out = serializeNote(old, old.data, typed) } catch (e: any) { bad.push(`threw ${e.message}: ${JSON.stringify(raw)} + ${JSON.stringify(typed)}`); continue }
    written++
    const back = parseNote(out)
    const oldFront = raw.slice(0, raw.length - old.body.length), newFront = out.slice(0, out.length - back.body.length)
    if (newFront !== oldFront && !(oldFront && !oldFront.endsWith('\n'))) bad.push(`front changed: ${JSON.stringify(raw)} -> ${JSON.stringify(out)}`)
    if (back.body.replace(/\r\n/g, '\n') !== typed) bad.push(`text differs: ${JSON.stringify(typed)} -> ${JSON.stringify(back.body)}`)
    if (/\r(?!\n)/.test(out)) bad.push(`lone CR: ${JSON.stringify(out)}`)
    if (!raw.includes('\r\n') && out.includes('\r')) bad.push(`LF file got CR: ${JSON.stringify(out)}`)
    // untouched lines (same text at the same place from the start, or from the end) keep their own ending
    const ol = old.body.match(/[^\n]*\n|[^\n]+$/g) ?? [], nw = back.body.match(/[^\n]*\n|[^\n]+$/g) ?? []
    const tx = (l: string) => l.replace(/\r?\n$/, '')
    for (let i = 0; i < Math.min(ol.length, nw.length) && tx(ol[i]) === tx(nw[i]); i++) if (ol[i] !== nw[i] && ol[i].endsWith('\n') && nw[i].endsWith('\n')) bad.push(`start line ${i} ending changed: ${JSON.stringify(old.body)} -> ${JSON.stringify(back.body)}`)
    for (let i = 1; i <= Math.min(ol.length, nw.length) && tx(ol[ol.length - i]) === tx(nw[nw.length - i]); i++) if (ol[ol.length - i] !== nw[nw.length - i] && ol[ol.length - i].endsWith('\n') && nw[nw.length - i].endsWith('\n')) bad.push(`end line -${i} ending changed: ${JSON.stringify(old.body)} -> ${JSON.stringify(back.body)}`)
  }
  console.log('B7 saves checked', written, 'problems', bad.length, bad.slice(0, 8))
  expect(bad).toEqual([])
})
