<script lang="ts" module>
  // Set before go() to the new term, so the new page puts the focus on its heading (WCAG 2.4.3).
  let focusHead = false
</script>

<script lang="ts">
  // Ban Chấp sự (plan 5 Task 3, docs/plans/plan-5.md decisions 12, 15): one term (the current one, or `arg`), the overlap warning, the
  // reminder, missing Thư ký / Thủ quỹ, members by position, Nhiệm kỳ mới, Các đời Chấp sự, Các nhiệm kỳ, notes (read only).
  // Editing a term (Task 3b, T-146, decisions 13, 14, 18): Sửa ngày (an edit form: the mtimeMs from when it opened),
  // Thêm Chấp sự, Đổi vị trí, Bỏ khỏi nhiệm kỳ (asks first). Those three build from the copy on screen at Lưu, and from the
  // raw `thanh_vien` entries (core), so nothing the pastor did not touch changes. One saveNote each, one log line.
  import { tick, untrack } from 'svelte'
  import { clock } from '../clock.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import { useNotes, createNote, saveNote, renameNote, pendingRenames } from '../data.svelte'
  import { go, replaceArg } from '../nav.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { parseTerm, currentTerm, readableTerms, endingSoon, missingPositions, byPosition, nextTerm, termName, termData, termDatesError, addYears, monthOf, addDeacon, setPosition, removeDeacon, renamedTerm, inTerm, POSITIONS_REQUIRED, POSITIONS_OPTIONAL, DEFAULT_POSITION, type Term } from '../../core/bcs'
  import { txt } from '../../core/people'
  import { nfc, noteName } from '../../core/links'
  import { linkTo, type NoteRec } from '../../core/records'
  import { moveGroupFile } from '../rename-group'
  import { plainError, changed, TERM_MONTH, TERM_END, TERM_SWAPPED, GONE_FROM, type Plain } from '../../shared/errors'

  let { arg: shownArg = '' }: { arg?: string } = $props()
  // Page.svelte draws the page again for another arg, so it never changes here; read once, a save that ends after the pastor left does not see the next page's.
  const arg = untrack(() => shownArg)

  const notes = useNotes('Ban Chấp sự'), people = useNotes('Người'), bans = useNotes('Ban ngành')
  const today = $derived(clock.today)
  const terms = $derived(notes.list.map(parseTerm))
  const now = $derived(currentTerm(terms, today))
  const latest = $derived(readableTerms(terms)[0] ?? null)
  const all = $derived([...terms].sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : a.name.localeCompare(b.name, 'vi'))))
  const shown = $derived<Term | null>(arg ? (terms.find(t => t.name === nfc(arg)) ?? null) : (now.term ?? latest))
  const isCurrent = $derived(!!shown && shown === now.term)

  let adding = $state(false), from = $state(''), to = $state(''), copy = $state(true)
  let busy = $state(false), error = $state<Plain | null>(null)
  // A rename draws the page again under the new name, which drops any form: none opens while one runs (T-281).
  let renaming = $state(false)
  let newBtn = $state<HTMLElement | null>(null), head = $state<HTMLElement | null>(null)
  const focus = (el: HTMLElement) => el.focus()
  $effect(() => { if (focusHead && head) { focusHead = false; head.focus() } })

  // --- Editing the shown term ---
  const POSITIONS = [DEFAULT_POSITION, ...POSITIONS_REQUIRED, ...POSITIONS_OPTIONAL]
  const persons = $derived(people.list.filter(r => !r.error))
  const canEdit = $derived(!!shown && !shown.rec.error)
  const pend = $derived(shown ? pendingRenames[nfc(shown.rec.rel)] : undefined)
  type Mode = '' | 'dates' | 'add' | 'pos' | 'remove'
  let mode = $state<Mode>(''), who = $state(''), pos = $state(DEFAULT_POSITION), curPos = ''
  let base: number | null = null // Sửa ngày: the copy the form opened on (decision 18)
  let openRel = '' // the term the form opened on: with no `arg`, an outside edit can make another term the shown one
  let openedBy: { text: string; row?: string } = { text: '' } // read at open: a row's button shows another person once rows re-sort
  let actionsEl = $state<HTMLElement | null>(null)
  // WCAG 2.4.3: back to the button that opened the form, found again by its text and row (rows re-sort by position);
  // a row that is gone (Bỏ) falls back to Thêm Chấp sự.
  let viewEl = $state<HTMLElement | null>(null)
  async function refocus() {
    await tick()
    const bs = [...(viewEl?.querySelectorAll<HTMLElement>(openedBy.row === undefined ? '.bcs-actions button' : `button[data-who="${CSS.escape(openedBy.row)}"]`) ?? [])]
    ;(bs.find(b => b.textContent === openedBy.text) ?? actionsEl?.querySelector('button'))?.focus()
  }
  // Typed text in the open form: Huỷ, Escape, another form and leaving the page ask before dropping it.
  const boxes = () => JSON.stringify([from, to, copy, who, pos])
  let start = $state('')
  const dirty = $derived((adding || !!mode) && boxes() !== start)
  let leaveAsk: LeaveAsk
  function edit(e: MouseEvent, m: Mode, name = '', cur = DEFAULT_POSITION) {
    const b = e.currentTarget as HTMLElement
    leaveAsk.closing(() => editNow(b, m, name, cur))
  }
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function editNow(b: HTMLElement, m: Mode, name: string, cur: string) {
    opened++
    openedBy = { text: b.textContent ?? '', row: b.dataset.who }
    adding = false; mode = m; who = name; pos = cur; curPos = cur; error = null
    from = shown ? txt(shown.rec.data.tu) : ''; to = shown ? txt(shown.rec.data.den) : ''; base = shown?.rec.mtimeMs ?? null
    openRel = shown?.rec.rel ?? ''
    start = boxes()
  }
  // T-158 finding 2: the shown term changed under an open form: close it, save nothing, say why.
  $effect(() => { if (mode && shown?.rec.rel !== openRel) { mode = ''; error = TERM_SWAPPED } })
  // T-158 finding 1: the person the form was opened for is gone from the term: close it, save nothing, say why.
  async function gone(): Promise<boolean> {
    if (shown && inTerm(shown.rec.data, who)) return false
    await stop(); error = GONE_FROM(who, 'nhiệm kỳ này'); return true
  }
  async function stop(at = opened) { if (at !== opened) return; mode = ''; error = null; await refocus() }

  // The term's copy on screen at Lưu: an Obsidian edit since is in it, or main refuses with note_changed.
  async function write(data: Record<string, unknown>, logText: string): Promise<void> {
    const r = shown?.rec
    if (!r || r.error) return
    const at = opened
    busy = true; error = null
    try { await saveNote(r.rel, data, r.body, logText, r.mtimeMs); await stop(at) }
    catch (err) { error = plainError(err, 'note') }
    finally { busy = false }
  }
  const was = (d: string | null) => (d ? ` (${d.split(', ').map(linkTo).join(', ')} thành ${DEFAULT_POSITION})` : '')

  function addOne(e: SubmitEvent) {
    e.preventDefault()
    if (!shown || busy) return
    const p = nfc(who.trim())
    if (!persons.some(r => nfc(r.name) === p)) { error = { text: 'Hãy chọn một người có trong danh sách Người.', retry: false }; return }
    if (inTerm(shown.rec.data, p)) { error = { text: `${p} đã có trong nhiệm kỳ này.`, retry: false }; return }
    const { data, displaced } = addDeacon(shown.rec.data, p, pos)
    write(data, `Thêm Chấp sự ${linkTo(p)} vào ${linkTo(shown.name)}: ${pos}${was(displaced)}`)
  }
  async function changePos(e: SubmitEvent) {
    e.preventDefault()
    if (!shown || busy || await gone()) return
    if (pos === curPos) { error = { text: `${who} đang là ${pos} trong nhiệm kỳ này. Hãy chọn vị trí khác.`, retry: false }; return }
    const { data, displaced } = setPosition(shown.rec.data, who, pos)
    write(data, `Đổi vị trí ${linkTo(who)} trong ${linkTo(shown.name)}: ${pos}${was(displaced)}`)
  }
  async function removeOne() {
    if (!shown || busy || await gone()) return
    write(removeDeacon(shown.rec.data, who), `Bỏ ${linkTo(who)} khỏi ${linkTo(shown.name)}`)
  }

  // Sửa ngày (decision 13): an app-made name follows the years (saveNote with `ten`, then renameNote); else the months only.
  const api = { notes: (f: string) => window.church.notes(f), saveNote, renameNote }
  const LABEL = 'Ngày nhiệm kỳ'
  async function saveDates(e: SubmitEvent) {
    e.preventDefault()
    const r = shown?.rec
    if (!r || r.error || busy) return
    const f = from.trim(), t = to.trim()
    const bad = termDatesError(f, t)
    if (bad) { error = bad === 'month' ? TERM_MONTH : TERM_END(f); return }
    const next = renamedTerm(r.name, txt(r.data.ten), txt(r.data.tu), txt(r.data.den), f, t)
    const move = next !== null && next !== nfc(r.name), at = opened // equal: the file already has this name (a stuck rename undone)
    busy = true; renaming = move; error = null
    try {
      if (move) {
        const low = next.toLowerCase() // the same rule as main renameNote: any note in the vault, letter case ignored
        if ((await api.notes('')).some(x => nfc(x.rel) !== nfc(r.rel) && nfc(x.name).toLowerCase() === low)) { error = plainError(new Error('cm:exists'), 'term'); return }
      }
      const ten = next && next !== (txt(r.data.ten) || nfc(r.name)) ? { ten: next } : {}
      try { await saveNote(r.rel, { ...r.data, ...ten, tu: f, den: t }, r.body, `Sửa ngày ${linkTo(r.name)}: ${f} → ${t}`, base) }
      catch (e) { error = plainError(e, 'edit'); if (changed(e)) base = shown?.rec.mtimeMs ?? null; return } // only after the outside-edit warning may the next Lưu save over the newer copy
      if (!move) { if (next) delete pendingRenames[nfc(r.rel)]; return await stop(at) }
      const err = await moveTerm(r.rel, r.rel, `${r.rel.slice(0, r.rel.lastIndexOf('/') + 1)}${next}.md`)
      if (err && /cm:(exists|bad_name|bad_path)(\||$)/.test(err instanceof Error ? err.message : '')) await undoDates(r, err)
    } finally { busy = renaming = false }
  }
  // Main refused the new name (a note made since the page's check): nothing moved, so the old `ten`, `tu`, `den` go back
  // and the form stays open with the exists (term) sentence (as rename-group.ts does for a family).
  async function undoDates(r: NoteRec, err: unknown) {
    const now = (await api.notes('Ban Chấp sự').catch(() => [])).find(x => nfc(x.rel) === nfc(r.rel))
    if (!now || now.error) return
    const back: Record<string, unknown> = { ...now.data }
    for (const k of ['ten', 'tu', 'den']) { if (k in r.data) back[k] = r.data[k]; else delete back[k] }
    try { await saveNote(r.rel, back, now.body, `Sửa ngày ${linkTo(r.name)}: ${txt(r.data.tu)} → ${txt(r.data.den)}`, now.mtimeMs) } catch { return } // the pending sentence stays
    delete pendingRenames[nfc(r.rel)]
    base = shown?.rec.mtimeMs ?? null
    mode = 'dates'; error = plainError(err, 'term')
  }
  // From Lưu or Thử lại: a part-way stop stays in pendingRenames with its sentence and Thử lại (plan 3 decision 8).
  async function moveTerm(cur: string, fromRel: string, toRel: string): Promise<unknown> {
    const err = await moveGroupFile(api, pendingRenames, cur, fromRel, toRel, LABEL)
    mode = ''; error = null
    if (err) return err
    if (!replaceArg('bcs', arg, noteName(fromRel), noteName(toRel))) return
    focusHead = true // the term shows under its new name: focus its heading
    await tick()
    if (focusHead && head?.isConnected) { focusHead = false; head.focus() }
  }
  async function retry(fromRel: string, toRel: string) {
    busy = renaming = true
    try { await moveTerm(shown ? shown.rec.rel : fromRel, fromRel, toRel) } finally { busy = renaming = false }
  }

  const open = () => leaveAsk.closing(openNew)
  function openNew() {
    opened++; mode = ''
    const n = latest ? nextTerm(latest) : null
    from = latest ? latest.to : monthOf(today)
    to = n ? String(n.data.den) : addYears(from, 2)
    copy = !!latest; error = null; adding = true
    start = boxes()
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
    const at = opened
    busy = true; error = null
    try {
      await createNote(`Ban Chấp sự/${name}.md`, termData(f, t, copy && latest ? latest.members : []), '', `Lập nhiệm kỳ: ${linkTo(name)}`)
      if (at === opened) { adding = false; focusHead = true; go('bcs', name) }
    } catch (err) { error = plainError(err, 'term') }
    finally { busy = false }
  }
