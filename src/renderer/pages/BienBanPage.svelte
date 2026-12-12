<script lang="ts" module>
  // ◀ ▶ by Enter re-make the page (Page.svelte {#key nav.n}); the new page puts the focus back on the step button (T-308 finding 3).
  let refocus: { month: string; prev: boolean } | null = null
</script>

<script lang="ts">
  // Biên bản (docs/plans/plan-8.md decisions 14 and 15): one month at a time, the PDF and its note side by side, ◀ ▶ (and ← →),
  // a year strip, the note's three sections edited in place, a missing half added from here, Thêm biên bản from photos,
  // and the strong delete behind Khác (type the month; both files to the Windows Recycle Bin).
  import { onDestroy, tick } from 'svelte'
  import { useNotes, saveNote, createNote, refreshNotes } from '../data.svelte'
  import { go, showArg } from '../nav.svelte'
  import { clock } from '../clock.svelte'
  import { BB_DIR, bbBase, listBienBan, bbSections, setBBSection, newBBNote, type BBKey } from '../../core/bienban'
  import { fileUrl } from '../../shared/file-url'
  import { plainError, changed, BB_NOTE, TERM_MONTH, type Plain } from '../../shared/errors'
  import type { DocFile } from '../../shared/api'
  import Ask from '../components/Ask.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'

  let { arg }: { arg?: string } = $props()

  let files = $state<DocFile[]>([])
  let loaded = $state(false)
  let error = $state<Plain | null>(null)
  let notice = $state('')
  async function load() {
    try { files = await window.church.files(BB_DIR) } catch (e) { error = plainError(e) } finally { loaded = true }
  }
  void load()
  const stop = window.church.onVaultChange(d => {
    if ([...d.added, ...d.changed, ...d.removed].some(r => r.normalize('NFC').startsWith(BB_DIR + '/'))) void load()
  })
  onDestroy(stop)
  const notes = useNotes(BB_DIR)
  // Đang đọc… only before the first read. A later re-read (a change from outside, or our own Lưu) keeps the page body, the
  // text boxes and the focus, so keys typed meanwhile still land (T-316 finding 1).
  let ready = $state(false)
  $effect.pre(() => { if (loaded && !notes.loading) ready = true })

  const items = $derived(listBienBan(files, notes.list)) // oldest first
  // The month shown is ALWAYS the page arg, exactly (T-314 finding 1: the page wanted one month and showed another). Months
  // added later, here or from outside, never move the page; only go() moves it, and go() asks first when text is typed.
  const at = $derived(arg ? items.findIndex(x => x.month === arg) : -1)
  const item = $derived(at >= 0 ? items[at] : undefined)
  // No month in the arg yet, or the month shown is gone (deleted here or outside): the arg becomes the newest month, or the
  // nearest month left (decision 14), in place (showArg). Not while text is typed for the month gone: that text stays on
  // screen with a notice (`kept` below) until the pastor drops it, or the month comes back (a sync tool rewriting it).
  $effect.pre(() => {
    if (!loaded || notes.loading || !items.length || at >= 0 || (arg && edited.length)) return
    const i = arg ? items.findIndex(x => x.month >= arg) : -1
    showArg('bienban', items[i < 0 ? items.length - 1 : i === 0 ? 0 : i - 1]!.month)
  })
  const years = $derived([...new Set(items.map(x => x.month.slice(0, 4)))])
  const label = (m: string) => `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`
  const show = (m: string | undefined) => { if (m) go('bienban', m) }
  const step = (prev: boolean) => { const m = items[at + (prev ? -1 : 1)]?.month; if (m) { refocus = { month: m, prev }; show(m) } }
  let prevBtn = $state<HTMLButtonElement>(), nextBtn = $state<HTMLButtonElement>()
  $effect(() => {
    if (!refocus || !prevBtn || !nextBtn || refocus.month !== item?.month) return
    const b = [refocus.prev ? prevBtn : nextBtn, prevBtn, nextBtn].find(x => !x.disabled) // at the end the other one
    refocus = null; b?.focus()
  })

  // ← → do what ◀ ▶ do, unless the focus is in a field or a question is open; Alt+← stays Quay lại.
  function keys(e: KeyboardEvent) {
    // Escape closes the add form wherever the focus is (T-308 finding 3), unless a question is open over it.
    if (e.key === 'Escape' && adding && !asking && !document.querySelector('dialog[open]')) { e.preventDefault(); closeForm(); return }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || adding || menu || asking) return
    const t = e.target as HTMLElement
    if (t.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return
    if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); show(items[at - 1]!.month) }
    if (e.key === 'ArrowRight' && at >= 0 && at < items.length - 1) { e.preventDefault(); show(items[at + 1]!.month) }
  }

  // ---- The note, edited in place: one saveNote, only the sections that changed (check 9) ----
  const KEYS: [BBKey, string][] = [['summary', 'Tóm tắt'], ['decisions', 'Quyết định'], ['todo', 'Việc cần làm']]
  const shown = $derived(item?.note && !item.note.error ? bbSections(item.note.body) : null)
  let typed = $state<Partial<Record<BBKey, string>>>({})
  // With no note on screen (gone from outside), every section typed counts, so the way out still asks.
  const edited = $derived(KEYS.map(([k]) => k).filter(k => typed[k] !== undefined && typed[k] !== shown?.[k]))
  const kept = $derived(!shown && edited.length > 0) // typed text whose note is gone: shown read-only to copy, never dropped silently
  let saving = $state(false)
  let saved = $state(false)
  // The copy the typing started from (outside-edit guard, T-136): an Obsidian edit made meanwhile is refused as note_changed,
  // and only after that warning does the next Lưu save over the copy now read.
  let base: number | null = null
  // Text typed for one month never shows in, or is saved into, another (T-308 finding 1): the arg changes in place only when
  // nothing is typed (or after Xoá biên bản, which drops it), and this reset makes that sure.
  $effect.pre(() => { void arg; typed = {}; base = null; saved = false })
  function type(k: BBKey, v: string) {
    if (!edited.length && typed[k] === undefined) base = item?.note?.mtimeMs ?? null
    typed[k] = v; saved = false
  }
  async function save() {
    const n = item?.note
    if (!n || !shown || saving) return
    saving = true; error = null; saved = false
    try {
      let body = n.body
      for (const k of edited) body = setBBSection(body, k, typed[k]!)
      const last = edited.at(-1)
      await saveNote(n.rel, n.data, body, `Sửa ghi chú biên bản ${item!.month}`, base)
      typed = {}; saved = true
      // Lưu turns off once saved; the focus goes back to the box last edited, not to the page body (T-316 finding 2).
      await tick(); document.getElementById(`bb-${last}`)?.focus()
    } catch (e) { error = (e as Error)?.message === 'BB_NOTE' ? BB_NOTE : plainError(e, 'edit'); if (changed(e)) base = item?.note?.mtimeMs ?? null } finally { saving = false }
  }
  async function dropKept() { typed = {}; await tick(); (moreBtn ?? addBtn)?.focus() }
  async function addNote() {
    if (!item) return
    error = null
    const n = newBBNote(item.month)
    try { await createNote(`${BB_DIR}/${bbBase(item.month)}.md`, n.data, n.body, `Thêm ghi chú biên bản ${item.month}`) }
    catch (e) { error = plainError(e, 'create') }
  }

  // ---- Thêm biên bản: month, photos in order, Tạo biên bản (decision 14) ----
  let adding = $state(false)
  let locked = $state(false) // Thêm bản PDF: the month is the one shown
  let month = $state('')
  let photos = $state<string[]>([]) // exactly the paths pickPhotos returned (makeBienBan accepts no other)
  let making = $state(false)
  let formError = $state<Plain | null>(null)
  let addBtn = $state<HTMLButtonElement>()
  let monthBox = $state<HTMLInputElement>(), pickBtn = $state<HTMLButtonElement>()
  const pad = (n: number) => String(n).padStart(2, '0')
  function openForm(m?: string) {
    month = m ?? `${clock.today.getFullYear()}-${pad(clock.today.getMonth() + 1)}`
    locked = !!m; photos = []; formError = null; adding = true; notice = ''
    void tick().then(() => (locked ? pickBtn : monthBox)?.focus()) // the focus into the form (PLAN "Asks, form focus")
  }
  const fileName = (p: string) => p.split(/[\\/]/).at(-1) ?? p
  async function pick() {
    formError = null
    try { photos = [...photos, ...(await window.church.pickPhotos())] } catch (e) { formError = plainError(e, 'bienban') }
  }
  function move(i: number, by: number) {
    const j = i + by
    if (j < 0 || j >= photos.length) return
    const p = [...photos]; [p[i], p[j]] = [p[j]!, p[i]!]; photos = p
  }
  async function make() {
    const m = month.trim()
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) { formError = TERM_MONTH; return }
    making = true; formError = null
    try {
      await window.church.makeBienBan(m, $state.snapshot(photos))
      adding = false; photos = []
      await Promise.all([load(), refreshNotes([`${BB_DIR}/${bbBase(m)}.md`])])
      notice = `Đã thêm biên bản ${label(m).toLowerCase()}.`
      go('bienban', m)
    } catch (e) { formError = plainError(e, 'bienban') } finally { making = false }
  }
  let leave = $state<LeaveAsk>()
  const closeForm = () => leave?.closing(async () => { adding = false; photos = []; await tick(); addBtn?.focus() }, photos.length > 0)

  // ---- Khác ▸ Xoá biên bản: type the month (decision 15, check 12) ----
  let menu = $state(false)
  let moreBtn = $state<HTMLButtonElement>()
  let asking = $state(false)
  let confirm = $state('')
  let trashing = $state(false)
  function closeMenu() { menu = false; moreBtn?.focus() }
  async function trash() {
    if (!item || confirm.trim() !== item.month) return
    const m = item.month
    trashing = true; error = null; notice = ''
    try {
      await window.church.trashBienBan(m, confirm.trim())
      typed = {} // the month typed for is deleted: its typing goes with it (the typed month was the consent)
      notice = `Đã chuyển biên bản ${label(m).toLowerCase()} vào Thùng rác.`
    } catch (e) { error = plainError(e, 'bienban') } finally {
      trashing = false; asking = false; confirm = ''
      await Promise.all([load(), refreshNotes([`${BB_DIR}/${bbBase(m)}.md`])])
      await tick(); (moreBtn?.isConnected ? moreBtn : addBtn)?.focus() // the question is gone: the focus back on the page
    }
  }
