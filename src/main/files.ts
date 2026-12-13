// Files the screens may show through church-file:// (docs/plans/plan-8.md decisions 1 and 3), and the Tài liệu page's own
// file actions (decisions 6 to 9): list, thumbnails (written only in the Hub), open, drag in, Xoá.
import { realpath, stat, lstat, readdir, copyFile, mkdir, writeFile, rename, rm, readFile, constants } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { createHash, randomUUID } from 'node:crypto'
import { join, relative, isAbsolute, extname, basename, sep } from 'node:path'
import type { VaultStore } from './vault'
import { log, mark, createNote } from './writer'
import { isBienBanFile, BB_DIR, bbBase, newBBNote } from '../core/bienban'
import { fileUrl } from '../shared/file-url'

export type FileRoots = { vault: string; media: string | null; cache: string | null }

// Only types that cannot run code (no HTML, no SVG, no scripts).
const TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp'
}
// Videos, from the media root only (docs/plans/plan-9.md decision 7).
const VIDEOS: Record<string, string> = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }
const typeOf = (file: string) => { const e = extname(file).slice(1).toLowerCase(); return TYPES[e] ?? VIDEOS[e] }
const SKIP = new Set(['.obsidian', '.git', '.trash'])
const DOCS = 'Tài liệu'
// Hub cache names (plan 9 decision 7): plan 8's document thumbnails, photo previews and .heic viewer files. photos.json never.
const CACHE_NAME = /^[0-9a-f]{40}(\.png|\.jpg|\.view\.jpg)$/

/** True when `p` is `root` itself or inside it (by the text of the paths). */
export const within = (root: string, p: string): boolean => {
  const r = relative(root, p)
  return !r.startsWith('..') && !isAbsolute(r)
}

/** The file a church-file:// address names, or null when it is refused or missing. */
export async function resolveChurchFile(roots: FileRoots, url: string): Promise<string | null> {
  let u: URL
  try { u = new URL(url) } catch { return null }
  if (u.protocol !== 'church-file:') return null
  const parts: string[] = []
  for (const raw of u.pathname.split('/').slice(1)) {
    let p: string
    try { p = decodeURIComponent(raw) } catch { return null }
    if (!p || p === '.' || p === '..' || /[\\/:\x00-\x1f\x7f]/.test(p)) return null
    p = p.normalize('NFC')
    if (SKIP.has(p.toLowerCase())) return null // Windows folder names ignore letter case: .GIT is .git
    parts.push(p)
  }
  const name = parts.at(-1)
  const ext = extname(name ?? '').slice(1).toLowerCase()
  if (!name || name.endsWith('.tmp') || !(TYPES[ext] || (u.host === 'media' && VIDEOS[ext]))) return null
  let root: string | null
  if (u.host === 'vault') {
    if (parts[0] !== DOCS || parts.length < 2) return null // only Tài liệu/ in this Goal
    root = join(roots.vault, DOCS); parts.shift()
  } else if (u.host === 'media') root = roots.media
  else if (u.host === 'cache') root = parts.length === 1 && CACHE_NAME.test(name) ? roots.cache : null
  else return null
  if (!root) return null
  if (!within(root, join(root, ...parts)) || join(root, ...parts) === root) return null
  const p = u.host === 'media' ? await onDisk(root, parts) : join(root, ...parts)
  if (!p) return null
  try {
    // For Tài liệu/ the bound is Tài liệu under the REAL vault, so a Tài liệu that is itself a junction (to outside, or to
    // another vault folder) is refused, and so is a junction inside it to another vault folder (reviews T-294, T-297).
    const [realRoot, real] = await Promise.all([u.host === 'vault' ? realpath(roots.vault).then(v => join(v, DOCS)) : realpath(root), realpath(p)])
    return inBound(realRoot, real) ? p : null
  } catch { return null }
}

const exists = (p: string) => lstat(p).then(() => true, () => false)

/** The path on disk of `parts` (NFC) under `root`. Windows keeps NFC and NFD names apart, and a Mac zip, some phones and clouds
 *  write Vietnamese names in NFD (review T-367): when the plain path is missing, each part that is missing is the one entry of
 *  its folder whose NFC form is that part. The exact name always wins; none, or two different entries that fold to the same
 *  name: null (never guess). The folder is read only when the plain path fails. */
async function onDisk(root: string, parts: string[]): Promise<string | null> {
  if (await exists(join(root, ...parts))) return join(root, ...parts)
  let cur = root
  for (const part of parts) {
    if (await exists(join(cur, part))) { cur = join(cur, part); continue }
    const hits = (await readdir(cur).catch(() => [] as string[])).filter(n => n !== part && n.normalize('NFC') === part)
    if (hits.length !== 1) return null
    cur = join(cur, hits[0]!)
  }
  return cur
}

