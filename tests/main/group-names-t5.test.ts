// T-144 (PLAN plan 5 decision 11): ministries and terms follow the family and Chi phái name rules in main.
// Fake vault in the temp folder only (CONSTITUTION rule 13).
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { createNote, renameNote } from '../../src/main/writer'

const now = new Date(2026, 11, 3, 9, 30)
let dir: string
let store: VaultStore

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cm-t144-'))
  for (const f of ['Người', 'Ban ngành', 'Ban Chấp sự', '_log']) await mkdir(join(dir, f))
  await writeFile(join(dir, 'Người', 'Trần Văn Hùng.md'), '---\nho_ten: Trần Văn Hùng\n---\n')
  await writeFile(join(dir, 'Ban Chấp sự', 'Nhiệm kỳ 2023-2025.md'), '---\nten: Nhiệm kỳ 2023-2025\ntu: 2023-01\nden: 2025-01\nthanh_vien: []\n---\n')
  await writeFile(join(dir, 'Ban Chấp sự', 'Nhiệm kỳ 2025-2027.md'), '---\nten: Nhiệm kỳ 2025-2027\ntu: 2025-01\nden: 2027-01\nthanh_vien: []\n---\n')
  store = new VaultStore(dir)
  await store.load()
})
afterEach(() => rm(dir, { recursive: true, force: true }))

const ministry = (ten: string) => ({ ten, loai: 'chuc_nang' })

test('a ministry named like a person is exists (letter case ignored)', async () => {
  await expect(createNote(store, 'Ban ngành/trần văn hùng.md', ministry('trần văn hùng'), '', 'x', now)).rejects.toThrow('exists')
})

test('a ministry named CON is bad_name', async () => {
  await expect(createNote(store, 'Ban ngành/CON.md', ministry('CON'), '', 'x', now)).rejects.toThrow('bad_name')
})

test('a free ministry name is created', async () => {
  await createNote(store, 'Ban ngành/Thiếu niên.md', { ten: 'Thiếu niên', loai: 'tuoi', tuoi_tu: 12, tuoi_den: 17 }, '', 'Thêm ban: [[Thiếu niên]]', now)
  expect(store.get('Ban ngành/Thiếu niên.md')).toBeTruthy()
})

test('a term renamed onto a name another note uses is exists', async () => {
  await expect(renameNote(store, 'Ban Chấp sự/Nhiệm kỳ 2025-2027.md', 'Ban Chấp sự/Trần Văn Hùng.md', now)).rejects.toThrow('exists')
})
