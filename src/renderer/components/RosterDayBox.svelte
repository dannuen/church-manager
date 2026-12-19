<script lang="ts">
  import MaxNote from './MaxNote.svelte'
  // The date box of the roster page (GOAL US3, T-411): `Nghỉ ngày này` with a reason, or `Nhóm lại` on a day off. The names of
  // the row stay in the file either way (plan 10a decision 5). Opened beside its date, modal; Escape is Huỷ.
  import { onMount } from 'svelte'
  import { DAYS } from '../roster-view'
  import { weekday, type Day } from '../../core/roster-dates'

  let { ten, day, reason, from, onoff, onback, oncancel }: {
    ten: string; day: Day; reason: string | undefined; from: HTMLElement
    onoff: (reason: string) => void; onback: () => void; oncancel: () => void
  } = $props()
  const id = $props.id()
  let why = $state('')
  let box: HTMLDialogElement, field: HTMLInputElement | undefined = $state(), act: HTMLButtonElement | undefined = $state()

  onMount(() => {
    from.style.setProperty('anchor-name', '--roster-anchor')
    box.showModal()
    ;(field ?? act)?.focus()
    return () => { from.style.removeProperty('anchor-name'); if (box.open) box.close() }
  })
  function close() { box.close(); if (from.isConnected) from.focus() }
  function cancel() { close(); oncancel() }
  function submit(e: SubmitEvent) {
    e.preventDefault()
    close()
    if (reason === undefined) onoff(why.trim()); else onback()
  }
</script>

<dialog class="roster-box" aria-labelledby="{id}-title" bind:this={box} oncancel={e => { e.preventDefault(); cancel() }}>
  <form onsubmit={submit}>
    <h2 id="{id}-title">{ten} · {DAYS[weekday(day)]} {day.slice(8, 10)}/{day.slice(5, 7)}/{day.slice(0, 4)}</h2>
    {#if reason === undefined}
      <label class="roster-box-fields"><span>Lý do nghỉ</span>
        <input bind:value={why} bind:this={field} maxlength="120" autocomplete="off" placeholder="Ví dụ: Tết" /></label>
      <MaxNote value={why} max={120} />
      <p class="roster-box-when">Tên đã có trong ngày này vẫn được giữ, để khi nhóm lại thì có lại.</p>
    {:else}
      <p class="roster-box-when">Ngày này đang nghỉ{reason ? `: ${reason}` : ''}. Nhóm lại thì tên đã có trở về.</p>
    {/if}
    <div class="roster-box-actions">
      <button type="button" class="roster-box-quiet" onclick={cancel}>Huỷ</button>
      <button type="submit" class="primary" bind:this={act}>{reason === undefined ? 'Nghỉ ngày này' : 'Nhóm lại'}</button>
    </div>
  </form>
</dialog>
