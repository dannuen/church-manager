<script lang="ts">
  // Tài chính (plan 7 Task 2, PLAN plan 7 decisions 1, 3 to 5): one year at a time. Each month's row is saved by its own
  // Lưu (or Enter in a money box) with ONE saveNote; only that month's thang entry and its `## Tháng N` section change.
  // The year file is made by the first Lưu, so opening, browsing and Năm mới write nothing. Arg: `<năm>` or `<năm>-<MM>`.
  import { tick } from 'svelte'
  import { useNotes, saveNote } from '../data.svelte'
  import { holdLeave, go } from '../nav.svelte'
  import { clock } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { nfc } from '../../core/links'
  import { parseYear, parseDong, formatDong, totals, setMonth, newYear, moneyShow, type MonthRow, type MoneyShow } from '../../core/money'
  import { plainError, changed, MONEY_AMOUNT, MONEY_NOTE, MONEY_YEAR, MONEY_FILE, MONEY_SHAPE, type Plain } from '../../shared/errors'
  import type { NoteRec } from '../../shared/api'
  import MoneyChart from '../components/MoneyChart.svelte'

  let { arg }: { arg?: string } = $props()

  const notes = useNotes('Tài chính')
  // Only files directly in Tài chính/ named with 4 digits are years (the reports and other notes are left out).
  const yearRecs = $derived(new Map(notes.list.flatMap((r): [number, NoteRec][] => {
    const m = /^Tài chính\/(\d{4})\.md$/.exec(nfc(r.rel))
    return m ? [[Number(m[1]), r]] : []
  })))
  let extra = $state<number[]>([]) // years opened with Năm mới (or by arg) that have no file yet
  const years = $derived([...new Set([...yearRecs.keys(), ...extra])].sort((a, b) => b - a))
  let year = $state<number | null>(null)

  const want = /^(\d{4})(?:-(\d{2}))?$/.exec(arg ?? '')
  const show = (y: number) => { if (!yearRecs.has(y) && !extra.includes(y)) extra = [...extra, y]; year = y }
  // Which year opens: the arg's, else this year if it has a file, else the newest with a file, else this year (decision 3).
  $effect(() => {
    if (year !== null || notes.loading) return
    const now = clock.now.getFullYear(), files = [...yearRecs.keys()].sort((a, b) => b - a)
    show(want ? Number(want[1]) : yearRecs.has(now) ? now : files[0] ?? now)
    const m = want?.[2] ? Number(want[2]) : 0
    if (m >= 1 && m <= 12) void tick().then(() => { const el = document.getElementById(`money-thu-${m}`); el?.focus(); el?.scrollIntoView({ block: 'center' }) })
  })

  const yearOf = (y: number) => { const r = yearRecs.get(y); return r ? parseYear(r) : { ...parseYear({ name: String(y), data: {}, body: '' }), bad: false } }
  const rec = $derived(year === null ? undefined : yearRecs.get(year))
  const parsed = $derived(year === null ? null : yearOf(year))
  const rows = $derived(parsed?.rows ?? [])
  const sum = $derived(totals(rows))
  const readOnly = $derived(!!parsed?.bad)
  const badText = $derived(rec?.error ? plainError(new Error('cm:note_has_error'), 'edit').text : year !== null ? MONEY_SHAPE(year).text : '')

  // What a box shows from the file: the number with dots (no đ), or a warned value as written.
  const box = (n: number) => formatDong(n).replace(' đ', '')
  function raw(r: NoteRec | undefined, month: number, k: 'thu' | 'chi'): string {
    const t = r?.data.thang
    if (!t || typeof t !== 'object') return ''
    const e = Object.entries(t).find(([key]) => /^\d+$/.test(key) && Number(key) === month)?.[1] as Record<string, unknown> | undefined
    const v = e && typeof e === 'object' ? e[k] : undefined
    return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  }
  type Draft = { thu: string; chi: string; note: string }
  function shownOf(y: number, month: number): Draft {
    const row = yearOf(y).rows[month - 1], r = yearRecs.get(y)
    return { thu: row.thu !== null ? box(row.thu) : raw(r, month, 'thu'), chi: row.chi !== null ? box(row.chi) : raw(r, month, 'chi'), note: row.note }
  }

  // Typed text per `<year>-<month>`, kept until that row is saved; a box with no draft shows the file.
  let drafts = $state<Record<string, Draft>>({})
  // The mtimeMs of the copy each draft was typed on (null: no file yet), so Lưu never writes over an Obsidian edit.
  let bases: Record<string, number | null> = {}
  let saved = $state<Record<string, boolean>>({}), errors = $state<Record<string, Plain>>({}), busy = $state<Record<string, boolean>>({})
  const key = (m: number) => `${year}-${m}`
  const val = (m: number, k: keyof Draft) => drafts[key(m)]?.[k] ?? shownOf(year!, m)[k]
  function set(m: number, k: keyof Draft, v: string) {
    const id = key(m)
    if (!(id in bases)) bases[id] = yearRecs.get(year!)?.mtimeMs ?? null
    drafts[id] = { ...(drafts[id] ?? shownOf(year!, m)), [k]: v }
    saved[id] = false
  }
  const dirty = $derived(Object.entries(drafts).some(([id, d]) => {
    const [y, m] = id.split('-').map(Number), s = shownOf(y, m)
    return d.thu !== s.thu || d.chi !== s.chi || d.note !== s.note
  }))
  let asking = $state<(() => void) | null>(null)
  $effect(() => holdLeave(proceed => { if (!dirty) return false; asking = proceed; return true }))
  const drop = () => { const go = asking; asking = null; drafts = {}; bases = {}; go?.() }
  const focus = (el: HTMLElement) => el.focus()

  async function save(r: MonthRow) {
    if (year === null || readOnly) return
    const y = year, id = key(r.month)
    if (busy[id]) return
    const v = { thu: val(r.month, 'thu'), chi: val(r.month, 'chi'), note: val(r.month, 'note') }
    saved[id] = false
    // An empty box is no value; anything parseDong refuses (also a warned value still in the box) saves nothing.
    const num = (s: string) => (s.trim() ? parseDong(s) : null)
    const thu = num(v.thu), chi = num(v.chi)
    if ((v.thu.trim() && thu === null) || (v.chi.trim() && chi === null)) { errors[id] = MONEY_AMOUNT; return }
    const from = rec ? { data: rec.data, body: rec.body } : newYear(y)
    const note = v.note === shownOf(y, r.month).note ? v.note : v.note.normalize('NFC')
    let next: ReturnType<typeof setMonth>
    try { next = setMonth(from.data, from.body, r.month, thu, chi, note) }
    catch (e) { errors[id] = (e as Error).message === 'MONEY_NOTE' ? MONEY_NOTE : MONEY_SHAPE(y); return }
    let base = id in bases ? bases[id] : rec?.mtimeMs ?? null
    busy[id] = true
    try {
      await saveNote(rec?.rel ?? `Tài chính/${y}.md`, next.data, next.body, `Sửa tài chính tháng ${r.month}/${y}`, base)
      delete drafts[id]; delete bases[id]; delete errors[id]; saved[id] = true
      // The app's own write is not an outside edit: the year's other drafts typed on the copy this save started from now
      // stand on the new copy. A draft typed on an older copy keeps its base and is refused once (T-212 finding 1).
      for (const other of Object.keys(bases)) if (other.startsWith(`${y}-`) && bases[other] === base) bases[other] = yearRecs.get(y)?.mtimeMs ?? null
    } catch (e) {
      errors[id] = plainError(e, 'edit') // the typed text stays
      if (changed(e)) base = bases[id] = yearRecs.get(y)?.mtimeMs ?? null // Lưu again writes the typed text over the new copy
    } finally { busy[id] = false }
  }

  // The four graph switches, remembered in the Hub (decision 5). A press shows at once; a failed save goes back.
  $effect(() => { void settingsStore.load() })
  let pending = $state<MoneyShow | null>(null), switchError = $state<Plain | null>(null)
  const shown = $derived(pending ?? moneyShow(settingsStore.get('money', null)))
  const SWITCHES: [keyof MoneyShow, string][] = [['thu', 'Thu'], ['chi', 'Chi'], ['avgThu', 'TB Thu'], ['avgChi', 'TB Chi']]
  async function toggle(k: keyof MoneyShow) {
    const next = { ...shown, [k]: !shown[k] }
    pending = next; switchError = null
    try { await settingsStore.set('money', { show: next }) }
    catch (e) { switchError = plainError(e) }
    finally { if (pending === next) pending = null }
  }

  // Năm mới: a year box; a year with a file just opens, a new one shows 12 empty rows until the first Lưu.
  let newOpen = $state(false), newText = $state(''), yearError = $state<Plain | null>(null)
  function openNew() { newText = String(years.length ? years[0] + 1 : clock.now.getFullYear()); yearError = null; newOpen = true }
  function openYear(e: SubmitEvent) {
    e.preventDefault()
    const s = newText.trim(), n = Number(s)
    if (!/^\d{4}$/.test(s) || n < 1900 || n > 2100) { yearError = MONEY_YEAR; return }
    show(n); newOpen = false; yearError = null
  }
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); asking = null } }} />

