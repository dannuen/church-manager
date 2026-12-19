<script lang="ts">
  // The cell box of the roster page (plan 10a "Pages, rail and tile"; GOAL US3, T-411): one field per seat, suggestions from
  // the column's list and `Người` (never forced), `Để trống`, `Lưu`. Opened beside its cell (CSS anchor), modal so Tab stays
  // inside and Escape is Huỷ. Two people in `Người` with the typed name: it asks which one is meant and never picks.
  import { onMount, untrack } from 'svelte'
  import { nfc } from '../../core/links'
  import type { Slot } from '../../core/roster-file'
  import type { CellRef } from '../roster-view'
  import type { Suggestion } from '../roster-edit'

  // `stop`: why the box cannot save now (the setup file broke while it was open); the typed text stays, Lưu waits.
  let { cell, slots, typed, list, twins, from, stop = '', onsave, oncancel }: {
    cell: CellRef; slots: Slot[]; typed: string; list: Suggestion[]; twins: Map<string, Suggestion[]>
    from: HTMLElement; stop?: string; onsave: (texts: string[]) => void; oncancel: () => void
  } = $props()
  const id = $props.id()
  const when = $derived(`${cell.day.slice(8, 10)}/${cell.day.slice(5, 7)}/${cell.day.slice(0, 4)}`)
  // A file with more names than the count keeps them all; `-` alone (the whole cell empty on purpose) is one field.
  let texts = $state(untrack(() => {
    const n = slots.length === 1 && slots[0].text === '-' ? cell.n : Math.max(cell.n, slots.length)
    const t = Array.from({ length: n }, (_, i) => slots[i]?.text ?? '')
    if (typed) t[0] = typed
    return t
  }))
  // Once the setup broke the cell under the box is redrawn (or gone): the box is centred, not anchored, from then on.
  let loose = $state(false)
  $effect(() => { if (stop) loose = true })
  let asking = $state<{ name: string; people: Suggestion[] } | null>(null)
  let pick = $state('')
  const sure = new Set<string>()
  let box: HTMLDialogElement, first: HTMLInputElement

  onMount(() => {
    from.style.setProperty('anchor-name', '--roster-anchor')
    box.showModal()
    first.focus()
    if (typed) first.setSelectionRange(first.value.length, first.value.length); else first.select()
    return () => { from.style.removeProperty('anchor-name'); if (box.open) box.close() }
  })
  function close() { box.close(); if (from.isConnected) from.focus() }
  function cancel() { close(); oncancel() }
  function save(t: string[]) { close(); onsave(t) }
  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (stop) return
    if (asking) {
      if (!pick) return
      sure.add(asking.name); asking = null; pick = ''
    }
    const twin = texts.map(x => nfc(x.trim())).find(x => twins.has(x) && !sure.has(x))
    if (twin) { asking = { name: twin, people: twins.get(twin)! }; return }
    save(texts)
  }
</script>

<dialog class="roster-box" class:loose aria-labelledby="{id}-title" aria-describedby="{id}-when" bind:this={box}
  oncancel={e => { e.preventDefault(); cancel() }}>
  <form onsubmit={submit}>
    <h2 id="{id}-title">{cell.title}</h2>
    <p class="roster-box-when" id="{id}-when">{cell.ten} · {when}</p>
    <datalist id="{id}-list">
      {#each list as s, i (i)}<option value={s.text} label={s.detail || undefined}></option>{/each}
    </datalist>
    <div class="roster-box-fields">
      {#each texts as _, i (i)}
        <label>
          <span class={texts.length === 1 ? 'sr-only' : ''}>{texts.length === 1 ? 'Tên' : `Người ${i + 1}`}</span>
          {#if i === 0}<input list="{id}-list" autocomplete="off" bind:value={texts[i]} bind:this={first} />
          {:else}<input list="{id}-list" autocomplete="off" bind:value={texts[i]} />{/if}
        </label>
      {/each}
    </div>
    {#if asking}
      <fieldset class="roster-box-who" role="radiogroup" aria-describedby="{id}-who">
        <legend id="{id}-who">Có {asking.people.length} người tên “{asking.name}” trong Người. Đây là ai?</legend>
        {#each asking.people as p, i (i)}
          <label><input type="radio" name="{id}-who" value={String(i)} bind:group={pick} />{p.text}{p.detail ? ` (${p.detail})` : ''}</label>
        {/each}
        <label><input type="radio" name="{id}-who" value="other" bind:group={pick} />Người khác, chỉ ghi chữ này</label>
      </fieldset>
    {/if}
    {#if stop}<p role="alert" class="roster-box-stop">{stop}</p>{/if}
    <div class="roster-box-actions">
      <button type="button" class="roster-box-quiet" onclick={cancel}>Huỷ</button>
      <button type="button" disabled={!!stop} onclick={() => save(['-'])}>Để trống</button>
      <button type="submit" class="primary" disabled={!!stop || (!!asking && !pick)}>Lưu</button>
    </div>
  </form>
</dialog>
