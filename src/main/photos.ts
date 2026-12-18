// The Ảnh & Video album (docs/plans/plan-9.md decisions 8, 9 and 11): the scan of the media folder, its cache in the Hub,
// grid previews and viewer addresses. Nothing here writes into the media folder; previews and photos.json live in the Hub.
import { open, opendir, stat, lstat, readFile, readdir, writeFile, rename, rm, mkdir, realpath, link, unlink } from 'node:fs/promises'
import { join, dirname, basename, relative, sep } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { Worker } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import type { HeicJob, HeicAnswer } from './heic-worker'
import exifr from 'exifr'
import { mediaPath } from './files'
import { fileUrl } from '../shared/file-url'
import { albumName } from '../core/albums'

export type Photo = { rel: string; name: string; album: string; date: string; dated: 'exif' | 'file'; kind: 'image' | 'heic' | 'video'; size: number; mtimeMs: number }
export type PhotoEvent = { kind: 'progress'; n: number } | { kind: 'list'; list: Photo[] } | { kind: 'error'; code: string }

const KINDS: Record<string, Photo['kind']> = {
  jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', bmp: 'image', heic: 'heic', heif: 'heic', mp4: 'video', m4v: 'video', webm: 'video', mov: 'video'
}
const EXIF = /\.(jpe?g|heic|heif)$/i
const extOf = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase()
export const photoKind = (name: string): Photo['kind'] | null => (name.includes('.') ? KINDS[extOf(name)] ?? null : null)

