<script lang="ts">
  // The money graph (plan 7 decision 4): a Thu and a Chi bar per month with a value, a dashed line per monthly average,
  // T1…T12 under the bars. Hand-written SVG drawn at the box's real size, so text is never stretched.
  import { averages, formatDong, type MonthRow, type MoneyShow } from '../../core/money'

  let { rows, show, compact = false }: { rows: MonthRow[]; show: MoneyShow; compact?: boolean } = $props()

  let w = $state(0), h = $state(0)
  const avg = $derived(averages(rows))
  const hasThu = $derived(rows.some(r => r.thu !== null)), hasChi = $derived(rows.some(r => r.chi !== null))
  const any = $derived(((show.thu || show.avgThu) && hasThu) || ((show.chi || show.avgChi) && hasChi))
  const top = $derived.by(() => {
    const vals = [
      ...(show.thu ? rows.map(r => r.thu) : []), ...(show.chi ? rows.map(r => r.chi) : []),
      show.avgThu ? avg.thu : null, show.avgChi ? avg.chi : null,
    ].filter((v): v is number => v !== null)
    return Math.max(...vals, 0) * 1.1 || 1
  })
  const labels = $derived(!compact || w >= 12 * 18)
  const pad = $derived({ t: 8, b: labels ? 24 : 6, x: 8 })
  const plotH = $derived(Math.max(0, h - pad.t - pad.b)), slot = $derived(Math.max(0, w - 2 * pad.x) / 12)
  const bw = $derived(Math.min(slot * 0.34, 28))
  const y = (v: number) => pad.t + plotH - (v / top) * plotH
  const cx = (m: number) => pad.x + slot * (m - 0.5)
</script>

<div class="money-chart" class:compact>
  {#if !compact}
    <ul class="money-legend" aria-hidden="true">
      {#if show.thu}<li class="thu">Thu</li>{/if}
      {#if show.chi}<li class="chi">Chi</li>{/if}
      {#if show.avgThu && avg.thu !== null}<li class="avg thu">TB Thu {formatDong(avg.thu)}</li>{/if}
      {#if show.avgChi && avg.chi !== null}<li class="avg chi">TB Chi {formatDong(avg.chi)}</li>{/if}
    </ul>
  {/if}
  <div class="money-plot" bind:clientWidth={w} bind:clientHeight={h}>
    {#if !any}
      <p class="muted">Chưa có số liệu.</p>
    {:else if w && h}
      <svg width={w} height={h} role="img" aria-label="Biểu đồ Thu và Chi từng tháng">
        {#each rows as r (r.month)}
          {#if show.thu && r.thu !== null}<rect class="bar-thu" x={cx(r.month) - bw - 1} y={y(r.thu)} width={bw} height={pad.t + plotH - y(r.thu)} rx="2" />{/if}
          {#if show.chi && r.chi !== null}<rect class="bar-chi" x={cx(r.month) + 1} y={y(r.chi)} width={bw} height={pad.t + plotH - y(r.chi)} rx="2" />{/if}
          {#if labels}<text x={cx(r.month)} y={h - 6} text-anchor="middle">T{r.month}</text>{/if}
        {/each}
        <line class="money-base" x1={pad.x} x2={w - pad.x} y1={pad.t + plotH} y2={pad.t + plotH} />
        {#if show.avgThu && avg.thu !== null}<line class="avg-thu" x1={pad.x} x2={w - pad.x} y1={y(avg.thu)} y2={y(avg.thu)} />{/if}
        {#if show.avgChi && avg.chi !== null}<line class="avg-chi" x1={pad.x} x2={w - pad.x} y1={y(avg.chi)} y2={y(avg.chi)} />{/if}
      </svg>
    {/if}
  </div>
  <!-- A table ignores width: 1px and overflow, so the hiding box is a div: the table no longer widens the tile (T-218). -->
  <div class="sr-only"><table>
    <caption>Thu và Chi từng tháng</caption>
    <thead><tr><th scope="col">Tháng</th><th scope="col">Thu</th><th scope="col">Chi</th></tr></thead>
    <tbody>
      {#each rows as r (r.month)}<tr><th scope="row">Tháng {r.month}</th><td>{r.thu === null ? '' : formatDong(r.thu)}</td><td>{r.chi === null ? '' : formatDong(r.chi)}</td></tr>{/each}
    </tbody>
  </table></div>
</div>
