// The Ảnh & Video list for a page (docs/plans/plan-9.md decisions 9, 13): what main has at once (memory or the Hub cache),
// then each new list, the scan count and a failed scan from onPhotos. Call in a component's setup; it stops on destroy.
import { onDestroy, untrack } from 'svelte'
import { plainError, PHOTO_SCAN, PHOTO_SCAN_FIRST, type Plain } from '../shared/errors'
import type { Photo } from '../shared/api'
import { Previews } from './photos'

/** What the album page said last when its own Xoá or Chuyển emptied it: the page then goes to the album list, which shows
 *  this line until it is left (T-397: "Đã xoá N ảnh." was lost with the album). */
export const left = $state({ text: '' })

export function usePhotos() {
  const s = $state<{ scanning: boolean; n: number; error: Plain | null; outside: Plain | null }>({ scanning: false, n: 0, error: null, outside: null })
  // The list is raw (not a deep proxy of thousands of objects), and a new list keeps the objects of the photos that did not
  // change, so a delete in an album of 10,000 redraws only what changed (board note 5 of T-357).
  let list = $state.raw<Photo[] | null>(null)
  const take = (next: Photo[] | null) => {
    const id = (p: Photo) => `${p.rel}|${p.mtimeMs}|${p.size}|${p.date}|${p.dated}|${p.kind}`
    const old = new Map((list ?? []).map(p => [id(p), p]))
    list = next && next.map(p => old.get(id(p)) ?? p)
  }
  const stop = window.church.onPhotos(e => {
    if (e.kind === 'progress') { s.scanning = true; s.n = e.n }
    else if (e.kind === 'list') { take(e.list); s.scanning = false; s.n = 0; s.error = null }
    else { s.scanning = false; s.n = 0; s.error = list ? PHOTO_SCAN : PHOTO_SCAN_FIRST }
  })
  onDestroy(stop)
  // A media folder that is not allowed (media_outside) is the page's only sentence (decision 13).
  // A list event that came first wins. A last scan that failed keeps its sentence when the page is opened again.
  window.church.photos().then(r => {
    if (list !== null) return
    take(r.list); s.scanning = r.scanning
    if (r.failed && !r.scanning) s.error = r.list ? PHOTO_SCAN : PHOTO_SCAN_FIRST
  }, e => { s.outside = plainError(e) })
  const view = {
    get list() { return list }, get scanning() { return s.scanning }, get n() { return s.n },
    get error() { return s.error }, get outside() { return s.outside }
  }
  return {
    get state() { return view },
    /** Quét lại: a scan unless one runs (main decides; the button is off while one runs). */
    rescan() { s.error = null; s.scanning = true; s.n = 0; window.church.rescanPhotos().catch(e => { s.scanning = false; s.error = plainError(e) }) }
  }
}

/** Previews for tiles on screen only (IntersectionObserver), 4 at a time (decision 11). `urls[key(p)]`: the address, null
 *  for none (the tile shows Không mở được, or a video sign), missing while not asked yet. */
export function usePreviews(list: () => Photo[] | null) {
  const urls: Record<string, string | null> = $state({})
  const key = (p: Photo) => `${p.rel}|${p.mtimeMs}|${p.size}`
  const q = new Previews(4, rel => window.church.photoThumb(rel), (k, u) => { urls[k] = u })
  const tiles = new Set<() => void>() // each tile on the page: look again whether it is on screen
  // A new list (Quét lại, or the check scan) asks again for the previews that gave none, so covers that said Không mở
  // được while the folder was gone come back once it is there again (review T-372).
  $effect(() => {
    list()
    // Only when one was null: re-looking 10,000 tiles on every list stalls the window (review T-377 optional 1).
    untrack(() => {
      let again = false
      for (const k of Object.keys(urls)) if (urls[k] === null) { delete urls[k]; q.forget(k); again = true }
      if (again) for (const look of tiles) look()
    })
  })
  function seen(el: HTMLElement, p: Photo) {
    let photo = p
    // On screen: asked (unless answered). Off screen before its turn: dropped, so it may be asked again (review T-371).
    const io = new IntersectionObserver(es => {
      if (!es.at(-1)!.isIntersecting) q.drop(key(photo))
      else if (!(key(photo) in urls)) q.want(key(photo), photo.rel)
    }, { rootMargin: '300px' })
    io.observe(el)
    const look = () => { io.unobserve(el); io.observe(el) }
    tiles.add(look)
    return {
      // A new list gives every tile a new object: only a different photo needs a new look (review T-377 optional 1).
      update(n: Photo) { if (key(n) === key(photo)) { photo = n; return } q.drop(key(photo)); photo = n; look() },
      destroy() { io.disconnect(); q.drop(key(photo)); tiles.delete(look) }
    }
  }
  return { urls, key, seen }
}