const pad = (n: number) => String(n).padStart(2, '0')
const localIso = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** The raw EXIF text `YYYY:MM:DD HH:mm:ss` as local wall-clock time, or null when it is not a possible date (1900 to next year). */
export function exifDate(raw: unknown, now = new Date()): string | null {
  const m = typeof raw === 'string' ? /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(raw.trim()) : null
  if (!m) return null
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number) as [number, number, number, number, number, number]
  const t = new Date(y, mo - 1, d, h, mi, s)
  if (y < 1900 || y > now.getFullYear() + 1 || t.getMonth() !== mo - 1 || t.getDate() !== d || h > 23 || mi > 59 || s > 59) return null
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`
}

// The first `n` bytes of a file, through a handle that is always closed.
async function readHead(abs: string, n: number): Promise<Buffer> {
  const fh = await open(abs, 'r')
  try {
    const buf = Buffer.alloc(n)
    const { bytesRead } = await fh.read(buf, 0, n, 0)
    return buf.subarray(0, bytesRead)
  } finally { await fh.close() }
}

// Where a JPEG's Exif APP1 segment ends, from the segment lengths in `head` (null: none before the picture data).
function jpegExifEnd(head: Buffer): number | null {
  for (let i = 2; i + 4 <= head.length && head[i] === 0xff;) {
    const marker = head[i + 1]!, len = head.readUInt16BE(i + 2)
    if (marker === 0xe1 && head.toString('latin1', i + 4, i + 8) === 'Exif') return i + 2 + len
    if (marker === 0xda || marker === 0xd9) return null // start of the picture: no EXIF
    i += 2 + len
  }
  return null
}

const HEAD = 64 * 1024, MORE = 512 * 1024

// Only the start of the file is read, never the pixels (decision 8). exifr gets bytes, not the path: with a path it leaves
// file handles for the garbage collector, which Node now reports as an uncaught error (seen in T-355). Any error: the file date.
async function dateOf(abs: string, name: string, size: number, mtimeMs: number): Promise<Pick<Photo, 'date' | 'dated'>> {
  if (EXIF.test(name)) {
    const taken = async (bytes: Buffer) => {
      const t = await exifr.parse(bytes, { pick: ['DateTimeOriginal', 'CreateDate'], reviveValues: false }).catch(() => null)
      return exifDate(t?.DateTimeOriginal) ?? exifDate(t?.CreateDate)
    }
    try {
      let head = await readHead(abs, Math.min(size, HEAD))
      // A JPEG's EXIF can run past the first 64 KB (a large embedded preview): read to the end of its segment.
      const end = /\.jpe?g$/i.test(name) ? jpegExifEnd(head) : null
      if (end && end > head.length) head = await readHead(abs, Math.min(size, end, MORE))
      let date = await taken(head)
      // A .heic keeps EXIF in its item data, usually near the start; when it is not in the first 64 KB, look a little further.
      if (!date && /\.hei[cf]$/i.test(name) && size > head.length) date = await taken(await readHead(abs, Math.min(size, MORE)))
      if (date) return { date, dated: 'exif' }
    } catch { /* a broken or unreadable file is still listed, by its file date */ }
  }
  return { date: localIso(mtimeMs), dated: 'file' }
}

const STOPPED = new Error('stopped')

/** Every photo and video under `media`, rel with `/` (NFC). A file whose rel, size and mtimeMs are in `known` keeps its date
 *  without being read. Every 100 files: a pause for the main process and `progress`. `alive` false stops it at the next file. */
export async function scanMedia(media: string, known: ReadonlyMap<string, Photo>, o: { progress?(n: number): void; alive?(): boolean } = {}): Promise<Photo[]> {
  const out: Photo[] = [], dirs: [string, string][] = [[media, '']]
  let n = 0, batch: Promise<Photo | null>[] = []
  const one = async (abs: string, rel: string, name: string, kind: Photo['kind']): Promise<Photo | null> => {
    const st = await stat(abs).catch(() => null)
    if (!st) return null // gone meanwhile
    const old = known.get(rel)
    const dated = old && old.size === st.size && old.mtimeMs === st.mtimeMs ? { date: old.date, dated: old.dated } : await dateOf(abs, name, st.size, st.mtimeMs)
    return { rel, name, album: rel.includes('/') ? rel.split('/')[0]! : '', ...dated, kind, size: st.size, mtimeMs: st.mtimeMs }
  }
  // Up to 100 files are read side by side, then main gets a turn and the page the count.
  const flush = async () => { for (const p of await Promise.all(batch)) if (p) out.push(p); batch = [] }
  while (dirs.length) {
    const [dir, dirRel] = dirs.pop()!
    // A subfolder that cannot be read is skipped (review T-367); the media folder itself failing is PHOTO_SCAN (decision 9).
    const d = await opendir(dir).catch(e => { if (dir === media) throw e; return null })
    if (!d) continue
    for await (const e of d) {
      if (o.alive && !o.alive()) { await flush().catch(() => {}); throw STOPPED }
      const name = e.name.normalize('NFC')
      // Hidden names, symlinks and junctions are never followed or listed: the walk cannot leave the folder or loop.
      if (name.startsWith('.') || e.isSymbolicLink()) continue
      const rel = dirRel ? `${dirRel}/${name}` : name, abs = join(dir, e.name)
      if (e.isDirectory()) { dirs.push([abs, rel]); continue }
      if (!e.isFile()) continue
      const kind = photoKind(name)
      if (kind && !name.toLowerCase().endsWith('.tmp')) batch.push(one(abs, rel, name, kind))
      if (++n % 100 === 0) { await flush(); await new Promise(r => setImmediate(r)); o.progress?.(n) }
    }
  }
  await flush()
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))
}

// ---- The cache file <Hub>/cache/<church id>/photos.json (decision 9) ----

type Item = [string, number, number, string, 'exif' | 'file']
const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/

async function loadCache(file: string, media: string): Promise<Photo[] | null> {
  try {
    const c = JSON.parse(await readFile(file, 'utf8'))
    if (c?.v !== 1 || c.media !== media || !Array.isArray(c.items)) return null
    const out: Photo[] = []
    for (const it of c.items) {
      const [rel, size, mtimeMs, date, dated] = Array.isArray(it) ? it : []
      const name = typeof rel === 'string' ? rel.split('/').at(-1)! : '', kind = photoKind(name)
      // A hand-changed file: a date that is not one, or a path part that is empty, . or .. throws the whole cache away (T-367).
      if (typeof date !== 'string' || !DATE.test(date) || (typeof rel === 'string' && rel.split('/').some(s => !s || s === '.' || s === '..'))) return null
      if (!kind || typeof size !== 'number' || typeof mtimeMs !== 'number' || typeof date !== 'string' || (dated !== 'exif' && dated !== 'file')) return null
      out.push({ rel, name, album: rel.includes('/') ? rel.split('/')[0]! : '', date, dated, kind, size, mtimeMs })
    }
    return out
  } catch { return null }
}

async function saveCache(file: string, media: string, list: Photo[]): Promise<void> {
  const items: Item[] = list.map(p => [p.rel, p.size, p.mtimeMs, p.date, p.dated])
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${randomUUID()}.tmp`
  try { await writeFile(tmp, JSON.stringify({ v: 1, media, items })); await rename(tmp, file) } catch (e) { await rm(tmp, { force: true }); throw e }
}

