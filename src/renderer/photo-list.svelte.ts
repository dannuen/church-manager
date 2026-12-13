// The Ảnh & Video list for a page (docs/plans/plan-9.md decisions 9, 13): what main has at once (memory or the Hub cache),
// then each new list, the scan count and a failed scan from onPhotos. Call in a component's setup; it stops on destroy.
import { onDestroy, untrack } from 'svelte'
import { plainError, PHOTO_SCAN, PHOTO_SCAN_FIRST, type Plain } from '../shared/errors'
import type { Photo } from '../shared/api'
import { Previews } from './photos'

export function usePhotos() {
  const s = $state<{ list: Photo[] | null; scanning: boolean; n: number; error: Plain | null; outside: Plain | null }>({ list: null, scanning: false, n: 0, error: null, outside: null })
  const stop = window.church.onPhotos(e => {
    if (e.kind === 'progress') { s.scanning = true; s.n = e.n }
    else if (e.kind === 'list') { s.list = e.list; s.scanning = false; s.n = 0; s.error = null }
    else { s.scanning = false; s.n = 0; s.error = s.list ? PHOTO_SCAN : PHOTO_SCAN_FIRST }
  })
  onDestroy(stop)
  // A media folder that is not allowed (media_outside) is the page's only sentence (decision 13).
  // A list event that came first wins. A last scan that failed keeps its sentence when the page is opened again.
  window.church.photos().then(r => {
    if (s.list !== null) return
    s.list = r.list; s.scanning = r.scanning
    if (r.failed && !r.scanning) s.error = r.list ? PHOTO_SCAN : PHOTO_SCAN_FIRST
  }, e => { s.outside = plainError(e) })
  return {
    get state() { return s },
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
    untrack(() => {
      for (const k of Object.keys(urls)) if (urls[k] === null) { delete urls[k]; q.forget(k) }
      for (const look of tiles) look()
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
      update(n: Photo) { q.drop(key(photo)); photo = n; look() },
      destroy() { io.disconnect(); q.drop(key(photo)); tiles.delete(look) }
    }
  }
  return { urls, key, seen }
}
