<script lang="ts">
  // Lịch sử Hội Thánh (docs/plans/plan-9.md decisions 3, 4, 6): the newest version as an article with its video on top, or an
  // older version by arg, read only. Nothing on this page deletes a version. Sửa and Viết bản mới are wired in Task B.
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { HIST_DIR, versions, videoSource, type HistoryVersion } from '../../core/history'
  import { renderMarkdown, mediaImage } from '../markdown'
  import { fileUrl } from '../../shared/file-url'
  import { plainError, VIDEO_OUTSIDE, VIDEO_SCHEME, VIDEO_TYPE, VIDEO_FAILED, type Plain } from '../../shared/errors'

  let { arg }: { arg?: string } = $props()

  const notes = useNotes(HIST_DIR)
  // [[Tên]] in the article opens the note's own page, looked up in this order (decision 1).
  const LINKED: [string, string][] = [['Người', 'person'], ['Gia đình', 'family'], ['Chi phái', 'chiphai'], ['Ban ngành', 'ministry'], ['Ban Chấp sự', 'bcs']]
  const linked = LINKED.map(([folder, page]) => ({ page, notes: useNotes(folder) }))
  const link = (name: string) => {
    for (const l of linked) if (l.notes.list.some(n => n.name.normalize('NFC') === name)) return { page: l.page, arg: name }
    return null
  }

  let media = $state<string | null | undefined>(undefined)
  window.church.mediaDir().then(m => (media = m), () => (media = null))

  const all = $derived(versions(notes.list))
  const newest = $derived(all[0])
  // An arg that names no version any more (renamed or deleted in Obsidian) falls back to the newest (decision 6).
  const picked = $derived(arg ? all.find(v => v.rec.name.normalize('NFC') === arg.normalize('NFC')) : undefined)
  const shown = $derived<HistoryVersion | undefined>(picked ?? newest)
  const old = $derived(!!shown && shown !== newest)
  const title = (v: HistoryVersion) => (v.upTo ? `Lịch sử Hội Thánh đến ${v.upTo}` : v.rec.name)

  const html = $derived(shown && !shown.rec.error ? renderMarkdown(shown.rec.body, { link, image: p => (media ? mediaImage(p) : null) }) : '')
  const video = $derived(shown ? videoSource(shown.video) : { kind: 'none' as const })
  const videoBad = $derived.by((): Plain | null => {
    if (video.kind !== 'bad' || !shown) return null
    return (video.why === 'outside' ? VIDEO_OUTSIDE : video.why === 'scheme' ? VIDEO_SCHEME : VIDEO_TYPE)(shown.video)
  })
  let videoFailed = $state(false)
  $effect.pre(() => { void shown; videoFailed = false })
  // Shown beside what was clicked: the Xem video button or the article (T-361 finding 2).
  let webError = $state<{ at: 'video' | 'article'; e: Plain } | null>(null)
  const openWeb = (url: string, at: 'video' | 'article') => { webError = null; window.church.openWeb(url).catch(e => (webError = { at, e: plainError(e) })) }

  let listOpen = $state(false)

  // One handler for the article: note links move inside the app, web links open the pastor's browser (decision 1).
  function onArticle(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest('a')
    if (!a) return
    if (a.dataset['page']) { e.preventDefault(); go(a.dataset['page'], a.dataset['arg']) }
    else if (a.hasAttribute('data-web')) { e.preventDefault(); openWeb(a.getAttribute('href')!, 'article') }
  }
</script>

<div class="hist">
  {#if notes.loading && !all.length}
    <p class="docs-status">Đang đọc…</p>
  {:else if !shown}
    <div class="people-none hist-empty">
      <p>Chưa có bài lịch sử.</p>
      <button class="primary">Viết bản đầu tiên</button>
    </div>
  {:else}
    {#if old}
      <div class="hist-old" role="note">
        <p>Bản cũ, chỉ đọc.</p>
        <button onclick={() => go('history')}>Về bản mới nhất</button>
      </div>
    {/if}

    {#if video.kind === 'file'}
      {#if media === null}
        <div role="alert" class="alert hist-video-note">{plainError(new Error('cm:media_outside')).text}</div>
      {:else if videoFailed}
        <div role="alert" class="alert hist-video-note">{VIDEO_FAILED(shown.video).text}</div>
      {:else if media}
        <!-- svelte-ignore a11y_media_has_caption: the church's own film; there is no caption file to give -->
        <video class="hist-video" controls preload="metadata" src={fileUrl('media', video.rel)} onerror={() => (videoFailed = true)}></video>
      {/if}
    {:else if video.kind === 'web'}
      <div class="hist-web">
        <button class="primary" onclick={() => openWeb(video.url, 'video')}>Xem video</button>
        <span class="hist-url">{video.url}</span>
      </div>
      {#if webError?.at === 'video'}<div role="alert" class="alert">{webError.e.text}</div>{/if}
    {:else if videoBad}
      <div role="alert" class="alert hist-video-note">{videoBad.text}</div>
    {/if}

    <header class="hist-head">
      <h3 class="hist-title">{title(shown)}</h3>
      <div class="hist-actions">
        {#if !old}
          <button>Sửa</button>
          <button>Viết bản mới</button>
        {/if}
        <button aria-expanded={listOpen} onclick={() => (listOpen = !listOpen)}>Các bản cũ</button>
      </div>
    </header>

    {#if listOpen}
      <section class="hist-list" aria-label="Các bản cũ">
        <ol>
          {#each all as v, i (v.rec.rel)}
            <li>
              <button aria-current={v === shown ? 'page' : undefined} onclick={() => (i === 0 ? go('history') : go('history', v.rec.name))}>
                {v.upTo ? `Đến ${v.upTo}` : v.rec.name}{#if i === 0}<span class="hist-newest">{' (mới nhất)'}</span>{/if}
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    {#if shown.rec.error}
      <div role="alert" class="alert">{plainError(new Error('cm:note_has_error')).text}</div>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: the links inside are real <a href>; Enter on them fires this click -->
      {#if webError?.at === 'article'}<div role="alert" class="alert">{webError.e.text}</div>{/if}
      <article class="article" onclick={onArticle}>{@html html}</article>
    {/if}
  {/if}
</div>
