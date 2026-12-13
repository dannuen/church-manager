<script lang="ts">
  // The History editor (docs/plans/plan-9.md decision 3): a Video box, the text and its live preview side by side, Lưu and Huỷ.
  // A Video value videoSource() calls bad is refused with its decision 4 sentence and nothing is saved. Typed text holds the way
  // out (LeaveAsk); Huỷ and Escape ask first when something was typed. The page decides what Lưu writes (`onSave`): it answers
  // null when saved, or the sentence to show, and the typed text stays.
  import { onMount } from 'svelte'
  import { videoSource } from '../../core/history'
  import { VIDEO_OUTSIDE, VIDEO_SCHEME, VIDEO_TYPE, type Plain } from '../../shared/errors'
  import LeaveAsk from './LeaveAsk.svelte'

  let { title, text, video, render, onSave, onCancel }: {
    title: string; text: string; video: string
    render(text: string): string
    onSave(text: string, video: string): Promise<Plain | null>
    onCancel(): void
  } = $props()

  // The props are only the starting text; what is typed lives here.
  // svelte-ignore state_referenced_locally
  let body = $state(text), vid = $state(video)
  const dirty = $derived(body !== text || vid !== video)
  const preview = $derived(render(body))
  let error = $state<Plain | null>(null), busy = $state(false)
  let leaveAsk: LeaveAsk, area: HTMLTextAreaElement
  onMount(() => { document.querySelector(".page")?.scrollTo({ top: 0 }); area.focus({ preventScroll: true }) }) // the title and Lưu stay in view

  async function save(e: SubmitEvent) {
    e.preventDefault()
    error = null
    const v = videoSource(vid)
    if (v.kind === 'bad') { error = (v.why === 'outside' ? VIDEO_OUTSIDE : v.why === 'scheme' ? VIDEO_SCHEME : VIDEO_TYPE)(vid.trim()); return }
    busy = true
    try { error = await onSave(body, vid.trim()) } finally { busy = false }
  }
  const cancel = () => leaveAsk.closing(onCancel, dirty)
  // The preview is only a picture of the text: its links do nothing here.
  const still = (e: MouseEvent) => { if ((e.target as HTMLElement).closest('a')) e.preventDefault() }
</script>

<LeaveAsk {dirty} bind:this={leaveAsk} />
<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
<form class="md-editor" aria-label={title} onsubmit={save} onkeydown={e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); cancel() } }}>
  <header class="hist-head">
    <h3 class="hist-title">{title}</h3>
    <div class="hist-actions">
      <button type="submit" class="primary" disabled={busy}>Lưu</button>
      <button type="button" onclick={cancel} disabled={busy}>Huỷ</button>
    </div>
  </header>
  {#if busy}<p class="md-status" aria-live="polite">Đang lưu…</p>{/if}
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}

  <div class="md-video">
    <label for="md-video"><span>Video</span></label>
    <input id="md-video" bind:value={vid} aria-describedby="md-video-hint" autocomplete="off" spellcheck="false" />
    <small id="md-video-hint">Tệp trong Ảnh &amp; Video, ví dụ Lịch sử/phim.mp4, hoặc link https://…</small>
  </div>

  <div class="md-panes">
    <label class="md-pane">
      <span>Bài viết</span>
      <textarea bind:this={area} bind:value={body} spellcheck="false"></textarea>
    </label>
    <section class="md-pane" aria-label="Xem trước">
      <span aria-hidden="true">Xem trước</span>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: only stops a click on a link in the picture -->
      <article class="article md-preview" onclick={still}>{@html preview}</article>
    </section>
  </div>
</form>
