<script lang="ts">
  // Báo cáo năm (plan 7 Task 4, PLAN plan 7 decision 7): the year's totals, the graph with all four marks, the month table,
  // every month's note and, when last year has a value, a comparison. Lưu báo cáo saves reportMarkdown(…) as
  // `Tài chính/Báo cáo <năm>.md` with ONE saveNote; a file that differs is replaced only after a question (CONSTITUTION 2).
  // The year files are only read. Arg: the year (default this year).
  import { useNotes, saveNote } from '../data.svelte'
  import { clock } from '../clock.svelte'
  import { nfc } from '../../core/links'
  import { parseYear, formatDong, totals, reportMarkdown, unreadLines, signed, percent, ledger, chainYears, yearEnds, filled, type MonthRow } from '../../core/money'
  import { parseFund, mainMerges, fundLines } from '../../core/funds'
  import { plainError, MONEY_SHAPE, type Plain } from '../../shared/errors'
  import MoneyChart from '../components/MoneyChart.svelte'
  import type { NoteRec } from '../../shared/api'

  let { arg }: { arg?: string } = $props()
  const year = /^\d{4}$/.test(arg ?? '') ? Number(arg) : clock.now.getFullYear()
  const reportRel = `Tài chính/Báo cáo ${year}.md`

  const notes = useNotes('Tài chính')
  const recOf = (rel: string) => notes.list.find(r => nfc(r.rel) === nfc(rel))
  const yearRec = $derived(recOf(`Tài chính/${year}.md`))
  const lastRec = $derived(recOf(`Tài chính/${year - 1}.md`))
  const report = $derived(recOf(reportRel))
  const parsed = $derived(yearRec ? parseYear(yearRec) : null)
  const bad = $derived(!!yearRec?.error || !!parsed?.bad)
  const badText = $derived(yearRec?.error ? plainError(new Error('cm:note_has_error'), 'edit').text : MONEY_SHAPE(year).text)
  const rows = $derived(parsed?.rows ?? [])
  const has = (r: MonthRow) => r.thu !== null || r.chi !== null
  const lastRows = $derived.by(() => {
    if (!lastRec || lastRec.error) return null
    const p = parseYear(lastRec)
    return p.bad || !p.rows.some(has) ? null : p.rows
  })
  const sum = $derived(totals(rows))
  // Đầu kỳ / cuối kỳ: the years `chainYears` picks (the same rule as the page and the tile), with the funds merged into Quỹ Tự trị.
  const funds = $derived(notes.list.filter(r => /^Tài chính\/Quỹ\/[^/]+\.md$/.test(nfc(r.rel))).map(parseFund))
  const bal = $derived.by(() => {
    const files = new Map<number, NoteRec>()
    for (const r of notes.list) { const m = /^Tài chính\/(\d{4})\.md$/.exec(nfc(r.rel)); if (m) files.set(Number(m[1]), r) }
    const gop = mainMerges(funds)
    return ledger(chainYears(files, gop, year), gop).get(year) ?? []
  })
  const ends = $derived(yearEnds(rows, bal))
  const lines = $derived(fundLines(year, funds))
  const compare = $derived.by((): [string, number, number][] => {
    if (!lastRows) return []
    const l = totals(lastRows)
    return [['Tổng thu', l.thu, sum.thu], ['Tổng chi', l.chi, sum.chi], ['Còn lại', l.balance, sum.balance]]
  })
  const text = $derived(reportMarkdown(year, rows, lastRows, { bal, funds: lines }))
  const unread = $derived(unreadLines(year, rows, lastRows, lines))
  const ALL = { thu: true, chi: true, avgThu: true, avgChi: true }
  const cell = (v: number | null) => (v === null ? '' : formatDong(v))

  let status = $state(''), error = $state<Plain | null>(null), busy = $state(false), asking = $state(false)
  async function write(): Promise<void> {
    asking = false; busy = true; error = null; status = ''
    try {
      // A replaced report keeps any frontmatter the pastor added; its own mtimeMs guards against an edit made meanwhile.
      const r = await saveNote(reportRel, report ? report.data : {}, text, `Lưu báo cáo tài chính ${year}`, report?.mtimeMs ?? null)
      status = r === 'written' ? 'Đã lưu.' : 'Báo cáo không có gì mới.'
    } catch (e) { error = plainError(e) } finally { busy = false }
  }
  function save(): void {
    status = ''; error = null
    if (!report) void write()
    else if (report.body === text) status = 'Báo cáo không có gì mới.' // the same report: nothing written, no log line
    else asking = true
  }
  const focus = (el: HTMLElement) => el.focus()
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); asking = false } }} />

