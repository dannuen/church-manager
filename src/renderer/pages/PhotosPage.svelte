<script lang="ts">
  // Ảnh & Video (docs/plans/plan-9.md decision 13): the years, then that year's albums as covers. The list comes at once
  // from main (memory or the Hub cache) while a check scan runs; nothing here writes anywhere.
  import { groupAlbums, albumYears, albumsOf } from '../../core/albums'
  import { onDestroy } from 'svelte'
  import { usePhotos, usePreviews, left } from '../photo-list.svelte'
  import { pickYear, shotTime } from '../photos'
  import { go } from '../nav.svelte'

  let { arg }: { arg?: string } = $props()

  const photos = usePhotos()
  const s = photos.state
  const { urls, key, seen } = usePreviews(() => s.list)

  const albums = $derived(s.list ? groupAlbums(s.list) : [])
  const years = $derived(albumYears(albums))
  const year = $derived(pickYear(years, arg))
  const shown = $derived(year === null ? [] : albumsOf(albums, year))
  const day = (d: string) => shotTime(d).slice(0, -6)
  // A folder album says when it was; a day album's title already is its day.
  onDestroy(() => { left.text = '' }) // said once, on the list the emptied album led to
  const when = (a: (typeof albums)[number]) => (a.key.startsWith('d:') ? '' : day(a.first) === day(a.last) ? day(a.first) : `${day(a.first)} – ${day(a.last)}`)
</script>

<div class="photos">
  {#if s.outside}
    <div role="alert" class="alert">{s.outside.text}</div>
  {:else}
    <div class="photos-bar">
      {#if years.length}
        <div class="people-filters photos-years" role="group" aria-label="Năm">
          {#each years as y (y)}<button aria-pressed={y === year} onclick={() => go('photos', String(y))}>{y}</button>{/each}
        </div>
      {/if}
      <p class="photos-status" role="status">
        {#if s.scanning}Đang quét ảnh… {s.n} tệp{:else if shown.length}{shown.length} album · {shown.reduce((n, a) => n + a.photos.length, 0)} ảnh trong năm {year}{/if}
      </p>
      {#if s.list?.length !== 0}<button class="photos-rescan" onclick={photos.rescan} disabled={s.scanning}>Quét lại</button>{/if}
    </div>

    {#if s.error}<div role="alert" class="alert">{s.error.text}</div>{/if}
    {#if left.text}<p class="choose-done-note" role="status">{left.text}</p>{/if}

    {#if s.list && !s.list.length}
      <div class="people-none photos-empty">
        <p>Chưa có ảnh nào. Bỏ ảnh vào thư mục Ảnh & Video, rồi bấm Quét lại.</p>
        <button onclick={photos.rescan} disabled={s.scanning}>Quét lại</button>
      </div>
    {:else if shown.length}
      <ul class="photo-covers" aria-label="Album năm {year}">
        {#each shown as a (a.key)}
          {@const url = urls[key(a.cover)]}
          <li>
            <button class="photo-cover" aria-label="{a.title}, {a.photos.length} ảnh" onclick={() => go('album', a.key)} use:seen={a.cover}>
              <span class="photo-cover-pic">
                {#if url}<img src={url} alt="" onerror={() => { urls[key(a.cover)] = null }} />
                {:else if url === null}<span class="photo-none">{a.cover.kind === 'video' ? 'Video' : 'Không mở được'}</span>{/if}
              </span>
              <span class="photo-cover-text">
                <span class="photo-cover-title">{a.title}</span>
                <span class="photo-cover-meta">{a.photos.length} ảnh{#if when(a)}<span aria-hidden="true">&nbsp;·&nbsp;</span>{when(a)}{/if}</span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