// The real path is inside the real bound (a junction or symlink pointing out is refused), and names no hidden folder reached
// under another name: a short name (GIT~1) or a junction (review T-297).
const inBound = (realBound: string, real: string) =>
  within(realBound, real) && real !== realBound && !relative(realBound, real).split(sep).some(s => SKIP.has(s.toLowerCase()))

/** The church-file:// answer: GET only; a refused or missing file is 404 with an empty body. Never touches the network.
 *  One `Range: bytes=a-b` (or `a-`) answers 206 with just those bytes, so a video can seek; outside the file is 416 (plan 9 decision 7). */
export async function serveChurchFile(roots: FileRoots | null, req: Request): Promise<Response> {
  if (req.method !== 'GET') return new Response(null, { status: 405 })
  const file = roots && await resolveChurchFile(roots, req.url)
  if (!file) return new Response(null, { status: 404 })
  const headers: Record<string, string> = { 'Content-Type': typeOf(file)!, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' }
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('Range')?.trim() ?? '')
  if (m) {
    const size = (await stat(file)).size, start = Number(m[1]), end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, {
      status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) }
    })
  }
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, { headers })
}

// ---- The Tài liệu page (docs/plans/plan-8.md decisions 6 to 9) ----

export type DocFile = { rel: string; name: string; ext: string; group: string; size: number; mtimeMs: number }

const badPath = () => new Error('bad_path')
const okPart = (s: string) => !!s && s !== '.' && s !== '..' && !/[\\/:\x00-\x1f\x7f]/.test(s) && !SKIP.has(s.toLowerCase())

// `Tài liệu` or a path under it, by its text (NFC). `file`: it must name something inside, not Tài liệu itself.
function docsRel(rel: unknown, file: boolean): string {
  if (typeof rel !== 'string') throw badPath()
  const r = rel.normalize('NFC'), parts = r.split('/')
  if (parts[0] !== DOCS || !parts.every(okPart) || (file && (parts.length < 2 || r.endsWith('.tmp')))) throw badPath()
  return r
}

/** The path of an ordinary file in the media folder (plan 9 decision 7), by the text of `rel` and by its real path.
 *  Missing: not_found; anything else refused: bad_path. Used by photoThumb, photoView and the Task E/G writes. */
export async function mediaPath(media: string, rel: unknown): Promise<string> {
  if (typeof rel !== 'string') throw badPath()
  const parts = rel.normalize('NFC').split('/')
  if (!parts.every(p => okPart(p) && !p.startsWith('.')) || rel.toLowerCase().endsWith('.tmp')) throw badPath()
  if (!within(media, join(media, ...parts)) || join(media, ...parts) === media) throw badPath()
  const abs = await onDisk(media, parts)
  if (!abs) throw new Error('not_found')
  const [realMedia, real] = await Promise.all([realpath(media), realpath(abs).catch((e: NodeJS.ErrnoException) => { throw e.code === 'ENOENT' ? new Error('not_found') : e })])
  if (!inBound(realMedia, real) || !(await stat(real)).isFile()) throw badPath()
  return abs
}

const realDocs = (store: VaultStore) => realpath(store.vaultDir).then(v => join(v, DOCS))

/** Every readable file under `folder` (Tài liệu or a folder in it). `group`: the first folder under Tài liệu, '' for none. */
export function docFiles(store: VaultStore, folder: unknown): DocFile[] {
  return store.list(docsRel(folder, false)).filter(f => f.mtimeMs >= 0).map(f => {
    const parts = f.rel.split('/'), name = parts.at(-1)!
    return { rel: f.rel, name, ext: extname(name).slice(1).toLowerCase(), group: parts.length > 2 ? parts[1]! : '', size: f.size, mtimeMs: f.mtimeMs }
  })
}

/** The path of an ordinary file under Tài liệu: the decision 1 rules by text and by real path. Missing: not_found. */
export async function docPath(store: VaultStore, rel: unknown): Promise<string> {
  const r = docsRel(rel, true)
  let abs: string
  try { abs = store.abs(r) } catch { throw badPath() }
  const real = await realpath(abs).catch((e: NodeJS.ErrnoException) => { throw e.code === 'ENOENT' ? new Error('not_found') : e })
  if (!inBound(await realDocs(store), real) || !(await stat(real)).isFile()) throw badPath() // never a folder: Xoá would bin a whole group
  return abs
}

// Types that open in their usual program; anything else (.exe, .bat, .lnk, .js, .html…) would run (decision 7).
const OPEN = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'txt', 'md', 'csv', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic', 'tif', 'tiff', 'mp3', 'm4a', 'wav', 'mp4', 'mov', 'zip'])

