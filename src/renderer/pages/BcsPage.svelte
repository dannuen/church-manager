<script lang="ts" module>
  // Set before go() to the new term, so the new page puts the focus on its heading (WCAG 2.4.3).
  let focusHead = false
</script>

<script lang="ts">
  // Ban Chấp sự (plan 5 Task 3, PLAN decisions 12, 15): one term (the current one, or `arg`), the overlap warning, the
  // reminder, missing Thư ký / Thủ quỹ, members by position, Nhiệm kỳ mới, Các đời Chấp sự, Các nhiệm kỳ, notes (read only).
  // Editing a term (decisions 13, 14) is Task 3b.
  import { tick } from 'svelte'
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { parseTerm, currentTerm, readableTerms, endingSoon, missingPositions, byPosition, nextTerm, termName, termData, termDatesError, addYears, monthOf, type Term } from '../../core/bcs'
  import { nfc } from '../../core/links'
  import { linkTo } from '../../core/records'
  import { plainError, TERM_MONTH, TERM_END, type Plain } from '../../shared/errors'

  let { arg = '' }: { arg?: string } = $props()

  const notes = useNotes('Ban Chấp sự'), people = useNotes('Người'), bans = useNotes('Ban ngành')
  const today = new Date()
  const terms = $derived(notes.list.map(parseTerm))
  const now = $derived(currentTerm(terms, today))
  const latest = $derived(readableTerms(terms)[0] ?? null)
  const all = $derived([...terms].sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : a.name.localeCompare(b.name, 'vi'))))
  const shown = $derived<Term | null>(arg ? (terms.find(t => t.name === nfc(arg)) ?? null) : (now.term ?? latest))
  const isCurrent = $derived(!!shown && shown === now.term)

  let adding = $state(false), from = $state(''), to = $state(''), copy = $state(true)
  let busy = $state(false), error = $state<Plain | null>(null)
  let newBtn = $state<HTMLElement | null>(null), head = $state<HTMLElement | null>(null)
  const focus = (el: HTMLElement) => el.focus()
  $effect(() => { if (focusHead && head) { focusHead = false; head.focus() } })

  function open() {
    const n = latest ? nextTerm(latest) : null
    from = latest ? latest.to : monthOf(today)
    to = n ? String(n.data.den) : addYears(from, 2)
    copy = !!latest; error = null; adding = true
  }
  async function close() { adding = false; error = null; await tick(); newBtn?.focus() }

  async function save(e: SubmitEvent) {
    e.preventDefault()
    const f = from.trim(), t = to.trim()
    const bad = termDatesError(f, t)
    if (bad) { error = bad === 'month' ? TERM_MONTH : TERM_END(f); return }
    const name = termName(f, t)
    // The page's own check (decision 15); main checks every note in the vault too.
    const low = name.toLowerCase()
    if ([...notes.list, ...people.list, ...bans.list].some(r => nfc(r.name).toLowerCase() === low)) { error = plainError(new Error('cm:exists'), 'term'); return }
    busy = true; error = null
    try {
      await createNote(`Ban Chấp sự/${name}.md`, termData(f, t, copy && latest ? latest.members : []), '', `Lập nhiệm kỳ: ${linkTo(name)}`)
      adding = false
      focusHead = true
      go('bcs', name)
    } catch (err) { error = plainError(err, 'term') }
    finally { busy = false }
  }
</script>

<div class="bcs-bar">
  {#if !adding}<button class="primary" onclick={open} bind:this={newBtn}>Nhiệm kỳ mới</button>{/if}
  <button onclick={() => go('bcs-history')}>Các đời Chấp sự</button>
</div>

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="bcs-new" aria-label="Nhiệm kỳ mới" onsubmit={save} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); close() } }}>
    <label><span>Từ tháng</span><input bind:value={from} use:focus placeholder="Ví dụ: 2027-01" /></label>
    <label><span>Đến tháng</span><input bind:value={to} placeholder="Ví dụ: 2029-01" /></label>
    {#if latest}<label class="span-2 check"><input type="checkbox" bind:checked={copy} /><span>Chép Chấp sự từ {latest.name}</span></label>{/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
  </form>
{/if}

{#if notes.loading && !notes.list.length}
  <p aria-live="polite">Đang đọc…</p>
{:else if !terms.length}
  <p class="bcs-empty">Chưa có nhiệm kỳ nào.</p>
{:else if arg && !shown}
  <p>Không tìm thấy nhiệm kỳ này. Có thể ghi chú đã được đổi tên hoặc xoá bên ngoài ứng dụng.</p>
{:else}
  {#if !arg && !now.term}<p class="bcs-none">Chưa có nhiệm kỳ nào đang chạy</p>{/if}
  {#if shown}
    <section class="bcs-term-view" aria-label={shown.name}>
      <h3 class="bcs-title" tabindex="-1" bind:this={head}>{shown.name}</h3>
      {#if shown.rec.error}
        <!-- A broken note is read-only (decision 9 sentence): nothing on this page saves into it. -->
        <div role="alert" class="alert">Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.</div>
      {:else if !shown.readable}
        <p class="alert">Ngày chưa đúng, hãy bấm Sửa ngày</p>
      {:else}
        <p class="bcs-months">{`Từ ${shown.from} đến ${shown.to}`}</p>
      {/if}
      {#if isCurrent && now.overlap}<p role="alert" class="alert bcs-overlap">Có nhiệm kỳ khác trùng ngày với nhiệm kỳ này. Ứng dụng lấy nhiệm kỳ bắt đầu sau cùng. Hãy bấm Sửa ngày để sửa.</p>{/if}
      {#if endingSoon(shown, today)}<p class="bcs-soon">{`Nhiệm kỳ sắp hết (đến ${shown.to})`}</p>{/if}
      {#if !shown.rec.error}{#each missingPositions(shown) as p (p)}<p class="bcs-missing">Chưa có {p}</p>{/each}{/if}

      <table class="bcs-members data-table">
        <thead><tr><th scope="col">Họ tên</th><th scope="col">Vị trí</th></tr></thead>
        <tbody>
          {#each byPosition(shown.members) as x, i (i)}
            <tr><td><PersonName name={x.person} /></td><td class="bcs-position">{x.position}</td></tr>
          {/each}
        </tbody>
      </table>
      {#if !shown.members.length}<p class="muted">Chưa có Chấp sự nào trong nhiệm kỳ này.</p>{/if}

      {#if !shown.rec.error}
        <section class="bcs-notes"><h4>Ghi chú</h4>{#if shown.rec.body.trim()}<p class="bcs-body">{shown.rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
      {/if}
    </section>
  {/if}

  <section class="bcs-terms" aria-label="Các nhiệm kỳ">
    <h3>Các nhiệm kỳ</h3>
    <ul>
      {#each all as t (t.rec.rel)}
        <li>
          <button class="bcs-term-name" aria-current={t === shown ? 'true' : undefined} onclick={() => go('bcs', t.name)}>{t.name}</button>
          {#if t.rec.error}<span class="muted">{' · Ghi chú có lỗi'}</span>
          {:else if !t.readable}<span class="muted">{' · Ngày chưa đúng, hãy bấm Sửa ngày'}</span>
          {:else}<span class="muted">{` · ${t.from} – ${t.to}`}{t === now.term ? ' · đang chạy' : ''}</span>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
