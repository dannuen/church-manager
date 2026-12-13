<script lang="ts">
  // One album (docs/plans/plan-9.md decision 14): its photos as a grid, oldest first; a tile opens the viewer. An album that
  // is gone (moved or deleted away) sends the page to its year, or to the newest year. Nothing here writes anywhere.
  import { tick } from 'svelte'
  import { groupAlbums } from '../../core/albums'
  import { usePhotos, usePreviews } from '../photo-list.svelte'
  import { findAlbum, shotTime } from '../photos'
  import { go, goInstead } from '../nav.svelte'
  import PhotoViewer from '../components/PhotoViewer.svelte'

  let { arg }: { arg?: string } = $props()

  const photos = usePhotos()
  const s = photos.state
  const { urls, key, seen } = usePreviews(() => s.list)

  const found = $derived(s.list ? findAlbum(groupAlbums(s.list), arg ?? '') : null)
  const album = $derived(found && 'album' in found ? found.album : null)
  $effect(() => { if (found && 'year' in found) goInstead('photos', found.year === null ? undefined : String(found.year)) })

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
</script>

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
    </header>
    {#if s.error}<div role="alert" class="alert">{s.error.text}</div>{/if}

    <!-- Two files that fold to one NFC name share a rel (review T-370), so the key adds the place in the list. -->
    <ul class="photo-grid" aria-label={album.title} bind:this={grid}>
      {#each album.photos as p, i (p.rel + '|' + i)}
        {@const url = urls[key(p)]}
        <li>
          <button class="photo-tile" class:video={p.kind === 'video'} data-i={i} aria-label={p.name} onclick={() => (viewing = i)} use:seen={p}>
            {#if url}<img src={url} alt="" onerror={() => { urls[key(p)] = null }} />
            {:else if url === null && p.kind !== 'video'}<span class="photo-none">Không mở được</span>{/if}
            {#if p.kind === 'video'}<span class="photo-play" aria-hidden="true"></span>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if album && viewing !== null}
  <PhotoViewer photos={album.photos} start={viewing} onClose={closed} />
{/if}