/** Mở: `open` is shell.openPath (a non-empty answer is its error). */
export async function openDoc(store: VaultStore, rel: unknown, open: (abs: string) => Promise<string>): Promise<void> {
  const abs = await docPath(store, rel)
  if (!OPEN.has(extname(abs).slice(1).toLowerCase())) throw new Error('open_refused')
  if (await open(abs)) throw new Error('open_failed') // not a known code: the screen shows the any-other sentence
}

/** Xoá (decision 9): `trash` is shell.trashItem. Biên bản files have their own strong delete. */
// Decided from the REAL path (review T-301 finding 1): Windows ignores letter case and a dot or space at the end of a name,
// and a junction in Tài liệu can point to Biên bản, so the text the page sent proves nothing.
export async function trashDocument(store: VaultStore, rel: unknown, trash: (abs: string) => Promise<void>, now = new Date()): Promise<void> {
  const abs = await docPath(store, rel), r = (rel as string).normalize('NFC')
  const real = `${DOCS}/${relative(await realDocs(store), await realpath(abs)).split(sep).join('/')}`.normalize('NFC')
  if (isBienBanFile(r, true) || isBienBanFile(real, true)) throw new Error('bb_protected') // any case: Biên bản may be a junction (T-305 finding 1)
  try { await trash(abs) } catch { throw new Error('trash_failed') }
  store.drop(r); store.drop(real)
  await log(store, [`Xoá tài liệu: ${real.slice(DOCS.length + 1)}`], now)
}

/** Drag in (decision 8): copies files into Tài liệu/<group>/ ('' = Tài liệu/), never over a file; returns the new rels. */
export async function copyIn(store: VaultStore, paths: unknown, group: unknown, now = new Date()): Promise<string[]> {
  if (!Array.isArray(paths) || !paths.every(p => typeof p === 'string' && isAbsolute(p)) || typeof group !== 'string') throw badPath()
  const dirRel = group ? docsRel(`${DOCS}/${group}`, false) : DOCS
  if (dirRel.split('/').length > 2) throw badPath() // a group is one folder
  for (const p of paths) if (!(await stat(p).catch(() => null))?.isFile()) throw new Error('drop_folder') // before any copy
  // A name the store never lists (.git, .tmp…) could never be opened or deleted in the app (T-305 finding 2).
  for (const p of paths) { const n = basename(p).normalize('NFC'); if (!okPart(n) || n.toLowerCase().endsWith('.tmp')) throw badPath() }
  const dir = store.abs(dirRel)
  if (!group) await mkdir(dir, { recursive: true })
  const realDir = await realpath(dir).catch(() => { throw badPath() }), bound = await realDocs(store)
  if (realDir !== bound && !inBound(bound, realDir)) throw badPath()
  // The group is the folder's real name: not another letter case, not a junction to another group (review T-301 finding 3).
  if (group && basename(realDir).normalize('NFC') !== group.normalize('NFC')) throw badPath()
  const taken = new Set((await readdir(dir)).map(n => n.normalize('NFC').toLowerCase())) // Windows ignores letter case
  const out: string[] = [], lines: string[] = []
  try {
    for (const src of paths as string[]) {
      const name = basename(src).normalize('NFC'), ext = extname(name), stem = ext ? name.slice(0, -ext.length) : name
      for (let n = 1; ; n++) {
        const cand = n === 1 ? name : `${stem} (${n})${ext}`
        // A biên bản is made only from photos (makeBienBan); a plain copy with that name becomes an ordinary "(2)" file (T-305 finding 3).
        if (taken.has(cand.toLowerCase()) || isBienBanFile(`${dirRel}/${cand}`, true)) continue
        taken.add(cand.toLowerCase())
        try { await copyFile(src, join(dir, cand), constants.COPYFILE_EXCL) } catch (e: any) { if (e.code === 'EEXIST') continue; throw e }
        lines.push(`Thêm tài liệu: ${cand}`) // right after the copy: a file on disk always has its line (CONSTITUTION 12)
        const rel = `${dirRel}/${cand}`
        await store.put(rel, /\.md$/i.test(cand) ? await readFile(join(dir, cand), 'utf8').catch(() => '') : '')
        mark(store, rel) // the watcher must not log our own copy as an outside edit
        out.push(rel)
        break
      }
    }
  } finally { await log(store, lines, now) }
  return out
}

// Files that gave no thumbnail, by cache path: never tried again this session (decision 6, review focus 3).
const noThumb = new Set<string>()

/** A church-file://cache address of the file's thumbnail, made once into the Hub cache; null when there is none.
 *  `make`: nativeImage.createThumbnailFromPath as PNG bytes (null for an empty image).
 *  shortcut: old thumbnails are never cleaned up; add a sweep when the Hub cache grows too large. */