/** What a delete needs from the app: the Recycle Bin (shell.trashItem), the change log, and Windows' type of a drive. */
export type TrashDeps = { trash(abs: string): Promise<void>; log(lines: string[]): Promise<void>; driveType(letter: string): Promise<number | null> }
const TRASH_CODES = new Set(['bad_path', 'not_found', 'photo_changed', 'photo_ambiguous', 'trash_failed'])
/** What a move needs: the change log; `link` and `unlink` only so a test can make them fail (the real ones otherwise). */
export type MoveDeps = { log(lines: string[]): Promise<void>; link?(src: string, dst: string): Promise<void>; unlink?(abs: string): Promise<void> }
export type MoveResult = { moved: { from: string; to: string }[]; skipped: string[]; failed: { rel: string; code: string }[] }
const MOVE_CODES = new Set(['bad_path', 'not_found', 'photo_changed', 'photo_ambiguous', 'move_failed'])
const okRels = (rels: unknown): rels is string[] =>
  Array.isArray(rels) && rels.length <= 20000 && rels.every(r => typeof r === 'string') && new Set(rels.map(r => r.normalize('NFC'))).size === rels.length

/** Whether "move to the Recycle Bin" is safe on the drive of `real` (decision 15, fail closed since T-380): true only when
 *  Windows calls the drive a local fixed disk (3); false for a \\ path or any other type; null when the type cannot be read
 *  (PowerShell missing, an error, a timeout), which the caller refuses too and does not keep. On a Mac: true on the startup
 *  disk, false under /Volumes (an external or network drive, whose Trash may be missing); null on any other system. */
export async function recycleOk(real: string, driveType: (letter: string) => Promise<number | null>, platform: string = process.platform): Promise<boolean | null> {
  if (real.startsWith('/')) return platform === 'darwin' ? !real.startsWith('/Volumes/') : null
  if (real.startsWith('\\\\')) return false
  const letter = /^([a-z]):/i.exec(real)?.[1]?.toUpperCase()
  const type = letter ? await driveType(letter).catch(() => null) : null
  return type == null ? null : type === 3
}

/** Windows' DriveType of a drive letter (2 removable, 3 local, 4 network…), or null when it cannot be read. */
export function windowsDriveType(letter: string): Promise<number | null> {
  if (process.platform !== 'win32' || !/^[A-Z]$/.test(letter)) return Promise.resolve(null)
  const cmd = `(Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='${letter}:'").DriveType`
  return new Promise(res => execFile('powershell', ['-NoProfile', '-Command', cmd], { timeout: 20000, windowsHide: true }, (err, out) => {
    const n = Number(String(out).trim())
    res(err || !String(out).trim() || !Number.isInteger(n) ? null : n)
  }))
}

