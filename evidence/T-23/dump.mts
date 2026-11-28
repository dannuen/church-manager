// T-23: prints what P2 (non-UTF-8 backlink) and P3 (BOM note) leave on disk. Run: npx tsx evidence/T-23/dump.mts
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { writeNote, renameNote } from '../../src/main/writer'

const now = new Date(2026, 10, 27, 14, 5)
const dir = await mkdtemp(join(tmpdir(), 'cm-t23-dump-'))
const p = (rel: string) => join(dir, rel)
await mkdir(p('Người')); await mkdir(p('Gia đình'))
await writeFile(p('Người/Lê Thị B.md'), '---\nho_ten: Lê Thị B\n---\n')
await writeFile(p('Gia đình/Cũ.md'), Buffer.concat([Buffer.from('ghi ch'), Buffer.from([0xfa]), Buffer.from(' [[Lê Thị B]]\n')]))
await writeFile(p('Người/Bom.md'), '﻿---\nho_ten: Bom\n---\nthân\n')
const store = new VaultStore(dir)
await store.load()
const n = store.get('Người/Bom.md')!.note!
console.log('P3 parsed:', JSON.stringify({ data: n.data, body: n.body, error: n.error }))
console.log('P3 write:', await writeNote(store, 'Người/Bom.md', { ...n.data, gioi_tinh: 'Nam' }, n.body, 'Sửa Bom', now).catch(e => 'threw ' + e.message))
console.log('P3 after:', JSON.stringify(await readFile(p('Người/Bom.md'), 'utf8')))
console.log('P2 before hex:', (await readFile(p('Gia đình/Cũ.md'))).toString('hex'))
console.log('P2 rename:', await renameNote(store, 'Người/Lê Thị B.md', 'Người/Lê Thị Bình.md', now).catch(e => 'threw ' + e.message))
console.log('P2 after hex: ', (await readFile(p('Gia đình/Cũ.md'))).toString('hex'))
await rm(dir, { recursive: true, force: true })
