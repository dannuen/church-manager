<script lang="ts">
  // One album (docs/plans/plan-9.md decision 14): its photos as a grid, oldest first; a tile opens the viewer. An album that
  // is gone (moved or deleted away) sends the page to its year, or to the newest year. Chọn (decision 15): tick photos of
  // this album and delete them with one question; there is no way to delete an album or a folder. Xếp vào album
  // (decision 16): move the ticked photos into another folder album or a new one, after one question.
  import { tick } from 'svelte'
  import { groupAlbums } from '../../core/albums'
  import { usePhotos, usePreviews, left } from '../photo-list.svelte'
  import { findAlbum, shotTime, trashWait } from '../photos'
  import { go, goInstead, holdLeave } from '../nav.svelte'
  import { plainError, PHOTO_TRASH_SOME, PHOTO_TRASH_SLOW, PHOTO_MOVE_SKIPPED, PHOTO_MOVE_SOME, type Plain } from '../../shared/errors'
  import PhotoViewer from '../components/PhotoViewer.svelte'
  import Ask from '../components/Ask.svelte'
  import AlbumPicker from '../components/AlbumPicker.svelte'

  let { arg }: { arg?: string } = $props()

  const photos = usePhotos()
  const s = photos.state
  const { urls, key, seen } = usePreviews(() => s.list)

  const found = $derived(s.list ? findAlbum(groupAlbums(s.list), arg ?? '') : null)
  const album = $derived(found && 'album' in found ? found.album : null)
  $effect(() => { if (found && 'year' in found) goInstead('photos', found.year === null ? undefined : String(found.year)) })

  const tileKeys = $derived.by(() => {
    const seen = new Map<string, number>()
    return (album?.photos ?? []).map(p => { const n = (seen.get(p.rel) ?? 0) + 1; seen.set(p.rel, n); return `${p.rel}|${n}` })
  })

  const day = (d: string) => shotTime(d).slice(0, -6)
  const when = $derived(album && !album.key.startsWith('d:') ? (day(album.first) === day(album.last) ? day(album.first) : `${day(album.first)} – ${day(album.last)}`) : '')

  // The viewer: the index of the photo shown, or null. On close the focus goes back to the tile of the photo shown last.
  let viewing = $state<number | null>(null)
  let grid = $state<HTMLElement>()
  async function closed(i: number) {
    viewing = null
    await tick()
    grid?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus()
  }

  // Choose mode: the chosen rels. Only photos still in this album count (a new list may have taken some away).
  let choosing = $state(false)
  // One plain Set, replaced whole on each change: a SvelteSet filled one add at a time froze the window and broke off part
  // way past about 8,000 photos (T-395 finding 1).
  let chosen = $state.raw(new Set<string>())
  const picked = $derived(album ? album.photos.filter(p => chosen.has(p.rel)) : [])
  // A photo that left the list (a scan after it was deleted outside the app) leaves the ticks too (T-379 minor 2).
  $effect(() => { if (album) { const here = new Set(album.photos.map(p => p.rel)); if ([...chosen].some(r => !here.has(r))) chosen = new Set([...chosen].filter(r => here.has(r))) } })
  const all = $derived(!!album && picked.length === album.photos.length)
  let asking = $state<number | null>(null), busy = $state(false) // asking: the count the question names
  let busyText = $state('')
  let done = $state(''), note = $state<Plain | null>(null)
  let chooseBtn = $state<HTMLButtonElement>()
  // While Xoá runs the page stays (rail, Các album, Alt+←), so its answer is told here (T-388); closing the window does not wait.
  $effect(() => holdLeave(() => busy, () => {}, false))
  let run = 0 // the latest Xoá; see trash()
  function choose(on: boolean) {
    choosing = on; chosen = new Set(); done = ''; note = null
    if (!on) void tick().then(() => chooseBtn?.focus())
  }
  const toggle = (rel: string) => { const n = new Set(chosen); if (!n.delete(rel)) n.add(rel); chosen = n }
  // Tab scrolls only the checkbox into view; the whole tile and its ring should show (T-395 finding 2). Not on a click.
  const scrollTile = (e: FocusEvent) => { const i = e.currentTarget as HTMLElement; if (i.matches(':focus-visible')) i.closest('label')?.scrollIntoView({ block: 'nearest' }) }
  const pickAll = () => { chosen = all ? new Set() : new Set(album!.photos.map(p => p.rel)) }
  async function trash() {
    // Each rel once: two files that fold to one name share a rel (T-370); main then answers photo_ambiguous for that one only.
    const was = picked, list = [...new Set(was.map(p => p.rel))], names = new Map(was.map(p => [p.rel, p])), total = album!.photos.length
    // The question closes at once; under the bar it says Đang chuyển vào Thùng rác… and Xoá waits until main answers (T-379 minor 3).
    const mine = ++run
    busy = true; busyText = 'Đang chuyển vào Thùng rác…'; asking = null; done = ''; note = null
    // Windows silent past the limit: the page lets go; main's call goes on (never a second call) and its answer still counts.
    const slow = setTimeout(() => { if (run === mine && busy) { busy = false; note = PHOTO_TRASH_SLOW } }, trashWait())
    await tick(); document.querySelector<HTMLElement>('.choose-bar button')?.focus() // the question is gone: back to the bar
    try {
      const r = await window.church.trashPhotos(list)
      clearTimeout(slow)
      // stale: a newer Xoá runs or ran, it speaks for itself. late: this answer came after the time limit, the pastor may
      // have ticked other photos since; then only what this Xoá settled is unticked (gone ones also leave with the list).
      const stale = run !== mine, late = stale || !busy
      if (!stale) {
        done = r.done.length ? `Đã xoá ${r.done.length} ảnh.` : ''
        if (r.done.length >= total) left.text = done // the album is gone: the album list says it
        // A name shared by two chosen files also says its folder (decision 15).
        const twice = (n: string) => was.filter(p => p.name === n).length > 1
        const named = r.failed.map(f => { const p = names.get(f.rel); return { name: p ? (twice(p.name) ? f.rel : p.name) : f.rel, code: f.code } })
        note = named.length ? PHOTO_TRASH_SOME(named, r.done.length > 0) : null
      }
      // The ones still there stay chosen (held open, or a twin name); one gone or changed outside the app does not (T-379 minor 2).
      const keep = (code: string) => code === 'trash_failed' || code === 'photo_ambiguous'
      if (late) { const n = new Set(chosen); for (const rel of r.done) n.delete(rel); for (const f of r.failed) if (!keep(f.code)) n.delete(f.rel); chosen = n }
      else chosen = new Set(r.failed.filter(f => keep(f.code)).map(f => f.rel))
      if (stale) return
    } catch (e) { clearTimeout(slow); if (run !== mine) return; done = ''; note = plainError(e) }
    busy = false
    if (!document.activeElement || document.activeElement === document.body) document.querySelector<HTMLElement>('.choose-bar button')?.focus()
  }
  // Xếp vào album: the folder albums to choose from (the one shown left out), then the question, then movePhotos.
  const folders = $derived(s.list ? [...new Set(s.list.filter(p => p.album).map(p => p.album))].sort((a, b) => a.localeCompare(b, 'vi')) : [])
  let picking = $state(false), moveTo = $state<{ name: string; n: number; isNew: boolean } | null>(null)
  let moveBtn = $state<HTMLButtonElement>()
  function chooseAlbum(name: string) {
    picking = false
    moveBtn?.focus() // the question goes back here on Huỷ
    const low = name.toLowerCase()
    // The album shown, typed again: nothing to move, so no question and no "Đã chuyển 0 ảnh" (T-400 finding 2).
    if (album && album.key.toLowerCase() === `f:${low}`) { note = null; done = `Các ảnh đã chọn đã ở trong album '${album.title}'.`; return }
    // isNew: no album with photos has this name. An empty folder of that name may still be there (the page cannot see
    // folders), so the question says "if" (T-400 finding 1); main uses such a folder as it is.
    moveTo = { name, n: picked.length, isNew: !folders.some(f => f.toLowerCase() === low) }
  }
  async function move() {
    const name = moveTo!.name, was = picked, list = [...new Set(was.map(p => p.rel))], names = new Map(was.map(p => [p.rel, p])), total = album!.photos.length
    ++run
    busy = true; busyText = 'Đang chuyển ảnh…'; moveTo = null; done = ''; note = null
    await tick(); moveBtn?.focus()
    try {
      const r = await window.church.movePhotos(list, name)
      // The album keeps its own spelling when it was already there with other letter case.
      const album = r.moved[0]?.to.split('/')[0] ?? name
      done = `Đã chuyển ${r.moved.length} ảnh vào album '${album}'.`
      if (r.moved.length >= total) left.text = done // the album is gone: the album list says it
      // A name shared by two chosen files also says its folder (as Xoá).
      const shown = (rel: string) => { const p = names.get(rel); return p ? (was.filter(q => q.name === p.name).length > 1 ? rel : p.name) : rel }
      const notes = [r.skipped.length ? PHOTO_MOVE_SKIPPED(album, r.skipped.map(shown)) : null, r.failed.length ? PHOTO_MOVE_SOME(r.failed.map(f => ({ name: shown(f.rel), code: f.code }))) : null].filter(n => !!n)
      note = notes.length ? { text: notes.map(n => n.text).join(' '), retry: notes.some(n => n.retry) } : null
      // Only those still here that may go next time stay ticked (held open, or a twin name).
      chosen = new Set(r.failed.filter(f => f.code === 'move_failed' || f.code === 'photo_ambiguous').map(f => f.rel))
    } catch (e) { done = ''; note = plainError(e) }
    busy = false
    if (!document.activeElement || document.activeElement === document.body) document.querySelector<HTMLElement>('.choose-bar button')?.focus()
  }
  function keys(e: KeyboardEvent) {
    // A held Enter (key repeat) acts once: after the question's Xoá its repeats would press the button the focus moved to,
    // closing and reopening the viewer or ticking all photos (T-383 M2).
    if (e.repeat && e.key === 'Enter') { e.preventDefault(); return }
    if (e.key === 'Escape' && choosing && !busy && asking === null && viewing === null && !picking && moveTo === null) { e.preventDefault(); choose(false) }
  }
