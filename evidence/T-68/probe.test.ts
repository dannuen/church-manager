// T-68 Tester probes on a fake church in os.tmpdir() (not OneDrive). Throwaway.
import { mkdtemp, readFile, writeFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { VaultStore } from '../../src/main/vault'
import { saveNote, createNote, writeMany, renameNote, listNotes } from '../../src/main/writer'
import { savePrivate, readPrivate, privatePath } from '../../src/main/private'

const now = new Date(2026, 10, 28, 9, 30)
const tree = async (d: string) => (await readdir(d, { recursive: true })).map(String).sort()
const out: string[] = []
const say = (s: string) => { out.push(s) }

async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'cm-t68-'))
  const pkg = await makeFakeChurch(join(root, 'church'), { people: 20 })
  const hub = join(root, 'Hub')
  const vault = join(pkg, 'Vault')
  const store = new VaultStore(vault); await store.load()
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  return { root, pkg, hub, vault, store, id }
}
const res = (p: Promise<unknown>) => p.then(r => 'OK ' + JSON.stringify(r), (e: any) => 'ERR ' + (e.code ? e.code + ' ' : '') + String(e.message).slice(0, 120))

test('A. path tricks through saveNote / createNote / writeMany / renameNote', async () => {
  const { root, store } = await setup()
  say('root=' + root)
  const paths = ['../x', '../x.md', '..\\x.md', '/x.md', 'C:/x.md', 'C:\\x.md', '\\\\srv\\s\\x.md', '_log/x.md', '_LOG/x.md', '_app/x.md', 'x.txt', 'Người/x.txt', 'x', 'Người/Mai: chị.md', 'Người/a.md:b.md', 'Người/../../x.md', 'x.md ']
  const before = await tree(root)
  for (const p of paths) {
    const r = [await res(saveNote(store, p, { ho_ten: 'X' }, '', 'Sửa', now)), await res(createNote(store, p, { ho_ten: 'X' }, '', 'Thêm', now)),
      await res(writeMany(store, [{ rel: p, data: { ho_ten: 'X' }, body: '' }], 'Đổi', now)), await res(renameNote(store, listNotes(store, 'Người')[0].rel, p, now))]
    say(`path ${JSON.stringify(p)} -> saveNote ${r[0]} | createNote ${r[1]} | writeMany ${r[2]} | renameNote ${r[3]}`)
  }
  const after = await tree(root)
  say('tree unchanged after all path tricks: ' + (JSON.stringify(before) === JSON.stringify(after)))
  if (JSON.stringify(before) !== JSON.stringify(after)) say('DIFF added ' + JSON.stringify(after.filter(x => !before.includes(x))) + ' / gone ' + JSON.stringify(before.filter(x => !after.includes(x))))
})

