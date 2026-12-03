<script lang="ts">
  // The Cần thăm flag on a person or family note (plan 6 decision 7): `can_tham: { ly_do, tu }`, the last key of a file
  // that had none. One saveNote with the on-screen mtimeMs and one log line per action; a broken note shows no button.
  import { tick } from 'svelte'
  import type { NoteRec } from '../../shared/api'
  import { saveNote } from '../data.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { flagOf } from '../../core/care'
  import { linkTo } from '../../core/records'
  import { plainError, FLAG_REASON, type Plain } from '../../shared/errors'

  let { rec }: { rec: NoteRec } = $props()

  const REASONS = ['Bệnh', 'Mới đến', 'Ngưng nhóm']
  const flag = $derived(rec.error ? null : flagOf(rec.data))
  let open = $state(false), busy = $state(false)
  let error = $state<Plain | null>(null)
  let choice = $state('Bệnh'), other = $state('')
  let opener = $state<HTMLButtonElement>()

  function start() {
    error = null
    const r = flag?.reason ?? 'Bệnh'
    choice = REASONS.includes(r) ? r : 'Khác'
    other = REASONS.includes(r) ? '' : r
    open = true
  }
  function close() { open = false; error = null; tick().then(() => opener?.focus()) }
  const focus = (el: HTMLElement) => el.focus()

  async function write(data: Record<string, unknown>, logText: string): Promise<boolean> {
    busy = true; error = null
    try { await saveNote(rec.rel, data, rec.body, logText, rec.mtimeMs); return true }
    catch (e) { error = plainError(e, 'note'); return false }
    finally { busy = false }
  }

  async function save(e: SubmitEvent) {
    e.preventDefault()
    const ly_do = (choice === 'Khác' ? other : choice).normalize('NFC').trim()
    if (!ly_do || [...ly_do].length > 200) { error = FLAG_REASON; return }
    // Sửa lý do keeps the day it was first set; a new flag starts today. A key already there keeps its place.
    const tu = flag?.since || isoDay(clock.now)
    if (await write({ ...rec.data, can_tham: { ly_do, tu } }, `Đánh dấu cần thăm ${linkTo(rec.name)}: ${ly_do}`)) close()
  }
  async function remove() {
    if (!flag) return
    const { can_tham: _, ...data } = rec.data
    await write(data, `Bỏ đánh dấu cần thăm ${linkTo(rec.name)} (${flag.reason})`)
  }
</script>

{#if !rec.error}
  <div class="care-flag">
    {#if flag}
      <p class="care-flag-line"><strong>Cần thăm:</strong>{` ${flag.reason}${flag.since ? ` (từ ${flag.since})` : ''}`}</p>
    {/if}
    {#if !open}
      <div class="form-actions">
        {#if flag}
          <button bind:this={opener} onclick={start} disabled={busy}>Sửa lý do</button>
          <button onclick={remove} disabled={busy}>Bỏ đánh dấu</button>
        {:else}
          <button bind:this={opener} onclick={start} disabled={busy}>Đánh dấu cần thăm</button>
        {/if}
      </div>
      {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <form class="care-flag-form" aria-label="Đánh dấu cần thăm" onsubmit={save} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); close() } }}>
        <fieldset>
          <legend>Lý do cần thăm</legend>
          {#each [...REASONS, 'Khác'] as r, i (r)}
            {#if i === 0}<label><input type="radio" name="care-reason" value={r} bind:group={choice} use:focus />{r}</label>
            {:else}<label><input type="radio" name="care-reason" value={r} bind:group={choice} />{r}</label>{/if}
          {/each}
        </fieldset>
        {#if choice === 'Khác'}<label class="wide"><span>Lý do khác</span><input bind:value={other} maxlength="400" /></label>{/if}
        {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
        <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
      </form>
    {/if}
  </div>
{/if}