export async function thumb(store: VaultStore, rel: unknown, cacheDir: string | null, make: (abs: string) => Promise<Uint8Array | null>): Promise<string | null> {
  if (!cacheDir) return null
  const abs = await docPath(store, rel), f = store.get(rel as string)
  if (!f || f.mtimeMs < 0) return null
  const name = createHash('sha1').update(`${f.rel}\0${f.mtimeMs}\0${f.size}`).digest('hex') + '.png'
  const out = join(cacheDir, name)
  if (noThumb.has(out)) return null
  if (!(await stat(out).then(s => s.isFile(), () => false))) {
    const png = await make(abs).catch(() => null)
    if (!png?.length) { noThumb.add(out); return null }
    await mkdir(cacheDir, { recursive: true })
    const tmp = `${out}.${randomUUID()}.tmp`
    try { await writeFile(tmp, png, { flag: 'wx' }); await rename(tmp, out) } catch (e) { await rm(tmp, { force: true }); throw e }
  }
  return fileUrl('cache', name)
}

// ---- Biên bản from photos (docs/plans/plan-8.md decision 12) ----

/** Thêm biên bản: the photos (only paths pickPhotos returned: `picked`) joined into `<month> Biên bản họp BCS.pdf` by `toPdf`
 *  (photosToPdf), the empty note when the month has none, ONE log line. An existing PDF is never written over (`exists`). */
export async function makeBienBan(store: VaultStore, month: unknown, photos: unknown, picked: Set<string>,
  toPdf: (photos: string[], outAbs: string) => Promise<void>, now = new Date()): Promise<void> {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('bad_month')
  if (!Array.isArray(photos)) throw badPath()
  if (!photos.length) throw new Error('no_photo')
  if (!photos.every(p => typeof p === 'string' && picked.has(p))) throw badPath() // the screens cannot make main read any other file
  const rel = `${BB_DIR}/${bbBase(month)}.pdf`, noteRel = `${BB_DIR}/${bbBase(month)}.md`
  const dir = store.abs(BB_DIR)
  await mkdir(dir, { recursive: true })
  // Biên bản must be the real folder under Tài liệu, not a junction to somewhere else.
  if (await realpath(dir).catch(() => '') !== join(await realDocs(store), 'Biên bản')) throw badPath()
  const abs = store.abs(rel)
  if (store.get(rel) || await stat(abs).then(() => true, () => false)) throw new Error('exists')
  await toPdf(photos as string[], abs)
  await store.put(rel, '')
  mark(store, rel) // the watcher must not log our own PDF as an outside edit
  const line = `Thêm biên bản ${month}`
  if (!store.get(noteRel)) {
    const n = newBBNote(month)
    try { return await createNote(store, noteRel, n.data, n.body, line, now) } // its log line is the one line
    catch (e: any) { if (e?.message !== 'exists') { await log(store, [line], now); throw e } }
  }
  await log(store, [line], now) // the note is there already: it is not touched
}

/** Xoá biên bản, the strong delete (decision 15): only when `confirm` is the month typed exactly. Both files that exist go
 *  to the Recycle Bin (`trash` is shell.trashItem), one at a time; ONE log line for what went. Neither there: not_found. */
export async function trashBienBan(store: VaultStore, month: unknown, confirm: unknown, trash: (abs: string) => Promise<void>, now = new Date()): Promise<void> {
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || confirm !== month) throw new Error('bad_month')
  const dir = store.abs(BB_DIR)
  // The real-path rule: Biên bản must be the real folder under Tài liệu, not a junction to another group or outside.
  if (await realpath(dir).catch(() => '') !== join(await realDocs(store), 'Biên bản')) throw badPath()
  const rels: string[] = []
  for (const ext of ['pdf', 'md']) {
    const rel = `${BB_DIR}/${bbBase(month)}.${ext}`
    if (store.get(rel) || await stat(store.abs(rel)).then(s => s.isFile(), () => false)) rels.push(rel)
  }
  if (!rels.length) throw new Error('not_found')
  let gone = 0
  try {
    for (const rel of rels) {
      // The PDF went and the note did not: trash_half, its own sentence (review T-308 finding 5; no rollback from the bin).
      try { await trash(store.abs(rel)) } catch { throw new Error(gone ? 'trash_half' : 'trash_failed') }
      store.drop(rel); gone++
    }
  } finally {
    // The PDF went and the note failed: logged as the PDF only, so the retry writes the one Xoá biên bản line (T-311 finding 3).
    if (gone) await log(store, [gone < rels.length ? `Xoá bản PDF biên bản ${month}` : `Xoá biên bản ${month}`], now)
  }
}