test('B. NFD vs NFC name', async () => {
  const { vault, store } = await setup()
  const nfc = 'Người/Nguyễn Văn Ân.md'.normalize('NFC'), nfd = nfc.normalize('NFD')
  say('nfc!=nfd bytes: ' + (nfc !== nfd))
  say('createNote NFC: ' + await res(createNote(store, nfc, { ho_ten: 'Nguyễn Văn Ân' }, '', 'Thêm', now)))
  say('createNote NFD (same name): ' + await res(createNote(store, nfd, { ho_ten: 'Nguyễn Văn Ân' }, '', 'Thêm', now)))
  say('saveNote NFD (edit the NFC one): ' + await res(saveNote(store, nfd, { ho_ten: 'Nguyễn Văn Ân', ten_goi: 'Ân' }, '', 'Sửa', now)))
  const files = (await readdir(join(vault, 'Người'))).filter(f => f.normalize('NFC').startsWith('Nguyễn Văn Ân'))
  say('files named Nguyễn Văn Ân on disk: ' + files.length + ' ' + JSON.stringify(files.map(f => f === f.normalize('NFC') ? 'NFC' : 'NFD')))
  say('content: ' + JSON.stringify(await readFile(join(vault, 'Người', files[0]), 'utf8')))
  await writeFile(join(vault, 'Người', 'Trần Thị Hạnh.md'.normalize('NFD')), '---\nho_ten: Trần Thị Hạnh\n---\n')
  const s2 = new VaultStore(vault); await s2.load()
  const names = listNotes(s2, 'Người').map(r => r.rel).filter(r => r.normalize('NFC').includes('Hạnh'))
  say('NFD file on disk listed as: ' + JSON.stringify(names) + ' isNFC=' + JSON.stringify(names.map(n => n === n.normalize('NFC'))))
  say('saveNote NFC path onto the NFD disk file: ' + await res(saveNote(s2, 'Người/Trần Thị Hạnh.md'.normalize('NFC'), { ho_ten: 'Trần Thị Hạnh', ten_goi: 'Hạnh' }, '', 'Sửa', now)))
  const hf = (await readdir(join(vault, 'Người'))).filter(f => f.normalize('NFC').startsWith('Trần Thị Hạnh'))
  say('Hạnh files on disk after: ' + hf.length + ' ' + JSON.stringify(hf.map(f => f === f.normalize('NFC') ? 'NFC' : 'NFD')))
  say('createNote NFC onto NFD disk file: ' + await res(createNote(s2, 'Người/Trần Thị Hạnh.md'.normalize('NFC'), { ho_ten: 'T' }, '', 'Thêm', now)))
})

test('C. unknown field and position kept; broken file; stale', async () => {
  const { vault } = await setup()
  const f = join(vault, 'Người', 'Lê Thị Obsidian.md')
  await writeFile(f, '---\nho_ten: Lê Thị Obsidian\nghi_chu_khac: viết trong Obsidian\ngioi_tinh: nữ\nmau_thich:\n  - xanh\n  - đỏ\ndien_thoai:\n  - nhan: Di động\n    so: "0901"\n---\nThân bài\n')
  const s2 = new VaultStore(vault); await s2.load()
  const rec = listNotes(s2, 'Người').find(r => r.name === 'Lê Thị Obsidian')!
  say('keys before: ' + JSON.stringify(Object.keys(rec.data)))
  say('save w/ ten_goi added: ' + await res(saveNote(s2, rec.rel, { ...rec.data, ten_goi: 'Mai' }, rec.body, 'Sửa', now)))
  const r2 = listNotes(s2, 'Người').find(r => r.name === 'Lê Thị Obsidian')!
  say('keys after: ' + JSON.stringify(Object.keys(r2.data)) + ' unknown=' + r2.data.ghi_chu_khac + ' mau=' + JSON.stringify(r2.data.mau_thich))
  say('file text: ' + JSON.stringify(await readFile(f, 'utf8')))
  say('save same again -> ' + await res(saveNote(s2, rec.rel, r2.data, r2.body, 'Sửa', now)))
  say('edit gioi_tinh: ' + await res(saveNote(s2, rec.rel, { ...r2.data, gioi_tinh: 'nam' }, r2.body, 'Sửa', now)))
  say('keys after edit: ' + JSON.stringify(Object.keys(listNotes(s2, 'Người').find(r => r.name === 'Lê Thị Obsidian')!.data)))
  await writeFile(join(vault, 'Người', 'Hỏng.md'), '---\nho_ten: [oops\n  bad: : :\n---\nxin chào\n')
  const s3 = new VaultStore(vault); await s3.load()
  const br = listNotes(s3, 'Người').find(r => r.name === 'Hỏng')!
  say('broken note error field: ' + JSON.stringify(br.error))
  const bt = await readFile(join(vault, 'Người', 'Hỏng.md'), 'utf8')
  say('saveNote on broken: ' + await res(saveNote(s3, br.rel, { ho_ten: 'Hỏng' }, 'x', 'Sửa', now)))
  say('broken file untouched: ' + ((await readFile(join(vault, 'Người', 'Hỏng.md'), 'utf8')) === bt))
  say('writeMany w/ broken among good: ' + await res(writeMany(s3, [{ rel: rec.rel, data: { ho_ten: 'Lê Thị Obsidian', z: 1 }, body: '' }, { rel: br.rel, data: {}, body: '' }], 'Đổi', now)))
  say('good file not changed by refused batch: ' + !(await readFile(f, 'utf8')).includes('z: 1'))
  const r3 = listNotes(s3, 'Người').find(r => r.name === 'Lê Thị Obsidian')!
  await writeFile(f, (await readFile(f, 'utf8')).replace('Mai', 'Mai-ngoai'))
  say('stale save after outside edit: ' + await res(saveNote(s3, r3.rel, { ...r3.data, dia_chi: 'x' }, r3.body, 'Sửa', now)))
  say('outside edit kept: ' + (await readFile(f, 'utf8')).includes('Mai-ngoai'))
})