/** One church's album for this session. `cacheFile` null (no Hub): memory only. `send`: the church:photos events. */
export class PhotoLibrary {
  private list: Photo[] | null = null
  private ready: Promise<void> | null = null
  private scan: Promise<void> | null = null
  private stopped = false
  private realMedia = ''
  private failed = false // the last scan failed (a page opened again shows PHOTO_SCAN; review T-371)
  private writes: Promise<unknown> = Promise.resolve() // deletes and moves one at a time (decision 17)
  private saving: Promise<void> = Promise.resolve()
  private gen = 0 // bumped by each delete and move; a scan that saw another gen walks again before it sends its list
  private recycle: Promise<boolean | null> | null = null // the Recycle Bin guard: a readable answer is kept per church

  constructor(private readonly media: string, private readonly cacheFile: string | null, private readonly send: (e: PhotoEvent) => void) {}

  /** The list at once (null before the first scan), whether a scan runs and whether the last one failed; the first call
   *  this session also starts a check scan. */
  async photos(): Promise<{ list: Photo[] | null; scanning: boolean; failed: boolean }> {
    await this.load()
    return { list: this.list, scanning: !!this.scan, failed: this.failed }
  }

  /** Quét lại: a scan unless one is running. */
  async rescan(): Promise<void> {
    await this.load()
    noThumb.clear() // a preview that failed (a half-copied file) is tried again (review T-377 optional 4)
    this.start()
  }

  /** Church closed or switched: the running scan stops at its next file and its result is dropped. */
  stop(): void { this.stopped = true }

  /** Xoá (decisions 15 and 17): the chosen files to the Recycle Bin, one at a time through the one write chain, a log line
   *  after each; a failure never stops the rest. A rel is deleted only when it names exactly one photo of the list the
   *  screen shows and the file on disk is that photo: the same real name (NFC/NFD aside), size and modified time (board
   *  notes of T-357). No Recycle Bin on the drive: no_recycle, nothing touched. */
  async trash(rels: unknown, d: TrashDeps): Promise<{ done: string[]; failed: { rel: string; code: string }[] }> {
    if (!okRels(rels)) throw new Error('bad_path')
    const job = this.writes.then(() => this.trashNow(rels, d))
    this.writes = job.catch(() => {})
    return job
  }

  private async trashNow(rels: string[], d: TrashDeps): Promise<{ done: string[]; failed: { rel: string; code: string }[] }> {
    await this.load()
    const ok = await (this.recycle ??= recycleOk(this.realMedia, d.driveType))
    if (ok === null) this.recycle = null // unreadable: refuse now, ask Windows again next time
    if (ok !== true) throw new Error('no_recycle')
    const done: string[] = [], failed: { rel: string; code: string }[] = []
    for (const raw of rels) {
      const rel = raw.normalize('NFC')
      try {
        const { abs } = await this.listed(rel)
        try { await d.trash(abs) } catch { throw new Error('trash_failed') }
        // By rel, not by object: a scan may have put a new list in place meanwhile (decision 17).
        this.list = (this.list ?? []).filter(p => p.rel !== rel)
        this.gen++
        done.push(rel)
        await d.log([`Xoá ảnh: ${rel}`]).catch(e => console.error('log', e))
      } catch (e) {
        const code = (e as Error)?.message
        failed.push({ rel, code: TRASH_CODES.has(code) ? code : 'trash_failed' })
      }
    }
    if (done.length) { await this.persist(); this.send({ kind: 'list', list: this.list! }) }
    return { done, failed }
  }

  /** A rel is acted on only when it names exactly one photo of the list the screen shows and the file on disk is that
   *  photo: the same real name (NFC/NFD aside), size and modified time (board notes of T-357, T-359). `real`: the file's
   *  real path. Throws bad_path, not_found, photo_ambiguous or photo_changed. */
  private async listed(rel: string): Promise<{ abs: string; real: string; photo: Photo }> {
    const abs = await mediaPath(this.media, rel)
    const listed = (this.list ?? []).filter(p => p.rel === rel)
    if (listed.length > 1) throw new Error('photo_ambiguous')
    const real = await realpath(abs), st = await stat(abs)
    if (!listed[0] || relative(this.realMedia, real).split(sep).join('/').normalize('NFC') !== rel || st.size !== listed[0].size || st.mtimeMs !== listed[0].mtimeMs) throw new Error('photo_changed')
    return { abs, real, photo: listed[0] }
  }