{#snippet leftOut()}
  {#if unread.length}
    <div role="alert" class="alert report-unread">
      <p>Các số này trong tệp không phải số đồng nguyên, nên báo cáo chưa tính. Hãy sửa ở trang Tài chính hoặc trong Obsidian.</p>
      <ul>{#each unread as u}<li>{u}</li>{/each}</ul>
    </div>
  {/if}
{/snippet}

<section class="money report">
  {#if notes.loading && !notes.list.length}
    <p class="muted">Đang đọc…</p>
  {:else if bad}
    <div role="alert" class="alert">{badText}</div>
  {:else if !rows.some(has)}
    <p>Năm {year} chưa có số liệu.</p>
    {@render leftOut()}
  {:else}
    <h3 class="report-title">Báo cáo tài chính {year}</h3>
    {@render leftOut()}
    <div class="report-actions">
      <button onclick={save} disabled={busy}>Lưu báo cáo</button>
      {#if status}<span role="status">{status}</span>{/if}
      {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    </div>

    <dl class="money-sum" aria-label="Tổng kết">
      <div><dt>Đầu kỳ</dt><dd data-sum="dau">{formatDong(ends.dauKy)}</dd></div>
      <div><dt>Tổng thu</dt><dd data-sum="thu">{formatDong(sum.thu)}</dd></div>
      <div><dt>Tổng chi</dt><dd data-sum="chi">{formatDong(sum.chi)}</dd></div>
      <div><dt>Còn lại</dt><dd data-sum="con">{formatDong(sum.balance)}</dd></div>
      <div><dt>Cuối kỳ</dt><dd data-sum="cuoi">{formatDong(ends.cuoiKy)}</dd></div>
    </dl>

    <section class="money-graph" aria-label="Biểu đồ"><MoneyChart {rows} show={ALL} /></section>

    <section class="report-part">
      <h3>Từng tháng</h3>
      <table class="data-table report-months">
        <thead><tr><th scope="col">Tháng</th><th scope="col" class="num">Đầu kỳ</th><th scope="col" class="num">Thu</th><th scope="col" class="num">Chi</th>
          <th scope="col" class="num">Gộp quỹ</th><th scope="col" class="num">Cuối kỳ</th></tr></thead>
        <tbody>
          {#each rows as r, i (r.month)}
            {@const b = bal[i]}
            {@const on = !!b && filled(r, b)}
            <tr><th scope="row">Tháng {r.month}</th><td class="num">{on ? formatDong(b.dauKy) : ''}</td><td class="num">{cell(r.thu)}</td><td class="num">{cell(r.chi)}</td>
              <td class="num">{b?.gop ? formatDong(b.gop) : ''}</td><td class="num">{on ? formatDong(b.cuoiKy) : ''}</td></tr>
          {/each}
        </tbody>
      </table>
    </section>

    <section class="report-part">
      <h3>Ghi chú các tháng</h3>
      {#each rows.filter(r => r.note) as r (r.month)}
        <div class="report-note" data-month={r.month}><h4>Tháng {r.month}</h4><p>{r.note}</p></div>
      {:else}
        <p class="muted">Không có ghi chú.</p>
      {/each}
    </section>

    {#if lines.length}
      <section class="report-part report-funds">
        <h3>Các quỹ khác</h3>
        <table class="data-table">
          <thead><tr><th scope="col">Quỹ</th><th scope="col" class="num">Thu</th><th scope="col" class="num">Chi</th><th scope="col" class="num">Còn lại</th><th scope="col">Tình trạng</th></tr></thead>
          <tbody>
            {#each lines as f}
              <tr><th scope="row">{f.ten}</th><td class="num">{formatDong(f.thu)}</td><td class="num">{formatDong(f.chi)}</td><td class="num">{formatDong(f.left)}</td><td>{f.state}</td></tr>
            {/each}
          </tbody>
        </table>
      </section>
    {/if}

    {#if lastRows}
      <section class="report-part report-compare">
        <h3>So với năm {year - 1}</h3>
        <table class="data-table">
          <thead><tr><th scope="col"><span class="sr-only">Mục</span></th><th scope="col" class="num">{year - 1}</th><th scope="col" class="num">{year}</th>
            <th scope="col" class="num">Chênh lệch</th><th scope="col" class="num">%</th></tr></thead>
          <tbody>
            {#each compare as [name, a, b] (name)}
              <tr><th scope="row">{name}</th><td class="num">{formatDong(a)}</td><td class="num">{formatDong(b)}</td>
                <td class="num">{signed(b - a)}</td><td class="num">{percent(b - a, a)}</td></tr>
            {/each}
          </tbody>
        </table>
        <p>Năm {year} có số liệu {rows.filter(has).length} tháng, năm {year - 1} có {lastRows.filter(has).length} tháng.</p>
      </section>
    {/if}
  {/if}
</section>

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="report-ask-title" aria-describedby="report-ask-text" tabindex="-1">
    <h2 id="report-ask-title">Thay báo cáo?</h2>
    <p id="report-ask-text">Đã có Báo cáo {year}.md khác với báo cáo này. Thay bằng báo cáo mới?</p>
    <div class="ask-actions">
      <button class="safe" use:focus onclick={() => (asking = false)}>Huỷ</button>
      <button class="drop" onclick={write}>Thay báo cáo</button>
    </div>
  </div>
{/if}
