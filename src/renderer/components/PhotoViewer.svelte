<script lang="ts">
  // The photo viewer (docs/plans/plan-9.md decision 14): one photo or video in the whole window, in a modal <dialog> so the
  // page behind is inert. ◀ ▶ and ← → go through the album; Esc and Đóng close it. A photo that cannot be shown says
  // Không mở được, and ◀ ▶ still work. No Xoá yet (Task E).
  import { onMount, untrack } from 'svelte'
  import type { Photo } from '../../shared/api'
  import { shotTime } from '../photos'

  let { photos, start, onClose }: { photos: Photo[]; start: number; onClose: (i: number) => void } = $props()

  let box: HTMLDialogElement
  // svelte-ignore state_referenced_locally: the viewer opens on `start`; from then on ◀ ▶ move it
  let i = $state(start)
  // A shorter list (a new scan) keeps the index inside it.
  const at = $derived(Math.min(i, photos.length - 1))
  const p = $derived(photos[at])

  // The photo shown, kept with its own address and state (review T-371): the <img>/<video> is drawn only for the photo
  // it belongs to, and an element whose photo is gone cannot mark the new one as failed. A late answer for a photo left
  // behind is dropped. The effect hangs on the rel only, so a new list (a check scan ending) does not re-make the photo
  // or restart a playing video.
  const rel = $derived(p?.rel)
  let shown = $state<{ rel: string; url: string | null; failed: boolean } | null>(null)
  $effect(() => {
    const r = rel
    if (!r) { shown = null; return }
    shown = { rel: r, url: null, failed: false }
    const s = untrack(() => shown)! // the state proxy, so the answer below redraws; untracked, so no loop
    let live = true
    window.church.photoView(r).then(u => { if (live) s.url = u }, () => { if (live) s.failed = true })
    return () => { live = false }
  })
  const cur = $derived(shown && shown.rel === p?.rel ? shown : null)
  // Only the element showing the current address may say it failed.
  const fail = (e: Event) => { if (cur && (e.currentTarget as HTMLElement).getAttribute('src') === cur.url) cur.failed = true }

  onMount(() => {
    box.showModal()
    return () => { if (box.open) box.close() }
  })
  let shut = false
  function close() { if (shut) return; shut = true; if (box.open) box.close(); onClose(at) }
  const move = (d: number) => { const n = at + d; if (n >= 0 && n < photos.length) i = n }
  function keys(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1) }
    else if (e.key === 'Escape') { e.preventDefault(); close() }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions: ← → and Esc work wherever the focus is inside the viewer -->
<dialog class="viewer" aria-label="Xem ảnh" bind:this={box} onkeydown={keys} oncancel={e => { e.preventDefault(); close() }}>
  {#if p}
    <header class="viewer-bar">
      <div class="viewer-text">
        <p class="viewer-name">{p.name}</p>
        <p class="viewer-date">{shotTime(p.date)}<span aria-hidden="true">&nbsp;·&nbsp;</span>{at + 1} / {photos.length}</p>
      </div>
      <button class="viewer-close" onclick={close}>Đóng</button>
    </header>
    <div class="viewer-stage">
      {#if cur?.failed}
        <p class="viewer-none" role="status">Không mở được</p>
      {:else if !cur?.url}
        <p class="viewer-none viewer-wait" role="status">Đang mở ảnh…</p>
      {:else if p.kind === 'video'}
        <!-- svelte-ignore a11y_media_has_caption: the church's own film; there is no caption file to give -->
        {#key cur.url}<video src={cur.url} controls autoplay onerror={fail}></video>{/key}
      {:else}
        {#key cur.url}<img src={cur.url} alt={p.name} onerror={fail} />{/key}
      {/if}
    </div>
    <button class="viewer-step viewer-prev" aria-label="Ảnh trước" onclick={() => move(-1)} disabled={at === 0}></button>
    <button class="viewer-step viewer-next" aria-label="Ảnh sau" onclick={() => move(1)} disabled={at === photos.length - 1}></button>
  {/if}
</dialog>