</script>

<svelte:window onkeydown={keys} onclick={e => { if (menu && !(e.target as Element).closest('.bb-more')) menu = false }} />

<LeaveAsk bind:this={leave} dirty={edited.length > 0 || (adding && photos.length > 0)} />

<div class="bb">
  <div class="bb-bar">
    {#if item}
      <div class="bb-month">
        <button class="bb-step" aria-label="Tháng trước" bind:this={prevBtn} disabled={at <= 0} onclick={() => step(true)}>◀</button>
        <h3 aria-live="polite">{label(item.month)}</h3>
        <button class="bb-step" aria-label="Tháng sau" bind:this={nextBtn} disabled={at >= items.length - 1} onclick={() => step(false)}>▶</button>
      </div>
      <div class="people-filters bb-years" role="group" aria-label="Năm">
        {#each years as y (y)}
          <button aria-pressed={item.month.startsWith(y)} onclick={() => show(items.findLast(x => x.month.startsWith(y))?.month)}>{y}</button>
        {/each}
      </div>
    {/if}
    <div class="bb-actions">
      {#if !adding}<button class="primary" bind:this={addBtn} onclick={() => openForm()}>Thêm biên bản</button>{/if}
      <button onclick={() => go('decisions')}>Quyết định lớn</button>
      {#if item}
        <!-- Escape closes the menu from Khác or its item; the focus leaving both closes it (plan-8 decision 15, T-308 finding 2). -->
        <!-- svelte-ignore a11y_no_static_element_interactions (the buttons inside are the controls) -->
        <div class="bb-more" onkeydown={e => { if (e.key === 'Escape' && menu) { e.stopPropagation(); closeMenu() } }}
          onfocusout={e => { if (!(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) menu = false }}>
          <button bind:this={moreBtn} aria-expanded={menu} aria-haspopup="true" onclick={() => (menu = !menu)}>Khác</button>
          {#if menu}
            <div class="bb-menu">
              <button onclick={() => { menu = false; confirm = ''; asking = true }}>Xoá biên bản</button>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>

  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  {#if notice}<p class="docs-status" role="status">{notice}</p>{/if}

  {#if adding}
    <form class="people-add bb-form" aria-label="Thêm biên bản" onsubmit={e => { e.preventDefault(); void make() }}>
      <h3>{locked ? `Thêm bản PDF cho ${label(month).toLowerCase()}` : 'Thêm biên bản'}</h3>
      <div class="bb-form-row">
        <label>Tháng<input bind:this={monthBox} bind:value={month} readonly={locked} placeholder="2025-01" inputmode="numeric" /></label>
        <button type="button" bind:this={pickBtn} onclick={pick}>Chọn ảnh…</button>
      </div>
      {#if photos.length}
        <ol class="bb-photos" aria-label="Ảnh các trang, theo thứ tự">
          {#each photos as p, i (i + p)}
            <li>
              <span class="bb-photo-name">{i + 1}. {fileName(p)}</span>
              <button type="button" aria-label="Đưa {fileName(p)} lên" disabled={i === 0} onclick={() => move(i, -1)}>▲</button>
              <button type="button" aria-label="Đưa {fileName(p)} xuống" disabled={i === photos.length - 1} onclick={() => move(i, 1)}>▼</button>
              <button type="button" aria-label="Bỏ {fileName(p)}" onclick={() => (photos = photos.filter((_, j) => j !== i))}>Bỏ</button>
            </li>
          {/each}
        </ol>
      {:else}
        <p class="muted">Chưa chọn ảnh nào. Bấm Chọn ảnh… để chọn ảnh các trang biên bản, theo thứ tự trang.</p>
      {/if}
      {#if formError}<div role="alert" class="alert">{formError.text}</div>{/if}
      <div class="form-actions">
        <button type="submit" class="primary" disabled={making}>{making ? 'Đang tạo…' : 'Tạo biên bản'}</button>
        <button type="button" onclick={closeForm}>Huỷ</button>
      </div>
    </form>
  {/if}

  {#snippet keptText(m: string, unreadable = false)}
    <div class="bb-kept">
      {#if unreadable}
        <p>Chữ bạn gõ chưa lưu vẫn còn dưới đây để chép lại.</p>
      {:else}
        <p class="alert" role="alert">Ghi chú biên bản {label(m).toLowerCase()} không còn trong thư mục (có thể đã bị xoá hoặc chuyển đi bên ngoài app). Chữ bạn gõ chưa lưu vẫn còn dưới đây để chép lại.</p>
      {/if}
      {#each KEYS.filter(([k]) => edited.includes(k)) as [k, title] (k)}
        <div class="bb-section">
          <h4><label for="bb-kept-{k}">{title}</label></h4>
          <textarea id="bb-kept-{k}" readonly value={typed[k]}></textarea>
        </div>
      {/each}
      <div class="form-actions"><button onclick={dropKept}>Bỏ chữ này</button></div>
    </div>
  {/snippet}

  {#if !ready}
    <p class="docs-status">Đang đọc…</p>
  {:else if kept && !item && arg}
    <div class="bb-body">
      <section class="bb-pdf" aria-label="Bản PDF"><div class="bb-missing"><p>Biên bản {label(arg).toLowerCase()} không còn</p></div></section>
      <section class="bb-note" aria-label="Ghi chú">{@render keptText(arg)}</section>
    </div>
  {:else if !items.length}
    {#if !adding}
      <div class="people-none bb-none">
        <p>Chưa có biên bản nào.</p>
        <button onclick={() => openForm()}>Thêm biên bản</button>
      </div>
    {/if}
  {:else if item}
    <div class="bb-body">
      <section class="bb-pdf" aria-label="Bản PDF">
        {#if item.pdf}
          {#key item.pdf}<iframe title="Biên bản {label(item.month).toLowerCase()}" src={fileUrl('vault', item.pdf)}></iframe>{/key}
        {:else}
          <div class="bb-missing">
            <p>Chưa có bản PDF</p>
            <button onclick={() => openForm(item.month)}>Thêm bản PDF</button>
          </div>
        {/if}
      </section>
      <section class="bb-note" aria-label="Ghi chú">
        {#if item.note?.error}
          <div class="alert" role="alert">{plainError(new Error(item.note.error), 'note').text}</div>
          {#if kept}{@render keptText(item.month, true)}{/if}
        {:else if item.note && shown}
          {#each KEYS as [k, title] (k)}
            <div class="bb-section">
              <h4><label for="bb-{k}">{title}</label></h4>
              <textarea id="bb-{k}" value={typed[k] ?? shown[k]} oninput={e => type(k, e.currentTarget.value)}></textarea>
            </div>
          {/each}
          <div class="form-actions">
            <button class="bb-save" disabled={!edited.length || saving} onclick={save}>Lưu ghi chú</button>
            {#if saved}<span role="status">Đã lưu.</span>{/if}
          </div>
        {:else if kept}
          {@render keptText(item.month)}
        {:else}
          <div class="bb-missing">
            <p>Chưa có ghi chú</p>
            <button onclick={addNote}>Thêm ghi chú</button>
          </div>
        {/if}
      </section>
    </div>
  {/if}
</div>

{#if asking && item}
  <Ask title="Xoá biên bản {label(item.month).toLowerCase()}?"
    text="Cả bản PDF và ghi chú của tháng này sẽ được chuyển vào Thùng rác của Windows. Gõ {item.month} để xác nhận."
    safe="Huỷ" act="Xoá biên bản" busy={confirm.trim() !== item.month || trashing}
    onSafe={() => { asking = false; confirm = ''; moreBtn?.focus() }} onAct={trash}>
    <label class="bb-confirm">Gõ tháng để xác nhận<input bind:value={confirm} autocomplete="off" /></label>
  </Ask>
{/if}
