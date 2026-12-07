<script lang="ts">
  // Tài chính (plan 7 Task 2, PLAN plan 7 decisions 1, 3 to 5): one year at a time. Each month's row is saved by its own
  // Lưu (or Enter in a money box) with ONE saveNote; only that month's thang entry and its `## Tháng N` section change.
  // The year file is made by the first Lưu, so opening, browsing and Năm mới write nothing. Arg: `<năm>` or `<năm>-<MM>`.
  import { tick } from 'svelte'
  import { useNotes, saveNote, createNote } from '../data.svelte'
  import { holdLeave, go } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { nfc } from '../../core/links'
  import { parseYear, readMoney, formatDong, totals, setMonth, newYear, moneyShow, ledger, chainYears, yearEnds, filled, type MonthRow, type MoneyShow } from '../../core/money'
  import { parseFund, mainMerges, mergesInto, mergeLine, newFund, MAIN, MAIN_NAME, FUND_DIR } from '../../core/funds'
  import { personNameError } from '../../core/people'
  import { plainError, changed, MONEY_AMOUNT, MONEY_NOTE, MONEY_YEAR, MONEY_FILE, MONEY_SHAPE, FUND, type Plain } from '../../shared/errors'
  import MoneyFundView from '../components/MoneyFundView.svelte'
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

  // Quỹ: Quỹ Tự trị (the year files) plus one file per other fund in Tài chính/Quỹ/.
  const fundRecs = $derived(notes.list.filter(r => /^Tài chính\/Quỹ\/[^/]+\.md$/.test(nfc(r.rel))))
  const funds = $derived(fundRecs.map(parseFund))
  let fund = $state(MAIN)
  let showClosed = $state(false)
  const fundRec = $derived(fund === MAIN ? undefined : fundRecs.find(r => parseFund(r).ten === fund))
  const fundNow = $derived(funds.find(f => f.ten === fund))
  const merges = $derived(mainMerges(funds))
  const mainIns = $derived(mergesInto(MAIN, funds))

  const yearOf = (y: number) => { const r = yearRecs.get(y); return r ? parseYear(r) : { ...parseYear({ name: String(y), data: {}, body: '' }), bad: false } }
  const rec = $derived(year === null ? undefined : yearRecs.get(year))
  const parsed = $derived(year === null ? null : yearOf(year))
  const rows = $derived(parsed?.rows ?? [])
  const sum = $derived(totals(rows))
  // Đầu kỳ / cuối kỳ walk the years `chainYears` picks (the same rule as the report and the tile), plus the shown year.
  const bals = $derived(ledger(chainYears(yearRecs, merges, year ?? undefined), merges))
  const bal = $derived(year === null ? [] : bals.get(year) ?? [])
  const ends = $derived(yearEnds(rows, bal))
  const anyFilled = $derived(rows.some((r, i) => filled(r, bal[i])))
  // A month's issues show once the month has numbers; tháng 1's "no đầu kỳ" shows once the year has any.
  const issuesOf = (i: number) => (bal[i] && (filled(rows[i], bal[i]) || (i === 0 && anyFilled)) ? bal[i].issues : [])
  const issueCount = $derived(rows.reduce((a, _, i) => a + issuesOf(i).length, 0))
  function firstIssue() {
    const i = rows.findIndex((_, j) => issuesOf(j).length)
    if (i >= 0) document.querySelector(`tbody[data-month="${i + 1}"]`)?.scrollIntoView({ block: 'center' })
  }
  const readOnly = $derived(!!parsed?.bad)
  const badText = $derived(rec?.error ? plainError(new Error('cm:note_has_error'), 'edit').text : year !== null ? MONEY_SHAPE(year).text : '')

  // What a box shows from the file: the number with dots (no đ), or a warned value as written.
  const box = (n: number) => formatDong(n).replace(' đ', '')
  function raw(r: NoteRec | undefined, month: number, k: 'thu' | 'chi' | 'dau_ky' | 'cuoi_ky'): string {
    const t = r?.data.thang
    if (!t || typeof t !== 'object') return ''
    const e = Object.entries(t).find(([key]) => /^\d+$/.test(key) && Number(key) === month)?.[1] as Record<string, unknown> | undefined
    const v = e && typeof e === 'object' ? e[k] : undefined
    return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  }
  type Draft = { thu: string; chi: string; dauKy: string; cuoiKy: string; note: string }
  // A typed balance shows in the box; an empty box shows the computed one as a grey placeholder. A balance the app cannot
  // read shows as written, like Thu and Chi, so Lưu is refused until it is fixed and never drops it (T-226 finding 1).
  function shownOf(y: number, month: number): Draft {
    const row = yearOf(y).rows[month - 1], r = yearRecs.get(y)
    return { thu: row.thu !== null ? box(row.thu) : raw(r, month, 'thu'), chi: row.chi !== null ? box(row.chi) : raw(r, month, 'chi'),
      dauKy: row.dauKy != null ? box(row.dauKy) : raw(r, month, 'dau_ky'), cuoiKy: row.cuoiKy != null ? box(row.cuoiKy) : raw(r, month, 'cuoi_ky'), note: row.note }
  }

  // Typed text per `<year>-<month>`, kept until that row is saved. Only the boxes actually typed are kept: an untouched box
  // always shows and saves the file's value, so an Obsidian fix of it is never written over (T-245 finding 2).
  let drafts = $state<Record<string, Partial<Draft>>>({})
  // The mtimeMs of the copy each draft was typed on (null: no file yet), so Lưu never writes over an Obsidian edit.
  let bases: Record<string, number | null> = {}
  let saved = $state<Record<string, boolean>>({}), errors = $state<Record<string, Plain>>({}), busy = $state<Record<string, boolean>>({})
  const key = (m: number) => `${year}-${m}`
  const val = (m: number, k: keyof Draft) => drafts[key(m)]?.[k] ?? shownOf(year!, m)[k]
  function set(m: number, k: keyof Draft, v: string) {
    const id = key(m)
    if (!(id in bases)) bases[id] = yearRecs.get(year!)?.mtimeMs ?? null
    drafts[id] = { ...drafts[id], [k]: v }
    saved[id] = false
  }
  // A box still showing a file value the file reader refused (the MONEY_FILE notice). Its text may read another way
  // (`812.347` is a decimal in the file, 812347 typed in a box), so it is never emptied nor saved as a number (T-242 finding 1).
  const unread = (m: number, k: 'thu' | 'chi' | 'dauKy' | 'cuoiKy') => {
    const s = shownOf(year!, m)[k]
    return !!s.trim() && yearOf(year!).rows[m - 1][k] == null && val(m, k) === s
  }
  const dirty = $derived(Object.entries(drafts).some(([id, d]) => {
    const [y, m] = id.split('-').map(Number), s = shownOf(y, m)
    return (Object.keys(d) as (keyof Draft)[]).some(k => d[k] !== s[k])
  }))
  let asking = $state<(() => void) | null>(null)
  let fundDirty = $state(false), askFund = $state(false) // askFund: the question is for another fund, so the year drafts stay
  $effect(() => holdLeave(() => dirty || fundDirty, proceed => { askFund = false; asking = proceed }))
  const drop = () => { const go = asking; asking = null; fundDirty = false; if (!askFund) { drafts = {}; bases = {} } go?.() }
  function pickFund(f: string) {
    if (f === fund) return
    if (fundDirty) { askFund = true; asking = () => { fund = f } } else fund = f
  }
  const focus = (el: HTMLElement) => el.focus()

  async function save(r: MonthRow) {
    if (year === null || readOnly) return
    const y = year, id = key(r.month)
    if (busy[id]) return
    const v = { thu: val(r.month, 'thu'), chi: val(r.month, 'chi'), dauKy: val(r.month, 'dauKy'), cuoiKy: val(r.month, 'cuoiKy'), note: val(r.month, 'note') }
    saved[id] = false
    // An empty box is no value; anything readMoney refuses (also a warned value still in the box) saves nothing.
    const a = readMoney(v.thu, 'box', 'amount'), c = readMoney(v.chi, 'box', 'amount')
    const dk = readMoney(v.dauKy, 'box', 'balance'), ck = readMoney(v.cuoiKy, 'box', 'balance')
    const thu = a.n, chi = c.n, dauKy = dk.n, cuoiKy = ck.n
    if ([a, c, dk, ck].some(x => x.warn !== undefined)
      || (['thu', 'chi', 'dauKy', 'cuoiKy'] as const).some(k => unread(r.month, k))) { errors[id] = MONEY_AMOUNT; return }
    const from = rec ? { data: rec.data, body: rec.body } : newYear(y)
    const note = v.note === shownOf(y, r.month).note ? v.note : v.note.normalize('NFC')
    let next: ReturnType<typeof setMonth>
    try { next = setMonth(from.data, from.body, r.month, thu, chi, note, { dauKy, cuoiKy }) }
    catch (e) { errors[id] = (e as Error).message === 'MONEY_NOTE' ? MONEY_NOTE : MONEY_SHAPE(y); return }
    let base = id in bases ? bases[id] : rec?.mtimeMs ?? null
    const sent = { ...drafts[id] }
    busy[id] = true
    try {
      await saveNote(rec?.rel ?? `Tài chính/${y}.md`, next.data, next.body, `Sửa tài chính tháng ${r.month}/${y}`, base)
      // Only what was sent is saved: a box typed in while it saved keeps its text, on the new copy.
      const rest = Object.fromEntries(Object.entries(drafts[id] ?? {}).filter(([k, t]) => t !== sent[k as keyof Draft])) as Partial<Draft>
      delete errors[id]
      if (Object.keys(rest).length) { drafts[id] = rest; bases[id] = yearRecs.get(y)?.mtimeMs ?? null; saved[id] = false }
      else { delete drafts[id]; delete bases[id]; saved[id] = true }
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

  // Dùng số tính: drops the typed đầu kỳ / cuối kỳ of a month and saves it. A box the app cannot read stays as written,
  // so that save is refused until it is fixed, and a hand-typed number is never deleted (T-238 finding 1, Open question 12a).
  // Emptied: a blank box, a value the file reader read, or text typed in this session that reads (T-242 finding 1).
  function useCalc(r: MonthRow) {
    for (const k of ['dauKy', 'cuoiKy'] as const) { const s = val(r.month, k); if (!s.trim() || (!unread(r.month, k) && readMoney(s, 'box', 'balance').warn === undefined)) set(r.month, k, '') }
    void save(r)
  }

  // Thêm quỹ: makes Tài chính/Quỹ/<tên>.md at once (an empty fund) and opens it.
  let fundOpen = $state(false), fundText = $state(''), fundError = $state<Plain | null>(null), fundBusy = $state(false)
  async function addFund(e: SubmitEvent) {
    e.preventDefault()
    const n = fundText.trim().replace(/\s+/g, ' ').normalize('NFC')
    const bad = n ? personNameError(n) : 'blank'
    if (bad) { fundError = FUND[bad] ?? FUND.bad_name; return }
    if (n.toLowerCase() === MAIN_NAME.toLowerCase() || n === MAIN) { fundError = FUND.main; return }
    if (funds.some(f => f.ten.toLowerCase() === n.toLowerCase())) { fundError = FUND.exists; return }
    const f = newFund(n, isoDay(clock.now))
    fundBusy = true
    try { await createNote(`${FUND_DIR}/${n}.md`, f.data, f.body, `Thêm quỹ ${n}`); pickFund(n); fundOpen = false; fundText = ''; fundError = null }
    catch (err) { fundError = /cm:exists/.test((err as Error).message) ? FUND.exists : plainError(err, 'group') }
    finally { fundBusy = false }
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
  <div class="money-funds" role="group" aria-label="Quỹ">
    <button aria-pressed={fund === MAIN} onclick={() => pickFund(MAIN)}>{MAIN_NAME}</button>
    {#each funds.filter(f => !f.dong || showClosed || f.ten === fund) as f (f.rel)}
      <button aria-pressed={fund === f.ten} class:closed={!!f.dong} onclick={() => pickFund(f.ten)}>{f.ten}{f.dong ? ' (đã gộp)' : ''}</button>
    {/each}
    <button class="money-add-fund" onclick={() => { fundOpen = !fundOpen; fundError = null }} aria-expanded={fundOpen}>Thêm quỹ</button>
    {#if funds.some(f => f.dong)}
      <button class="money-show-closed" aria-pressed={showClosed} onclick={() => (showClosed = !showClosed)}>Quỹ đã gộp</button>
    {/if}
    {#if fundOpen}
      <form class="money-new" onsubmit={addFund} novalidate>
        <label><span>Tên quỹ mới</span><input bind:value={fundText} autocomplete="off" use:focus placeholder="Ví dụ: Giáng Sinh 2026"
          onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); fundOpen = false } }} /></label>
        <button type="submit" disabled={fundBusy}>Tạo quỹ</button>
      </form>
    {/if}
    {#if fundError}<div role="alert" class="alert">{fundError.text}</div>{/if}
  </div>

  {#if fund !== MAIN && fundNow && fundRec}
    {#key fund}<MoneyFundView fund={fundNow} rec={fundRec} {funds} onDirty={d => (fundDirty = d)} />{/key}
  {:else}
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
      <div><dt>Đầu kỳ</dt><dd data-sum="dau">{formatDong(ends.dauKy)}</dd></div>
      <div><dt>Tổng thu</dt><dd data-sum="thu">{formatDong(sum.thu)}</dd></div>
      <div><dt>Tổng chi</dt><dd data-sum="chi">{formatDong(sum.chi)}</dd></div>
      <div><dt>Còn lại</dt><dd data-sum="con">{formatDong(sum.balance)}</dd></div>
      <div><dt>Cuối kỳ</dt><dd data-sum="cuoi">{formatDong(ends.cuoiKy)}</dd></div>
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

    {#if issueCount}
      <div class="money-issues" role="status"><span>Có {issueCount} chỗ lệch trong năm {year}.</span> <button onclick={firstIssue}>Xem chỗ đầu tiên</button></div>
    {/if}

    <table class="data-table money-table">
      <thead><tr><th scope="col">Tháng</th><th scope="col" class="num">Đầu kỳ</th><th scope="col" class="num">Thu</th><th scope="col" class="num">Chi</th>
        <th scope="col" class="num">Gộp quỹ</th><th scope="col" class="num">Cuối kỳ</th><th scope="col">Ghi chú</th><th scope="col"><span class="sr-only">Lưu</span></th></tr></thead>
      {#each rows as r, i (r.month)}
        {@const id = key(r.month)}
        {@const b = bal[i]}
        {@const issues = issuesOf(i)}
        {@const ins = mainIns.filter(m => Number(m.ngay.slice(0, 4)) === year && Number(m.ngay.slice(5, 7)) === r.month)}
        <tbody data-month={r.month}>
          <tr class:money-off={!!issues.length}>
            <th scope="row">Tháng {r.month}</th>
            {#each ['dauKy', 'thu', 'chi'] as const as k (k)}
              {@const label = k === 'dauKy' ? 'Đầu kỳ' : k === 'thu' ? 'Thu' : 'Chi'}
              <td class="num"><input id={`money-${k === 'dauKy' ? 'dau' : k}-${r.month}`} class="money-box" aria-label={`${label} tháng ${r.month}`}
                inputmode="numeric" autocomplete="off" readonly={readOnly} placeholder={k === 'dauKy' && b ? box(b.dauKy) : ''}
                bind:value={() => val(r.month, k), v => set(r.month, k, v)}
                onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(r) } }} /></td>
            {/each}
            <td class="num" data-col="gop">{b?.gop ? formatDong(b.gop) : ''}</td>
            <td class="num"><input id={`money-cuoi-${r.month}`} class="money-box" aria-label={`Cuối kỳ tháng ${r.month}`}
              inputmode="numeric" autocomplete="off" readonly={readOnly} placeholder={b ? box(b.calcCuoiKy) : ''}
              bind:value={() => val(r.month, 'cuoiKy'), v => set(r.month, 'cuoiKy', v)}
              onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(r) } }} /></td>
            <td><textarea class="money-note" aria-label={`Ghi chú tháng ${r.month}`} rows="2" readonly={readOnly}
              bind:value={() => val(r.month, 'note'), v => set(r.month, 'note', v)}></textarea></td>
            <td class="row-actions">
              {#if !readOnly}<button aria-label={`Lưu tháng ${r.month}`} disabled={busy[id]} onclick={() => save(r)}>Lưu</button>{/if}
              {#if saved[id]}<span role="status">Đã lưu.</span>{/if}
            </td>
          </tr>
          {#if r.warn || errors[id] || issues.length || ins.length}
            <tr class="money-msg"><td colspan="8">
              {#each ins as m}<p class="money-merge">{mergeLine(m)} (ngày {m.ngay})</p>{/each}
              {#each issues as t (t)}<p class="money-issue">{t}</p>{/each}
              {#if issues.length && (r.dauKy != null || r.cuoiKy != null) && !readOnly}
                <button class="money-use-calc" onclick={() => useCalc(r)} disabled={busy[id]}>Dùng số tính</button>
              {/if}
              {#if r.warn}<p class="money-warn">{MONEY_FILE(r.warn).text}</p>{/if}
              {#if errors[id]}<div role="alert" class="alert">{errors[id].text}</div>{/if}
            </td></tr>
          {/if}
        </tbody>
      {/each}
    </table>
  {/if}
  {/if}
</section>

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="money-ask-title" aria-describedby="money-ask-text" tabindex="-1">
    <h2 id="money-ask-title">Bỏ chữ chưa lưu?</h2>
    <p id="money-ask-text">Bạn đã gõ nhưng chưa bấm Lưu. Nếu rời {askFund ? 'quỹ' : 'trang'} này, chữ vừa gõ sẽ mất.</p>
    <div class="ask-actions">
      <button class="safe" use:focus onclick={() => (asking = null)}>Ở lại</button>
      <button class="drop" onclick={drop}>Bỏ và rời đi</button>
    </div>
  </div>
{/if}
