<script module lang="ts">
  /** An open form's choice and text: a page drawn again under a new name (a rename) opens it again as it was. */
  export type CareDraft = { choice: string; other: string; start0: string }
</script>

<script lang="ts">
  // The Cần thăm flag on a person or family note (plan 6 decision 7): `can_tham: { ly_do, tu }`, the last key of a file
  // that had none. One saveNote with the on-screen mtimeMs and one log line per action; a broken note shows no button.
  import { tick, untrack } from 'svelte'
  import LeaveAsk from './LeaveAsk.svelte'
  import type { NoteRec } from '../../shared/api'
  import { saveNote } from '../data.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { flagOf } from '../../core/care'
  import { linkTo } from '../../core/records'
  import { plainError, FLAG_REASON, type Plain } from '../../shared/errors'

  let { rec, off = false, open = $bindable(false), draft = $bindable(null), onSaved }: {
    rec: NoteRec
    /** The note cannot be read right now: nothing saves. */
    off?: boolean
    open?: boolean
    /** The open form's state, null when closed; given at start, the form opens with it (FamilyPage, T-283). */
    draft?: CareDraft | null
    /** After this part's own save, with the mtimeMs it was made from: an open Sửa form moves its base on. */
    onSaved?(before: number): void
  } = $props()

  const REASONS = ['Bệnh', 'Mới đến', 'Ngưng nhóm']
  const flag = $derived(rec.error ? null : flagOf(rec.data))
  let busy = $state(false)
  let error = $state<Plain | null>(null)
  const kept = untrack(() => draft)
  let choice = $state(kept?.choice ?? 'Bệnh'), other = $state(kept?.other ?? '')
  let start0 = $state(kept?.start0 ?? '')
  if (kept) open = true
  $effect(() => { draft = open ? { choice, other, start0 } : null })
  const dirty = $derived(open && `${choice}|${other}` !== start0)
  let leaveAsk: LeaveAsk
  let opener = $state<HTMLButtonElement>()

  function start() {
    error = null
    const r = flag?.reason ?? 'Bệnh'
    choice = REASONS.includes(r) ? r : 'Khác'
    other = REASONS.includes(r) ? '' : r
    start0 = `${choice}|${other}`
    open = true
  }
  function close() { open = false; error = null; tick().then(() => opener?.focus()) }
  const cancel = () => leaveAsk.closing(close)
  const focus = (el: HTMLElement) => el.focus()

  async function write(data: Record<string, unknown>, logText: string): Promise<boolean> {
    busy = true; error = null
    const before = rec.mtimeMs
    try { await saveNote(rec.rel, data, rec.body, logText, before); onSaved?.(before); return true }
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

<LeaveAsk {dirty} bind:this={leaveAsk} />
{#if !rec.error}
  <div class="care-flag">
    {#if flag}
      <p class="care-flag-line"><strong>Cần thăm:</strong>{` ${flag.reason}${flag.since ? ` (từ ${flag.since})` : ''}`}</p>
    {/if}
    {#if !open}
      <div class="form-actions">
        {#if flag}
          <button bind:this={opener} onclick={start} disabled={busy || off}>Sửa lý do</button>
          <button onclick={remove} disabled={busy || off}>Bỏ đánh dấu</button>
        {:else}
          <button bind:this={opener} onclick={start} disabled={busy || off}>Đánh dấu cần thăm</button>
        {/if}
      </div>
      {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <form class="care-flag-form" aria-label="Đánh dấu cần thăm" onsubmit={save} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }}>
        <fieldset>
          <legend>Lý do cần thăm</legend>
          {#each [...REASONS, 'Khác'] as r, i (r)}
            {#if i === 0}<label><input type="radio" name="care-reason" value={r} bind:group={choice} use:focus />{r}</label>
            {:else}<label><input type="radio" name="care-reason" value={r} bind:group={choice} />{r}</label>{/if}
          {/each}
        </fieldset>
        {#if choice === 'Khác'}<label class="wide"><span>Lý do khác</span><input bind:value={other} maxlength="400" /></label>{/if}
        {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
        <div class="form-actions"><button class="primary" type="submit" disabled={busy || off}>Lưu</button><button type="button" onclick={cancel}>Huỷ</button></div>
      </form>
    {/if}
  </div>
{/if}
