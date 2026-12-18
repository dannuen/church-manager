<script lang="ts">
  // Xếp vào album (docs/plans/plan-9.md decision 16): pick a folder album (the current one is left out) or type a new
  // name. Nothing is moved here: onPick hands the checked name to the page, which asks the question. Escape and Huỷ =
  // onCancel. A modal dialog like Ask, so the page behind is inert while it is open.
  import { onMount } from 'svelte'
  import { albumName } from '../../core/albums'
  import { ALBUM_NAME } from '../../shared/errors'

  let { count, albums, onPick, onCancel }: { count: number; albums: string[]; onPick(name: string): void; onCancel(): void } = $props()
  const id = $props.id()
  const NEW = '\u0000new' // no folder name can hold a control character
  let box: HTMLDialogElement, list: HTMLElement
  let pick = $state(albums[0] ?? NEW), typed = $state(''), bad = $state(false)
  onMount(() => {
    box.showModal()
    list.querySelector<HTMLInputElement>('input')?.focus()
    return () => { if (box.open) box.close() }
  })
  function cancel() { box.close(); onCancel() }
  function move() {
    const name = pick === NEW ? albumName(typed) : pick
    if (!name) { bad = true; return }
    box.close(); onPick(name)
  }
</script>

<dialog class="ask picker" aria-labelledby="{id}-title" bind:this={box}
  onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel() } }}
  oncancel={e => { e.preventDefault(); cancel() }}>
  <h2 id="{id}-title">Xếp {count} ảnh vào album</h2>
  <div class="picker-list" role="radiogroup" aria-label="Album" bind:this={list}>
    {#each albums as a (a)}
      <label class="picker-item"><input type="radio" name="{id}-album" value={a} bind:group={pick} /> {a}</label>
    {/each}
    <label class="picker-item"><input type="radio" name="{id}-album" value={NEW} bind:group={pick} /> Album mới</label>
  </div>
  <input class="picker-new" type="text" aria-label="Tên album mới" placeholder="Tên album mới" maxlength="200" bind:value={typed}
    onfocus={() => (pick = NEW)} oninput={() => (bad = false)} onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); move() } }} />
  {#if bad}<div role="alert" class="alert">{ALBUM_NAME.text}</div>{/if}
  <div class="ask-actions">
    <button class="safe" onclick={cancel}>Huỷ</button>
    <button class="drop" onclick={move}>Chuyển</button>
  </div>
</dialog>
