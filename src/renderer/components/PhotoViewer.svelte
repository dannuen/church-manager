<script lang="ts">
  // The photo viewer (docs/plans/plan-9.md decision 14): one photo or video in the whole window, in a modal <dialog> so the
  // page behind is inert. ◀ ▶ and ← → go through the album; Esc and Đóng close it. A photo that cannot be shown says
  // Không mở được, and ◀ ▶ still work. No Xoá yet (Task E).
  import { onMount } from 'svelte'
  import type { Photo } from '../../shared/api'
  import { shotTime } from '../photos'

  let { photos, start, onClose }: { photos: Photo[]; start: number; onClose: (i: number) => void } = $props()

  let box: HTMLDialogElement
  // svelte-ignore state_referenced_locally: the viewer opens on `start`; from then on ◀ ▶ move it
  let i = $state(start)
  // A shorter list (a new scan) keeps the index inside it.
  const at = $derived(Math.min(i, photos.length - 1))
  const p = $derived(photos[at])

  // The address of the photo shown; `failed` when it cannot be shown. A late answer for a photo left behind is dropped.
  let url = $state<string | null>(null), failed = $state(false)
  $effect(() => {
    const rel = p?.rel
    url = null; failed = false
    if (!rel) return
    let live = true
    window.church.photoView(rel).then(u => { if (live) url = u }, () => { if (live) failed = true })
    return () => { live = false }
  })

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
      {#if failed}
        <p class="viewer-none" role="status">Không mở được</p>
      {:else if !url}
        <p class="viewer-none viewer-wait" role="status">Đang mở ảnh…</p>
      {:else if p.kind === 'video'}
        <!-- svelte-ignore a11y_media_has_caption: the church's own film; there is no caption file to give -->
        {#key url}<video src={url} controls autoplay onerror={() => (failed = true)}></video>{/key}
      {:else}
        {#key url}<img src={url} alt={p.name} onerror={() => (failed = true)} />{/key}
      {/if}
    </div>
    <button class="viewer-step viewer-prev" aria-label="Ảnh trước" onclick={() => move(-1)} disabled={at === 0}></button>
    <button class="viewer-step viewer-next" aria-label="Ảnh sau" onclick={() => move(1)} disabled={at === photos.length - 1}></button>
  {/if}
</dialog>
