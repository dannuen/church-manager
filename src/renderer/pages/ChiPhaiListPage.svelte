<script lang="ts">
  // Chi phái list (plan 4 Task 4, docs/plans/plan-4.md "Bridge and pages (plan 4)", decision 3): each Chi phái (notes, and names known only
  // from families' links) with its Trưởng, family count and people count (current members only), and Thêm Chi phái (createNote).
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { tick } from 'svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import { parseFamily } from '../../core/families'
  import { gatherChiPhai } from '../../core/chiphai'
  import { personNameError } from '../../core/people'
  import { linkTo } from '../../core/records'
  import { plainError, GROUP_NAME, type Plain } from '../../shared/errors'

  const fams = useNotes('Gia đình'), cps = useNotes('Chi phái')
  // A broken family cannot be read, so it counts nowhere (as on the Families page, T-119).
  const groups = $derived(gatherChiPhai(cps.list, fams.list.filter(r => !r.error).map(parseFamily)))
  const loading = $derived((cps.loading || fams.loading) && !groups.length)

  let adding = $state(false), name = $state(''), busy = $state(false), error = $state<Plain | null>(null)
  let addBtn = $state<HTMLElement | null>(null) // drawn again when the form closes (WCAG 2.4.3), so focus the new one
  const focus = (el: HTMLElement) => el.focus()
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function open() { opened++; name = ''; error = null; adding = true }
  async function close(at = opened) { if (at !== opened) return; adding = false; error = null; await tick(); addBtn?.focus() }

  let leaveAsk: LeaveAsk
  const cancel = () => leaveAsk.closing(close)

  async function add(e: SubmitEvent) {
    e.preventDefault()
    const n = name.normalize('NFC').trim()
    if (!n) { error = { text: 'Hãy gõ tên.', retry: false }; return } // not the forbidden-letters sentence (T-127 finding 5)
    const bad = /[/\\]/.test(n) ? 'bad_name' : personNameError(n)
    if (bad) { error = GROUP_NAME[bad]; return }
    const at = opened
    busy = true; error = null
    try {
      // Main refuses a name any other note uses (letter case ignored), so nothing is overwritten (T-119).
      await createNote(`Chi phái/${n}.md`, { ten: n, truong: [] }, '', `Thêm Chi phái: ${linkTo(n)}`)
      await close(at)
    } catch (err) { error = plainError(err, 'group') }
    finally { busy = false }
  }
</script>

<LeaveAsk dirty={adding && !!name.trim()} bind:this={leaveAsk} />
<div class="chiphai-bar">
  {#if !adding}<button class="primary" onclick={open} bind:this={addBtn}>Thêm Chi phái</button>{/if}
</div>

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the box inside the form) -->
  <form class="chiphai-add" aria-label="Thêm Chi phái" onsubmit={add} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }}>
    <label class="span-2"><span>Tên Chi phái</span><input bind:value={name} use:focus placeholder="Ví dụ: Chi phái 9" /></label>
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={cancel}>Huỷ</button></div>
  </form>
{/if}

<p class="chiphai-count" aria-live="polite">{loading ? 'Đang đọc…' : `${groups.length} Chi phái`}</p>
<table class="chiphai-table data-table">
  <thead><tr><th scope="col">Chi phái</th><th scope="col">Trưởng Chi phái</th><th scope="col">Gia đình</th><th scope="col">Người</th></tr></thead>
  <tbody>
    {#each groups as g (g.cp.name)}
      <tr>
        <td class="name"><button class="chiphai-name" onclick={() => go('chiphai', g.cp.name)}>{g.cp.name}</button>{#if !g.cp.rec}<span class="muted chiphai-nonote"> Chưa có ghi chú</span>{/if}</td>
        <td class="leader">{#if g.cp.rec?.error}<span class="chiphai-broken">Ghi chú có lỗi</span>{:else}{g.cp.leader ?? 'Chưa có Trưởng'}{/if}</td>
        <td class="count-families">{g.families.length}</td>
        <td class="count-people">{g.people.length}</td>
      </tr>
    {/each}
  </tbody>
</table>