  /** Xếp vào album (decisions 16 and 17): the chosen files into the top folder `album` (made when new, one level only),
   *  one at a time through the one write chain. Never over a file: a same-name file there (letter case and NFC/NFD
   *  ignored) is skipped. A hard link, then the old name removed, so it is the same file (its modified time and date
   *  taken stay); when the old name cannot go, the new one is taken back. A log line after each moved file. */
  async move(rels: unknown, album: unknown, d: MoveDeps): Promise<MoveResult> {
    if (!okRels(rels)) throw new Error('bad_path')
    const name = albumName(album)
    if (!name) throw new Error('bad_album')
    const job = this.writes.then(() => this.moveNow(rels, name, d))
    this.writes = job.catch(() => {})
    return job
  }

  private async moveNow(rels: string[], name: string, d: MoveDeps): Promise<MoveResult> {
    await this.load()
    const doLink = d.link ?? link, doUnlink = d.unlink ?? unlink
    // An existing top folder of that name keeps its own spelling; else a new one (not recursive: top level only).
    const top = await readdir(this.media, { withFileTypes: true })
    const same = (n: string) => n.normalize('NFC').toLowerCase() === name.toLowerCase()
    const found = top.find(e => same(e.name))
    const dir = join(this.media, found?.name ?? name)
    if (!found) await mkdir(dir)
    // Never a junction or link to somewhere else: the folder must really be directly inside the media folder.
    if ((await lstat(dir)).isSymbolicLink() || !(await stat(dir)).isDirectory() || dirname(await realpath(dir)) !== this.realMedia) throw new Error('bad_path')
    const folder = (found?.name ?? name).normalize('NFC')
    const taken = new Set((await readdir(dir)).map(n => n.normalize('NFC').toLowerCase()))
    const out: MoveResult = { moved: [], skipped: [], failed: [] }
    for (const raw of rels) {
      const rel = raw.normalize('NFC')
      try {
        const { abs, real, photo } = await this.listed(rel)
        if (rel === `${folder}/${photo.name}`) continue // already there: nothing to do, nothing to say
        const base = basename(real), key = base.normalize('NFC').toLowerCase(), to = `${folder}/${base.normalize('NFC')}`
        if (taken.has(key)) { out.skipped.push(rel); continue }
        const dst = join(dir, base)
        // link fails with EEXIST when a file appeared there meanwhile: nothing is ever overwritten.
        try { await doLink(abs, dst) } catch (e) {
          if ((e as NodeJS.ErrnoException)?.code === 'EEXIST') { out.skipped.push(rel); continue }
          throw new Error('move_failed')
        }
        try { await doUnlink(abs) } catch {
          await unlink(dst).catch(e => console.error('move: the new name stays beside the old', e))
          throw new Error('move_failed')
        }
        taken.add(key)
        // By rel, not by object: a scan may have put a new list in place meanwhile (decision 17).
        this.list = (this.list ?? []).map(p => (p.rel === rel ? { ...p, rel: to, name: to.slice(folder.length + 1), album: folder } : p))
        this.gen++
        out.moved.push({ from: rel, to })
        await d.log([`Chuyển ảnh: ${rel} → ${to}`]).catch(e => console.error('log', e))
      } catch (e) {
        const code = (e as Error)?.message
        out.failed.push({ rel, code: MOVE_CODES.has(code) ? code : 'move_failed' })
      }
    }
    if (out.moved.length) { await this.persist(); this.send({ kind: 'list', list: this.list! }) }
    return out
  }

  // The cache file, one write at a time, always the newest list (a scan and a delete may both want to write it).
  private persist(): Promise<void> {
    const file = this.cacheFile
    if (!file) return Promise.resolve()
    return (this.saving = this.saving.then(() => saveCache(file, this.realMedia, this.list ?? [])).catch(e => console.error('photos.json', e)))
  }

