<script lang="ts">
  // Tài chính tile (plan 7 Task 3, PLAN plan 7 decision 6): this month's Thu, Chi, Còn lại (Thu − Chi) and Cuối kỳ and a small graph of this year,
  // or "Chưa nhập tháng N" with Nhập ngay. It follows the vault (an Obsidian edit shows within 2 s) and the clock.
  import Icon from '../Icon.svelte'
  import MoneyChart from '../components/MoneyChart.svelte'
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { clock } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { nfc } from '../../core/links'
  import { parseYear, formatDong, moneyShow, ledger, chainYears } from '../../core/money'
  import { parseFund, mainMerges } from '../../core/funds'
  import type { NoteRec } from '../../shared/api'
  let { title }: { title: string; w?: number; h?: number } = $props()

  $effect(() => { void settingsStore.load() }) // again when another church opens
  const notes = useNotes('Tài chính')
  const year = $derived(clock.now.getFullYear()), month = $derived(clock.now.getMonth() + 1)
  const rec = $derived(notes.list.find(r => nfc(r.rel) === `Tài chính/${year}.md`))
  // A warned value is read as null by parseYear, so it counts as no value.
  const rows = $derived(rec ? parseYear(rec).rows : [])
  const row = $derived(rows[month - 1])
  // Cuối kỳ of this month: the balance carried through every year file, with the funds merged into Quỹ Tự trị.
  const cuoiKy = $derived.by(() => {
    const files = new Map<number, NoteRec>()
    for (const r of notes.list) { const m = /^Tài chính\/(\d{4})\.md$/.exec(nfc(r.rel)); if (m) files.set(Number(m[1]), r) }
    const funds = notes.list.filter(r => /^Tài chính\/Quỹ\/[^/]+\.md$/.test(nfc(r.rel))).map(parseFund)
    const gop = mainMerges(funds)
    return ledger(chainYears(files, gop), gop).get(year)?.[month - 1]?.cuoiKy ?? null
  })
  const has = $derived(!!row && (row.thu !== null || row.chi !== null))
  const show = $derived(moneyShow(settingsStore.get('money', null)))
  const ready = $derived(!notes.loading || notes.list.length > 0)
  const cell = (v: number | null) => (v === null ? '—' : formatDong(v))
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="money" size={18} /></span>{title}</h2>
</div>
<div class="money-tile">
  {#if !ready}
    <p aria-live="polite">…</p>
  {:else}
    {#if has && row}
      <dl class="money-kpis">
        <div data-kpi="thu"><dt>Thu tháng {month}</dt><dd>{cell(row.thu)}</dd></div>
        <div data-kpi="chi"><dt>Chi tháng {month}</dt><dd>{cell(row.chi)}</dd></div>
        <div data-kpi="con"><dt>Còn lại</dt><dd>{formatDong((row.thu ?? 0) - (row.chi ?? 0))}</dd></div>
        <div data-kpi="cuoi"><dt>Cuối kỳ</dt><dd>{cuoiKy === null ? '—' : formatDong(cuoiKy)}</dd></div>
      </dl>
    {:else}
      <div class="money-empty">
        <p>Chưa nhập tháng {month}</p>
        <button onclick={() => go('money', `${year}-${String(month).padStart(2, '0')}`)}>Nhập ngay</button>
      </div>
    {/if}
    {#if rows.length}<MoneyChart {rows} {show} compact />{/if}
  {/if}
</div>
