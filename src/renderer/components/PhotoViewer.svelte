<script lang="ts">
  // The photo viewer (docs/plans/plan-9.md decisions 14 and 15): one photo or video in the whole window, in a modal <dialog>
  // so the page behind is inert. ◀ ▶ and ← → go through the album; Esc and Đóng close it. A photo that cannot be shown
  // says Không mở được, and ◀ ▶ still work. Xoá asks once and sends that one file to the Recycle Bin.
  import { onMount, tick, untrack } from 'svelte'
  import type { Photo } from '../../shared/api'
  import { plainError, PHOTO_TRASH_SOME, PHOTO_TRASH_SLOW, type Plain } from '../../shared/errors'
  import { shotTime, trashWait } from '../photos'
  import { holdLeave } from '../nav.svelte'
  import Ask from './Ask.svelte'

  let { photos, start, onClose }: { photos: Photo[]; start: number; onClose: (i: number) => void } = $props()

  let box: HTMLDialogElement
  // The viewer follows the PHOTO, by its rel, not a place in the list (board note 3 of T-357): a new list (a rescan, a photo
  // added earlier in the album) never changes the photo on screen. When it leaves the list (deleted or moved away) the
  // viewer shows the one now at its place: the next, or the previous when it was the last.
  // svelte-ignore state_referenced_locally: the viewer opens on `start`; from then on ◀ ▶ move it
  let rel = $state(photos[start]?.rel ?? '')
  // svelte-ignore state_referenced_locally
  let last = start
  const at = $derived.by(() => { const k = photos.findIndex(x => x.rel === rel); return k >= 0 ? k : Math.min(last, photos.length - 1) })
  const p = $derived(photos[at])
  $effect(() => { last = at; if (p && p.rel !== rel) rel = p.rel })

  // The photo shown, kept with its own address and state (review T-371): the <img>/<video> is drawn only for the photo
  // it belongs to, and an element whose photo is gone cannot mark the new one as failed. A late answer for a photo left
  // behind is dropped. The effect hangs on the rel only, so a new list (a check scan ending) does not re-make the photo
  // or restart a playing video.
  const shownRel = $derived(p?.rel)
  let shown = $state<{ rel: string; url: string | null; failed: boolean } | null>(null)
  $effect(() => {
    const r = shownRel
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
  // While a delete runs the viewer stays open (T-384 must-fix 1): its answer, a file held open, is told here, and the
  // focus never falls to the page behind. Đóng, Escape and the dialog's cancel all come here.
  function close() { if (shut || busy) return; shut = true; if (box.open) box.close(); onClose(at) }
  // ◀ ▶ also clear the last Xoá message: it was about the photo before.
  const move = (d: number) => { const n = at + d; if (n >= 0 && n < photos.length) { rel = photos[n]!.rel; note = null; done = '' } }
  function keys(e: KeyboardEvent) {
    if (asking) return // the question is on top: its keys are its own
    // Alt+← is Quay lại (held while Xoá runs, T-388), never ◀: the photo stays the one the answer is about.
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey) { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1) }
    else if (e.key === 'Escape') { e.preventDefault(); close() }
  }

  // Xoá: the photo the pastor SEES, taken at the click; main checks it again against its own list (board note 3).
  let asking = $state<{ rel: string; name: string } | null>(null)
  let busy = $state(false), moving = $state('') // moving: the name of the file being moved, for the sign
  let note = $state<Plain | null>(null), done = $state('')
  let closeBtn = $state<HTMLButtonElement>()
  // Quay lại (Alt+←) and every other move away wait too, so the answer is told here (T-388); closing the window does not.
  $effect(() => holdLeave(() => busy, () => {}, false))
  let run = 0 // the latest Xoá: an answer for an older one (after the time limit) changes nothing here
  // The question closes at once and the viewer says Đang chuyển vào Thùng rác… until main answers (the real Recycle Bin
  // takes about 2 s, T-379); Xoá waits meanwhile. The focus goes to Đóng, the safe button the viewer opens on: it must be
  // set after the question is gone, as the viewer is inert while the question is open (T-379 finding 1).
  async function trash() {
    const it = asking!, mine = ++run
    busy = true; moving = it.name; asking = null; note = null; done = ''
    // Windows silent past the limit: let the pastor go on. Main's call is not cancelled; its late answer still shows below.
    const slow = setTimeout(() => { if (run === mine && busy) { busy = false; note = PHOTO_TRASH_SLOW } }, trashWait())
    await tick(); closeBtn?.focus()
    try {
      const r = await window.church.trashPhotos([it.rel])
      if (run === mine) {
        done = r.done.length ? 'Đã xoá 1 ảnh.' : ''
        note = r.failed.length ? PHOTO_TRASH_SOME([{ name: it.name, code: r.failed[0]!.code }], false) : null
      }
    } catch (e) { if (run === mine) { done = ''; note = plainError(e) } }
    clearTimeout(slow)
    if (run !== mine) return
    busy = false
    if (box?.isConnected && !box.contains(document.activeElement)) closeBtn?.focus() // never left on the page behind
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions: ← → and Esc work wherever the focus is inside the viewer -->
<dialog class="viewer" aria-label="Xem ảnh" bind:this={box} onkeydown={keys} oncancel={e => { e.preventDefault(); if (!asking) close() }}>
  {#if p}
    <header class="viewer-bar">
      <div class="viewer-text">
        <p class="viewer-name">{p.name}</p>
        <p class="viewer-date">{shotTime(p.date)}<span aria-hidden="true">&nbsp;·&nbsp;</span>{at + 1} / {photos.length}</p>
        {#if busy}<p class="viewer-note" role="status">Đang chuyển {moving} vào Thùng rác…</p>
        {:else if note}<p class="viewer-note bad" role="alert">{note.text}</p>{:else if done}<p class="viewer-note" role="status">{done}</p>{/if}
      </div>
      <div class="viewer-actions">
        <button class="viewer-trash" disabled={busy} onclick={() => (asking = { rel: p.rel, name: p.name })}>Xoá</button>
        <!-- svelte-ignore a11y_autofocus: the viewer opens on Đóng, not on Xoá (showModal would take the first button) -->
        <button class="viewer-close" bind:this={closeBtn} onclick={close} autofocus>Đóng</button>
      </div>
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
  {#if asking}
    <Ask title="Xoá ảnh?" text="Tệp {asking.name} sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần."
      safe="Huỷ" act="Xoá" onSafe={() => (asking = null)} onAct={trash} />
  {/if}
</dialog>
