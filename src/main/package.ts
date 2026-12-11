import { readFile, writeFile, mkdir, stat, realpath } from 'node:fs/promises'
import { join, resolve, dirname, basename, relative, isAbsolute, sep } from 'node:path'
import { SKIP } from './vault'
import { randomUUID } from 'node:crypto'
import { writeJson } from './settings'
import { serializeNote } from '../core/note'
import { defaultListFiles } from '../core/lists'

export type ChurchInfo = { id: string; name: string; media: string /* relative to Vault/, default "../Ảnh & Video" */ }
export type ChurchPackage = { dir: string; vaultDir: string; mediaDir: string; info: ChurchInfo }

// The vault folders (same list as scripts/fake-church.ts).
const FOLDERS = ['Người', 'Gia đình', 'Chi phái', 'Ban ngành', 'Ban Chấp sự', 'Thăm viếng', 'Tài chính', 'Tài liệu/Biên bản', 'Lịch sử', 'Roster', 'Danh sách', '_log', '_app']
const MEDIA = '../Ảnh & Video'

export async function openPackage(dir: string): Promise<ChurchPackage> {
  dir = resolve(dir)
  const vaultDir = join(dir, 'Vault')
  let info: any
  try { info = JSON.parse(await readFile(join(vaultDir, '_app', 'church.json'), 'utf8')) } catch { throw new Error('not_a_package') }
  if (typeof info?.id !== 'string' || !info.id || typeof info.name !== 'string' || !info.name) throw new Error('not_a_package')
  const media = typeof info.media === 'string' && info.media ? info.media : MEDIA
  return { dir, vaultDir, mediaDir: resolve(vaultDir, media), info: { id: info.id, name: info.name, media } }
}

// The real path of `path`, or of its nearest existing folder with the rest added back.
async function realNearest(path: string): Promise<string> {
  let p = resolve(path), rest = ''
  for (;;) {
    try { return join(await realpath(p), rest) } catch {
      const up = dirname(p)
      if (up === p) return join(p, rest)
      rest = join(basename(p), rest); p = up
    }
  }
}

// Checks the text of the path and the real path of its nearest existing folder, so a junction into OneDrive is refused too
// (same check as scripts/fake-church.ts refuseOneDrive).
async function refuseOneDrive(path: string): Promise<void> {
  if (/onedrive/i.test(resolve(path)) || /onedrive/i.test(await realNearest(path))) throw new Error('onedrive')
}

/** The media folder may only be inside the `Hội Thánh <tên>` folder, by its text and by its real path (docs/plans/plan-8.md decision 3),
 *  and may not be the vault, hold it or be inside it: church-file://media would then serve vault files outside Tài liệu/
 *  (reviews T-294, T-297). */
export async function mediaInside(pkg: ChurchPackage): Promise<boolean> {
  const inside = (root: string, p: string) => { const r = relative(root, p); return !!r && !r.startsWith('..') && !isAbsolute(r) }
  const holds = (m: string, v: string) => m === v || inside(m, v)
  const [dir, media, vault] = await Promise.all([realNearest(pkg.dir), realNearest(pkg.mediaDir), realNearest(pkg.vaultDir)])
  // A hidden folder (.git, .obsidian, .trash, any letter case) or a part ending in a dot or a space, which Windows drops
  // but Node does not, so `Vault.` would pass for another folder than the vault (review T-300).
  const odd = (root: string, p: string) => relative(root, p).split(sep).some(s => /[. ]$/.test(s) || SKIP.has(s.toLowerCase()))
  return !odd(pkg.dir, pkg.mediaDir) && !odd(dir, media) && inside(pkg.dir, pkg.mediaDir) && inside(dir, media) && !holds(pkg.mediaDir, pkg.vaultDir) && !holds(media, vault) && !inside(pkg.vaultDir, pkg.mediaDir) && !inside(vault, media)
}

export async function createPackage(parentDir: string, name: string): Promise<string> {
  name = name.normalize('NFC').trim()
  // Windows refuses these in a folder name, a slash would put the package elsewhere, a trailing dot is dropped by many tools.
  if (!name || /[\\/:*?"<>|\x00-\x1f\x7f]/.test(name) || name.endsWith('.')) throw new Error('bad_name')
  const dir = join(resolve(parentDir), `Hội Thánh ${name}`)
  await refuseOneDrive(dir)
  if (await stat(dir).then(() => true, () => false)) throw new Error('exists')
  const vault = join(dir, 'Vault')
  for (const f of FOLDERS) await mkdir(join(vault, f), { recursive: true })
  await mkdir(join(dir, 'Ảnh & Video'), { recursive: true })
  await writeJson(join(vault, '_app', 'church.json'), { id: randomUUID(), name, media: MEDIA })
  for (const f of defaultListFiles()) await writeFile(join(vault, f.rel), serializeNote(null, f.data, ''), 'utf8')
  // A family needs a Chi phái, so a new church starts with one (plan 4 decision 11).
  await writeFile(join(vault, 'Chi phái', 'Chi phái 1.md'), serializeNote(null, { ten: 'Chi phái 1', truong: [] }, ''), 'utf8')
  return dir
}
