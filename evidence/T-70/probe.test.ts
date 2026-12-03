// T-70 Reviewer probes: names Windows refuses, through the real save functions. Temp folders only (os.tmpdir()), fake data.
import { mkdtemp, mkdir, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { saveNote, createNote, writeMany, renameNote } from '../../src/main/writer'
import { savePrivate } from '../../src/main/private'

const now = new Date(2026, 10, 28, 9, 30)
const AN = '---\nho_ten: Nguyễn Văn An\n---\nThân bài.\n'
const NAMES = ['Người/a<b.md', 'Người/a>b.md', 'Người/a"b.md', 'Người/a|b.md', 'Người/a?b.md', 'Người/a*b.md',
  'Người/a .md', 'Người/a..md', 'Người/a.md ', 'Người/a.md.', 'Người /a.md', 'Người./a.md',
  'Người/CON.md', 'Người/NUL.md', 'Người/COM1.md', 'Người/con.md', 'Người/AUX.md', 'Người/PRN.md', 'Người/LPT1.md',
  'Người/CON/a.md', 'CON/a.md', 'NUL.md', 'Người/a\tb.md', 'Người/a\u0000b.md']
const KNOWN = ['bad_path', 'bad_name', 'exists', 'not_found', 'note_has_error', 'note_changed', 'note_locked']
const tree = async (d: string) => (await readdir(d, { recursive: true })).map(String).sort()

async function fresh() {
  const dir = await mkdtemp(join(tmpdir(), 'cm-t70-'))
  await mkdir(join(dir, 'Người')); await mkdir(join(dir, '_log'))
  await writeFile(join(dir, 'Người', 'Nguyễn Văn An.md'), AN)
  const store = new VaultStore(dir); await store.load()
  return { dir, store }
}

const CALLS: Record<string, (store: VaultStore, dir: string, rel: string) => Promise<unknown>> = {
  createNote: (s, _d, rel) => createNote(s, rel, { ho_ten: 'X' }, '', 'Thêm', now),
  saveNote: (s, _d, rel) => saveNote(s, rel, { ho_ten: 'X' }, '', 'Sửa', now),
  writeMany: (s, _d, rel) => writeMany(s, [{ rel, data: { ho_ten: 'X' }, body: '' }], 'Đổi', now),
  renameNote: (s, _d, rel) => renameNote(s, 'Người/Nguyễn Văn An.md', rel, now),
  savePrivate: (_s, d, rel) => savePrivate(join(d, '..', 'hub-' + d.slice(-6)), 'c1', rel, 'riêng', now),
}

for (const [fn, call] of Object.entries(CALLS)) test(`T70 ${fn}: names Windows refuses`, async () => {
  const rows: string[] = [], bad: string[] = []
  for (const rel of NAMES) {
    const { dir, store } = await fresh()
    const hub = join(dir, '..', 'hub-' + dir.slice(-6)); await mkdir(hub)
    const before = await tree(dir)
    const r = await call(store, dir, rel).then(() => 'OK', (e: any) => 'ERR ' + (e.code ? e.code + ' ' : '') + e.message)
    const added = (await tree(dir)).filter(f => !before.includes(f) && !f.startsWith('_log'))
    const gone = before.filter(async () => false)
    const hubFiles = (await tree(hub)).filter(f => !f.startsWith('_log'))
    const after = await tree(dir)
    const lost = before.filter(f => !after.includes(f))
    const clean = r === 'OK' || KNOWN.includes(r.slice(4))
    const stray = r !== 'OK' && (added.length > 0 || (fn === 'savePrivate' && hubFiles.some(f => /\.(md|tmp)$/i.test(f) || !/^private/.test(f))))
    const verdict = !clean ? 'RAW ERROR' : stray ? 'STRAY FILE' : r === 'OK' ? 'accepted' : 'refused cleanly'
    if (verdict === 'RAW ERROR' || verdict === 'STRAY FILE' || (r !== 'OK' && lost.length)) bad.push(rel)
    rows.push(`${JSON.stringify(rel)} | ${verdict} | ${r.slice(0, 110)} | vault+ ${JSON.stringify(added)} | vault- ${JSON.stringify(lost)} | hub ${JSON.stringify(hubFiles)}`)
    void gone
    await rm(dir, { recursive: true, force: true }).catch(() => {}); await rm(hub, { recursive: true, force: true }).catch(() => {})
  }
  console.log(`T70 ${fn}\n` + rows.join('\n'))
  expect(bad).toEqual([])
})

// A bad file name inside a folder that does not exist yet: is the new empty folder left behind? And what does the screen get?
test('T70 new folder + bad name: leftovers and the code the screen gets', async () => {
  const { encodeError, plainError } = await import('../../src/shared/errors')
  const rows: string[] = []
  for (const fn of ['createNote', 'saveNote', 'writeMany', 'renameNote']) {
    const { dir, store } = await fresh()
    const before = await tree(dir)
    const e: any = await CALLS[fn](store, dir, 'Nhóm mới/a?b.md').then(() => null, x => x)
    const after = await tree(dir)
    rows.push(`${fn} | ${e?.code ?? ''} ${String(e?.message).slice(0, 60)} | screen code: ${encodeError(e).message} | screen text: ${plainError(encodeError(e), 'note').text} | vault+ ${JSON.stringify(after.filter(f => !before.includes(f)))}`)
    await rm(dir, { recursive: true, force: true })
  }
  console.log('T70 leftovers\n' + rows.join('\n'))
})
