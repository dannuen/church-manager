<script lang="ts">
  import { moveTile, resizeTile, removeTile, addTile, type Layout, type Tile } from '../core/layout'
  import { plainError, type Plain } from '../shared/errors'
  import { modules, moduleById } from './modules/registry'
  import Icon from './Icon.svelte'
  import Placeholder from './modules/Placeholder.svelte'
  import { go } from './nav.svelte'

  let { onDirty, hidden = false }: { onDirty?: (dirty: boolean) => void; hidden?: boolean } = $props()

  // Raw (not deep-reactive): every change makes a new layout, and plain objects can cross the bridge.
  let layout = $state.raw<Layout | null>(null)
  let saved = $state.raw<Layout | null>(null) // as loaded or last saved with Xong
  let undo = $state.raw<Layout[]>([])
  let editing = $state(false)
  let adding = $state(false)
  let error = $state<Plain | null>(null)
  let retry: (() => void) | null = null

  const SIZES: [Tile['w'], Tile['h']][] = [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]]
  // First number turns the chevron icon to point the way the tile moves.
  const MOVES: [number, -1 | 0 | 1, -1 | 0 | 1, string][] = [[180, -1, 0, 'sang trái'], [0, 1, 0, 'sang phải'], [-90, 0, -1, 'lên trên'], [90, 0, 1, 'xuống dưới']]

  async function guard(fn: () => Promise<void>) {
    error = null
    try { await fn() } catch (e) { error = plainError(e); retry = () => guard(fn) }
  }

  guard(async () => { layout = saved = await window.church.layout() })
  // The church photo folder points outside the church folder: say so above the grid (docs/plans/plan-8.md decision 3).
  let mediaOutside = $state(false)
  window.church.mediaDir().then(d => { mediaOutside = d === null }, () => {})

  // Compared by value: undo back to the start, or Mặc định on a default layout, is not a change.
  $effect(() => onDirty?.(editing && JSON.stringify(layout) !== JSON.stringify(saved)))

  function change(next: Layout | null) {
    if (!next || !layout) return
    undo = [...undo, layout].slice(-20)
    layout = next
  }

  const missing = $derived(layout ? modules.filter(m => m.tile && !layout!.tiles.some(t => t.module === m.id)) : [])
  const canAdd = $derived(!!layout && missing.length > 0 && addTile(layout, missing[0].id) !== null)

  const back = () => { layout = undo.at(-1) ?? layout; undo = undo.slice(0, -1) }
  const reset = () => guard(async () => change(await window.church.resetLayout()))
  const done = () => guard(async () => {
    if (layout) { await window.church.saveLayout(layout); saved = layout }
    editing = false; adding = false; undo = []
  })
</script>

<div class="dash" class:editing {hidden}>
  <div class="toolbar">
    {#if editing}
      <button onclick={() => (adding = !adding)} disabled={!canAdd} aria-expanded={adding}>Thêm ô</button>
      {#if adding && canAdd}
        <span class="menu" role="group" aria-label="Chọn ô để thêm">
          {#each missing as m (m.id)}<button onclick={() => { change(addTile(layout!, m.id)); adding = false }}>{m.title}</button>{/each}
        </span>
      {/if}
      <button onclick={back} disabled={!undo.length}>Hoàn tác</button>
      <button onclick={reset}>Mặc định</button>
      <button class="primary" onclick={done}>Xong</button>
    {:else}
      <button class="primary" onclick={() => (editing = true)} disabled={!layout}><Icon name="edit" size={17} />Sửa bố cục</button>
    {/if}
  </div>

  {#if error}
    <div role="alert" class="alert">
      {error.text}
      {#if error.retry}<button onclick={() => retry?.()}>Thử lại</button>{/if}
    </div>
  {/if}

  {#if mediaOutside}<div role="alert" class="alert media-outside">{plainError(new Error('cm:media_outside')).text}</div>{/if}

  <div class="grid">
    {#each Array.from({ length: 6 }) as _, i}
      <div class="cell" style="grid-column: {(i % 3) + 1}; grid-row: {Math.floor(i / 3) + 1}"></div>
    {/each}
    {#if layout}
      {#each layout.tiles as t, i (i)}
        {@const m = moduleById(t.module)}
        {@const TileView = m.tile ?? Placeholder}
        <section class="tile" data-module={t.module} data-w={t.w} data-h={t.h} aria-label={m.title}
          style="grid-column: {t.col + 1} / span {t.w}; grid-row: {t.row + 1} / span {t.h}">
          <TileView title={m.title} w={t.w} h={t.h} />
          {#if (m.page || m.see) && !editing}<button class="see-all" onclick={() => go(m.see ?? m.id)}>Xem tất cả</button>{/if}
          {#if editing}
            <div class="controls">
              {#each MOVES as [turn, dc, dr, word]}
                <button aria-label="Chuyển ô {m.title} {word}" disabled={!moveTile(layout, i, dc, dr)} onclick={() => change(moveTile(layout!, i, dc, dr))}><span class="turn" style="transform: rotate({turn}deg)"><Icon name="chevron" size={16} /></span></button>
              {/each}
              {#each SIZES as [w, h]}
                <button aria-label="Cỡ {w}×{h} cho ô {m.title}" aria-pressed={t.w === w && t.h === h}
                  disabled={!resizeTile(layout, i, w, h)} onclick={() => change(resizeTile(layout!, i, w, h))}>{w}×{h}</button>
              {/each}
              <button aria-label="Bỏ ô {m.title}" onclick={() => change(removeTile(layout!, i))}>✕</button>
            </div>
          {/if}
        </section>
      {/each}
    {/if}
  </div>
</div>