</script>

{#snippet formEnd()}
  {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={() => leaveAsk.closing(stop)}>Huỷ</button></div>
{/snippet}

<LeaveAsk {dirty} bind:this={leaveAsk} />
<div class="bcs-bar">
  {#if !adding}<button class:primary={!terms.length} onclick={open} disabled={renaming} bind:this={newBtn}>Nhiệm kỳ mới</button>{/if}
  <button onclick={() => go('bcs-history')}>Các đời Chấp sự</button>
</div>

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="bcs-new bcs-form" aria-label="Nhiệm kỳ mới" onsubmit={save} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); leaveAsk.closing(close) } }}>
    <h3>Nhiệm kỳ mới</h3>
    <label><span>Từ tháng</span><input bind:value={from} use:focus placeholder="Ví dụ: 2027-01" /></label>
    <label><span>Đến tháng</span><input bind:value={to} placeholder="Ví dụ: 2029-01" /></label>
    {#if latest}<label class="span-2 check"><input type="checkbox" bind:checked={copy} /><span>Chép Chấp sự từ {latest.name}</span></label>{/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={() => leaveAsk.closing(close)}>Huỷ</button></div>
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
    <section class="bcs-term-view" aria-label={shown.name} bind:this={viewEl}>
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

      {#if canEdit && mode === ''}
        <div class="bcs-actions" bind:this={actionsEl}>
          <button class="primary" onclick={e => edit(e, 'add')} disabled={renaming}>Thêm Chấp sự</button>
          <button onclick={e => edit(e, 'dates')} disabled={renaming}>Sửa ngày</button>
        </div>
        {#if error && !adding}<div role="alert" class="alert">{error.text}</div>{/if}
      {/if}
      {#if pend && mode === ''}
        <div role="alert" class="alert">{pend.error.text}</div>
        {#if pend.error.retry}<div class="form-actions"><button onclick={() => { const p = pend; if (p) leaveAsk.closing(() => retry(p.from, p.to)) }} disabled={busy}>Thử lại</button></div>{/if}
      {/if}

      <!-- svelte-ignore a11y_no_static_element_interactions (Escape bubbles up from the boxes and buttons inside) -->
      <div class="bcs-mode" onkeydown={e => { if (e.key === 'Escape' && mode) { e.preventDefault(); leaveAsk.closing(stop) } }}>
        {#if mode === 'dates'}
          <form class="bcs-form" aria-label="Sửa ngày" onsubmit={saveDates}>
            <h3>Sửa ngày</h3>
            <label><span>Từ tháng</span><input bind:value={from} use:focus placeholder="Ví dụ: 2025-01" /></label>
            <label><span>Đến tháng</span><input bind:value={to} placeholder="Ví dụ: 2027-01" /></label>
            {@render formEnd()}
          </form>
        {:else if mode === 'add'}
          <form class="bcs-form" aria-label="Thêm Chấp sự" onsubmit={addOne}>
            <h3>Thêm Chấp sự</h3>
            <label class="span-2"><span>Người</span><input bind:value={who} list="bcs-people" use:focus placeholder="Gõ tên rồi chọn trong danh sách" /></label>
            <datalist id="bcs-people">{#each persons.filter(r => !inTerm(shown!.rec.data, r.name)) as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
            <label class="span-2"><span>Vị trí</span><select bind:value={pos}>{#each POSITIONS as p (p)}<option value={p}>{p}</option>{/each}</select></label>
            {@render formEnd()}
          </form>
        {:else if mode === 'pos'}
          <form class="bcs-form" aria-label="Đổi vị trí" onsubmit={changePos}>
            <h3>Đổi vị trí</h3>
            <p>{who}</p>
            <label><span>Vị trí mới</span><select bind:value={pos} use:focus>{#each POSITIONS as p (p)}<option value={p}>{p}</option>{/each}</select></label>
            <p class="muted">Người đang giữ vị trí này (trừ Ủy viên) sẽ thành Ủy viên.</p>
            {@render formEnd()}
          </form>
        {:else if mode === 'remove'}
          <div class="bcs-form bcs-confirm" role="group" aria-label="Bỏ khỏi nhiệm kỳ">
            <p>{`Bỏ ${who} khỏi ${shown.name}? Các nhiệm kỳ khác vẫn giữ người này.`}</p>
            {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
            {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
            <div class="form-actions"><button class="primary" onclick={removeOne} disabled={busy}>Bỏ</button><button onclick={() => stop()} use:focus>Huỷ</button></div>
          </div>
        {/if}
      </div>

      <table class="bcs-members data-table">
        <thead><tr><th scope="col">Họ tên</th><th scope="col">Vị trí</th>{#if canEdit}<th scope="col">Việc</th>{/if}</tr></thead>
        <tbody>
          {#each byPosition(shown.members) as x, i (i)}
            <tr>
              <td><PersonName name={x.person} /></td><td class="bcs-position">{x.position}</td>
              {#if canEdit}
                <td class="row-actions">
                  <button data-who={x.person} onclick={e => edit(e, 'pos', x.person, x.position)} disabled={renaming}>Đổi vị trí</button>
                  <button data-who={x.person} onclick={e => edit(e, 'remove', x.person)} disabled={renaming}>Bỏ khỏi nhiệm kỳ</button>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
        {#if !shown.members.length}<tfoot><tr class="data-empty"><td colspan={canEdit ? 3 : 2}><p class="muted">Chưa có Chấp sự nào trong nhiệm kỳ này.</p></td></tr></tfoot>{/if}
      </table>
    </section>
  {/if}

  <div class="bcs-more">
  {#if shown && !shown.rec.error}
    <section class="bcs-notes"><h4>Ghi chú</h4>{#if shown.rec.body.trim()}<p class="bcs-body">{shown.rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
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
  </div>
{/if}