<section class="money">
  <div class="money-year">
    <label class="money-pick"><span>Năm</span>
      <select bind:value={year}>{#each years as y (y)}<option value={y}>{y}</option>{/each}</select>
    </label>
    <button onclick={openNew} aria-expanded={newOpen}>Năm mới</button>
    {#if newOpen}
      <form class="money-new" onsubmit={openYear} novalidate>
        <label><span>Năm mới</span><input bind:value={newText} inputmode="numeric" autocomplete="off" use:focus
          onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); newOpen = false } }} /></label>
        <button type="submit">Mở</button>
      </form>
    {/if}
    {#if yearError}<div role="alert" class="alert">{yearError.text}</div>{/if}
  </div>

  {#if parsed}
    {#if readOnly}<div role="alert" class="alert">{badText}</div>{/if}

    <dl class="money-sum">
      <div><dt>Tổng thu</dt><dd data-sum="thu">{formatDong(sum.thu)}</dd></div>
      <div><dt>Tổng chi</dt><dd data-sum="chi">{formatDong(sum.chi)}</dd></div>
      <div><dt>Còn lại</dt><dd data-sum="con">{formatDong(sum.balance)}</dd></div>
    </dl>

    <div class="money-report-link"><button onclick={() => go('money-report', String(year))}>Báo cáo năm</button></div>

    <section class="money-graph" aria-label="Biểu đồ">
      <div class="money-switches" role="group" aria-label="Hiện trên biểu đồ">
        {#each SWITCHES as [k, label] (k)}
          <button class={`switch-${k}`} aria-pressed={shown[k]} onclick={() => toggle(k)}>{label}</button>
        {/each}
      </div>
      {#if switchError}<div role="alert" class="alert">{switchError.text}</div>{/if}
      <MoneyChart {rows} show={shown} />
    </section>

    <table class="data-table money-table">
      <thead><tr><th scope="col">Tháng</th><th scope="col" class="num">Thu</th><th scope="col" class="num">Chi</th><th scope="col" class="num">Còn lại</th><th scope="col">Ghi chú</th><th scope="col"><span class="sr-only">Lưu</span></th></tr></thead>
      {#each rows as r (r.month)}
        {@const id = key(r.month)}
        <tbody data-month={r.month}>
          <tr>
            <th scope="row">Tháng {r.month}</th>
            {#each ['thu', 'chi'] as const as k (k)}
              <td class="num"><input id={`money-${k}-${r.month}`} class="money-box" aria-label={`${k === 'thu' ? 'Thu' : 'Chi'} tháng ${r.month}`}
                inputmode="numeric" autocomplete="off" readonly={readOnly} bind:value={() => val(r.month, k), v => set(r.month, k, v)}
                onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(r) } }} /></td>
            {/each}
            <td class="num" data-col="con">{r.thu === null && r.chi === null ? '' : formatDong((r.thu ?? 0) - (r.chi ?? 0))}</td>
            <td><textarea class="money-note" aria-label={`Ghi chú tháng ${r.month}`} rows="2" readonly={readOnly}
              bind:value={() => val(r.month, 'note'), v => set(r.month, 'note', v)}></textarea></td>
            <td class="row-actions">
              {#if !readOnly}<button aria-label={`Lưu tháng ${r.month}`} disabled={busy[id]} onclick={() => save(r)}>Lưu</button>{/if}
              {#if saved[id]}<span role="status">Đã lưu.</span>{/if}
            </td>
          </tr>
          {#if r.warn || errors[id]}
            <tr class="money-msg"><td colspan="6">
              {#if r.warn}<p class="money-warn">{MONEY_FILE(r.warn).text}</p>{/if}
              {#if errors[id]}<div role="alert" class="alert">{errors[id].text}</div>{/if}
            </td></tr>
          {/if}
        </tbody>
      {/each}
    </table>
  {/if}
</section>

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="money-ask-title" aria-describedby="money-ask-text" tabindex="-1">
    <h2 id="money-ask-title">Bỏ chữ chưa lưu?</h2>
    <p id="money-ask-text">Bạn đã gõ nhưng chưa bấm Lưu. Nếu rời trang này, chữ vừa gõ sẽ mất.</p>
    <div class="ask-actions">
      <button class="safe" use:focus onclick={() => (asking = null)}>Ở lại</button>
      <button class="drop" onclick={drop}>Bỏ và rời đi</button>
    </div>
  </div>
{/if}
