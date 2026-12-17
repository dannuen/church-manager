// The Ảnh & Video pages (docs/plans/plan-9.md decisions 11, 13, 14): small pure helpers they share. Standard library only.
import type { Album, AlbumPhoto } from '../core/albums'

/** `YYYY-MM-DDTHH:mm:ss` as the viewer shows it: `D/M/YYYY HH:mm`. */
export const shotTime = (date: string): string =>
  `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}/${date.slice(0, 4)} ${date.slice(11, 16)}`

/** The year the Ảnh & Video page shows: the arg when that year has albums, else the newest (null: no photo at all). */
export const pickYear = (years: readonly number[], arg: string | undefined): number | null =>
  years.find(y => String(y) === arg) ?? years[0] ?? null

/** The album of a key, or where to go when it is gone (moved or deleted away): its year (a day key says it), else the
 *  newest year; null when there is no album at all (decision 14). */
export function findAlbum<P extends AlbumPhoto>(albums: readonly Album<P>[], key: string): { album: Album<P> } | { year: number | null } {
  const album = albums.find(a => a.key === key)
  if (album) return { album }
  const years = [...new Set(albums.map(a => a.year))].sort((a, b) => b - a)
  const y = /^d:(\d{4})-/.exec(key)?.[1]
  return { year: years.find(x => String(x) === y) ?? years[0] ?? null }
}

/** Previews asked a few at a time (decision 11; review T-370: never hundreds at once). The newest request goes first, so
 *  the tiles on screen come before ones scrolled past. Each key is asked once; the answer (null for none or a failure)
 *  goes to `got`. */
export class Previews {
  private queue: [string, string][] = []
  private asked = new Set<string>()
  private running = 0
  constructor(private readonly limit: number, private readonly ask: (rel: string) => Promise<string | null>, private readonly got: (key: string, url: string | null) => void) {}

  want(key: string, rel: string): void {
    if (this.asked.has(key)) return
    this.asked.add(key)
    this.queue.push([key, rel])
    queueMicrotask(() => this.pump()) // the tiles that came on screen together are queued before any is asked
  }

  /** Scrolled away before its turn: it may be asked again later. */
  drop(key: string): void {
    const i = this.queue.findIndex(([k]) => k === key)
    if (i >= 0) { this.queue.splice(i, 1); this.asked.delete(key) }
  }

  /** Quét lại: an answer given may be asked for again (a preview that failed while the folder was gone). */
  forget(key: string): void { this.asked.delete(key) }

  private pump(): void {
    while (this.running < this.limit && this.queue.length) {
      const [key, rel] = this.queue.pop()!
      this.running++
      this.ask(rel).catch(() => null).then(url => { this.running--; this.got(key, url); this.pump() })
    }
  }
}

/** How long Xoá waits for Windows before it lets the pastor go on (T-388: 60 s). The e2e tests shorten it through
 *  `window.cmTrashWait`; nothing in the app sets it. */
export const trashWait = (): number => (window as { cmTrashWait?: number }).cmTrashWait ?? 60_000
