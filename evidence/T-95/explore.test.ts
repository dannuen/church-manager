// T-95 Reviewer: first looks at the write guard. Prints before/after; no asserts. Fake data, temp folders only.
// Run: npx vitest run --config evidence/T-95/vitest.config.ts evidence/T-95/explore.test.ts --silent=false > evidence/T-95/explore-out.txt
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote, writeMany } from '../../src/main/writer'
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'
import { makeFakeChurch } from '../../scripts/fake-church'

const show = (s: string) => s.replace(/\r/g, '<CR>').replace(/ +$/gm, m => '·'.repeat(m.length))
const save = (raw: string, f: (d: any, b: string) => [any, string]) => {
  const n = parseNote(raw); if (n.error) return 'BROKEN FIXTURE\n'
  const [d, b] = f(n.data, n.body)
  try { return serializeNote(n, d, b) } catch (e: any) { return `REFUSED: ${e.message}\n` }
}
const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string): string {
  const n = parseNote(raw)
  const box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data }
  if (typed !== clean(box)) out[k] = boxValue(n.data[k], kind, typed)
  try { return serializeNote(n, out, n.body) } catch (e: any) { return `REFUSED: ${e.message}\n` }
}
const p = (name: string, before: string, after: string) => console.log(`\n===== ${name}\n--- before\n${show(before)}--- after\n${show(after)}`)

test('X1 the boxes: a deleted line and a typed line', () => {
  const A = '---\nho_ten: A\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: "0901 111 111" # của mẹ\n    ghi: mẹ\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
  p('X1a delete BOTH lines, type a new one (Cô Tư: 0933 333 333)', A, formSave(A, 'dien_thoai', 'phones', () => 'Cô Tư: 0933 333 333'))
  p('X1b delete line 1, keep line 2, add a new line', A, formSave(A, 'dien_thoai', 'phones', b => b.split('\n')[1] + '\nCô Tư: 0933 333 333'))
  p('X1c replace line 1 by a new line in the same place', A, formSave(A, 'dien_thoai', 'phones', b => 'Cô Tư: 0933 333 333\n' + b.split('\n')[1]))
  const B = '---\nho_ten: A\ndien_thoai:\n  - so: "0901 111 111" # của mẹ, đã mất\n    ghi: số của mẹ\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
  p('X1d old line has no label; delete it and type a bare new number', B, formSave(B, 'dien_thoai', 'phones', b => '0933 333 333\n' + b.split('\n')[1]))
  const C = '---\nho_ten: A\nngay_khac:\n  - ten: Cưới # đã ly hôn 2020\n    ngay: 2010-05-20\n    lap_lai: true\n  - ten: Báp-têm\n    ngay: 2015-04-05\n---\n'
  p('X1e dates: replace line 1 by a new named date', C, formSave(C, 'ngay_khac', 'dates', b => 'Tốt nghiệp: 2022-06-01\n' + b.split('\n')[1]))
  const D = '---\nho_ten: A\ndien_thoai:\n  - &m\n    nhan: Mẹ\n    so: "0901 111 111"\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
  p('X1f deleted item had an anchor', D, formSave(D, 'dien_thoai', 'phones', b => 'Cô Tư: 0933 333 333\n' + b.split('\n')[1]))
})

