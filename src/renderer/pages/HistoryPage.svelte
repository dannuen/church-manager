<script lang="ts">
  // Lịch sử Hội Thánh (docs/plans/plan-9.md decisions 3, 4, 6): the newest version as an article with its video on top, or an
  // older version by arg, read only. Nothing on this page deletes a version. Sửa, Viết bản mới and Viết bản đầu tiên (Task B):
  // the editor and the year form live on the page, so Alt+← leaves them through LeaveAsk like every edit form (decision 6).
  import { tick } from 'svelte'
  import { useNotes, saveNote, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { clock } from '../clock.svelte'
  import { refocus } from '../refocus'
  import { nfc } from '../../core/links'
  import { linkTo } from '../../core/records'
  import { HIST_DIR, histRel, versions, newVersion, pickYear, videoSource, type HistoryVersion } from '../../core/history'
  import { renderMarkdown, mediaImage } from '../markdown'
  import { fileUrl } from '../../shared/file-url'
  import { plainError, changed, HIST_EXISTS, MONEY_YEAR, VIDEO_OUTSIDE, VIDEO_SCHEME, VIDEO_TYPE, VIDEO_FAILED, type Plain } from '../../shared/errors'
  import MarkdownEditor from '../components/MarkdownEditor.svelte'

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

  const render = (text: string) => renderMarkdown(text, { link, image: p => (media ? mediaImage(p) : null) })
  const html = $derived(shown && !shown.rec.error ? render(shown.rec.body) : '')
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

  // Task B. `mode`: the year form of Viết bản mới ('new') or of Viết bản đầu tiên ('first'), or an editor: Sửa ('edit'),
  // or the first version ('write', its file made only by Lưu, so Huỷ leaves none).
  let mode = $state<'' | 'new' | 'first' | 'edit' | 'write'>('')
  let yearText = $state(''), year = $state(0), yearError = $state<Plain | null>(null), busy = $state(false)
  let editing = $state.raw<HistoryVersion | null>(null), base: number | null = null
  let opener: HTMLElement | null = null, actionsEl = $state<HTMLElement | null>(null)
  const nameOf = (y: number) => `Lịch sử - đến ${y}`

  function openForm(e: MouseEvent, m: 'new' | 'first' | 'edit') {
    opener = e.currentTarget as HTMLElement; yearError = null; listOpen = false
    if (m === 'edit') { editing = shown ?? null; base = shown?.rec.mtimeMs ?? null } else yearText = String(clock.now.getFullYear())
    mode = m
  }
  async function shut() { mode = ''; yearError = null; await tick(); refocus(opener, actionsEl ?? document.querySelector('.hist')) }

  // Tạo bản mới: the year rule first; a year that has a version is refused and nothing is written (check 6).
  async function pickedYear(e: SubmitEvent) {
    e.preventDefault()
    const r = pickYear(yearText, all)
    if ('error' in r) { yearError = r.error === 'year' ? MONEY_YEAR : HIST_EXISTS(r.year); return }
    yearError = null
    if (mode === 'first') { year = r.year; mode = 'write'; return }
    const latest = newest ?? null
    const n = newVersion(latest, r.year)
    busy = true
    try { await createNote(n.rel, n.data, n.body, `Viết bản lịch sử mới ${linkTo(nameOf(r.year))}`) }
    catch (err) { yearError = /cm:exists(\||$)/.test(err instanceof Error ? err.message : '') ? HIST_EXISTS(r.year) : plainError(err, 'note'); return }
    finally { busy = false }
    // The newest shows with no arg; an older year opens by its name (decision 3).
    const newer = !latest?.upTo || r.year > latest.upTo
    await shut()
    if (!newer) go('history', nameOf(r.year))
  }

  // Lưu of Sửa: the video key keeps its place; an outside edit is refused (note_changed), then the next Lưu saves over the copy now read (T-136).
  async function saveEdit(text: string, video: string): Promise<Plain | null> {
    const rec = notes.list.find(r => nfc(r.rel) === nfc(editing!.rec.rel)) ?? editing!.rec
    try { await saveNote(rec.rel, { ...rec.data, video }, text, `Sửa lịch sử ${linkTo(rec.name)}`, base) }
    catch (e) { if (changed(e)) base = notes.list.find(r => nfc(r.rel) === nfc(rec.rel))?.mtimeMs ?? base; return plainError(e, 'edit') }
    await shut(); return null
  }
  async function saveFirst(text: string, video: string): Promise<Plain | null> {
    try { await createNote(histRel(year), { up_to: year, video }, text, `Viết bản lịch sử mới ${linkTo(nameOf(year))}`) }
    catch (e) { return /cm:exists(\||$)/.test(e instanceof Error ? e.message : '') ? HIST_EXISTS(year) : plainError(e, 'note') }
    await shut(); return null
  }

  // One handler for the article: note links move inside the app, web links open the pastor's browser (decision 1).
  const focusIt = (el: HTMLElement) => { el.focus(); (el as HTMLInputElement).select?.() }

  function onArticle(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest('a')
    if (!a) return
    if (a.dataset['page']) { e.preventDefault(); go(a.dataset['page'], a.dataset['arg']) }
    else if (a.hasAttribute('data-web')) { e.preventDefault(); openWeb(a.getAttribute('href')!, 'article') }
  }
</script>

{#snippet yearForm()}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the year box) -->
  <form class="hist-year" aria-label={mode === 'first' ? 'Viết bản đầu tiên' : 'Viết bản mới'} onsubmit={pickedYear}
    onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); shut() } }}>
    <label><span>Đến năm</span><input type="number" inputmode="numeric" bind:value={() => yearText, v => (yearText = String(v ?? ''))} use:focusIt /></label>
    <button type="submit" class="primary" disabled={busy}>Tạo bản mới</button>
    <button type="button" onclick={shut} disabled={busy}>Huỷ</button>
    <p class="hist-year-note">{mode === 'first' ? 'Năm cuối cùng bài lịch sử kể tới.' : 'Bản mới chép bài và video của bản mới nhất.'}</p>
    {#if yearError}<div role="alert" class="alert">{yearError.text}</div>{/if}
  </form>
{/snippet}

<div class="hist">
  {#if mode === 'edit' && editing}
    <MarkdownEditor title="Sửa {title(editing)}" text={editing.rec.body} video={editing.video} {render} onSave={saveEdit} onCancel={shut} />
  {:else if mode === 'write'}
    <MarkdownEditor title="Lịch sử Hội Thánh đến {year}" text="" video="" {render} onSave={saveFirst} onCancel={shut} />
  {:else if notes.loading && !all.length}
    <p class="docs-status">Đang đọc…</p>
  {:else if !shown}
    <div class="people-none hist-empty" bind:this={actionsEl}>
      <p>Chưa có bài lịch sử.</p>
      {#if mode === 'first'}{@render yearForm()}{:else}<button class="primary" onclick={e => openForm(e, 'first')}>Viết bản đầu tiên</button>{/if}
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
      <div class="hist-actions" bind:this={actionsEl}>
        {#if !old}
          <button onclick={e => openForm(e, 'edit')} disabled={!!shown.rec.error}>Sửa</button>
          <button aria-expanded={mode === 'new'} onclick={e => (mode === 'new' ? shut() : openForm(e, 'new'))}>Viết bản mới</button>
        {/if}
        <button aria-expanded={listOpen} onclick={() => (listOpen = !listOpen)}>Các bản cũ</button>
      </div>
    </header>

    {#if mode === 'new'}{@render yearForm()}{/if}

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
      {#if webError?.at === 'article'}<div role="alert" class="alert">{webError.e.text}</div>{/if}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions: the links inside are real <a href>; Enter on them fires this click -->
      <article class="article" onclick={onArticle}>{@html html}</article>
    {/if}
  {/if}
</div>