test('D. private notes: nowhere in church, Hub log, bad paths', async () => {
  const { root, pkg, hub, vault, store, id } = await setup()
  const SECRET = 'BÍ-MẬT-ZEBRA-4417 kỷ luật vì lý do riêng'
  const rel = listNotes(store, 'Người')[0].rel
  say('person: ' + rel)
  say('savePrivate: ' + await res(savePrivate(hub, id, rel, SECRET, now)))
  say('savePrivate (2nd, multi-line, NFD path): ' + await res(savePrivate(hub, id, rel.normalize('NFD'), SECRET + '\nZEBRA dòng hai', now)))
  const all = async (d: string) => { const hits: string[] = []; for (const e of await readdir(d, { withFileTypes: true, recursive: true })) if (e.isFile()) { const p = join(e.parentPath, e.name); const t = await readFile(p, 'utf8').catch(() => ''); if (t.includes('ZEBRA') || t.includes('4417') || t.includes('kỷ luật vì')) hits.push(p) } return hits }
  say('hits for secret in WHOLE church package: ' + JSON.stringify(await all(pkg)))
  say('hits for secret in Hub: ' + JSON.stringify((await all(hub)).map(p => p.replace(root, '<root>'))))
  const hl = await readFile(join(hub, '_log', '2026-11.md'), 'utf8')
  say('Hub log: ' + JSON.stringify(hl))
  say('Hub log has note text: ' + /ZEBRA|4417|kỷ luật/.test(hl))
  const logs = await readdir(join(vault, '_log')).catch(() => [] as string[])
  const lt = (await Promise.all(logs.map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
  say('church _log files: ' + JSON.stringify(logs) + ' mentions private note? ' + /riêng/.test(lt))
  say('readPrivate roundtrip: ' + JSON.stringify(await readPrivate(hub, id, rel)))
  say('private tree: ' + JSON.stringify(await tree(join(hub, 'private'))))
  for (const p of ['../x', '../x.md', '/x.md', 'C:/x.md', 'Người/../../x.md', '_log/x.md', '_app/x.md', 'x.txt', 'Người/a: b.md'])
    say(`savePrivate path ${JSON.stringify(p)}: ${await res(savePrivate(hub, id, p, SECRET, now))}`)
  for (const cid of ['..', '../x', 'a/b', ''])
    say(`savePrivate church id ${JSON.stringify(cid)}: ${await res(savePrivate(hub, cid, rel, SECRET, now))}`)
  say('privatePath ../x directly: ' + await res(Promise.resolve().then(() => privatePath(hub, id, '../x'))))
  say('hub tree after refusals: ' + JSON.stringify(await tree(hub)))
  say('stray x files anywhere in root: ' + JSON.stringify((await tree(root)).filter(x => /(^|[\\/])x(\.md|\.txt)?$/.test(x))))
  say('hits for secret in whole church package again: ' + JSON.stringify(await all(pkg)))
})

afterAll(async () => { await writeFile(join(__dirname, 'probe-output.txt'), out.join('\n') + '\n') })