  private load(): Promise<void> {
    return (this.ready ??= (async () => {
      this.realMedia = await realpath(this.media).catch(() => this.media)
      if (this.cacheFile) this.list = await loadCache(this.cacheFile, this.realMedia)
      this.start()
    })())
  }

  private start(): void {
    if (this.scan || this.stopped) return
    this.scan = this.run().finally(() => { this.scan = null })
  }

  private async run(): Promise<void> {
    const alive = () => !this.stopped
    try {
      const walk = () => scanMedia(this.media, new Map((this.list ?? []).map(p => [p.rel, p])), { alive, progress: n => alive() && this.send({ kind: 'progress', n }) })
      let g = this.gen, list = await walk()
      // A delete ran meanwhile: walk again (stat only for unchanged files), so a deleted file never comes back (decision 17).
      while (alive() && g !== this.gen) { g = this.gen; list = await walk() }
      if (!alive()) return
      this.list = list
      this.failed = false
      await this.persist() // a failed write is logged; the list still shows
      // The latest list, not `list`: a delete may have finished while the cache was written (review T-378 finding 3).
      if (alive()) this.send({ kind: 'list', list: this.list! })
    } catch (e) {
      if (e !== STOPPED && alive()) { console.error('photo scan', e); this.failed = true; this.send({ kind: 'error', code: 'PHOTO_SCAN' }) }
    }
  }
}

// ---- .heic decoding (decision 12): a pool of worker threads running heic-worker.ts ----

export type Bitmap = { width: number; height: number; pixels: Uint8Array }

/** A job cut off because the pool was closed (church changed): not a broken file, so it is not remembered (review T-390). */
export class HeicClosed extends Error { constructor() { super('closed') } }

/** Workers started on the first job; the newest request is served first (the photos on screen before ones scrolled past).
 *  A worker that dies, or gives no answer within `limitMs`, fails its job and is replaced; `close()` ends them all (church
 *  closed) and fails every waiting and running job with HeicClosed. */
export class HeicPool {
  private idle: Worker[] = []
  private all = new Set<Worker>()
  private queue: { abs: string; max: number; ok(b: Bitmap): void; fail(e: Error): void }[] = []
  private closed = false
  private next = 0

  constructor(private readonly path: string, private readonly size = Math.max(1, Math.min(4, availableParallelism() - 2)), private readonly limitMs = 60_000) {}

  decode(abs: string, max: number): Promise<Bitmap> {
    if (this.closed) return Promise.reject(new HeicClosed())
    return new Promise((ok, fail) => { this.queue.push({ abs, max, ok, fail }); this.pump() })
  }

  close(): void {
    this.closed = true
    for (const j of this.queue.splice(0)) j.fail(new HeicClosed())
    for (const w of this.all) void w.terminate()
    this.all.clear(); this.idle = []
  }

  private pump(): void {
    while (this.queue.length && !this.closed) {
      const w = this.idle.pop() ?? (this.all.size < this.size ? this.spawn() : null)
      if (!w) return
      this.run(w, this.queue.pop()!) // newest first
    }
  }

  private spawn(): Worker {
    const w = new Worker(this.path, { workerData: { heic: true } })
    this.all.add(w)
    w.on('error', () => {}) // a worker that fails while idle must not take main down; 'exit' below drops it
    w.on('exit', () => { this.all.delete(w); this.idle = this.idle.filter(x => x !== w) })
    return w
  }