test('X2 comments around a deleted or changed key', () => {
  const A = '---\n# HỒ SƠ - đừng xoá dòng này\nten_goi: An\nho_ten: A\n---\n'
  p('X2a delete the first key; a header comment sits right above it', A, save(A, (d, b) => { const { ten_goi, ...r } = d; return [r, b] }))
  const B = '---\nho_ten: A\ncon:\n  - "[[B]]"\n  # con nuôi: [[C]] (chưa có ghi chú)\nten_goi: An\n---\n'
  p('X2b delete ten_goi; the comment above it belongs to the list before', B, save(B, (d, b) => { const { ten_goi, ...r } = d; return [r, b] }))
  p('X2c change ten_goi; same file', B, save(B, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const C = '---\nho_ten: A\nten_goi: An\n# hết phần thông tin\n---\n'
  p('X2d delete the last key; a comment follows it', C, save(C, (d, b) => { const { ten_goi, ...r } = d; return [r, b] }))
  p('X2e change the last key; a comment follows it', C, save(C, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const D = '---\nho_ten: A\n\n# --- liên lạc ---\ndia_chi: 12 Lê Lợi\nten_goi: An\n---\n'
  p('X2f delete dia_chi; a section comment sits above it', D, save(D, (d, b) => { const { dia_chi, ...r } = d; return [r, b] }))
})

test('X3 line endings and the --- lines', () => {
  const mix1 = '---\r\nho_ten: A\nten_goi: An\ndia_chi: 12 Lê Lợi\n---\nThân.\n'
  p('X3a first line CRLF, the rest LF; change ten_goi', mix1, save(mix1, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const mix2 = '---\nho_ten: A\r\nten_goi: An\r\ndia_chi: 12 Lê Lợi\r\n---\r\nThân.\r\n'
  p('X3b first line LF, the rest CRLF; change ten_goi', mix2, save(mix2, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const mix3 = '---\r\nho_ten: A\r\nten_goi: An\ndia_chi: 12 Lê Lợi\r\n---\r\nThân.\r\n'
  p('X3c CRLF file with ONE LF line; change ho_ten', mix3, save(mix3, (d, b) => [{ ...d, ho_ten: 'B' }, b]))
  const f1 = '---  \nho_ten: A\nten_goi: An\n---\t\nThân.\n'
  p('X3d spaces after the opening --- and a tab after the closing ---', f1, save(f1, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const f2 = '---\n\nho_ten: A\nten_goi: An\n\n---\nThân.\n'
  p('X3e blank line after the opening --- and before the closing ---', f2, save(f2, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const f3 = '---\nho_ten: A\n\n\n\nten_goi: An\n  \ndia_chi: x\n---\nThân.\n'
  p('X3f three blank lines and a spaces-only line between keys', f3, save(f3, (d, b) => [{ ...d, dia_chi: 'y' }, b]))
  const f4 = '---\nho_ten: A\nghi_chu: |\n  một\n\n\n  hai\nten_goi: An\n---\n'
  p('X3g blank lines INSIDE a literal block of an untouched key', f4, save(f4, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const f5 = '---\nho_ten: A\nghi_chu: "một\n\n  hai"\nten_goi: An\n---\n'
  p('X3h blank line inside a quoted text of an untouched key', f5, save(f5, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const f6 = '---\n# đầu\n\n# hai\nho_ten: A\nten_goi: An\n---\n'
  p('X3i blank line between two comment lines', f6, save(f6, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
})

test('X4 inside a changed key: the other items', () => {
  const mk = (items: string) => `---\nho_ten: A\nds:\n${items}  - doi: cũ\n---\n`
  const change = (raw: string) => save(raw, (d, b) => [{ ...d, ds: d.ds.map((x: any) => (x && x.doi === 'cũ' ? { doi: 'mới' } : x)) }, b])
  const cases: [string, string][] = [
    ['numbers written oddly', '  - a: 0901234567\n    b: 0x1F\n    c: 1.50\n    d: +84\n    e: 0o17\n    f: 1e3\n    g: .5\n    h: 007.0\n    i: 12345678901234567890\n    j: -0\n    k: 1.\n'],
    ['.Inf / .NaN / ~ / Null / True / FALSE', '  - a: .Inf\n    b: .NaN\n    c: ~\n    d: Null\n    e: True\n    f: FALSE\n    g: -.INF\n    h: +.inf\n    i: NULL\n    j: TRUE\n'],
    ['flow item with odd spacing', '  - {a: 1,b: 2}\n  - [ x,y ]\n'],
    ['item with values lined up and a far comment', '  - nhan:   Nhà\n    so:     "0901"      # bàn\n'],
    ['item with a 4-indent literal block and a folded block', '  - ghi: |\n        dòng một\n        dòng hai\n    tom: >\n      gấp một\n      gấp hai\n'],
    ['item with a wrapped long plain value', '  - ghi: một hai ba\n      bốn năm\n'],
    ['explicit tags', '  - a: !!str 0123\n    b: !!int "7"\n    c: !!float 1\n'],
    ['quoted with escapes', '  - a: "x\\ty"\n    b: "\\u00e9"\n    c: \'it\'\'s\'\n    d: "a\\/b"\n    e: "\\x41"\n'],
  ]
  for (const [name, items] of cases) { const raw = mk(items); p('X4 ' + name, raw, change(raw)) }
})

test('X5 keys named like JavaScript built-ins', () => {
  const A = '---\nho_ten: A\nconstructor: thợ xây\ntoString: x\nten_goi: An\n---\n'
  p('X5a change ten_goi', A, save(A, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  p('X5b delete constructor', A, save(A, (d, b) => { const { constructor: _c, ...r } = d; return [r, b] }))
  const B = '---\nho_ten: A\n__proto__: x\nten_goi: An\n---\n'
  p('X5c __proto__ key, change ten_goi', B, save(B, (d, b) => [{ ...d, ten_goi: 'Hai' }, b]))
  const C = '---\nho_ten: A\nten_goi: An\n---\n'
  p('X5d ADD a key named valueOf', C, save(C, (d, b) => [{ ...d, valueOf: 'x' }, b]))
})

async function vaultWith(files: Record<string, string>) {
  const top = await mkdtemp(join(tmpdir(), 'cm-t95-')), dir = join(top, 'Vault')
  for (const [rel, raw] of Object.entries(files)) { await mkdir(join(dir, rel, '..'), { recursive: true }); await writeFile(join(dir, rel), raw) }
  const store = new VaultStore(dir); await store.load()
  const logOf = async () => { const d = await readdir(join(dir, '_log')).catch(() => []); return d.length ? await readFile(join(dir, '_log', d[0]), 'utf8') : '(no log)\n' }
  return { top, dir, store, logOf, read: (rel: string) => readFile(join(dir, rel), 'utf8') }
}

test('X6 rename: link spellings Obsidian follows', async () => {
  const forms = ['[[lê thị mai]]', '[[LÊ THỊ MAI]]', '[[Lê Thị Mai.md]]', '[[Người/Lê Thị Mai]]', '[[Lê Thị Mai|chị Mai]]', '[[Lê Thị Mai#Tiểu sử]]', '[[Lê Thị Mai^abc]]', '[[Lê Thị Mai ]]', '[[ Lê Thị Mai]]', '![[Lê Thị Mai]]', '[Mai](Lê%20Thị%20Mai.md)', '[[' + 'Lê Thị Mai'.normalize('NFD') + ']]']
  for (const f of forms) {
    const v = await vaultWith({ 'Người/Lê Thị Mai.md': '---\nho_ten: Lê Thị Mai\n---\n', 'Ban/X.md': `---\nban: "${f}"\n---\nThân: ${f}\n` })
    try {
      const r = await renameNote(v.store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md').then(c => 'no warning, changed=' + JSON.stringify(c), e => `${e.message} ${JSON.stringify(e.notes ?? '')}`)
      console.log(`X6 ${JSON.stringify(f)} -> ${r}\n   file after: ${JSON.stringify(await v.read('Ban/X.md'))}`)
    } finally { await rm(v.top, { recursive: true, force: true }) }
  }
})

test('X7 rename: a linking note the guard refuses (a hand-typed "ngay_sinh: " line)', async () => {
  const X = '---\nngay_sinh: \nban: "[[Lê Thị Mai]]"\n---\nThân [[Lê Thị Mai]].\n'
  const v = await vaultWith({ 'Người/Lê Thị Mai.md': '---\nho_ten: Lê Thị Mai\n---\n', 'Ban/X.md': X, 'Ban/Y.md': '---\nban: "[[Lê Thị Mai]]"\n---\n' })
  try {
    for (const round of [1, 2]) {
      const r = await renameNote(v.store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md').then(c => 'no warning, changed=' + JSON.stringify(c), e => `${e.message} ${JSON.stringify(e.notes ?? '')}`)
      console.log(`X7 round ${round}: ${r}\n  files: ${JSON.stringify(await readdir(join(v.dir, 'Người')))}\n  X after: ${JSON.stringify(await v.read('Ban/X.md'))}\n  Y after: ${JSON.stringify(await v.read('Ban/Y.md'))}\n  log:\n${await v.logOf()}`)
    }
  } finally { await rm(v.top, { recursive: true, force: true }) }
})

test('X8 batch: one refused file among three; what the error names', async () => {
  const ok = (n: string) => `---\nho_ten: ${n}\ntrang_thai:\n  - ten: Tín hữu\n---\n`
  const bad = '---\nho_ten: C\nngay_sinh: \ntrang_thai:\n  - ten: Tín hữu\n---\n'
  const v = await vaultWith({ 'Người/A.md': ok('A'), 'Người/B.md': ok('B'), 'Người/C.md': bad })
  try {
    const items = ['A', 'B', 'C'].map(n => { const note = v.store.get(`Người/${n}.md`)!.note!; return { rel: `Người/${n}.md`, data: { ...note.data, trang_thai: [{ ten: 'Tín hữu chính thức' }] }, body: note.body } })
    const r = await writeMany(v.store, items, 'Đổi tên trạng thái').then(n => `wrote ${n}`, e => `${e.message} notes=${JSON.stringify(e.notes ?? null)}`)
    console.log(`X8 ${r}\n  A unchanged: ${await v.read('Người/A.md') === ok('A')}  B unchanged: ${await v.read('Người/B.md') === ok('B')}  C unchanged: ${await v.read('Người/C.md') === bad}\n  log: ${await v.logOf()}`)
  } finally { await rm(v.top, { recursive: true, force: true }) }
})

test('X9 speed: a status rename over the 1,000-person fake church (main only, no window)', async () => {
  const top = await mkdtemp(join(tmpdir(), 'cm-t95-'))
  try {
    const dir = join(await makeFakeChurch(top, { people: 1000 }), 'Vault')
    const store = new VaultStore(dir); await store.load()
    const items = store.list('Người').filter(f => f.note && f.note.raw.includes('ten: Tín hữu\n')).map(f => ({
      rel: f.rel, body: f.note!.body, note: f.note!,
      data: JSON.parse(JSON.stringify(f.note!.data).replaceAll('"ten":"Tín hữu"', '"ten":"Tín hữu chính thức"')) }))
    let t = performance.now()
    for (const it of items) serializeNote(it.note, it.data, it.body)
    const build = performance.now() - t
    t = performance.now()
    for (const it of items) { const text = serializeNote(it.note, it.data, it.body); writeGuard(it.note, it.data, it.body, text) }
    const buildPlusGuard = performance.now() - t
    t = performance.now()
    const n = await writeMany(store, items.map(({ note, ...r }) => r), 'Đổi tên trạng thái')
    const all = performance.now() - t
    console.log(`X9 files=${items.length} written=${n}\n  build every text once (guard included): ${build.toFixed(0)} ms (${(build / items.length).toFixed(2)} ms per file)\n  build + one more guard pass: ${buildPlusGuard.toFixed(0)} ms -> the guard alone is about ${(buildPlusGuard - build).toFixed(0)} ms\n  writeMany in main, all files: ${all.toFixed(0)} ms (${(all / items.length).toFixed(1)} ms per file)`)
  } finally { await rm(top, { recursive: true, force: true }) }
}, 300_000)