</script>

<svelte:window onkeydown={keys} />

<div class="album">
  {#if s.outside}
    <div role="alert" class="alert">{s.outside.text}</div>
  {:else if !album}
    <p class="photos-status" role="status">Đang quét ảnh… {s.n} tệp</p>
  {:else}
    <header class="album-head">
      <button class="album-back" onclick={() => go('photos', String(album.year))}>Các album</button>
      <h3 class="album-title">{album.title}</h3>
      <p class="album-meta">{album.photos.length} ảnh{#if when}<span aria-hidden="true">&nbsp;·&nbsp;</span>{when}{/if}{#if s.scanning}<span aria-hidden="true">&nbsp;·&nbsp;</span>Đang quét ảnh… {s.n} tệp{/if}</p>
      {#if !choosing}<button class="album-choose" bind:this={chooseBtn} onclick={() => choose(true)}>Chọn</button>{/if}
    </header>
    {#if s.error}<div role="alert" class="alert">{s.error.text}</div>{/if}
    {#if choosing}
      <div class="choose-bar" role="toolbar" aria-label="Chọn ảnh">
        <p class="choose-count" role="status">Đã chọn {picked.length} ảnh</p>
        <button onclick={pickAll}>{all ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</button>
        <button class="choose-trash" disabled={!picked.length || busy} onclick={() => (asking = picked.length)}>Xoá {picked.length} ảnh</button>
        <button class="choose-move" bind:this={moveBtn} disabled={!picked.length || busy} onclick={() => (picking = true)}>Xếp vào album</button>
        <button class="choose-done" disabled={busy} onclick={() => choose(false)}>Xong</button>
      </div>
    {/if}
    {#if note}<div role="alert" class="alert">{note.text}</div>{/if}
    {#if busy}<p class="choose-done-note" role="status">{busyText}</p>{:else if done}<p class="choose-done-note" role="status">{done}</p>{/if}

    <!-- Two files that fold to one NFC name share a rel (review T-370), so the key adds which one of them it is; not the
         place in the list, which would re-make every tile after a deleted one (board note 5 of T-357). -->
    <ul class="photo-grid" aria-label={album.title} bind:this={grid}>
      {#each album.photos as p, i (tileKeys[i])}
        {@const url = urls[key(p)]}
        {@const label = /* the label replaces the tile's text for a screen reader: a broken photo says so there too (T-391) */ url === null && p.kind !== 'video' ? `${p.name}, Không mở được` : p.name}
        {#snippet face()}
          {#if url}<img src={url} alt="" onerror={() => { urls[key(p)] = null }} />
          {:else if url === null && p.kind !== 'video'}<span class="photo-none">Không mở được</span>{/if}
          {#if p.kind === 'video'}<span class="photo-play" aria-hidden="true"></span>{/if}
        {/snippet}
        <li>
          {#if choosing}
            <label class="photo-tile choosable" class:video={p.kind === 'video'} class:on={chosen.has(p.rel)} use:seen={p}>
              <input type="checkbox" aria-label={label} checked={chosen.has(p.rel)} onchange={() => toggle(p.rel)}
                onfocus={scrollTile} />
              {@render face()}
            </label>
          {:else}
            <button class="photo-tile" class:video={p.kind === 'video'} data-i={i} aria-label={label} onclick={() => (viewing = i)} use:seen={p}>
              {@render face()}
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if album && viewing !== null}
  <PhotoViewer photos={album.photos} start={viewing} onClose={closed} />
{/if}
{#if asking !== null}
  <Ask title="Xoá {asking} ảnh?" text="{asking} tệp sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần."
    safe="Huỷ" act="Xoá {asking} ảnh" onSafe={() => (asking = null)} onAct={trash} />
{/if}
{#if picking && album}
  <AlbumPicker count={picked.length} albums={folders.filter(f => `f:${f}` !== album.key)} onPick={chooseAlbum}
    onCancel={() => { picking = false; moveBtn?.focus() }} />
{/if}
{#if moveTo}
  <Ask title="Chuyển {moveTo.n} ảnh vào album '{moveTo.name}'?"
    text="Các tệp sẽ được chuyển vào thư mục {moveTo.name} trong Ảnh & Video. Tệp nào trùng tên với tệp đã có trong album sẽ được giữ nguyên chỗ cũ và bỏ qua.{moveTo.isNew ? ` Nếu chưa có thư mục ${moveTo.name}, thư mục này sẽ được tạo mới.` : ''}"
    safe="Huỷ" act="Chuyển" onSafe={() => (moveTo = null)} onAct={move} />
{/if}