  private run(w: Worker, job: HeicPool['queue'][number]): void {
    const id = ++this.next
    const done = (e: Error | null, b?: Bitmap) => {
      clearTimeout(timer)
      w.off('message', onMsg); w.off('error', onDead); w.off('exit', onDead)
      if (e) job.fail(e); else job.ok(b!)
    }
    const onMsg = (m: HeicAnswer) => {
      if (m.id !== id) return
      done('error' in m ? new Error(m.error) : null, 'error' in m ? undefined : m)
      this.idle.push(w); this.pump()
    }
    // A crash inside libheif (or no answer in time): this job fails, a new worker takes the next one. A worker ended by
    // close() is not a crash.
    const onDead = (why: unknown) => {
      done(this.closed ? new HeicClosed() : new Error(why === 'timeout' ? 'timeout' : 'worker died'))
      this.all.delete(w); this.idle = this.idle.filter(x => x !== w); void w.terminate()
      this.pump()
    }
    const timer = setTimeout(onDead, this.limitMs, 'timeout')
    w.on('message', onMsg); w.once('error', onDead); w.once('exit', onDead)
    w.postMessage({ id, abs: job.abs, max: job.max } satisfies HeicJob)
  }
}

// ---- Previews and the viewer (decisions 11 and 12) ----

// Files that gave no preview, by cache path: never tried again this session.
const noThumb = new Set<string>()

async function photoFile(media: string, rel: unknown): Promise<{ abs: string; rel: string; kind: Photo['kind'] }> {
  const abs = await mediaPath(media, rel), r = (rel as string).normalize('NFC'), kind = photoKind(r.split('/').at(-1)!)
  if (!kind) throw new Error('bad_path')
  return { abs, rel: r, kind }
}

// The cache file `<sha1><ext>` of a photo in `cacheDir`, made once by `make`; null when it gives nothing or throws
// (remembered), except a HeicClosed: that photo is tried again on the next request.
// 'media\0' keeps these names apart from plan 8's document thumbnails in the same folder.
// shortcut: old previews are never cleaned up; add a sweep when the Hub cache grows too large.
async function cached(f: { abs: string; rel: string }, cacheDir: string, ext: string, make: () => Promise<Uint8Array | null>): Promise<string | null> {
  const st = await stat(f.abs)
  const name = createHash('sha1').update(`media\0${f.rel}\0${st.mtimeMs}\0${st.size}`).digest('hex') + ext
  const out = join(cacheDir, name)
  if (noThumb.has(out)) return null
  if (!(await stat(out).then(s => s.isFile(), () => false))) {
    const bytes = await make().catch(e => { if (e instanceof HeicClosed) throw e; return null })
    if (!bytes?.length) { noThumb.add(out); return null }
    await mkdir(cacheDir, { recursive: true })
    const tmp = `${out}.${randomUUID()}.tmp`
    try { await writeFile(tmp, bytes, { flag: 'wx' }); await rename(tmp, out) } catch (e) { await rm(tmp, { force: true }); throw e }
  }
  return fileUrl('cache', name)
}

/** A church-file://cache address of the photo's preview, made once into the Hub cache (`cacheDir`); null when there is none.
 *  `make`: for an image or video nativeImage.createThumbnailFromPath as PNG bytes, for a .heic a JPEG from the worker pool
 *  (decision 12); null when there is no picture. */
export async function photoThumb(media: string, rel: unknown, cacheDir: string | null, make: (abs: string, kind: Photo['kind']) => Promise<Uint8Array | null>): Promise<string | null> {
  const f = await photoFile(media, rel)
  if (!cacheDir) return null
  return cached(f, cacheDir, f.kind === 'heic' ? '.jpg' : '.png', () => make(f.abs, f.kind)).catch(e => { if (e instanceof HeicClosed) return null; throw e })
}

/** The address the viewer shows: the media file itself for an image or a video; for a .heic a large JPEG made on demand
 *  into the Hub cache by `heic` (decision 12). A .heic with no Hub or no picture: photo_unreadable. */
export async function photoView(media: string, rel: unknown, cacheDir: string | null = null, heic?: (abs: string) => Promise<Uint8Array | null>): Promise<string> {
  const f = await photoFile(media, rel)
  if (f.kind !== 'heic') return fileUrl('media', f.rel)
  const url = cacheDir && heic ? await cached(f, cacheDir, '.view.jpg', () => heic(f.abs)).catch(e => { if (e instanceof HeicClosed) return null; throw e }) : null
  if (!url) throw new Error('photo_unreadable')
  return url
}
